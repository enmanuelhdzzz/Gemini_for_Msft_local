/**
 * Local Antigravity CLI (`agy`) chat backend built into the Office Live MCP bridge.
 *
 * Serves same-origin endpoints gated by X-Bridge-Token (127.0.0.1 only):
 *   - GET  /agy/models  -> lists available models from `agy models`
 *   - POST /agy/chat    -> runs `agy -p ... --output-format stream-json` and streams SSE
 *   - POST /agy/stop    -> cancels the active `agy` turn
 *
 * Uses the user's existing Antigravity subscription (unified OS keyring) with zero API keys.
 */
import type { ChildProcess } from 'node:child_process'
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { homedir } from 'node:os'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import type { ConnectionPool } from './bridge.ts'
import { BUILTIN_SKILLS, type OfficeSkill } from './office-skills-catalog.ts'
import {
  getPeerOpenFilesSummary,
  getShareReasonForDoc,
  handleCollabApi,
  registerAndNotifySharedUpload,
} from './peer-collab.ts'

const MOUNT_PATH = '/agy'
const MAX_BODY_BYTES = 1024 * 1024
const MAX_UPLOAD_BODY_BYTES = 35 * 1024 * 1024
const MODEL_CACHE_TTL_MS = 120_000
const USAGE_CACHE_TTL_MS = 20_000
const WEEKLY_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000
const MAINTENANCE_FILE = join(homedir(), '.office-live-mcp', 'maintenance.json')
const ATTACHMENTS_DIR = join(homedir(), '.office-live-mcp', 'attachments')
const CHATS_FILE = join(homedir(), '.office-live-mcp', 'chats.json')
const SKILLS_FILE = join(homedir(), '.office-live-mcp', 'skills.json')
const INSTRUCTIONS_FILE = join(homedir(), '.office-live-mcp', 'instructions.json')
const MAX_SAVED_CHATS = 60

export interface AgyModel {
  id: string
  label: string
}

let cachedModels: { items: AgyModel[]; fetchedAt: number } | null = null
let cachedUsage: { data: unknown; fetchedAt: number } | null = null
let activeProc: ChildProcess | null = null

function findAgyBin(): string {
  if (process.env.AGY_BIN && existsSync(process.env.AGY_BIN)) {
    return process.env.AGY_BIN
  }
  const candidate =
    process.platform === 'win32'
      ? join(homedir(), 'AppData', 'Local', 'agy', 'bin', 'agy.exe')
      : join(homedir(), '.local', 'bin', 'agy')
  if (existsSync(candidate)) return candidate
  return 'agy'
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  if (res.headersSent || res.writableEnded || res.socket?.destroyed) return
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(payload))
}

function sendSse(res: ServerResponse, event: string, data: unknown): void {
  if (res.writableEnded || res.socket?.destroyed) return
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

function readJsonBody(req: IncomingMessage, maxBytes = MAX_BODY_BYTES): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let bytes = 0
    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length
      if (bytes > maxBytes) {
        reject(new Error('Archivo demasiado grande (máx. ~25 MB)'))
        return
      }
      chunks.push(chunk)
    })
    req.once('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim()
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {})
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.once('error', reject)
  })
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

async function handleUpload(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  let body: Record<string, unknown>
  try {
    body = await readJsonBody(req, MAX_UPLOAD_BODY_BYTES)
  } catch (err: unknown) {
    sendJson(res, 413, { error: err instanceof Error ? err.message : 'Upload error' })
    return
  }

  const rawName = typeof body.filename === 'string' ? body.filename : ''
  const rawBase64 = typeof body.contentBase64 === 'string' ? body.contentBase64 : ''
  const sessionKey =
    typeof body.sessionKey === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(body.sessionKey) ? body.sessionKey : 'default'
  const documentKey = typeof body.documentKey === 'string' ? body.documentKey.trim() : ''

  if (!rawName || !rawBase64) {
    sendJson(res, 400, { error: 'Faltan filename o contentBase64' })
    return
  }

  try {
    const cleanB64 = rawBase64.includes(',') ? rawBase64.slice(rawBase64.indexOf(',') + 1) : rawBase64
    const buf = Buffer.from(cleanB64, 'base64')
    const safeName = sanitizeFilename(rawName)
    const dir = join(ATTACHMENTS_DIR, sessionKey)
    mkdirSync(dir, { recursive: true })
    const uniqueName = `${Date.now()}-${safeName}`
    const fullPath = join(dir, uniqueName)
    writeFileSync(fullPath, buf)
    const ext = extname(safeName).toLowerCase()
    const sharedWithPeer = await registerAndNotifySharedUpload({
      id: uniqueName,
      name: safeName,
      path: fullPath,
      size: buf.length,
      ext,
      documentKey,
    })
    sendJson(res, 200, {
      id: uniqueName,
      name: safeName,
      path: fullPath,
      size: buf.length,
      ext,
      sharedWithPeer,
    })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

interface SavedAttachment {
  id?: string
  name: string
  path: string
  size?: number
  ext?: string
}

interface SavedMessage {
  role: 'user' | 'assistant'
  text: string
  model?: string
  skills?: string[]
  tools?: string[]
  attachments?: Array<{ name: string; ext?: string }>
  quotes?: Array<{ kind?: string; kindLabel?: string; preview?: string }>
  isReport?: boolean
  error?: boolean
  timestamp?: string
}

interface SavedChat {
  id: string
  agyConversationId: string | null
  title: string
  model: string
  host: string
  documentKey?: string
  createdAt: string
  updatedAt: string
  attachments: SavedAttachment[]
  messages: SavedMessage[]
}

function loadAllChats(): SavedChat[] {
  try {
    if (!existsSync(CHATS_FILE)) return []
    const parsed = JSON.parse(readFileSync(CHATS_FILE, 'utf8')) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((c): c is SavedChat => Boolean(c && typeof c === 'object' && typeof (c as SavedChat).id === 'string'))
  } catch {
    return []
  }
}

function saveAllChats(chats: SavedChat[]): void {
  const sorted = chats
    .slice()
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
    .slice(0, MAX_SAVED_CHATS)
  mkdirSync(dirname(CHATS_FILE), { recursive: true })
  writeFileSync(CHATS_FILE, JSON.stringify(sorted, null, 2) + '\n', 'utf8')
}

function extractDocumentName(docKey: string | undefined): string {
  if (!docKey) return ''
  if (/^untitled-/i.test(docKey)) return ''
  const parts = docKey.split(/[\\/]/)
  return parts[parts.length - 1] || docKey
}

function handleListChats(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const chats = loadAllChats().map((c) => {
    const validAtts = (c.attachments || []).filter((a) => a.path && isInsideAttachmentsDir(a.path) && existsSync(a.path))
    return {
      id: c.id,
      agyConversationId: c.agyConversationId || null,
      title: c.title || 'Conversación sin título',
      model: c.model || '',
      host: c.host || 'Office',
      documentKey: c.documentKey || '',
      documentName: extractDocumentName(c.documentKey),
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      messageCount: Array.isArray(c.messages) ? c.messages.length : 0,
      attachmentCount: validAtts.length,
    }
  })
  sendJson(res, 200, { chats })
}

function handleGetChat(req: IncomingMessage, res: ServerResponse, chatId: string): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const chat = loadAllChats().find((c) => c.id === chatId)
  if (!chat) {
    sendJson(res, 404, { error: 'Conversación no encontrada' })
    return
  }
  const validAtts = (chat.attachments || []).filter((a) => a.path && isInsideAttachmentsDir(a.path) && existsSync(a.path))
  sendJson(res, 200, { chat: { ...chat, attachments: validAtts } })
}

async function handleSaveChat(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const body = await readJsonBody(req, 4 * 1024 * 1024)
    const id = typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(body.id) ? body.id : ''
    if (!id) {
      sendJson(res, 400, { error: 'ID de conversación inválido' })
      return
    }
    const now = new Date().toISOString()
    const chats = loadAllChats()
    const idx = chats.findIndex((c) => c.id === id)
    const existing = idx >= 0 ? chats[idx] : null

    const rawAtts = Array.isArray(body.attachments) ? (body.attachments as SavedAttachment[]) : []
    const safeAtts = rawAtts.filter((a) => a && typeof a.path === 'string' && isInsideAttachmentsDir(a.path) && existsSync(a.path))
    const rawMsgs = Array.isArray(body.messages) ? (body.messages as SavedMessage[]) : []

    const title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 80)
        : existing?.title || 'Nueva conversación'

    const record: SavedChat = {
      id,
      agyConversationId:
        typeof body.agyConversationId === 'string' && body.agyConversationId.trim()
          ? body.agyConversationId.trim()
          : existing?.agyConversationId || null,
      title,
      model: typeof body.model === 'string' ? body.model : existing?.model || '',
      host: typeof body.host === 'string' && body.host ? body.host : existing?.host || 'Office',
      documentKey:
        typeof body.documentKey === 'string' && body.documentKey.trim()
          ? body.documentKey.trim()
          : existing?.documentKey || '',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      attachments: safeAtts,
      messages: rawMsgs.slice(-120),
    }

    if (idx >= 0) chats[idx] = record
    else chats.unshift(record)
    saveAllChats(chats)
    sendJson(res, 200, { saved: true, id: record.id, updatedAt: record.updatedAt })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

function handleDeleteChat(req: IncomingMessage, res: ServerResponse, chatId: string): void {
  if (req.method !== 'DELETE' && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const chats = loadAllChats()
  const next = chats.filter((c) => c.id !== chatId)
  saveAllChats(next)
  sendJson(res, 200, { deleted: next.length !== chats.length })
}

async function handleRenameChat(req: IncomingMessage, res: ServerResponse, chatId: string): Promise<void> {
  if (req.method !== 'POST' && req.method !== 'PATCH') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const body = await readJsonBody(req)
    const rawTitle = typeof body.title === 'string' ? body.title.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
    if (!rawTitle) {
      sendJson(res, 400, { error: 'El título no puede estar vacío' })
      return
    }
    const chats = loadAllChats()
    const idx = chats.findIndex((c) => c.id === chatId)
    if (idx < 0) {
      sendJson(res, 404, { error: 'Conversación no encontrada' })
      return
    }
    chats[idx].title = rawTitle
    saveAllChats(chats)
    sendJson(res, 200, { renamed: true, id: chatId, title: rawTitle })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

function loadInstructionsMap(): Record<string, string> {
  try {
    if (!existsSync(INSTRUCTIONS_FILE)) return {}
    const parsed = JSON.parse(readFileSync(INSTRUCTIONS_FILE, 'utf8')) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>
    }
  } catch {
    // ignore corrupt file
  }
  return {}
}

function handleGetInstructions(req: IncomingMessage, res: ServerResponse, rawUrl: string): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const hostParam = new URL(rawUrl, 'http://localhost').searchParams.get('host') || 'Word'
  const map = loadInstructionsMap()
  sendJson(res, 200, { host: hostParam, instructions: map[hostParam] || '', all: map })
}

async function handleSaveInstructions(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const body = await readJsonBody(req)
    const host = typeof body.host === 'string' && body.host.trim() ? body.host.trim() : 'Word'
    const text = typeof body.instructions === 'string' ? body.instructions.trim().slice(0, 3000) : ''
    const map = loadInstructionsMap()
    if (text) map[host] = text
    else delete map[host]
    mkdirSync(dirname(INSTRUCTIONS_FILE), { recursive: true })
    writeFileSync(INSTRUCTIONS_FILE, JSON.stringify(map, null, 2) + '\n', 'utf8')
    sendJson(res, 200, { saved: true, host, instructions: map[host] || '' })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

function loadCustomSkills(): OfficeSkill[] {
  try {
    if (!existsSync(SKILLS_FILE)) return []
    const parsed = JSON.parse(readFileSync(SKILLS_FILE, 'utf8')) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (s): s is OfficeSkill =>
        Boolean(s && typeof s === 'object' && typeof (s as OfficeSkill).id === 'string' && typeof (s as OfficeSkill).command === 'string'),
    )
  } catch {
    return []
  }
}

function saveCustomSkills(skills: OfficeSkill[]): void {
  mkdirSync(dirname(SKILLS_FILE), { recursive: true })
  writeFileSync(SKILLS_FILE, JSON.stringify(skills, null, 2) + '\n', 'utf8')
}

function handleListSkills(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  sendJson(res, 200, { skills: [...BUILTIN_SKILLS, ...loadCustomSkills()] })
}

async function handleSaveSkill(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const body = await readJsonBody(req)
    const rawCmd = typeof body.command === 'string' ? body.command.trim() : ''
    const cleanCmd = '/' + rawCmd.replace(/^\/+/, '').toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 32)
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
    if (cleanCmd.length < 2 || !prompt) {
      sendJson(res, 400, { error: 'Indica un comando válido (ej. /mi-skill) y un prompt.' })
      return
    }
    const id =
      typeof body.id === 'string' && body.id.startsWith('custom-')
        ? body.id
        : `custom-${Date.now().toString(36)}`
    const skill: OfficeSkill = {
      id,
      command: cleanCmd,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 50) : cleanCmd,
      category:
        typeof body.category === 'string' && body.category.trim() ? body.category.trim().slice(0, 32) : 'Personalizadas',
      description: typeof body.description === 'string' ? body.description.trim().slice(0, 120) : '',
      prompt: prompt.slice(0, 4000),
      builtin: false,
    }
    const existing = loadCustomSkills()
    const idx = existing.findIndex((s) => s.id === id || s.command === cleanCmd)
    if (idx >= 0) existing[idx] = skill
    else existing.push(skill)
    saveCustomSkills(existing)
    sendJson(res, 200, { saved: true, skill, skills: [...BUILTIN_SKILLS, ...existing] })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

function resolveMultiSkills(message: string): OfficeSkill[] {
  if (!message || !message.includes('/')) return []
  const all = [...BUILTIN_SKILLS, ...loadCustomSkills()]
  const byCmd = new Map<string, OfficeSkill>()
  for (const s of all) {
    byCmd.set(s.command.toLowerCase(), s)
  }
  const found: OfficeSkill[] = []
  const seen = new Set<string>()
  const re = /(?:^|[\s([{"'])(\/[a-z0-9][a-z0-9_-]{1,39})(?=$|[\s.,;:!?)\]}"'])/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(message)) !== null) {
    const cmd = m[1].toLowerCase()
    if (seen.has(cmd)) continue
    const skill = byCmd.get(cmd)
    if (skill) {
      seen.add(cmd)
      found.push(skill)
    }
  }
  return found
}

function handleDeleteSkill(req: IncomingMessage, res: ServerResponse, skillId: string): void {
  if (req.method !== 'DELETE') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const existing = loadCustomSkills()
  const next = existing.filter((s) => s.id !== skillId)
  saveCustomSkills(next)
  sendJson(res, 200, { deleted: next.length !== existing.length, skills: [...BUILTIN_SKILLS, ...next] })
}

function handleOpenFiles(req: IncomingMessage, res: ServerResponse, pool?: ConnectionPool): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const files: Array<{ id: string; filePath: string | null; host: string; ready: boolean; sharedReason: string | null }> = []
  if (pool) {
    for (const [id, conn] of pool.entries()) {
      files.push({
        id,
        filePath: conn.filePath,
        host: conn.host || 'Office',
        ready: conn.ready,
        sharedReason: getShareReasonForDoc(id, conn.filePath),
      })
    }
  }
  sendJson(res, 200, { files, peerFiles: getPeerOpenFilesSummary() })
}

async function handleDetach(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  try {
    const body = await readJsonBody(req)
    const target = typeof body.path === 'string' ? body.path : ''
    if (target && isInsideAttachmentsDir(target) && existsSync(target)) {
      unlinkSync(target)
    }
    sendJson(res, 200, { detached: true })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

function parseModelsOutput(stdout: string): AgyModel[] {
  const models: AgyModel[] = []
  const seen = new Set<string>()
  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('Fetching')) continue
    const tabIdx = line.indexOf('\t')
    let id = ''
    let label = ''
    if (tabIdx !== -1) {
      id = line.slice(0, tabIdx).trim()
      label = line.slice(tabIdx + 1).trim()
    } else {
      const m = line.match(/^([a-z0-9][a-z0-9._-]+)\s{2,}(.+)$/i)
      if (!m) continue
      id = m[1].trim()
      label = m[2].trim()
    }
    if (!id || seen.has(id)) continue
    seen.add(id)
    models.push({ id, label: label || id })
  }
  return models
}

function fetchModels(forceRefresh: boolean): Promise<AgyModel[]> {
  if (!forceRefresh && cachedModels && Date.now() - cachedModels.fetchedAt < MODEL_CACHE_TTL_MS) {
    return Promise.resolve(cachedModels.items)
  }
  return new Promise((resolve, reject) => {
    execFile(
      findAgyBin(),
      ['models'],
      { windowsHide: true, timeout: 15_000, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err && !stdout.trim()) {
          reject(new Error(stderr?.trim() || err.message))
          return
        }
        const items = parseModelsOutput(stdout)
        if (items.length > 0) {
          cachedModels = { items, fetchedAt: Date.now() }
        }
        resolve(items)
      },
    )
  })
}

function stopActiveProc(): boolean {
  if (!activeProc) return false
  const proc = activeProc
  activeProc = null
  try {
    proc.kill()
  } catch {
    // already exited
  }
  return true
}

function findAntigravityApp(): string | null {
  if (process.env.ANTIGRAVITY_APP_BIN && existsSync(process.env.ANTIGRAVITY_APP_BIN)) {
    return process.env.ANTIGRAVITY_APP_BIN
  }
  if (process.platform === 'win32') {
    const local = join(homedir(), 'AppData', 'Local', 'Programs', 'antigravity', 'Antigravity.exe')
    if (existsSync(local)) return local
  }
  return null
}

function fetchUsage(forceRefresh: boolean): Promise<unknown> {
  if (!forceRefresh && cachedUsage && Date.now() - cachedUsage.fetchedAt < USAGE_CACHE_TTL_MS) {
    return Promise.resolve(cachedUsage.data)
  }
  return new Promise((resolve, reject) => {
    execFile(
      findAgyBin(),
      ['usage', '--json'],
      { windowsHide: true, timeout: 15_000, maxBuffer: 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err && !stdout.trim()) {
          reject(new Error(stderr?.trim() || err.message))
          return
        }
        try {
          const parsed = JSON.parse(stdout.trim()) as {
            command?: { data?: unknown }
            response?: string
            status?: string
          }
          const payload = {
            status: parsed.status || 'SUCCESS',
            data: parsed.command?.data || null,
            summaryText: parsed.response || '',
            fetchedAt: new Date().toISOString(),
          }
          cachedUsage = { data: payload, fetchedAt: Date.now() }
          resolve(payload)
        } catch (parseErr: unknown) {
          reject(new Error(`No se pudo leer agy usage: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`))
        }
      },
    )
  })
}

function handleUsage(req: IncomingMessage, res: ServerResponse, rawUrl: string): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const force = rawUrl.includes('refresh=1')
  fetchUsage(force)
    .then((payload) => sendJson(res, 200, payload))
    .catch((err: unknown) => {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    })
}

function buildUpdatePrompt(lastUpdatedIso: string): string {
  return (
    'Ejecuta una actualización general y auto-optimización semanal del entorno local "Gemini for Msft" ' +
    `(office-live-mcp + Antigravity CLI) en C:\\Tools\\office-live-mcp (última actualización registrada: ${lastUpdatedIso}), ` +
    'manteniendo estrictamente 0 APIs externas y ejecución 100 % en 127.0.0.1:\n\n' +
    '1. Actualizar Antigravity CLI (`agy update`) y comprobar con `agy models` todos los modelos, nombres, familias y niveles de esfuerzo disponibles en mi suscripción; actualizar `addin/agy-ui.js` si aparecieron nuevos modelos o formatos para que ninguno quede desactualizado.\n' +
    '2. Comprobar actualizaciones en el repositorio `office-live-mcp` (`git fetch`) e integrar mejoras compatibles de herramientas MCP de Word, Excel y PowerPoint (formato, tipografía, interlineado, estilos, tablas, imágenes, fórmulas y nuevas capacidades), preservando mis personalizaciones (`Gemini for Msft`, `server/agy-chat.ts`, logo 4 colores, selector interactivo y mantenimiento semanal).\n' +
    '3. Limpiar cachés y recursos antiguos para evitar acumulación: recortar `%USERPROFILE%\\.office-live-mcp\\daemon.log` si supera 2 MB, purgar adjuntos temporales con más de 14 días en `%USERPROFILE%\\.office-live-mcp\\attachments`, limpiar cachés antiguas de manifiestos WEF si Office está cerrado y verificar que no haya procesos `node`/`agy` huérfanos.\n' +
    '4. Auditar seguridad y salud: puertos estrictos `127.0.0.1:8791` y `127.0.0.1:8792`, vigencia del certificado TLS (`certs\\localhost.pem`), `mcp_config.json` y permisos MCP en `~/.gemini/antigravity-cli/settings.json`.\n' +
    '5. Recompilar con `esbuild`, sincronizar `%LOCALAPPDATA%\\office-live-mcp\\`, reiniciar el puente HTTPS limpio, verificar `/agy/models`, `/agy/usage` y `/agy/maintenance`, y actualizar `lastUpdatedAt` en `%USERPROFILE%\\.office-live-mcp\\maintenance.json` con la fecha actual.\n' +
    '6. Entrégame un resumen conciso de novedades, modelos actualizados y caché/recursos liberados.'
  )
}

function readOrInitMaintenance(): { lastUpdatedAt: string; version: string } {
  try {
    if (existsSync(MAINTENANCE_FILE)) {
      const parsed = JSON.parse(readFileSync(MAINTENANCE_FILE, 'utf8')) as {
        lastUpdatedAt?: string
        version?: string
      }
      if (parsed.lastUpdatedAt && !Number.isNaN(new Date(parsed.lastUpdatedAt).getTime())) {
        return {
          lastUpdatedAt: parsed.lastUpdatedAt,
          version: parsed.version || '1.3.0-gemini-for-msft',
        }
      }
    }
  } catch {
    // recreate cleanly below
  }
  const initial = {
    lastUpdatedAt: new Date().toISOString(),
    version: '1.3.0-gemini-for-msft',
  }
  try {
    mkdirSync(dirname(MAINTENANCE_FILE), { recursive: true })
    writeFileSync(MAINTENANCE_FILE, JSON.stringify(initial, null, 2) + '\n', 'utf8')
  } catch {
    // best-effort write
  }
  return initial
}

function computeMaintenanceStatus() {
  const rec = readOrInitMaintenance()
  const lastMs = new Date(rec.lastUpdatedAt).getTime()
  const nowMs = Date.now()
  const elapsedMs = Math.max(0, nowMs - lastMs)
  const totalHours = Math.floor(elapsedMs / 3_600_000)
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24
  const minutes = Math.floor((elapsedMs % 3_600_000) / 60_000)
  const stale = elapsedMs >= WEEKLY_INTERVAL_MS
  const remainingMs = Math.max(0, WEEKLY_INTERVAL_MS - elapsedMs)
  return {
    lastUpdatedAt: rec.lastUpdatedAt,
    version: rec.version,
    elapsedMs,
    days,
    hours,
    minutes,
    stale,
    remainingMs,
    nextRecommendedAt: new Date(lastMs + WEEKLY_INTERVAL_MS).toISOString(),
    updatePrompt: buildUpdatePrompt(rec.lastUpdatedAt),
  }
}

function copyTextToWindowsClipboard(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') {
      resolve(false)
      return
    }
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-Command', '[Console]::InputEncoding = [System.Text.Encoding]::UTF8; $t = [Console]::In.ReadToEnd(); Set-Clipboard -Value $t'],
      { stdio: ['pipe', 'ignore', 'ignore'], windowsHide: true },
    )
    child.on('error', () => resolve(false))
    child.on('close', (code) => resolve(code === 0))
    child.stdin.end(text, 'utf8')
  })
}

function handleMaintenance(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  sendJson(res, 200, computeMaintenanceStatus())
}

function handleMarkUpdated(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const updated = {
    lastUpdatedAt: new Date().toISOString(),
    version: '1.3.0-gemini-for-msft',
  }
  try {
    mkdirSync(dirname(MAINTENANCE_FILE), { recursive: true })
    writeFileSync(MAINTENANCE_FILE, JSON.stringify(updated, null, 2) + '\n', 'utf8')
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    return
  }
  sendJson(res, 200, computeMaintenanceStatus())
}

async function handleLaunchUpdate(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const status = computeMaintenanceStatus()
  const copied = await copyTextToWindowsClipboard(status.updatePrompt)
  const appBin = findAntigravityApp()
  let opened = false
  if (appBin) {
    try {
      const child = spawn(appBin, [], {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      })
      child.unref()
      opened = true
    } catch {
      opened = false
    }
  }
  sendJson(res, 200, {
    opened,
    copiedToClipboard: copied,
    prompt: status.updatePrompt,
  })
}

function handleOpenApp(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const appBin = findAntigravityApp()
  if (!appBin) {
    sendJson(res, 404, { error: 'No se encontró Antigravity.exe en este equipo.' })
    return
  }
  try {
    const child = spawn(appBin, [], {
      detached: true,
      stdio: 'ignore',
      windowsHide: false,
    })
    child.unref()
    sendJson(res, 200, { opened: true })
  } catch (err: unknown) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

function handleModels(req: IncomingMessage, res: ServerResponse, rawUrl: string): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const force = rawUrl.includes('refresh=1')
  fetchModels(force)
    .then((models) => {
      const preferred =
        models.find((m) => m.id === 'gemini-4-neon-low')?.id ||
        models.find((m) => m.id === 'gemini-4-neon-medium')?.id ||
        models.find((m) => m.id.startsWith('gemini-4-neon'))?.id ||
        models[0]?.id ||
        ''
      sendJson(res, 200, { models, defaultModel: preferred })
    })
    .catch((err: unknown) => {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) })
    })
}

function handleStop(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }
  const stopped = stopActiveProc()
  sendJson(res, 200, { stopped })
}

async function handleChat(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  let body: Record<string, unknown>
  try {
    body = await readJsonBody(req)
  } catch (err: unknown) {
    sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' })
    return
  }

  const message = typeof body.message === 'string' ? body.message.trim() : ''
  if (!message) {
    sendJson(res, 400, { error: 'Message is required' })
    return
  }

  const model = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : undefined
  const conversationId =
    typeof body.conversationId === 'string' && body.conversationId.trim() ? body.conversationId.trim() : undefined
  const host = typeof body.host === 'string' && body.host.trim() ? body.host.trim() : 'Office'
  const documentUrl = typeof body.documentUrl === 'string' && body.documentUrl.trim() ? body.documentUrl.trim() : ''
  const activeDocumentId =
    typeof body.activeDocumentId === 'string' && body.activeDocumentId.trim() ? body.activeDocumentId.trim() : ''
  const crossFileEnabled = body.crossFileEnabled !== false
  const editPolicy = body.editPolicy === 'auto' ? 'auto' : 'ask'
  const trackChangesPref =
    body.trackChangesPref === 'on' || body.trackChangesPref === 'off' ? body.trackChangesPref : 'ask'
  const rawAttachments = Array.isArray(body.attachments) ? body.attachments : []
  const attachments: Array<{ name: string; path: string; size?: number }> = []
  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const p = typeof rec.path === 'string' ? rec.path : ''
    const n = typeof rec.name === 'string' ? rec.name : basename(p)
    if (p && isInsideAttachmentsDir(p) && existsSync(p)) {
      attachments.push({ name: n, path: p, size: typeof rec.size === 'number' ? rec.size : undefined })
    }
  }

  const rawQuotes = Array.isArray(body.quotes) ? body.quotes : []
  const liveSelection =
    body.selection && typeof body.selection === 'object' && !(body.selection as Record<string, unknown>).empty
      ? (body.selection as Record<string, unknown>)
      : null

  const formatQuoteBlock = (q: Record<string, unknown>, label: string): string => {
    const parts: string[] = [`- ${label} (${String(q.kindLabel || q.kind || 'Selección')}):`]
    if (Array.isArray(q.paragraphIndices) && q.paragraphIndices.length > 0) {
      const displayIdx = (q.paragraphIndices as number[]).map((i) => `#${i + 1} (index=${i})`).join(', ')
      parts.push(`  Párrafo(s): ${displayIdx}`)
    }
    if (q.style) parts.push(`  Estilo: ${String(q.style)}`)
    if (q.font && typeof q.font === 'object') {
      const f = q.font as Record<string, unknown>
      const bits = [f.name, f.size ? `${f.size}pt` : null, f.bold ? 'negrita' : null, f.italic ? 'cursiva' : null, f.color].filter(Boolean)
      if (bits.length) parts.push(`  Fuente actual: ${bits.join(', ')}`)
    }
    if (q.kind === 'image') {
      const sz = q.imageSize && typeof q.imageSize === 'object' ? (q.imageSize as Record<string, unknown>) : null
      parts.push(`  Imagen seleccionada: ${q.imageCount || 1} imagen(es)${sz ? ` (${sz.width}x${sz.height} pt)` : ''}${q.altText ? `, alt="${String(q.altText)}"` : ''}`)
    }
    if (q.kind === 'excelRange') {
      parts.push(`  Rango Excel: ${String(q.address || '')} en hoja "${String(q.sheetName || '')}" (${String(q.rowCount || '?')}x${String(q.columnCount || '?')})`)
      if (q.formulas) parts.push(`  Fórmulas/valores:\n${JSON.stringify(q.formulas).slice(0, 1200)}`)
    } else if (typeof q.text === 'string' && q.text.length > 0) {
      parts.push(`  Texto exacto seleccionado: """${q.text.slice(0, 1600)}"""`)
    }
    if (typeof q.paragraphText === 'string' && q.paragraphText.trim() && q.paragraphText.trim() !== String(q.text || '').trim()) {
      parts.push(`  Párrafo contenedor completo: """${q.paragraphText.slice(0, 500)}"""`)
    }
    return parts.join('\n')
  }

  // Ensure only one turn runs at a time per bridge instance.
  stopActiveProc()

  const scopeRule = crossFileEnabled
    ? `2. Alcance multiarchivo (ON): documento activo=\`${activeDocumentId || host}\` (${host}). Puedes LEER otros Word/Excel abiertos (\`list_documents\`/\`list_workbooks\`), pero SOLO edita \`${activeDocumentId || host}\` (si el usuario pide mover algo a otro archivo, avisa primero; el puente pedirá confirmación).\n`
    : `2. Alcance único: lee y edita SOLO \`${activeDocumentId || host}\` (${host}).\n`

  const hostInstructions = loadInstructionsMap()[host] || ''
  const userPrefsRule = hostInstructions
    ? `3. Instrucciones persistentes del usuario para ${host} (OBLIGATORIAS):\n${hostInstructions}\n`
    : ''

  const hostControlRule =
    host === 'Excel'
      ? '1. Control integral de Excel y rigor en fórmulas: usa `office-live-mcp` (`inspect_workbook`, `read_range`, `write_range`, `format_range`, `add_chart`, `add_conditional_format`, `set_data_validation`, `sort_range`, `autofit_range`, `calculate_workbook`, `execute_exceljs`). Usa SIEMPRE fórmulas dinámicas reales (nunca pegues totales calculados como texto), preserva dependencias de fórmulas al cambiar supuestos, aplica formato financiero limpio (entradas azul `#0000FF`, fórmulas negro `#000000`, enlaces entre hojas verde `#008000`) cuando crees/formatees modelos y verifica que no queden errores `#REF!`/`#DIV/0!`/`#VALUE!`/`#NAME?`.\n'
      : '1. Control integral y preservación de plantilla: usa `office-live-mcp` (`format_paragraph`, `insert_table`, `insert_image`, `read_comments`, `read_tracked_changes`, `execute_wordjs`/`execute_exceljs`) respetando estilos de encabezado, tipografía, numeración y anchos de tabla existentes salvo que se pida cambiarlos.\n'

  const citeRule =
    host === 'Excel'
      ? "5. Citas clicables a celdas: cuando menciones una celda o rango, escribe exactamente `Hoja!C42` o `'Nombre Hoja'!A1:D10` (usando el nombre real de la pestaña) para que la interfaz lo convierta en enlace clicable que salta directo a esa celda.\n"
      : '5. Citas navegables: cuando menciones una ubicación del documento, escribe exactamente `Párrafo #N` (1-based) en Word o `Hoja!A1:D5` en Excel para que la interfaz lo convierta en enlace clicable que navega al punto exacto.\n'

  const systemContext =
    `[Gemini for Msft · ${host}${documentUrl ? ` (${documentUrl})` : ''}]\n` +
    hostControlRule +
    scopeRule +
    userPrefsRule +
    `4. Permisos (${editPolicy})${host === 'Word' ? ` y Track Changes (${trackChangesPref})` : ''}: agrupa ediciones relacionadas de forma limpia para minimizar avisos.\n` +
    citeRule +
    '6. Selección `@Quote`: si aparece `[Selección activa / Citas del documento]` y el usuario dice "esto/esta celda/este rango/este párrafo/esta imagen", edita SOLO esa selección con `context.document.getSelection()` (Word) o el rango exacto (Excel).\n' +
    '7. Adjuntos y fuentes (`.md` de NotebookLM, PDFs, CSV/XLSX, imágenes): léelos con `read_file`; respeta sus reglas de formato, señala referencias externas (PDFs/Zotero) e inserta imágenes adjuntas con `insert_image` si se pide.\n' +
    '8. Cierre proactivo (salvo respuestas mínimas literales o al entregar ya el informe): cierra tras una línea en blanco con: "¿Necesitas profundizar en algo más o quieres que genere un informe del proyecto y tus necesidades para Antigravity/Gemini para mejorar el complemento?"\n\n'

  const includeAttachments = body.includeAttachments !== false
  let attachmentsBlock = ''
  if (attachments.length > 0 && (includeAttachments || !conversationId)) {
    const lines = attachments.map((a) => `- ${a.name} -> ${a.path}`)
    attachmentsBlock =
      `[Archivos adjuntos activos (usa read_file o insert_image)]:\n${lines.join('\n')}\n\n`
  }

  let selectionBlock = ''
  const quoteLines: string[] = []
  rawQuotes.forEach((q, idx) => {
    if (q && typeof q === 'object') {
      quoteLines.push(formatQuoteBlock(q as Record<string, unknown>, `@Quote ${idx + 1} (fijada)`))
    }
  })
  if (liveSelection) {
    quoteLines.push(formatQuoteBlock(liveSelection, '@Selección activa en vivo'))
  }
  if (quoteLines.length > 0) {
    selectionBlock = `[Selección activa / Citas del documento (@Quote)]:\n${quoteLines.join('\n')}\n\n`
  }

  const matchedSkills = resolveMultiSkills(message)
  let skillsBlock = ''
  if (matchedSkills.length > 0) {
    const listLines = matchedSkills.map((s) => `- ${s.command} (${s.title}): ${s.prompt}`)
    const multiNote =
      matchedSkills.length > 1
        ? '\nEjecuta TODAS las skills listadas arriba en este mismo turno respetando el alcance exacto que especifica el usuario para cada una en su mensaje (por ejemplo, si una aplica a todo el documento y otra a un párrafo o selección concreta).'
        : ''
    skillsBlock =
      `[SKILLS ACTIVAS EN ESTE TURNO (${matchedSkills.length}): ${matchedSkills.map((s) => s.command).join(', ')}]\n` +
      `${listLines.join('\n')}${multiNote}\n\n`
  }

  const prompt = (conversationId ? '' : systemContext) + attachmentsBlock + selectionBlock + skillsBlock + message

  const args = ['-p', prompt, '--output-format', 'stream-json']
  if (attachments.length > 0) {
    mkdirSync(ATTACHMENTS_DIR, { recursive: true })
    args.push('--add-dir', ATTACHMENTS_DIR)
  }
  if (model) args.push('--model', model)
  if (conversationId) args.push('--conversation', conversationId)

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })

  const child = spawn(findAgyBin(), args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    env: process.env,
  })
  activeProc = child

  let stdoutBuf = ''
  let stderrText = ''
  let sentDone = false
  let latestConvId = conversationId || ''

  const finish = (payload: {
    conversationId: string
    status: string
    response: string
    durationSeconds?: number
    usage?: Record<string, unknown>
    error?: string
  }) => {
    if (sentDone) return
    sentDone = true
    if (activeProc === child) activeProc = null
    sendSse(res, 'done', payload)
    if (!res.writableEnded && !res.socket?.destroyed) res.end()
  }

  const processLine = (rawLine: string) => {
    const line = rawLine.trim()
    if (!line) return
    let ev: Record<string, unknown>
    try {
      ev = JSON.parse(line) as Record<string, unknown>
    } catch {
      return
    }

    const type = ev.event
    if (type === 'init') {
      if (typeof ev.conversation_id === 'string' && ev.conversation_id) {
        latestConvId = ev.conversation_id
      }
      const initObj = ev.init && typeof ev.init === 'object' ? (ev.init as Record<string, unknown>) : null
      const confirmedModel = (initObj && typeof initObj.model === 'string' && initObj.model) || model || ''
      sendSse(res, 'init', { conversationId: latestConvId, model: confirmedModel })
      return
    }

    if (type === 'step_update' && ev.step_update && typeof ev.step_update === 'object') {
      const su = ev.step_update as Record<string, unknown>
      if (typeof su.conversation_id === 'string' && su.conversation_id) {
        latestConvId = su.conversation_id
      }
      if (su.step_type === 'agent_response' && typeof su.text_delta === 'string' && su.text_delta.length > 0) {
        sendSse(res, 'delta', { text: su.text_delta })
      } else if (su.step_type === 'tool') {
        const toolInfo = su.tool_info && typeof su.tool_info === 'object' ? (su.tool_info as Record<string, unknown>) : null
        const toolName =
          (typeof su.tool_name === 'string' && su.tool_name) ||
          (toolInfo && typeof toolInfo.name === 'string' && toolInfo.name) ||
          'tool'
        sendSse(res, 'tool', {
          name: toolName,
          state: typeof su.state === 'string' ? su.state : 'ACTIVE',
        })
      }
      return
    }

    if (type === 'result' && ev.result && typeof ev.result === 'object') {
      const r = ev.result as Record<string, unknown>
      const cid = (typeof r.conversation_id === 'string' && r.conversation_id) || latestConvId
      // Invalidate cached usage after a turn completes so "Ver uso" stays fresh.
      cachedUsage = null
      finish({
        conversationId: cid,
        status: typeof r.status === 'string' ? r.status : 'SUCCESS',
        response: typeof r.response === 'string' ? r.response : '',
        durationSeconds: typeof r.duration_seconds === 'number' ? r.duration_seconds : undefined,
        usage: r.usage && typeof r.usage === 'object' ? (r.usage as Record<string, unknown>) : undefined,
        error: typeof r.error === 'string' && r.error ? r.error : undefined,
      })
    }
  }

  child.stdout.setEncoding('utf8')
  child.stdout.on('data', (chunk: string) => {
    stdoutBuf += chunk
    let nl = stdoutBuf.indexOf('\n')
    while (nl !== -1) {
      processLine(stdoutBuf.slice(0, nl))
      stdoutBuf = stdoutBuf.slice(nl + 1)
      nl = stdoutBuf.indexOf('\n')
    }
  })

  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk: string) => {
    stderrText += chunk
  })

  child.on('error', (err) => {
    finish({
      conversationId: latestConvId,
      status: 'ERROR',
      response: '',
      error: `No se pudo ejecutar Antigravity CLI (agy): ${err.message}`,
    })
  })

  child.on('close', (code) => {
    if (stdoutBuf.trim()) {
      processLine(stdoutBuf)
      stdoutBuf = ''
    }
    if (!sentDone) {
      finish({
        conversationId: latestConvId,
        status: code === 0 ? 'SUCCESS' : 'ERROR',
        response: '',
        error: code === 0 ? undefined : stderrText.trim() || `agy finalizó con código ${code ?? 'desconocido'}`,
      })
    }
  })

  res.on('close', () => {
    if (!sentDone && activeProc === child) {
      stopActiveProc()
    }
  })
}

export function handleAgyChat(
  req: IncomingMessage,
  res: ServerResponse,
  rawUrl: string,
  pool?: ConnectionPool,
): boolean {
  const [pathOnly] = rawUrl.split('?')
  if (pathOnly !== MOUNT_PATH && !pathOnly.startsWith(`${MOUNT_PATH}/`)) {
    return false
  }
  const sub = pathOnly.slice(MOUNT_PATH.length)
  if (sub === '/models') {
    handleModels(req, res, rawUrl)
    return true
  }
  if (sub === '/usage') {
    handleUsage(req, res, rawUrl)
    return true
  }
  if (sub === '/open-app') {
    handleOpenApp(req, res)
    return true
  }
  if (sub === '/open-files') {
    handleOpenFiles(req, res, pool)
    return true
  }
  if (sub.startsWith('/collab/')) {
    void handleCollabApi(req, res, sub, rawUrl)
    return true
  }
  if (sub === '/instructions') {
    if (req.method === 'GET') {
      handleGetInstructions(req, res, rawUrl)
      return true
    }
    if (req.method === 'POST') {
      void handleSaveInstructions(req, res)
      return true
    }
    sendJson(res, 405, { error: 'Method not allowed' })
    return true
  }
  if (sub === '/skills') {
    if (req.method === 'GET') {
      handleListSkills(req, res)
      return true
    }
    if (req.method === 'POST') {
      void handleSaveSkill(req, res)
      return true
    }
    sendJson(res, 405, { error: 'Method not allowed' })
    return true
  }
  if (sub.startsWith('/skills/')) {
    const skillId = decodeURIComponent(sub.slice('/skills/'.length))
    handleDeleteSkill(req, res, skillId)
    return true
  }
  if (sub === '/maintenance') {
    handleMaintenance(req, res)
    return true
  }
  if (sub === '/launch-update') {
    void handleLaunchUpdate(req, res)
    return true
  }
  if (sub === '/mark-updated') {
    handleMarkUpdated(req, res)
    return true
  }
  if (sub === '/upload') {
    void handleUpload(req, res)
    return true
  }
  if (sub === '/detach') {
    void handleDetach(req, res)
    return true
  }
  if (sub === '/chats') {
    handleListChats(req, res)
    return true
  }
  if (sub === '/chats/save') {
    void handleSaveChat(req, res)
    return true
  }
  if (sub.startsWith('/chats/')) {
    const rest = sub.slice('/chats/'.length)
    if (rest.endsWith('/rename')) {
      const chatId = decodeURIComponent(rest.slice(0, -'/rename'.length))
      void handleRenameChat(req, res, chatId)
      return true
    }
    const chatId = decodeURIComponent(rest)
    if (req.method === 'DELETE') {
      handleDeleteChat(req, res, chatId)
      return true
    }
    if (req.method === 'PATCH') {
      void handleRenameChat(req, res, chatId)
      return true
    }
    if (req.method === 'GET') {
      handleGetChat(req, res, chatId)
      return true
    }
    sendJson(res, 405, { error: 'Method not allowed' })
    return true
  }
  if (sub === '/chat') {
    void handleChat(req, res)
    return true
  }
  if (sub === '/stop') {
    handleStop(req, res)
    return true
  }
  sendJson(res, 404, { error: 'Not found' })
  return true
}
