/**
 * Peer-to-Peer Collaboration & Microsoft Graph "Shared with me" Module
 *
 * Security & privacy design:
 *  - Main bridge (127.0.0.1:8791) and MCP HTTP (127.0.0.1:8792) remain strictly localhost-only.
 *  - When Peer Mode is explicitly enabled, a dedicated HTTPS listener starts on port 8793
 *    serving ONLY `/peer/*` routes authenticated with constant-time `X-Peer-Key`.
 *  - Only files authorized via:
 *      (a) Local shared folders (e.g. OneDrive "Add shortcut to My files"),
 *      (b) Microsoft Graph "Shared with me" (Outlook / OneDrive), or
 *      (c) Explicit per-file manual share toggle
 *    are visible to the peer. All other documents stay strictly private.
 *  - Remote access is strictly READ-ONLY using fixed built-in read scripts (never executes
 *    arbitrary peer code).
 *  - Peer PDF/file uploads on shared documents push real-time notifications so the other
 *    user sees what was attached and can sync it into their local context in 1 click.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, Server as HttpServer, ServerResponse } from 'node:http'
import { request as httpRequest } from 'node:http'
import { createServer as createHttpsServer, request as httpsRequest } from 'node:https'
import { homedir, networkInterfaces } from 'node:os'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import type { AddinConnection, ConnectionPool } from './bridge.ts'

const STATE_DIR = join(homedir(), '.office-live-mcp')
const ATTACHMENTS_DIR = join(STATE_DIR, 'attachments')
const PEER_CONFIG_FILE = join(STATE_DIR, 'peer-config.json')
const SHARED_ATT_FILE = join(STATE_DIR, 'shared-attachments.json')
const GRAPH_TOKEN_FILE = join(STATE_DIR, 'ms-graph-token.json')
const DEFAULT_PEER_PORT = 8793
const MAX_PEER_DOWNLOAD_BYTES = 30 * 1024 * 1024

export interface PeerConfig {
  enabled: boolean
  displayName: string
  pairingKey: string
  peerUrl: string
  peerPort: number
  sharedFolders: string[]
  manualSharedIds: string[]
  useGraphFilter: boolean
  autoSyncAttachments: boolean
  allowRemoteRead: boolean
  graphClientId: string
  graphTenantId: string
}

export interface SharedAttachmentEntry {
  id: string
  name: string
  path: string
  size: number
  ext: string
  documentKey: string
  documentName: string
  uploadedBy: string
  uploadedAt: string
  sha256?: string
}

export interface PeerNotification {
  id: string
  peerName: string
  documentName: string
  documentKey: string
  attId: string
  fileName: string
  size: number
  ext: string
  timestamp: string
  syncedLocalPath?: string
  dismissed?: boolean
}

export interface PeerOpenFile {
  id: string
  fileName: string
  host: string
  ready: boolean
  sharedVia: 'folder' | 'graph' | 'manual'
  peerName: string
}

export interface GraphSharedItem {
  id: string
  driveId: string
  itemId: string
  name: string
  size: number
  webUrl: string
  lastModified: string
  ownerName: string
  ownerEmail: string
  isFolder: boolean
  mimeType: string
}

interface GraphTokenStore {
  accessToken: string
  refreshToken?: string
  expiresAt: number
  accountEmail?: string
  accountName?: string
  clientId: string
  tenantId: string
}

interface PendingDeviceCode {
  deviceCode: string
  userCode: string
  verificationUri: string
  message: string
  expiresAt: number
  intervalSec: number
  clientId: string
  tenantId: string
}

let peerServer: HttpServer | null = null
let activePool: ConnectionPool | null = null
let certPathRef = ''
let keyPathRef = ''
let peerPollTimer: ReturnType<typeof setInterval> | null = null

let peerStatusCache: {
  online: boolean
  peerName: string
  lastCheckedAt: string | null
  lastError: string | null
  openFiles: PeerOpenFile[]
  attachments: SharedAttachmentEntry[]
} = {
  online: false,
  peerName: '',
  lastCheckedAt: null,
  lastError: null,
  openFiles: [],
  attachments: [],
}

const incomingNotifications: PeerNotification[] = []
let cachedGraphItems: { items: GraphSharedItem[]; fetchedAt: number } | null = null
let pendingDeviceCode: PendingDeviceCode | null = null

interface ActivePairInvite {
  pairId: string
  code2fa: string
  expiresAt: number
  attempts: number
  maxAttempts: number
  inviteCode: string
  myUrl: string
  myName: string
}

let activeInvite: ActivePairInvite | null = null

const PEER_AUTH_WINDOW_MS = 5 * 60 * 1000
const PEER_AUTH_MAX_FAILS = 15
const peerAuthFailures = new Map<string, { count: number; resetAt: number }>()

function checkPeerRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = peerAuthFailures.get(ip)
  if (!entry || now > entry.resetAt) return true
  return entry.count < PEER_AUTH_MAX_FAILS
}

function recordPeerAuthFailure(ip: string): void {
  const now = Date.now()
  const entry = peerAuthFailures.get(ip)
  if (!entry || now > entry.resetAt) {
    peerAuthFailures.set(ip, { count: 1, resetAt: now + PEER_AUTH_WINDOW_MS })
  } else {
    entry.count++
  }
  if (peerAuthFailures.size > 200) {
    for (const [k, v] of peerAuthFailures.entries()) {
      if (now > v.resetAt) peerAuthFailures.delete(k)
    }
  }
}

function validatePeerUrl(rawUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new Error('URL del par inválida')
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Solo se permiten URLs https:// o http://')
  }
  if (parsed.username || parsed.password) {
    throw new Error('La URL del par no puede incluir credenciales embebidas')
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    !host ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '169.254.169.254' ||
    host === '169.254.170.2' ||
    host.startsWith('169.254.') ||
    host === 'metadata.google.internal' ||
    host === 'metadata.goog' ||
    host.startsWith('fd00:ec2:')
  ) {
    throw new Error('Dirección de destino bloqueada por política de seguridad (SSRF)')
  }
  return parsed
}

function validateHttpsRedirectUrl(rawUrl: string): URL {
  const parsed = validatePeerUrl(rawUrl)
  if (parsed.protocol !== 'https:') {
    throw new Error('Redirección insegura bloqueada (se requiere HTTPS)')
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    throw new Error('Redirección hacia localhost bloqueada')
  }
  return parsed
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  if (res.headersSent || res.writableEnded || res.socket?.destroyed) return
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(JSON.stringify(payload))
}

function readJsonBody(req: IncomingMessage, maxBytes = 1024 * 1024): Promise<Record<string, unknown>> {
  return new Promise((resolvePromise, reject) => {
    const chunks: Buffer[] = []
    let bytes = 0
    req.on('data', (c: Buffer) => {
      bytes += c.length
      if (bytes > maxBytes) {
        reject(new Error('Body too large'))
        return
      }
      chunks.push(c)
    })
    req.once('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim()
        resolvePromise(text ? (JSON.parse(text) as Record<string, unknown>) : {})
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.once('error', reject)
  })
}

function normalizePath(p: string): string {
  return String(p || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase()
}

function docBasename(docKey: string | null | undefined): string {
  if (!docKey) return ''
  const clean = String(docKey).trim()
  if (/^untitled-/i.test(clean)) return clean
  const parts = clean.split(/[\\/]/)
  return parts[parts.length - 1] || clean
}

function sanitizeFilename(raw: string): string {
  const base = basename(raw || 'archivo').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
  return base.slice(0, 120) || 'archivo'
}

function isInsideAttachmentsDir(filePath: string): boolean {
  const absRoot = resolve(ATTACHMENTS_DIR)
  const absTarget = resolve(filePath)
  const rel = relative(absRoot, absTarget)
  return Boolean(rel) && !rel.startsWith('..') && resolve(absRoot, rel) === absTarget
}

export function loadPeerConfig(): PeerConfig {
  const defaults: PeerConfig = {
    enabled: false,
    displayName: 'Mi equipo',
    pairingKey: '',
    peerUrl: '',
    peerPort: DEFAULT_PEER_PORT,
    sharedFolders: [],
    manualSharedIds: [],
    useGraphFilter: true,
    autoSyncAttachments: false,
    allowRemoteRead: true,
    graphClientId: '',
    graphTenantId: 'common',
  }
  try {
    if (!existsSync(PEER_CONFIG_FILE)) return defaults
    const parsed = JSON.parse(readFileSync(PEER_CONFIG_FILE, 'utf8')) as Partial<PeerConfig>
    return {
      ...defaults,
      ...parsed,
      peerPort:
        typeof parsed.peerPort === 'number' && parsed.peerPort >= 1024 && parsed.peerPort <= 65535
          ? parsed.peerPort
          : DEFAULT_PEER_PORT,
      sharedFolders: Array.isArray(parsed.sharedFolders)
        ? parsed.sharedFolders.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [],
      manualSharedIds: Array.isArray(parsed.manualSharedIds)
        ? parsed.manualSharedIds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : [],
    }
  } catch {
    return defaults
  }
}

export function savePeerConfig(cfg: PeerConfig): void {
  mkdirSync(dirname(PEER_CONFIG_FILE), { recursive: true })
  writeFileSync(PEER_CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n', 'utf8')
}

function loadSharedAttachments(): SharedAttachmentEntry[] {
  try {
    if (!existsSync(SHARED_ATT_FILE)) return []
    const parsed = JSON.parse(readFileSync(SHARED_ATT_FILE, 'utf8')) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (a): a is SharedAttachmentEntry =>
        Boolean(a && typeof a === 'object' && typeof (a as SharedAttachmentEntry).id === 'string' && existsSync((a as SharedAttachmentEntry).path)),
    )
  } catch {
    return []
  }
}

function saveSharedAttachments(items: SharedAttachmentEntry[]): void {
  mkdirSync(dirname(SHARED_ATT_FILE), { recursive: true })
  writeFileSync(SHARED_ATT_FILE, JSON.stringify(items.slice(0, 100), null, 2) + '\n', 'utf8')
}

function getLocalNetworkAddresses(port: number): string[] {
  const tailscale: string[] = []
  const lan: string[] = []
  try {
    for (const ifaces of Object.values(networkInterfaces())) {
      for (const iface of ifaces ?? []) {
        if (iface.family === 'IPv4' && !iface.internal) {
          const url = `https://${iface.address}:${port}`
          if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(iface.address)) {
            tailscale.push(url)
          } else {
            lan.push(url)
          }
        }
      }
    }
  } catch {
    // ignore
  }
  return [...tailscale, ...lan]
}

function getPreferredPeerUrl(port: number): string {
  const all = getLocalNetworkAddresses(port)
  return all[0] || `https://127.0.0.1:${port}`
}

function generate6DigitCode(): string {
  const num = randomBytes(4).readUInt32BE(0) % 1_000_000
  const padded = String(num).padStart(6, '0')
  return `${padded.slice(0, 3)}-${padded.slice(3)}`
}

function normalize2fa(raw: string): string {
  return String(raw || '').replace(/[^0-9]/g, '')
}

function encodeInviteToken(payload: { v: number; pairId: string; name: string; url: string }): string {
  const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  return `GMSFT1-${b64}`
}

function decodeInviteToken(raw: string): { v: number; pairId: string; name: string; url: string } {
  const clean = String(raw || '').trim()
  const prefix = 'GMSFT1-'
  const idx = clean.indexOf(prefix)
  if (idx === -1) throw new Error('Código de invitación inválido (debe empezar por GMSFT1-).')
  const tokenPart = clean.slice(idx + prefix.length).split(/\s+/)[0]
  const parsed = JSON.parse(Buffer.from(tokenPart, 'base64url').toString('utf8')) as Record<string, unknown>
  if (!parsed || typeof parsed.pairId !== 'string' || typeof parsed.url !== 'string') {
    throw new Error('Código de invitación incompleto o dañado.')
  }
  return {
    v: Number(parsed.v || 1),
    pairId: parsed.pairId,
    name: typeof parsed.name === 'string' ? parsed.name : 'Par',
    url: parsed.url,
  }
}

/**
 * Determine if a local document is authorized to be visible/readable by the peer.
 * Returns the reason ('folder' | 'graph' | 'manual') or null if private.
 */
export function getShareReasonForDoc(
  docId: string,
  filePath: string | null,
  cfg?: PeerConfig,
): 'folder' | 'graph' | 'manual' | null {
  const config = cfg || loadPeerConfig()
  if (config.manualSharedIds.includes(docId) || (filePath && config.manualSharedIds.includes(filePath))) {
    return 'manual'
  }
  const fp = filePath || docId
  const normFp = normalizePath(fp)
  if (normFp && !normFp.startsWith('untitled-')) {
    for (const folder of config.sharedFolders) {
      const normFolder = normalizePath(folder)
      if (!normFolder) continue
      if (normFp === normFolder || normFp.startsWith(normFolder + '/')) {
        return 'folder'
      }
    }
    if (config.useGraphFilter && cachedGraphItems && cachedGraphItems.items.length > 0) {
      const base = docBasename(fp).toLowerCase()
      const matched = cachedGraphItems.items.some((item) => {
        if (!item.name) return false
        if (item.webUrl && normalizePath(item.webUrl) === normFp) return true
        return !item.isFolder && item.name.toLowerCase() === base
      })
      if (matched) return 'graph'
    }
  }
  return null
}

function verifyPeerKey(req: IncomingMessage, expectedKey: string): boolean {
  if (!expectedKey || expectedKey.length < 16) return false
  const header = req.headers['x-peer-key']
  const provided = typeof header === 'string' ? header.trim() : ''
  if (!provided) return false
  const a = Buffer.from(provided, 'utf8')
  const b = Buffer.from(expectedKey, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/** Safe HTTP/HTTPS request helper for talking to a paired peer (supports self-signed peer certs). */
function peerRequest(
  targetUrl: string,
  opts: { method?: string; headers?: Record<string, string>; body?: string; timeoutMs?: number },
): Promise<{ status: number; body: Buffer }> {
  return new Promise((resolvePromise, reject) => {
    let parsed: URL
    try {
      parsed = validatePeerUrl(targetUrl)
    } catch (err: unknown) {
      reject(err instanceof Error ? err : new Error('URL del par inválida'))
      return
    }
    const isHttps = parsed.protocol === 'https:'
    const fn = isHttps ? httpsRequest : httpRequest
    const reqOpts: Record<string, unknown> = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || (isHttps ? 443 : 80),
      path: `${parsed.pathname}${parsed.search}`,
      method: opts.method || 'GET',
      headers: opts.headers || {},
      timeout: opts.timeoutMs || 12_000,
    }
    if (isHttps) {
      // Paired peers use self-signed localhost/Tailscale certs authenticated via shared X-Peer-Key.
      reqOpts.rejectUnauthorized = false
    }
    const req = fn(reqOpts, (res) => {
      const chunks: Buffer[] = []
      let total = 0
      res.on('data', (chunk: Buffer) => {
        total += chunk.length
        if (total > MAX_PEER_DOWNLOAD_BYTES) {
          req.destroy(new Error('Respuesta del par demasiado grande'))
          return
        }
        chunks.push(chunk)
      })
      res.once('end', () => {
        resolvePromise({ status: res.statusCode || 0, body: Buffer.concat(chunks) })
      })
    })
    req.on('timeout', () => req.destroy(new Error('Tiempo de espera agotado conectando con el par')))
    req.on('error', reject)
    if (opts.body) req.write(opts.body, 'utf8')
    req.end()
  })
}

// Fixed, strictly READ-ONLY Office.js extraction scripts (peer can NEVER inject arbitrary JS)
const READ_ONLY_WORD_SCRIPT = `
const body = context.document.body;
const paras = body.paragraphs;
paras.load('items/text,items/style');
const tables = body.tables;
tables.load('items/rowCount,items/columnCount,items/values');
await context.sync();
return {
  host: 'Word',
  paragraphCount: paras.items.length,
  paragraphs: paras.items.slice(0, 250).map((p, i) => ({ index: i + 1, style: p.style || '', text: p.text || '' })),
  tables: tables.items.slice(0, 15).map((t, i) => ({
    index: i + 1,
    rows: t.rowCount,
    cols: t.columnCount,
    values: (t.values || []).slice(0, 40).map((r) => r.slice(0, 15))
  }))
};
`

const READ_ONLY_EXCEL_SCRIPT = `
const sheets = context.workbook.worksheets;
sheets.load('items/name');
await context.sync();
const out = [];
for (let i = 0; i < Math.min(sheets.items.length, 8); i++) {
  const s = sheets.items[i];
  const used = s.getUsedRangeOrNullObject(true);
  used.load('isNullObject,address,rowCount,columnCount,values,formulas');
  await context.sync();
  if (used.isNullObject) {
    out.push({ name: s.name, empty: true });
  } else {
    out.push({
      name: s.name,
      address: used.address,
      rowCount: used.rowCount,
      columnCount: used.columnCount,
      values: (used.values || []).slice(0, 120).map((r) => r.slice(0, 24)),
      formulas: (used.formulas || []).slice(0, 120).map((r) => r.slice(0, 24))
    });
  }
}
return { host: 'Excel', sheetCount: sheets.items.length, sheets: out };
`

async function readLocalDocumentSafe(conn: AddinConnection): Promise<unknown> {
  if (!activePool || !conn.ready) throw new Error('Documento no listo')
  const host = conn.host || 'Word'
  if (host === 'Excel') {
    return activePool.sendCommand('executeCode', { code: READ_ONLY_EXCEL_SCRIPT }, conn.ws, 20_000)
  }
  return activePool.sendCommand('executeCode', { code: READ_ONLY_WORD_SCRIPT }, conn.ws, 20_000)
}

function getAuthorizedLocalOpenFiles(cfg: PeerConfig): PeerOpenFile[] {
  if (!activePool) return []
  const list: PeerOpenFile[] = []
  for (const [id, conn] of activePool.entries()) {
    if (!conn.ready) continue
    const reason = getShareReasonForDoc(id, conn.filePath, cfg)
    if (!reason) continue
    list.push({
      id,
      fileName: docBasename(conn.filePath || id),
      host: conn.host || 'Word',
      ready: conn.ready,
      sharedVia: reason,
      peerName: cfg.displayName || 'Par',
    })
  }
  return list
}

function getAuthorizedLocalAttachments(cfg: PeerConfig): SharedAttachmentEntry[] {
  return loadSharedAttachments().filter((a) => {
    if (!a.path || !isInsideAttachmentsDir(a.path) || !existsSync(a.path)) return false
    return Boolean(getShareReasonForDoc(a.documentKey, a.documentKey, cfg))
  })
}

async function handlePeerIncomingRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const cfg = loadPeerConfig()
  if (!cfg.enabled) {
    sendJson(res, 503, { error: 'Peer mode disabled' })
    return
  }

  const rawUrl = req.url || '/'
  const [pathOnly] = rawUrl.split('?')

  // One-click 2FA handshake endpoint (authenticated by pairId + expiring 6-digit 2FA code, max 5 attempts)
  if (pathOnly === '/peer/handshake' && req.method === 'POST') {
    if (!activeInvite || Date.now() > activeInvite.expiresAt) {
      activeInvite = null
      sendJson(res, 410, { error: 'La invitación ha caducado. Genera un nuevo código 2FA.' })
      return
    }
    if (activeInvite.attempts >= activeInvite.maxAttempts) {
      activeInvite = null
      sendJson(res, 429, { error: 'Demasiados intentos incorrectos. Invitación bloqueada.' })
      return
    }
    try {
      const body = await readJsonBody(req)
      const pairId = typeof body.pairId === 'string' ? body.pairId.trim() : ''
      const provided2fa = normalize2fa(typeof body.code2fa === 'string' ? body.code2fa : '')
      const expected2fa = normalize2fa(activeInvite.code2fa)
      activeInvite.attempts++

      const pairOk =
        pairId.length > 0 &&
        pairId.length === activeInvite.pairId.length &&
        timingSafeEqual(Buffer.from(pairId), Buffer.from(activeInvite.pairId))
      const codeOk =
        provided2fa.length === 6 &&
        expected2fa.length === 6 &&
        timingSafeEqual(Buffer.from(provided2fa), Buffer.from(expected2fa))

      if (!pairOk || !codeOk) {
        const left = Math.max(0, activeInvite.maxAttempts - activeInvite.attempts)
        sendJson(res, 403, { error: `Código 2FA incorrecto (quedan ${left} intentos).` })
        return
      }

      // Consume one-time invite immediately and complete bidirectional pairing!
      const peerUrl = typeof body.peerUrl === 'string' ? body.peerUrl.trim() : ''
      const peerName = typeof body.peerName === 'string' && body.peerName.trim() ? body.peerName.trim() : 'Par'
      activeInvite = null

      if (!cfg.pairingKey) {
        cfg.pairingKey = randomBytes(24).toString('hex')
      }
      if (peerUrl) {
        try {
          validatePeerUrl(peerUrl)
          cfg.peerUrl = peerUrl
        } catch {
          // ignore unsafe/invalid peerUrl reported by remote peer
        }
      }
      savePeerConfig(cfg)
      if (cfg.peerUrl) {
        setTimeout(() => {
          void pollRemotePeerState()
        }, 800)
      }
      sendJson(res, 200, {
        ok: true,
        pairingKey: cfg.pairingKey,
        peerName: cfg.displayName || 'Par',
        acceptedPeer: peerName,
      })
    } catch (err: unknown) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : String(err) })
    }
    return
  }

  const clientIp = req.socket?.remoteAddress || 'unknown'
  if (!checkPeerRateLimit(clientIp)) {
    sendJson(res, 429, { error: 'Too many invalid X-Peer-Key attempts. Try again later.' })
    return
  }

  if (!verifyPeerKey(req, cfg.pairingKey)) {
    recordPeerAuthFailure(clientIp)
    sendJson(res, 403, { error: 'Invalid or missing X-Peer-Key' })
    return
  }
  peerAuthFailures.delete(clientIp)

  if (pathOnly === '/peer/ping' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      displayName: cfg.displayName || 'Par',
      sharedOpenCount: getAuthorizedLocalOpenFiles(cfg).length,
      sharedAttachmentsCount: getAuthorizedLocalAttachments(cfg).length,
    })
    return
  }

  if (pathOnly === '/peer/state' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      displayName: cfg.displayName || 'Par',
      openFiles: cfg.allowRemoteRead ? getAuthorizedLocalOpenFiles(cfg) : [],
      attachments: getAuthorizedLocalAttachments(cfg).map((a) => ({
        id: a.id,
        name: a.name,
        size: a.size,
        ext: a.ext,
        documentKey: a.documentKey,
        documentName: a.documentName,
        uploadedBy: a.uploadedBy,
        uploadedAt: a.uploadedAt,
      })),
    })
    return
  }

  if (pathOnly === '/peer/read-file' && req.method === 'POST') {
    if (!cfg.allowRemoteRead) {
      sendJson(res, 403, { error: 'Remote read disabled by host' })
      return
    }
    try {
      const body = await readJsonBody(req)
      const docId = typeof body.docId === 'string' ? body.docId : ''
      if (!docId || !activePool) {
        sendJson(res, 404, { error: 'Document not found' })
        return
      }
      let targetConn: AddinConnection | null = null
      for (const [id, conn] of activePool.entries()) {
        if (id === docId && conn.ready) {
          targetConn = conn
          break
        }
      }
      if (!targetConn) {
        sendJson(res, 404, { error: 'Document not open' })
        return
      }
      const reason = getShareReasonForDoc(docId, targetConn.filePath, cfg)
      if (!reason) {
        sendJson(res, 403, { error: 'Document is private (not shared)' })
        return
      }
      const data = await readLocalDocumentSafe(targetConn)
      sendJson(res, 200, {
        ok: true,
        docId,
        fileName: docBasename(targetConn.filePath || docId),
        host: targetConn.host || 'Word',
        data,
      })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return
  }

  if (pathOnly.startsWith('/peer/attachment/') && req.method === 'GET') {
    const attId = decodeURIComponent(pathOnly.slice('/peer/attachment/'.length))
    const allowed = getAuthorizedLocalAttachments(cfg)
    const entry = allowed.find((a) => a.id === attId)
    if (!entry || !isInsideAttachmentsDir(entry.path) || !existsSync(entry.path)) {
      sendJson(res, 404, { error: 'Shared attachment not found' })
      return
    }
    const buf = readFileSync(entry.path)
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(buf.length),
      'X-File-Name': encodeURIComponent(entry.name),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(buf)
    return
  }

  if (pathOnly === '/peer/notify' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const attId = typeof body.attId === 'string' ? body.attId : ''
      const fileName = typeof body.fileName === 'string' ? body.fileName : ''
      if (!attId || !fileName) {
        sendJson(res, 400, { error: 'Missing notification fields' })
        return
      }
      const already = incomingNotifications.some((n) => n.attId === attId && !n.dismissed)
      if (!already) {
        const notif: PeerNotification = {
          id: `pn-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`,
          peerName: typeof body.peerName === 'string' && body.peerName ? body.peerName : 'Par',
          documentName: typeof body.documentName === 'string' ? body.documentName : 'Archivo compartido',
          documentKey: typeof body.documentKey === 'string' ? body.documentKey : '',
          attId,
          fileName,
          size: typeof body.size === 'number' ? body.size : 0,
          ext: typeof body.ext === 'string' ? body.ext : extname(fileName).toLowerCase(),
          timestamp: new Date().toISOString(),
        }
        incomingNotifications.unshift(notif)
        if (incomingNotifications.length > 30) incomingNotifications.pop()
      }
      sendJson(res, 200, { received: true })
    } catch (err: unknown) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : String(err) })
    }
    return
  }

  sendJson(res, 404, { error: 'Not found' })
}

export function syncPeerListener(): void {
  const cfg = loadPeerConfig()
  const shouldRun = Boolean(cfg.enabled && cfg.pairingKey && existsSync(certPathRef) && existsSync(keyPathRef))

  if (!shouldRun) {
    if (peerServer) {
      try {
        peerServer.close()
      } catch {
        // ignore
      }
      peerServer = null
    }
    if (peerPollTimer) {
      clearInterval(peerPollTimer)
      peerPollTimer = null
    }
    return
  }

  if (!peerServer) {
    try {
      const srv = createHttpsServer(
        { cert: readFileSync(certPathRef), key: readFileSync(keyPathRef) },
        (req, res) => {
          void handlePeerIncomingRequest(req, res)
        },
      )
      srv.on('error', (err) => {
        console.error(`[peer-collab] Listener error on :${cfg.peerPort}:`, err.message)
        if (peerServer === srv) peerServer = null
      })
      srv.listen(cfg.peerPort, '0.0.0.0', () => {
        console.error(`[peer-collab] Encrypted P2P listener active on https://0.0.0.0:${cfg.peerPort}`)
      })
      peerServer = srv
    } catch (err: unknown) {
      console.error('[peer-collab] Failed to start listener:', err instanceof Error ? err.message : String(err))
    }
  }

  if (!peerPollTimer) {
    peerPollTimer = setInterval(() => {
      void pollRemotePeerState()
    }, 10_000)
    void pollRemotePeerState()
  }
}

export function initPeerCollab(pool: ConnectionPool, certPath: string, keyPath: string): void {
  activePool = pool
  certPathRef = certPath
  keyPathRef = keyPath
  syncPeerListener()
}

export async function pollRemotePeerState(): Promise<typeof peerStatusCache> {
  const cfg = loadPeerConfig()
  if (!cfg.enabled || !cfg.peerUrl || !cfg.pairingKey) {
    peerStatusCache = {
      online: false,
      peerName: '',
      lastCheckedAt: new Date().toISOString(),
      lastError: cfg.enabled ? 'Falta URL del par o clave compartida' : null,
      openFiles: [],
      attachments: [],
    }
    return peerStatusCache
  }

  const base = cfg.peerUrl.replace(/\/+$/, '')
  try {
    const res = await peerRequest(`${base}/peer/state`, {
      method: 'GET',
      headers: { 'X-Peer-Key': cfg.pairingKey },
      timeoutMs: 6_000,
    })
    if (res.status !== 200) {
      throw new Error(`HTTP ${res.status}`)
    }
    const data = JSON.parse(res.body.toString('utf8')) as {
      displayName?: string
      openFiles?: PeerOpenFile[]
      attachments?: SharedAttachmentEntry[]
    }
    const prevIds = new Set(peerStatusCache.attachments.map((a) => a.id))
    const nextAtts = Array.isArray(data.attachments) ? data.attachments : []

    // Detect newly added attachments on the peer even if push notification was missed
    for (const att of nextAtts) {
      if (!prevIds.has(att.id) && !incomingNotifications.some((n) => n.attId === att.id)) {
        incomingNotifications.unshift({
          id: `pn-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`,
          peerName: data.displayName || att.uploadedBy || 'Par',
          documentName: att.documentName || 'Archivo compartido',
          documentKey: att.documentKey || '',
          attId: att.id,
          fileName: att.name,
          size: att.size || 0,
          ext: att.ext || extname(att.name).toLowerCase(),
          timestamp: att.uploadedAt || new Date().toISOString(),
        })
      }
    }

    peerStatusCache = {
      online: true,
      peerName: data.displayName || 'Par',
      lastCheckedAt: new Date().toISOString(),
      lastError: null,
      openFiles: Array.isArray(data.openFiles)
        ? data.openFiles.map((f) => ({ ...f, peerName: data.displayName || f.peerName || 'Par' }))
        : [],
      attachments: nextAtts,
    }
  } catch (err: unknown) {
    peerStatusCache = {
      ...peerStatusCache,
      online: false,
      lastCheckedAt: new Date().toISOString(),
      lastError: err instanceof Error ? err.message : String(err),
    }
  }
  return peerStatusCache
}

/**
 * Called by agy-chat.ts right after a local attachment is uploaded.
 * If Peer Mode is active and the current document is authorized as shared,
 * registers the attachment and pushes an immediate notification to the peer.
 */
export async function registerAndNotifySharedUpload(info: {
  id: string
  name: string
  path: string
  size: number
  ext: string
  documentKey: string
}): Promise<boolean> {
  const cfg = loadPeerConfig()
  if (!cfg.enabled || !info.documentKey) return false
  const reason = getShareReasonForDoc(info.documentKey, info.documentKey, cfg)
  if (!reason) return false

  const sha256 = existsSync(info.path) ? createHash('sha256').update(readFileSync(info.path)).digest('hex') : undefined
  const entry: SharedAttachmentEntry = {
    id: info.id,
    name: info.name,
    path: info.path,
    size: info.size,
    ext: info.ext,
    documentKey: info.documentKey,
    documentName: docBasename(info.documentKey),
    uploadedBy: cfg.displayName || 'Par',
    uploadedAt: new Date().toISOString(),
    sha256,
  }
  const existing = loadSharedAttachments().filter((a) => a.id !== entry.id)
  existing.unshift(entry)
  saveSharedAttachments(existing)

  if (cfg.peerUrl && cfg.pairingKey) {
    const base = cfg.peerUrl.replace(/\/+$/, '')
    try {
      await peerRequest(`${base}/peer/notify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Peer-Key': cfg.pairingKey,
        },
        body: JSON.stringify({
          peerName: cfg.displayName || 'Par',
          documentName: entry.documentName,
          documentKey: entry.documentKey,
          attId: entry.id,
          fileName: entry.name,
          size: entry.size,
          ext: entry.ext,
        }),
        timeoutMs: 5_000,
      })
    } catch {
      // Peer may be temporarily offline; polling will catch up when online
    }
  }
  return true
}

export async function syncPeerAttachmentToLocal(
  attId: string,
  sessionKey: string,
): Promise<{ id: string; name: string; path: string; size: number; ext: string; fromPeer: string }> {
  const cfg = loadPeerConfig()
  if (!cfg.enabled || !cfg.peerUrl || !cfg.pairingKey) {
    throw new Error('Enlace P2P no configurado')
  }
  const base = cfg.peerUrl.replace(/\/+$/, '')
  const res = await peerRequest(`${base}/peer/attachment/${encodeURIComponent(attId)}`, {
    method: 'GET',
    headers: { 'X-Peer-Key': cfg.pairingKey },
    timeoutMs: 30_000,
  })
  if (res.status !== 200) {
    throw new Error(`No se pudo descargar el adjunto del par (HTTP ${res.status})`)
  }
  const meta =
    peerStatusCache.attachments.find((a) => a.id === attId) ||
    incomingNotifications.find((n) => n.attId === attId)
  const rawName = (meta && ('name' in meta ? meta.name : meta.fileName)) || `${attId}.bin`
  const safeName = sanitizeFilename(rawName)
  const safeKey = /^[a-zA-Z0-9_-]{4,64}$/.test(sessionKey) ? sessionKey : 'peer-shared'
  const dir = join(ATTACHMENTS_DIR, safeKey)
  mkdirSync(dir, { recursive: true })
  const uniqueId = `peer-${Date.now()}-${safeName}`
  const fullPath = join(dir, uniqueId)
  writeFileSync(fullPath, res.body)

  for (const n of incomingNotifications) {
    if (n.attId === attId) {
      n.syncedLocalPath = fullPath
      n.dismissed = true
    }
  }

  return {
    id: uniqueId,
    name: safeName,
    path: fullPath,
    size: res.body.length,
    ext: extname(safeName).toLowerCase(),
    fromPeer: peerStatusCache.peerName || 'Par',
  }
}

function formatPeerDocAsMarkdown(fileName: string, host: string, peerName: string, data: Record<string, unknown>): string {
  const lines: string[] = [
    `# Documento abierto en equipo remoto (${peerName})`,
    `- Archivo: \`${fileName}\``,
    `- Aplicación: ${host}`,
    `- Modo: Solo lectura (instantánea en vivo vía P2P)`,
    '',
  ]
  if (host === 'Excel' && Array.isArray(data.sheets)) {
    for (const s of data.sheets as Array<Record<string, unknown>>) {
      lines.push(`## Hoja: ${String(s.name || '')}`)
      if (s.empty) {
        lines.push('*(Hoja vacía)*', '')
        continue
      }
      lines.push(`Rango usado: \`${String(s.address || '')}\` (${String(s.rowCount || 0)}×${String(s.columnCount || 0)})`, '')
      const vals = Array.isArray(s.values) ? (s.values as unknown[][]) : []
      for (const row of vals) {
        lines.push('| ' + row.map((c) => String(c ?? '').replace(/\|/g, '/')).join(' | ') + ' |')
      }
      lines.push('')
    }
  } else {
    const paras = Array.isArray(data.paragraphs) ? (data.paragraphs as Array<Record<string, unknown>>) : []
    for (const p of paras) {
      const txt = String(p.text || '').trim()
      if (!txt) continue
      lines.push(`[Párrafo #${String(p.index || '')}${p.style ? ` · ${String(p.style)}` : ''}] ${txt}`)
    }
    const tables = Array.isArray(data.tables) ? (data.tables as Array<Record<string, unknown>>) : []
    if (tables.length > 0) {
      lines.push('', '## Tablas')
      for (const t of tables) {
        lines.push(`### Tabla #${String(t.index || '')} (${String(t.rows || 0)}×${String(t.cols || 0)})`)
        const vals = Array.isArray(t.values) ? (t.values as unknown[][]) : []
        for (const row of vals) {
          lines.push('| ' + row.map((c) => String(c ?? '').replace(/\|/g, '/')).join(' | ') + ' |')
        }
        lines.push('')
      }
    }
  }
  return lines.join('\n')
}

export async function fetchPeerOpenFileSnapshot(
  docId: string,
  sessionKey: string,
): Promise<{ id: string; name: string; path: string; size: number; ext: string; fromPeer: string }> {
  const cfg = loadPeerConfig()
  if (!cfg.enabled || !cfg.peerUrl || !cfg.pairingKey) {
    throw new Error('Enlace P2P no configurado')
  }
  const base = cfg.peerUrl.replace(/\/+$/, '')
  const res = await peerRequest(`${base}/peer/read-file`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Peer-Key': cfg.pairingKey,
    },
    body: JSON.stringify({ docId }),
    timeoutMs: 25_000,
  })
  if (res.status !== 200) {
    throw new Error(`Error leyendo documento remoto (HTTP ${res.status})`)
  }
  const parsed = JSON.parse(res.body.toString('utf8')) as {
    fileName?: string
    host?: string
    data?: Record<string, unknown>
  }
  const peerName = peerStatusCache.peerName || 'Par'
  const fileName = parsed.fileName || docBasename(docId)
  const md = formatPeerDocAsMarkdown(fileName, parsed.host || 'Word', peerName, parsed.data || {})
  const dir = join(ATTACHMENTS_DIR, 'peer-live')
  mkdirSync(dir, { recursive: true })
  const safeSnapName = sanitizeFilename(`${peerName}-${fileName}.md`)
  const fullPath = join(dir, safeSnapName)
  writeFileSync(fullPath, md, 'utf8')

  return {
    id: `peerlive-${Date.now()}-${safeSnapName}`,
    name: `${fileName} (${peerName})`,
    path: fullPath,
    size: Buffer.byteLength(md, 'utf8'),
    ext: '.md',
    fromPeer: peerName,
  }
}

export function getPeerOpenFilesSummary(): PeerOpenFile[] {
  return peerStatusCache.online ? peerStatusCache.openFiles : []
}

export function getCollabMentionData(): {
  peer: {
    online: boolean
    peerName: string
    openFiles: PeerOpenFile[]
    attachments: SharedAttachmentEntry[]
  }
  graphItems: GraphSharedItem[]
} {
  return {
    peer: {
      online: peerStatusCache.online,
      peerName: peerStatusCache.peerName,
      openFiles: peerStatusCache.online ? peerStatusCache.openFiles : [],
      attachments: peerStatusCache.online ? peerStatusCache.attachments : [],
    },
    graphItems: cachedGraphItems ? cachedGraphItems.items : [],
  }
}

// ===========================================================================
// OPTION B: Microsoft Graph OAuth Device Code Flow ("Shared with me")
// ===========================================================================

function loadGraphToken(): GraphTokenStore | null {
  try {
    if (!existsSync(GRAPH_TOKEN_FILE)) return null
    const parsed = JSON.parse(readFileSync(GRAPH_TOKEN_FILE, 'utf8')) as GraphTokenStore
    if (!parsed || !parsed.accessToken) return null
    return parsed
  } catch {
    return null
  }
}

function saveGraphToken(tok: GraphTokenStore): void {
  mkdirSync(dirname(GRAPH_TOKEN_FILE), { recursive: true })
  writeFileSync(GRAPH_TOKEN_FILE, JSON.stringify(tok, null, 2) + '\n', 'utf8')
}

async function httpsPostForm(url: string, params: Record<string, string>): Promise<{ status: number; json: Record<string, unknown> }> {
  const body = new URLSearchParams(params).toString()
  const res = await new Promise<{ status: number; body: Buffer }>((resolvePromise, reject) => {
    const parsed = new URL(url)
    const req = httpsRequest(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': String(Buffer.byteLength(body)),
        },
        timeout: 15_000,
      },
      (r) => {
        const chunks: Buffer[] = []
        r.on('data', (c: Buffer) => chunks.push(c))
        r.once('end', () => resolvePromise({ status: r.statusCode || 0, body: Buffer.concat(chunks) }))
      },
    )
    req.on('error', reject)
    req.write(body)
    req.end()
  })
  let json: Record<string, unknown> = {}
  try {
    json = JSON.parse(res.body.toString('utf8')) as Record<string, unknown>
  } catch {
    json = { raw: res.body.toString('utf8') }
  }
  return { status: res.status, json }
}

async function httpsGetWithBearer(url: string, bearer: string, maxRedirects = 4): Promise<{ status: number; body: Buffer }> {
  return new Promise((resolvePromise, reject) => {
    const parsed = new URL(url)
    const req = httpsRequest(
      {
        protocol: parsed.protocol,
        hostname: parsed.hostname,
        port: 443,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'GET',
        headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
        timeout: 25_000,
      },
      (r) => {
        const code = r.statusCode || 0
        if ((code === 301 || code === 302 || code === 307) && r.headers.location && maxRedirects > 0) {
          r.resume()
          try {
            const safeNext = validateHttpsRedirectUrl(r.headers.location)
            // Pre-authenticated Graph download URLs must NOT receive the Bearer header on redirect
            httpsGetWithBearer(safeNext.toString(), '', maxRedirects - 1).then(resolvePromise, reject)
          } catch (redirErr: unknown) {
            reject(redirErr instanceof Error ? redirErr : new Error('Redirección insegura bloqueada'))
          }
          return
        }
        const chunks: Buffer[] = []
        let total = 0
        r.on('data', (c: Buffer) => {
          total += c.length
          if (total > MAX_PEER_DOWNLOAD_BYTES) {
            req.destroy(new Error('Archivo de OneDrive demasiado grande (máx. 30 MB)'))
            return
          }
          chunks.push(c)
        })
        r.once('end', () => resolvePromise({ status: code, body: Buffer.concat(chunks) }))
      },
    )
    req.on('error', reject)
    req.end()
  })
}

async function ensureValidGraphAccessToken(): Promise<GraphTokenStore> {
  const tok = loadGraphToken()
  if (!tok) throw new Error('No hay sesión activa de Outlook / Microsoft 365.')
  if (Date.now() < tok.expiresAt - 60_000) return tok
  if (!tok.refreshToken) throw new Error('Sesión de Microsoft expirada. Vuelve a conectar.')

  const tenant = tok.tenantId || 'common'
  const { status, json } = await httpsPostForm(
    `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,
    {
      grant_type: 'refresh_token',
      client_id: tok.clientId,
      refresh_token: tok.refreshToken,
      scope: 'offline_access User.Read Files.Read.All',
    },
  )
  if (status !== 200 || typeof json.access_token !== 'string') {
    throw new Error(String(json.error_description || json.error || 'Error renovando token de Microsoft'))
  }
  const updated: GraphTokenStore = {
    ...tok,
    accessToken: json.access_token,
    refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : tok.refreshToken,
    expiresAt: Date.now() + Number(json.expires_in || 3600) * 1000,
  }
  saveGraphToken(updated)
  return updated
}

async function startGraphDeviceFlow(clientId: string, tenantId: string): Promise<PendingDeviceCode> {
  const tenant = tenantId.trim() || 'common'
  const cid = clientId.trim()
  if (!cid) throw new Error('Introduce tu Client ID de aplicación pública de Microsoft Entra ID.')

  const { status, json } = await httpsPostForm(
    `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/devicecode`,
    {
      client_id: cid,
      scope: 'offline_access User.Read Files.Read.All',
    },
  )
  if (status !== 200 || typeof json.device_code !== 'string') {
    throw new Error(String(json.error_description || json.error || 'No se pudo iniciar el flujo Device Code de Microsoft.'))
  }
  pendingDeviceCode = {
    deviceCode: json.device_code,
    userCode: String(json.user_code || ''),
    verificationUri: String(json.verification_uri || 'https://microsoft.com/devicelogin'),
    message: String(json.message || ''),
    expiresAt: Date.now() + Number(json.expires_in || 900) * 1000,
    intervalSec: Number(json.interval || 5),
    clientId: cid,
    tenantId: tenant,
  }
  return pendingDeviceCode
}

async function pollGraphDeviceFlow(): Promise<{ status: 'pending' | 'connected'; accountEmail?: string; accountName?: string }> {
  if (!pendingDeviceCode) throw new Error('No hay ningún código de inicio de sesión pendiente.')
  if (Date.now() > pendingDeviceCode.expiresAt) {
    pendingDeviceCode = null
    throw new Error('El código expiró. Pulsa «Conectar cuenta Outlook / M365» de nuevo.')
  }
  const dc = pendingDeviceCode
  const { status, json } = await httpsPostForm(
    `https://login.microsoftonline.com/${encodeURIComponent(dc.tenantId)}/oauth2/v2.0/token`,
    {
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      client_id: dc.clientId,
      device_code: dc.deviceCode,
    },
  )
  if (status !== 200) {
    if (json.error === 'authorization_pending' || json.error === 'slow_down') {
      return { status: 'pending' }
    }
    pendingDeviceCode = null
    throw new Error(String(json.error_description || json.error || 'Error autenticando con Microsoft'))
  }
  const accessToken = String(json.access_token || '')
  let accountEmail = ''
  let accountName = ''
  try {
    const meRes = await httpsGetWithBearer('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName', accessToken)
    if (meRes.status === 200) {
      const me = JSON.parse(meRes.body.toString('utf8')) as Record<string, string>
      accountName = me.displayName || ''
      accountEmail = me.mail || me.userPrincipalName || ''
    }
  } catch {
    // non-fatal
  }

  saveGraphToken({
    accessToken,
    refreshToken: typeof json.refresh_token === 'string' ? json.refresh_token : undefined,
    expiresAt: Date.now() + Number(json.expires_in || 3600) * 1000,
    accountEmail,
    accountName,
    clientId: dc.clientId,
    tenantId: dc.tenantId,
  })
  pendingDeviceCode = null
  cachedGraphItems = null
  return { status: 'connected', accountEmail, accountName }
}

async function fetchGraphSharedWithMe(forceRefresh = false): Promise<GraphSharedItem[]> {
  if (!forceRefresh && cachedGraphItems && Date.now() - cachedGraphItems.fetchedAt < 60_000) {
    return cachedGraphItems.items
  }
  const tok = await ensureValidGraphAccessToken()
  const res = await httpsGetWithBearer(
    'https://graph.microsoft.com/v1.0/me/drive/sharedWithMe?$top=50',
    tok.accessToken,
  )
  if (res.status !== 200) {
    throw new Error(`Microsoft Graph devolvió HTTP ${res.status}`)
  }
  const parsed = JSON.parse(res.body.toString('utf8')) as { value?: Array<Record<string, unknown>> }
  const rawList = Array.isArray(parsed.value) ? parsed.value : []
  const items: GraphSharedItem[] = rawList.map((it) => {
    const remote = (it.remoteItem && typeof it.remoteItem === 'object' ? it.remoteItem : it) as Record<string, unknown>
    const parentRef = (remote.parentReference && typeof remote.parentReference === 'object'
      ? remote.parentReference
      : {}) as Record<string, unknown>
    const shared = (remote.shared && typeof remote.shared === 'object' ? remote.shared : {}) as Record<string, unknown>
    const owner = (shared.owner && typeof shared.owner === 'object' ? shared.owner : {}) as Record<string, unknown>
    const user = (owner.user && typeof owner.user === 'object' ? owner.user : {}) as Record<string, unknown>
    const fileObj = (remote.file && typeof remote.file === 'object' ? remote.file : {}) as Record<string, unknown>
    return {
      id: String(it.id || remote.id || ''),
      driveId: String(parentRef.driveId || ''),
      itemId: String(remote.id || it.id || ''),
      name: String(it.name || remote.name || 'Archivo compartido'),
      size: Number(it.size || remote.size || 0),
      webUrl: String(remote.webUrl || it.webUrl || ''),
      lastModified: String(it.lastModifiedDateTime || remote.lastModifiedDateTime || ''),
      ownerName: String(user.displayName || ''),
      ownerEmail: String(user.email || ''),
      isFolder: Boolean(remote.folder || it.folder),
      mimeType: String(fileObj.mimeType || ''),
    }
  })
  cachedGraphItems = { items, fetchedAt: Date.now() }
  return items
}

async function downloadGraphSharedFile(
  driveId: string,
  itemId: string,
  fileName: string,
  sessionKey: string,
): Promise<{ id: string; name: string; path: string; size: number; ext: string }> {
  const tok = await ensureValidGraphAccessToken()
  const url = driveId
    ? `https://graph.microsoft.com/v1.0/drives/${encodeURIComponent(driveId)}/items/${encodeURIComponent(itemId)}/content`
    : `https://graph.microsoft.com/v1.0/me/drive/items/${encodeURIComponent(itemId)}/content`
  const res = await httpsGetWithBearer(url, tok.accessToken)
  if (res.status !== 200) {
    throw new Error(`No se pudo descargar desde OneDrive/Outlook (HTTP ${res.status})`)
  }
  const safeName = sanitizeFilename(fileName || 'archivo-compartido')
  const safeKey = /^[a-zA-Z0-9_-]{4,64}$/.test(sessionKey) ? sessionKey : 'shared-graph'
  const dir = join(ATTACHMENTS_DIR, safeKey)
  mkdirSync(dir, { recursive: true })
  const uniqueId = `m365-${Date.now()}-${safeName}`
  const fullPath = join(dir, uniqueId)
  writeFileSync(fullPath, res.body)
  return {
    id: uniqueId,
    name: safeName,
    path: fullPath,
    size: res.body.length,
    ext: extname(safeName).toLowerCase(),
  }
}

// ===========================================================================
// Local UI API Routes: /agy/collab/* (127.0.0.1:8791 + X-Bridge-Token only)
// ===========================================================================

export async function handleCollabApi(
  req: IncomingMessage,
  res: ServerResponse,
  subPath: string,
  rawUrl: string,
): Promise<boolean> {
  if (subPath === '/collab/status' && req.method === 'GET') {
    const cfg = loadPeerConfig()
    const force = rawUrl.includes('refresh=1')
    if (force && cfg.enabled && cfg.peerUrl) {
      await pollRemotePeerState()
    }
    const graphTok = loadGraphToken()
    const localFiles: Array<{ id: string; filePath: string | null; fileName: string; host: string; ready: boolean; sharedReason: string | null }> = []
    if (activePool) {
      for (const [id, conn] of activePool.entries()) {
        localFiles.push({
          id,
          filePath: conn.filePath,
          fileName: docBasename(conn.filePath || id),
          host: conn.host || 'Word',
          ready: conn.ready,
          sharedReason: getShareReasonForDoc(id, conn.filePath, cfg),
        })
      }
    }
    sendJson(res, 200, {
      config: cfg,
      listenerRunning: Boolean(peerServer),
      localUrls: getLocalNetworkAddresses(cfg.peerPort),
      activeInvite:
        activeInvite && Date.now() < activeInvite.expiresAt
          ? {
              pairId: activeInvite.pairId,
              code2fa: activeInvite.code2fa,
              expiresAt: new Date(activeInvite.expiresAt).toISOString(),
              inviteCode: activeInvite.inviteCode,
              myUrl: activeInvite.myUrl,
            }
          : null,
      localFiles,
      peer: peerStatusCache,
      notifications: incomingNotifications.filter((n) => !n.dismissed).slice(0, 15),
      graph: {
        connected: Boolean(graphTok),
        accountEmail: graphTok?.accountEmail || '',
        accountName: graphTok?.accountName || '',
        pendingCode:
          pendingDeviceCode && Date.now() < pendingDeviceCode.expiresAt
            ? {
                userCode: pendingDeviceCode.userCode,
                verificationUri: pendingDeviceCode.verificationUri,
                message: pendingDeviceCode.message,
              }
            : null,
        cachedCount: cachedGraphItems ? cachedGraphItems.items.length : 0,
      },
    })
    return true
  }

  if (subPath === '/collab/config' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const prev = loadPeerConfig()
      const rawPeerUrl = typeof body.peerUrl === 'string' ? body.peerUrl.trim().slice(0, 200) : prev.peerUrl
      if (rawPeerUrl) validatePeerUrl(rawPeerUrl)
      const next: PeerConfig = {
        ...prev,
        enabled: typeof body.enabled === 'boolean' ? body.enabled : prev.enabled,
        displayName:
          typeof body.displayName === 'string' && body.displayName.trim()
            ? body.displayName.trim().slice(0, 40)
            : prev.displayName,
        pairingKey: typeof body.pairingKey === 'string' ? body.pairingKey.trim().slice(0, 128) : prev.pairingKey,
        peerUrl: rawPeerUrl,
        peerPort:
          typeof body.peerPort === 'number' && body.peerPort >= 1024 && body.peerPort <= 65535
            ? body.peerPort
            : prev.peerPort,
        sharedFolders: Array.isArray(body.sharedFolders)
          ? (body.sharedFolders as unknown[])
              .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              .map((s) => s.trim())
          : prev.sharedFolders,
        useGraphFilter: typeof body.useGraphFilter === 'boolean' ? body.useGraphFilter : prev.useGraphFilter,
        autoSyncAttachments:
          typeof body.autoSyncAttachments === 'boolean' ? body.autoSyncAttachments : prev.autoSyncAttachments,
        allowRemoteRead: typeof body.allowRemoteRead === 'boolean' ? body.allowRemoteRead : prev.allowRemoteRead,
        graphClientId: typeof body.graphClientId === 'string' ? body.graphClientId.trim() : prev.graphClientId,
        graphTenantId:
          typeof body.graphTenantId === 'string' && body.graphTenantId.trim()
            ? body.graphTenantId.trim()
            : prev.graphTenantId,
      }
      if (next.enabled && !next.pairingKey) {
        next.pairingKey = randomBytes(24).toString('hex')
      }
      const portChanged = prev.peerPort !== next.peerPort
      savePeerConfig(next)
      if (portChanged && peerServer) {
        try {
          peerServer.close()
        } catch {
          // ignore
        }
        peerServer = null
      }
      syncPeerListener()
      if (next.enabled && next.peerUrl) {
        await pollRemotePeerState()
      }
      sendJson(res, 200, { saved: true, config: next, listenerRunning: Boolean(peerServer), peer: peerStatusCache })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/generate-key' && req.method === 'POST') {
    const cfg = loadPeerConfig()
    cfg.pairingKey = randomBytes(24).toString('hex')
    savePeerConfig(cfg)
    syncPeerListener()
    sendJson(res, 200, { pairingKey: cfg.pairingKey })
    return true
  }

  if (subPath === '/collab/invite/create' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const cfg = loadPeerConfig()
      if (typeof body.displayName === 'string' && body.displayName.trim()) {
        cfg.displayName = body.displayName.trim().slice(0, 40)
      }
      if (!cfg.pairingKey) {
        cfg.pairingKey = randomBytes(24).toString('hex')
      }
      cfg.enabled = true
      savePeerConfig(cfg)
      syncPeerListener()

      const customUrl = typeof body.customUrl === 'string' && body.customUrl.trim() ? body.customUrl.trim() : ''
      if (customUrl) validatePeerUrl(customUrl)
      const myUrl = customUrl || getPreferredPeerUrl(cfg.peerPort)
      const pairId = randomBytes(8).toString('hex')
      const code2fa = generate6DigitCode()
      const inviteCode = encodeInviteToken({
        v: 1,
        pairId,
        name: cfg.displayName || 'Mi equipo',
        url: myUrl,
      })
      const expiresAt = Date.now() + 15 * 60 * 1000
      activeInvite = {
        pairId,
        code2fa,
        expiresAt,
        attempts: 0,
        maxAttempts: 5,
        inviteCode,
        myUrl,
        myName: cfg.displayName || 'Mi equipo',
      }

      const peerEmail = typeof body.peerEmail === 'string' ? body.peerEmail.trim() : ''
      const mailSubject = `Invitación Gemini for Msft P2P — ${cfg.displayName}`
      const mailBody =
        `Hola,\n\n` +
        `Te invito a vincular tu Gemini for Msft en modo colaborativo cifrado (solo lectura).\n\n` +
        `1. Abre Gemini for Msft en Word/Excel/Outlook -> icono de Colaboración (arriba a la derecha).\n` +
        `2. En "Tengo una invitación + 2FA", pega este código de invitación:\n\n` +
        `${inviteCode}\n\n` +
        `3. Introduce el código 2FA de 6 dígitos que te paso aparte (válido 15 min) y pulsa "Vincular en 1 clic".\n`
      const mailtoUrl = `mailto:${encodeURIComponent(peerEmail)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`

      sendJson(res, 200, {
        ok: true,
        pairId,
        code2fa,
        expiresAt: new Date(expiresAt).toISOString(),
        inviteCode,
        myUrl,
        mailtoUrl,
      })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/invite/accept' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const inviteRaw = typeof body.inviteCode === 'string' ? body.inviteCode : ''
      const code2fa = typeof body.code2fa === 'string' ? body.code2fa : ''
      const displayName = typeof body.displayName === 'string' && body.displayName.trim() ? body.displayName.trim().slice(0, 40) : ''

      const parsed = decodeInviteToken(inviteRaw)
      if (normalize2fa(code2fa).length !== 6) {
        sendJson(res, 400, { error: 'Introduce el código 2FA de 6 dígitos.' })
        return true
      }

      const cfg = loadPeerConfig()
      if (displayName) cfg.displayName = displayName
      const myUrl = getPreferredPeerUrl(cfg.peerPort)

      const targetBase = parsed.url.replace(/\/+$/, '')
      const resHs = await peerRequest(`${targetBase}/peer/handshake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pairId: parsed.pairId,
          code2fa,
          peerName: cfg.displayName || 'Mi equipo',
          peerUrl: myUrl,
        }),
        timeoutMs: 12_000,
      })
      const hsJson = JSON.parse(resHs.body.toString('utf8')) as {
        ok?: boolean
        pairingKey?: string
        peerName?: string
        error?: string
      }
      if (resHs.status !== 200 || !hsJson.ok || !hsJson.pairingKey) {
        sendJson(res, resHs.status || 400, { error: hsJson.error || `Error en handshake (HTTP ${resHs.status})` })
        return true
      }

      cfg.enabled = true
      cfg.pairingKey = hsJson.pairingKey
      cfg.peerUrl = parsed.url
      savePeerConfig(cfg)
      syncPeerListener()
      await pollRemotePeerState()

      sendJson(res, 200, {
        linked: true,
        peerName: hsJson.peerName || parsed.name,
        peerUrl: parsed.url,
        peer: peerStatusCache,
      })
    } catch (err: unknown) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/toggle-file' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const docId = typeof body.docId === 'string' ? body.docId.trim() : ''
      const share = Boolean(body.share)
      if (!docId) {
        sendJson(res, 400, { error: 'Missing docId' })
        return true
      }
      const cfg = loadPeerConfig()
      const set = new Set(cfg.manualSharedIds)
      if (share) set.add(docId)
      else set.delete(docId)
      cfg.manualSharedIds = [...set]
      savePeerConfig(cfg)
      sendJson(res, 200, { saved: true, docId, shared: share })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/sync-attachment' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const attId = typeof body.attId === 'string' ? body.attId : ''
      const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey : 'peer-shared'
      if (!attId) {
        sendJson(res, 400, { error: 'Missing attId' })
        return true
      }
      const synced = await syncPeerAttachmentToLocal(attId, sessionKey)
      sendJson(res, 200, { synced: true, attachment: synced })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/dismiss-notification' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const id = typeof body.id === 'string' ? body.id : ''
      for (const n of incomingNotifications) {
        if (!id || n.id === id) n.dismissed = true
      }
      sendJson(res, 200, { dismissed: true })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/read-peer-doc' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const docId = typeof body.docId === 'string' ? body.docId : ''
      const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey : 'peer-live'
      if (!docId) {
        sendJson(res, 400, { error: 'Missing docId' })
        return true
      }
      const snap = await fetchPeerOpenFileSnapshot(docId, sessionKey)
      sendJson(res, 200, { ok: true, attachment: snap })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/graph/start' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const cfg = loadPeerConfig()
      const clientId = typeof body.clientId === 'string' && body.clientId.trim() ? body.clientId.trim() : cfg.graphClientId
      const tenantId = typeof body.tenantId === 'string' && body.tenantId.trim() ? body.tenantId.trim() : cfg.graphTenantId
      cfg.graphClientId = clientId
      cfg.graphTenantId = tenantId
      savePeerConfig(cfg)
      const dc = await startGraphDeviceFlow(clientId, tenantId)
      sendJson(res, 200, {
        userCode: dc.userCode,
        verificationUri: dc.verificationUri,
        message: dc.message,
      })
    } catch (err: unknown) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/graph/poll' && req.method === 'POST') {
    try {
      const resPoll = await pollGraphDeviceFlow()
      sendJson(res, 200, resPoll)
    } catch (err: unknown) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/graph/disconnect' && req.method === 'POST') {
    try {
      if (existsSync(GRAPH_TOKEN_FILE)) unlinkSync(GRAPH_TOKEN_FILE)
      cachedGraphItems = null
      pendingDeviceCode = null
      sendJson(res, 200, { disconnected: true })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/graph/shared-with-me' && req.method === 'GET') {
    try {
      const force = rawUrl.includes('refresh=1')
      const items = await fetchGraphSharedWithMe(force)
      sendJson(res, 200, { items })
    } catch (err: unknown) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  if (subPath === '/collab/graph/download' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req)
      const driveId = typeof body.driveId === 'string' ? body.driveId : ''
      const itemId = typeof body.itemId === 'string' ? body.itemId : ''
      const name = typeof body.name === 'string' ? body.name : 'archivo-compartido'
      const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey : 'shared-graph'
      if (!itemId) {
        sendJson(res, 400, { error: 'Missing itemId' })
        return true
      }
      const att = await downloadGraphSharedFile(driveId, itemId, name, sessionKey)
      sendJson(res, 200, { ok: true, attachment: att })
    } catch (err: unknown) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    }
    return true
  }

  return false
}
