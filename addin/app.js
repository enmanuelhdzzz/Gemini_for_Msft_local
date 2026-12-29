/* Office Live MCP — WebSocket client */

var ws = null
var reconnectTimer = null
var reconnectAttempt = 0
var BASE_DELAY = 500
var MAX_DELAY = 30000
var officeReady = false
var AsyncFunction = (async () => {}).constructor

/* Office.js initialization */
Office.onReady((info) => {
  officeReady = true
  console.log('Office.js ready:', info.host, info.platform)
  var detected = detectHost()
  var resolvedHost = (detected && detected.name) || (info && info.host ? String(info.host) : null)
  if (resolvedHost) {
    window.__OFFICE_HOST__ = resolvedHost
    try {
      window.dispatchEvent(new CustomEvent('office-host-ready', { detail: { host: resolvedHost } }))
    } catch (_e) {}
  }
  initWebSocket()
  initLiveSelectionTracker()
})

/* Fallback for browser testing (no Office.js host) */
setTimeout(() => {
  if (!officeReady) {
    console.log('Office.js not detected — standalone mode')
    initWebSocket()
  }
}, 3000)

/* WebSocket connection with exponential backoff */
function initWebSocket() {
  connect()
}

function connect() {
  if (ws) return
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  updateStatus('connecting')

  var protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  var host = window.location.host
  var socket
  try {
    socket = new WebSocket(`${protocol}//${host}`)
    ws = socket
  } catch (err) {
    console.error('WebSocket constructor error:', err)
    scheduleReconnect()
    return
  }

  socket.onopen = () => {
    if (ws !== socket) return
    reconnectAttempt = 0
    updateStatus('connected')
    updateBridgeUrl()
    console.log('WebSocket connected')
    var documentUrl = null
    try {
      documentUrl = Office.context.document.url || null
    } catch (_e) {
      // Not available in standalone/browser mode
    }
    var detected = detectHost()
    var hostName = detected ? detected.name : null
    if (hostName === 'Outlook' && !documentUrl) {
      try {
        var mItem = Office.context.mailbox && Office.context.mailbox.item
        var subj = mItem && typeof mItem.subject === 'string' ? mItem.subject.trim() : ''
        documentUrl = 'outlook:' + (subj || (mItem && mItem.itemId ? mItem.itemId.slice(0, 24) : 'active-mail'))
      } catch (_e) {
        documentUrl = 'outlook:active-mail'
      }
    }
    socket.send(JSON.stringify({ type: 'ready', documentUrl: documentUrl, host: hostName }))
    if (hostName === 'Outlook') {
      syncOutlookContactsAndEnvelope()
    }

    // Enable auto-start on document open (shared runtime)
    try {
      if (Office.context.requirements.isSetSupported('SharedRuntime', '1.1')) {
        Office.addin.setStartupBehavior(Office.StartupBehavior.load)
      }
    } catch (_e) {
      // SharedRuntime not available — manual button still works
    }

    // Tag document for auto-show taskpane
    try {
      Office.context.document.settings.set('Office.AutoShowTaskpaneWithDocument', true)
      Office.context.document.settings.saveAsync()
    } catch (_e) {
      // Settings API not available in standalone mode
    }
  }

  socket.onclose = () => {
    if (ws !== socket) return
    ws = null
    updateStatus('disconnected')
    console.log('WebSocket closed')
    scheduleReconnect()
  }

  socket.onerror = (err) => {
    console.error('WebSocket error:', err)
  }

  socket.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data)
      if (message && message.type === 'registered') {
        window.__OFFICE_DOC_ID__ = message.id || null
        window.__OFFICE_HOST__ = message.host || null
        try {
          window.dispatchEvent(new CustomEvent('office-registered', { detail: message }))
        } catch (_e) {}
        return
      }
      handleCommand(message)
    } catch (err) {
      console.error('Failed to parse message:', err)
    }
  }
}

function scheduleReconnect() {
  if (ws || reconnectTimer !== null) return
  var delay = Math.min(BASE_DELAY * 2 ** reconnectAttempt, MAX_DELAY)
  var jitter = Math.floor(Math.random() * 1000)
  reconnectAttempt++
  console.log(`Reconnecting in ${delay + jitter}ms (attempt ${reconnectAttempt})`)
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect()
  }, delay + jitter)
}

/* Bridge URL display */
function updateBridgeUrl() {
  var el = document.getElementById('bridge-url')
  if (el) el.textContent = window.location.origin
}

/* Status display */
function updateStatus(state) {
  var el = document.getElementById('status')
  if (!el) return
  var labels = { connected: 'Connected', disconnected: 'Disconnected', connecting: 'Connecting...' }
  el.textContent = labels[state] || state
  el.className = `status ${state}`
}

/* Command queue — Office.js PowerPoint.run() calls must execute sequentially.
   Concurrent calls compete for the same COM context and can deadlock.
   A run that never settles (modal dialog, host hang) would otherwise block the
   queue for good, so every command carries a watchdog: after the server's own
   timeout plus slack the queue moves on. The hung run is not cancelled; if it
   ever completes, its response is still sent and the server logs it as late. */
var commandQueue = []
var commandRunning = false
var WATCHDOG_SLACK_MS = 2000
var DEFAULT_COMMAND_TIMEOUT_MS = 125000

function processQueue() {
  if (commandRunning || commandQueue.length === 0) return
  commandRunning = true
  var next = commandQueue.shift()
  var released = false
  var watchdog = null
  var release = () => {
    if (released) return
    released = true
    if (watchdog !== null) clearTimeout(watchdog)
    commandRunning = false
    processQueue()
  }
  watchdog = setTimeout(release, next.timeoutMs + WATCHDOG_SLACK_MS)
  next.run().finally(release)
}

/* Command handler — dispatches actions to execution functions */
function handleCommand(message) {
  if (message.type !== 'command' || !message.id) return

  if (message.action === 'ping') {
    /* Server liveness probe: answered immediately, OUTSIDE the command queue,
       so a busy queue (long export, hung run) cannot delay the server's
       stale-connection detection. Proves the JS handler is alive. */
    sendResponse(message.id, { pong: true })
    return
  }

  if (message.action === 'executeCode') {
    commandQueue.push({
      run: () => executeCode(message.params.code, message.id),
      timeoutMs:
        typeof message.timeoutMs === 'number' && message.timeoutMs > 0 ? message.timeoutMs : DEFAULT_COMMAND_TIMEOUT_MS,
    })
    processQueue()
  } else {
    sendError(message.id, { message: `Unknown action: ${message.action}` })
  }
}

/* Host detection — the same taskpane is sideloaded into PowerPoint, Word,
   Excel, and Outlook (Office.context.mailbox). */
var HOST_GLOBALS = ['PowerPoint', 'Word', 'Excel']

function promisifyOfficeAsync(fn) {
  var extraArgs = Array.prototype.slice.call(arguments, 1)
  return new Promise((resolve, reject) => {
    try {
      fn.apply(
        null,
        extraArgs.concat([
          (res) => {
            var ok =
              res &&
              (res.status === 'succeeded' ||
                (typeof Office !== 'undefined' &&
                  Office.AsyncResultStatus &&
                  res.status === Office.AsyncResultStatus.Succeeded))
            if (ok) resolve(res.value)
            else reject(new Error((res && res.error && res.error.message) || 'Office async error'))
          },
        ]),
      )
    } catch (err) {
      reject(err)
    }
  })
}

function formatOutlookRecipient(r) {
  if (!r) return null
  if (typeof r === 'string') {
    var trimmed = r.trim()
    var m = trimmed.match(/^(.*?)\s*<([^>]+)>$/)
    if (m) return { name: m[1].replace(/["']/g, '').trim(), email: m[2].trim() }
    return { name: trimmed.split('@')[0] || trimmed, email: trimmed }
  }
  var name = String(r.displayName || r.name || '').trim()
  var email = String(r.emailAddress || r.address || '').trim()
  if (!name && !email) return null
  return { name: name || email.split('@')[0] || email, email: email }
}

function segmentOutlookThread(rawBody) {
  if (!rawBody || typeof rawBody !== 'string') return ''
  var re = /(?:-{3,}\s*(?:Original Message|Forwarded message|Mensaje original)\s*-{3,}|_{8,}|(?:\r?\n|^)(?:From|De):\s+[^\n]+\r?\n(?:Sent|Date|Enviado el):\s+[^\n]+|(?:\r?\n|^)(?:On|El)\s+[^\n]+?(?:wrote|escribió):?)/gi
  var delims = []
  var m
  while ((m = re.exec(rawBody)) !== null) {
    delims.push({ index: m.index, length: m[0].length, header: m[0].trim() })
  }
  if (!delims.length) return rawBody.trim()
  var turns = []
  var first = rawBody.slice(0, delims[0].index).trim()
  if (first) turns.push({ header: 'Mensaje más reciente', content: first })
  for (var i = 0; i < delims.length; i++) {
    var start = delims[i].index + delims[i].length
    var end = i + 1 < delims.length ? delims[i + 1].index : rawBody.length
    var chunk = rawBody.slice(start, end).replace(/^>+\s?/gm, '').trim()
    if (chunk) {
      turns.push({ header: delims[i].header.replace(/[\r\n]+/g, ' | ').slice(0, 120), content: chunk })
    }
  }
  return turns.map((t, idx) => '--- [Mensaje ' + (idx + 1) + '/' + turns.length + ' · ' + t.header + '] ---\n' + t.content).join('\n\n')
}

var OutlookHostBridge = {
  isComposeMode: () => {
    var item = typeof Office !== 'undefined' && Office.context && Office.context.mailbox && Office.context.mailbox.item
    return Boolean(item && item.body && typeof item.body.setSelectedDataAsync === 'function')
  },
  readMailContext: async () => {
    var mailbox = typeof Office !== 'undefined' && Office.context && Office.context.mailbox
    var item = mailbox && mailbox.item
    if (!item) throw new Error('No hay ningún correo o cita abierta en Outlook.')
    var isCompose = OutlookHostBridge.isComposeMode()
    var isAppt = Boolean(item.itemType === 'appointment' || (item.organizer && item.start))

    var subject = '(Sin asunto)'
    if (typeof item.subject === 'string') subject = item.subject || subject
    else if (item.subject && typeof item.subject.getAsync === 'function') {
      subject = (await promisifyOfficeAsync(item.subject.getAsync.bind(item.subject)).catch(() => '')) || subject
    }

    var readRecipList = async (src) => {
      if (!src) return []
      if (Array.isArray(src)) return src.map(formatOutlookRecipient).filter(Boolean)
      if (typeof src.getAsync === 'function') {
        var val = await promisifyOfficeAsync(src.getAsync.bind(src)).catch(() => [])
        if (Array.isArray(val)) return val.map(formatOutlookRecipient).filter(Boolean)
        var one = formatOutlookRecipient(val)
        return one ? [one] : []
      }
      var single = formatOutlookRecipient(src)
      return single ? [single] : []
    }

    var fromList = await readRecipList(item.from || item.organizer)
    var toList = await readRecipList(item.requiredAttendees || item.to)
    var ccList = await readRecipList(item.optionalAttendees || item.cc)
    if (isCompose && !fromList.length && mailbox.userProfile) {
      var up = formatOutlookRecipient(mailbox.userProfile)
      if (up) fromList.push(up)
    }

    var bodyText = ''
    if (item.body && typeof item.body.getAsync === 'function') {
      var tc = (Office.CoercionType && Office.CoercionType.Text) || 'text'
      bodyText = (await promisifyOfficeAsync(item.body.getAsync.bind(item.body), tc).catch(() => '')) || ''
    }

    var atts = []
    if (Array.isArray(item.attachments)) {
      atts = item.attachments.map((a) => ({ name: a.name, size: a.size || 0, isInline: Boolean(a.isInline) }))
    }

    var participants = []
    var seenEmails = {}
    fromList.concat(toList, ccList).forEach((p) => {
      var key = (p.email || p.name || '').toLowerCase()
      if (!key || seenEmails[key]) return
      seenEmails[key] = true
      participants.push(p)
    })

    var fmtDate = async (d) => {
      if (!d) return ''
      if (d instanceof Date) return d.toISOString()
      if (typeof d.getAsync === 'function') {
        var v = await promisifyOfficeAsync(d.getAsync.bind(d)).catch(() => null)
        return v instanceof Date ? v.toISOString() : String(v || '')
      }
      return String(d)
    }

    return {
      host: 'Outlook',
      mode: isCompose ? 'compose' : 'read',
      itemType: isAppt ? 'appointment' : 'message',
      subject: subject,
      from: fromList[0] || null,
      to: toList,
      cc: ccList,
      participants: participants,
      date: item.dateTimeCreated ? new Date(item.dateTimeCreated).toISOString() : '',
      start: isAppt ? await fmtDate(item.start) : '',
      end: isAppt ? await fmtDate(item.end) : '',
      attachments: atts,
      conversationId: item.conversationId || '',
      body: segmentOutlookThread(bodyText).slice(0, 14000),
    }
  },
  setSubject: async (subject) => {
    var item = Office.context.mailbox && Office.context.mailbox.item
    if (!item || !item.subject || typeof item.subject.setAsync !== 'function') return false
    await promisifyOfficeAsync(item.subject.setAsync.bind(item.subject), String(subject || ''))
    return true
  },
  insertContent: async (bodyHtml, mode) => {
    var item = Office.context.mailbox && Office.context.mailbox.item
    if (!item) throw new Error('No hay correo activo en Outlook.')
    var html = /<[a-z][\s\S]*>/i.test(bodyHtml)
      ? bodyHtml
      : '<p>' + String(bodyHtml).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br>') + '</p>'
    var wrapped =
      '<div style="font-family:Segoe UI,Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;">' + html + '</div>'
    var hc = (Office.CoercionType && Office.CoercionType.Html) || 'html'

    if (OutlookHostBridge.isComposeMode()) {
      if (mode === 'prepend' && item.body.prependAsync) {
        await promisifyOfficeAsync(item.body.prependAsync.bind(item.body), wrapped, { coercionType: hc })
      } else if (mode === 'replace_all' && item.body.setAsync) {
        await promisifyOfficeAsync(item.body.setAsync.bind(item.body), wrapped, { coercionType: hc })
      } else {
        await promisifyOfficeAsync(item.body.setSelectedDataAsync.bind(item.body), wrapped, { coercionType: hc })
      }
      return { ok: true, mode: 'compose', action: mode || 'smart' }
    }
    if (mode === 'reply_all' && typeof item.displayReplyAllForm === 'function') {
      item.displayReplyAllForm({ htmlBody: wrapped })
      return { ok: true, mode: 'read', action: 'displayReplyAllForm' }
    }
    if (typeof item.displayReplyForm === 'function') {
      item.displayReplyForm({ htmlBody: wrapped })
      return { ok: true, mode: 'read', action: 'displayReplyForm' }
    }
    throw new Error('Este elemento de Outlook no permite responder directamente.')
  },
  run: (callback) => {
    var mailbox = typeof Office !== 'undefined' && Office.context && Office.context.mailbox
    var ctx = {
      mailbox: mailbox,
      item: mailbox ? mailbox.item : null,
      isComposeMode: OutlookHostBridge.isComposeMode,
      readMailContext: OutlookHostBridge.readMailContext,
      setSubject: OutlookHostBridge.setSubject,
      insertContent: OutlookHostBridge.insertContent,
      promisify: promisifyOfficeAsync,
    }
    return Promise.resolve().then(() => callback(ctx, mailbox))
  },
}

function syncOutlookContactsAndEnvelope() {
  OutlookHostBridge.readMailContext()
    .then((ctx) => {
      if (!ctx) return
      var headers = { 'Content-Type': 'application/json' }
      if (typeof window.__BRIDGE_TOKEN__ === 'string' && window.__BRIDGE_TOKEN__) {
        headers['X-Bridge-Token'] = window.__BRIDGE_TOKEN__
      }
      fetch('/agy/contacts/register', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          participants: ctx.participants || [],
          subject: ctx.subject || '',
          date: ctx.date || '',
          snippet: (ctx.body || '').slice(0, 600),
          emailId: window.__OFFICE_DOC_ID__ || '',
        }),
      }).catch(() => {})
    })
    .catch(() => {})
}

function detectHost() {
  var i, name
  for (i = 0; i < HOST_GLOBALS.length; i++) {
    name = HOST_GLOBALS[i]
    if (typeof window[name] !== 'undefined') return { name: name, api: window[name] }
  }
  if (typeof Office !== 'undefined' && Office.context && Office.context.mailbox) {
    return { name: 'Outlook', api: OutlookHostBridge }
  }
  if (typeof window !== 'undefined' && /[?&]host=outlook\b/i.test(window.location.search || '')) {
    return { name: 'Outlook', api: OutlookHostBridge }
  }
  return null
}

/* Inspect Office.js code to distinguish pure reads, normal edits, and destructive edits */
function analyzePendingEdits(code) {
  if (typeof code !== 'string' || !code.trim()) return { edits: [], destructive: [] }
  var edits = []
  var destructive = []

  var destructiveRules = [
    { re: /paragraphs?[^;\n]*\.delete\s*\(/i, label: 'Eliminar párrafo' },
    { re: /\bdeleteRow\b|\bdeleteColumn\b|\brows?[^;\n]*\.delete\s*\(|\bcolumns?[^;\n]*\.delete\s*\(/i, label: 'Eliminar fila o columna de tabla' },
    { re: /tables?[^;\n]*\.delete\s*\(/i, label: 'Eliminar tabla' },
    { re: /worksheets?[^;\n]*\.delete\s*\(/i, label: 'Eliminar hoja de Excel' },
    { re: /(inlinePictures?|pictures?|shapes?|charts?|slides?)[^;\n]*\.delete\s*\(/i, label: 'Eliminar imagen, gráfico o elemento' },
    { re: /conditionalFormats\.clearAll\s*\(|dataValidation\.clear\s*\(/i, label: 'Eliminar reglas de formato condicional o validación' },
    { re: /\.clear\s*\(/i, label: 'Limpiar / vaciar contenido o celdas' },
    { re: /\.delete\s*\(/i, label: 'Eliminar elemento del documento' },
    { re: /\binsertText\s*\(\s*(['"`])\1\s*,\s*[^)]*replace/i, label: 'Borrar texto seleccionado' },
    { re: /\.remove\s*\(/i, label: 'Quitar contenido del documento' },
  ]
  for (var d = 0; d < destructiveRules.length; d++) {
    if (destructiveRules[d].re.test(code)) {
      if (destructive.indexOf(destructiveRules[d].label) === -1) {
        destructive.push(destructiveRules[d].label)
      }
    }
  }
  // Avoid redundant generic label when a specific delete label already matched
  if (destructive.length > 1) {
    var genIdx = destructive.indexOf('Eliminar elemento del documento')
    if (genIdx !== -1) destructive.splice(genIdx, 1)
  }

  var rules = [
    { re: /\binsertParagraph\b/i, label: 'Insertar párrafo' },
    { re: /\binsertText\b/i, label: 'Insertar o reemplazar texto' },
    { re: /\binsertHtml\b|\binsertOoxml\b/i, label: 'Insertar contenido con formato / OOXML' },
    { re: /\binsertTable\b|\btables\.add\b/i, label: 'Insertar o crear tabla' },
    { re: /\binsertInlinePicture|\binsertPicture|\baddImage\b/i, label: 'Insertar imagen en el documento' },
    { re: /\bcharts\.add\b|\baddChart\b/i, label: 'Crear o insertar gráfico' },
    { re: /\binsertBreak\b/i, label: 'Insertar salto de página / sección' },
    { re: /\binsertComment\b|\bcomments\.add\b/i, label: 'Añadir comentario' },
    { re: /\bstyleBuiltIn\s*=|\b\.style\s*=/i, label: 'Cambiar estilo de párrafo' },
    { re: /\b\.font\.(bold|italic|underline|strikeThrough|name|size|color|highlightColor)\s*=/i, label: 'Modificar tipografía / formato de fuente' },
    { re: /\b(lineSpacing|spaceAfter|spaceBefore|alignment|leftIndent|firstLineIndent)\s*=/i, label: 'Ajustar interlineado / espaciado / alineación' },
    { re: /\b\.(values|formulas|numberFormat|format)\b[^=\n]*=/i, label: 'Modificar celdas, fórmulas o formato en Excel' },
    { re: /\bconditionalFormats\.add\b/i, label: 'Aplicar formato condicional en Excel' },
    { re: /\bdataValidation\.rule\s*=/i, label: 'Configurar validación de datos en Excel' },
    { re: /\bsort\.apply\b|\bfreezePanes\b|\bautofit(Columns|Rows)\b|\b\.merge\s*\(/i, label: 'Ordenar, inmovilizar, combinar o autoajustar celdas en Excel' },
    { re: /\bworksheets\.add\b/i, label: 'Añadir hoja en Excel' },
    { re: /\b\.replace\s*\(/i, label: 'Reemplazar contenido' },
    { re: /\b\.save\s*\(/i, label: 'Guardar el documento' },
    { re: /\bsetCellValue|\bsetValues|\baddRow|\baddColumn/i, label: 'Modificar filas o columnas de tabla' },
    { re: /\binsertContent\s*\(|\bsetSubject\s*\(|\bdisplayReply(All)?Form\b|\bsetSelectedDataAsync\b|\bprependAsync\b/i, label: 'Redactar o insertar contenido en correo de Outlook' },
    { re: /\b\.text\s*=|\b\.name\s*=|\b\.width\s*=|\b\.height\s*=/i, label: 'Modificar texto o dimensiones de elemento' },
  ]
  for (var i = 0; i < rules.length; i++) {
    if (rules[i].re.test(code)) edits.push(rules[i].label)
  }
  return { edits: edits, destructive: destructive }
}

function applyWordTrackChanges(mode) {
  if (mode !== 'on' && mode !== 'off') return Promise.resolve()
  if (typeof Word === 'undefined' || !Word.run) return Promise.resolve()
  return Word.run(async (context) => {
    if (Word.ChangeTrackingMode) {
      context.document.changeTrackingMode =
        mode === 'on' ? Word.ChangeTrackingMode.trackAll : Word.ChangeTrackingMode.off
      await context.sync()
    }
  }).catch(() => {
    /* WordApi 1.5 not supported on this build — continue cleanly */
  })
}

/* Execute a code string inside Host.run() via AsyncFunction, with real
   user-approval gating (Ask before edits), destructive data-loss warning,
   and cross-document write warnings. */
async function executeCode(code, requestId) {
  var host = detectHost()
  if (!host) {
    sendError(requestId, {
      message: 'No Office host available — running in standalone mode',
      code: 'NotInOffice',
    })
    return
  }

  var analysis = analyzePendingEdits(code)
  var isDestructive = analysis.destructive.length > 0
  var isMutating = analysis.edits.length > 0 || isDestructive
  var policy = window.__AGY_EDIT_POLICY__ || 'ask'
  var allowDangerous = window.__AGY_ALLOW_DANGEROUS__ === true
  var isCrossDoc = isMutating && !window.__AGY_TURN_ACTIVE_HERE__
  var mustAsk = isMutating && (policy === 'ask' || isCrossDoc || (isDestructive && !allowDangerous))

  if (mustAsk && typeof window.__AGY_REQUEST_APPROVAL__ === 'function') {
    try {
      var decision = await window.__AGY_REQUEST_APPROVAL__({
        edits: analysis.edits,
        destructive: analysis.destructive,
        isDestructive: isDestructive,
        host: host.name,
        docId: window.__OFFICE_DOC_ID__ || null,
        isCrossDoc: isCrossDoc,
      })
      if (!decision || !decision.allow) {
        sendError(requestId, {
          message: 'El usuario denegó esta modificación antes de aplicarla al documento.',
          code: 'UserDenied',
        })
        return
      }
      if (host.name === 'Word' && (decision.trackChanges === 'on' || decision.trackChanges === 'off')) {
        await applyWordTrackChanges(decision.trackChanges)
      }
    } catch (_err) {
      sendError(requestId, {
        message: 'Edición cancelada por el usuario.',
        code: 'UserDenied',
      })
      return
    }
  } else if (isMutating && host.name === 'Word') {
    var tcPref = window.__AGY_TRACK_CHANGES_PREF__ || 'ask'
    if (tcPref === 'on' || tcPref === 'off') {
      await applyWordTrackChanges(tcPref)
    }
  }

  return host.api
    .run((context) => {
      var fn = new AsyncFunction('context', host.name, code)
      return fn(context, host.api)
    })
    .then((result) => {
      sendResponse(requestId, result === undefined ? null : result)
    })
    .catch((error) => {
      var errorObj = {
        message: error.message || String(error),
        code: error.code || 'UnknownError',
      }
      if (error.debugInfo) {
        errorObj.debugInfo = error.debugInfo
      }
      sendError(requestId, errorObj)
    })
}

/* Send a success response to the server */
function sendResponse(id, data) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'response', id: id, data: data }))
  }
}

/* Send an error response to the server */
function sendError(id, error) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'error', id: id, error: error }))
  }
}

/* Windows (WebView2) has no macOS personality menu above the pane — use the
   full height instead of the 38px top padding that macOS needs. */
if (typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent)) document.body.classList.add('win')

/* ---------------------------------------------------------------------------
   Live bidirectional selection tracker (Word / Excel / PowerPoint)
   Emits `office-selection-changed` CustomEvent whenever the user highlights
   a character, word, text range, paragraph, table cell, image, or Excel range.
   --------------------------------------------------------------------------- */
var selectionDebounce = null
var selectionReading = false
window.__OFFICE_SELECTION__ = null

function emitSelection(detail) {
  window.__OFFICE_SELECTION__ = detail
  try {
    window.dispatchEvent(new CustomEvent('office-selection-changed', { detail: detail }))
  } catch (_e) {}
}

function readWordSelection() {
  return Word.run(async (context) => {
    var sel = context.document.getSelection()
    sel.load('text,style')
    sel.font.load('name,size,bold,italic,color')
    var pics = sel.inlinePictures
    pics.load('items/width,items/height,items/altTextTitle,items/altTextDescription')
    var selParas = sel.paragraphs
    selParas.load('items/text,items/style')
    var cell = sel.parentTableCellOrNullObject
    cell.load('isNullObject,rowIndex,cellIndex')
    var bodyParas = context.document.body.paragraphs
    bodyParas.load('items/text')
    await context.sync()

    var rawText = sel.text || ''
    var trimmed = rawText.trim()
    var picItems = pics && pics.items ? pics.items : []
    var selParaItems = selParas && selParas.items ? selParas.items : []
    var bodyItems = bodyParas && bodyParas.items ? bodyParas.items : []

    // Locate paragraph indices (1-based for display, 0-based for tools)
    var paraIndices = []
    if (selParaItems.length > 0 && bodyItems.length > 0) {
      var searchFrom = 0
      for (var p = 0; p < selParaItems.length; p++) {
        var targetTxt = selParaItems[p].text || ''
        for (var b = searchFrom; b < bodyItems.length; b++) {
          if ((bodyItems[b].text || '') === targetTxt) {
            paraIndices.push(b)
            searchFrom = b + 1
            break
          }
        }
      }
    }

    var inTable = cell && cell.isNullObject === false
    var fontInfo = {
      name: sel.font.name || null,
      size: sel.font.size || null,
      bold: sel.font.bold === true,
      italic: sel.font.italic === true,
      color: sel.font.color || null,
    }

    // Image selected
    if (picItems.length > 0) {
      var firstPic = picItems[0]
      var w = Math.round(firstPic.width || 0)
      var h = Math.round(firstPic.height || 0)
      return {
        host: 'Word',
        empty: false,
        kind: 'image',
        kindLabel: picItems.length > 1 ? picItems.length + ' imágenes' : 'Imagen',
        text: trimmed,
        preview:
          (firstPic.altTextTitle || firstPic.altTextDescription || 'Imagen seleccionada') +
          (w && h ? ' (' + w + '×' + h + ' pt)' : ''),
        imageCount: picItems.length,
        imageSize: w && h ? { width: w, height: h } : null,
        altText: firstPic.altTextTitle || firstPic.altTextDescription || '',
        paragraphIndices: paraIndices,
        style: sel.style || null,
        font: fontInfo,
        inTable: inTable,
        tableCell: inTable ? { row: cell.rowIndex, col: cell.cellIndex } : null,
      }
    }

    // Empty cursor (nothing highlighted)
    if (!rawText) {
      return { host: 'Word', empty: true }
    }

    var kind = 'text'
    var kindLabel = 'Texto'
    if (inTable && selParaItems.length <= 1) {
      kind = 'tableCell'
      kindLabel = 'Celda de tabla (F' + (cell.rowIndex + 1) + ', C' + (cell.cellIndex + 1) + ')'
    } else if (selParaItems.length > 1) {
      kind = 'paragraphs'
      kindLabel = selParaItems.length + ' párrafos'
    } else if (selParaItems.length === 1 && trimmed && trimmed === (selParaItems[0].text || '').trim()) {
      kind = 'paragraph'
      kindLabel = 'Párrafo'
    } else if (rawText.length === 1) {
      kind = 'char'
      kindLabel = 'Carácter'
    } else if (/^\S+$/.test(trimmed)) {
      kind = 'word'
      kindLabel = 'Palabra'
    } else {
      kind = 'text'
      kindLabel = 'Fragmento'
    }

    var cappedText = rawText.length > 1800 ? rawText.slice(0, 1800) + '…' : rawText
    var preview = trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed || rawText

    return {
      host: 'Word',
      empty: false,
      kind: kind,
      kindLabel: kindLabel,
      text: cappedText,
      preview: preview,
      paragraphIndices: paraIndices,
      paragraphText: selParaItems.length === 1 ? (selParaItems[0].text || '').slice(0, 400) : null,
      style: sel.style || (selParaItems[0] ? selParaItems[0].style : null) || null,
      font: fontInfo,
      inTable: inTable,
      tableCell: inTable ? { row: cell.rowIndex, col: cell.cellIndex } : null,
    }
  })
}

function readExcelSelection() {
  return Excel.run(async (context) => {
    var range = context.workbook.getSelectedRange()
    range.load('address,rowCount,columnCount,values,formulas,numberFormat')
    range.worksheet.load('name')
    await context.sync()

    var totalCells = (range.rowCount || 0) * (range.columnCount || 0)
    var vals = range.values || []
    var forms = range.formulas || []
    var firstVal = vals[0] && vals[0][0] !== undefined && vals[0][0] !== null ? String(vals[0][0]) : ''
    var firstForm = forms[0] && forms[0][0] !== undefined && forms[0][0] !== null ? String(forms[0][0]) : ''
    if (totalCells <= 1 && !firstVal.trim() && !firstForm.trim()) {
      return { host: 'Excel', empty: true }
    }

    var preview = ''
    if (totalCells === 1 && firstForm.startsWith('=')) {
      preview = firstVal + ' (' + firstForm + ')'
    } else {
      var previewRows = vals.slice(0, 4).map((r) => r.slice(0, 5).join(' | '))
      preview = previewRows.join(' ↵ ')
    }
    if (preview.length > 150) preview = preview.slice(0, 150) + '…'

    return {
      host: 'Excel',
      empty: false,
      kind: 'excelRange',
      kindLabel: 'Rango ' + range.address + ' (' + range.rowCount + '×' + range.columnCount + ')',
      address: range.address,
      sheetName: range.worksheet.name,
      rowCount: range.rowCount,
      columnCount: range.columnCount,
      values: vals.slice(0, 20).map((r) => r.slice(0, 15)),
      formulas: forms.slice(0, 20).map((r) => r.slice(0, 15)),
      numberFormat: (range.numberFormat || []).slice(0, 10).map((r) => r.slice(0, 10)),
      text: vals
        .slice(0, 20)
        .map((r) => r.slice(0, 15).join('\t'))
        .join('\n'),
      preview: preview || range.address,
    }
  })
}

function readOutlookSelection() {
  return OutlookHostBridge.run(async (ctx) => {
    if (!ctx.item) return { host: 'Outlook', empty: true }
    if (typeof ctx.item.getSelectedDataAsync === 'function') {
      var tc = (Office.CoercionType && Office.CoercionType.Text) || 'text'
      var raw = await promisifyOfficeAsync(ctx.item.getSelectedDataAsync.bind(ctx.item), tc).catch(() => '')
      var txt =
        typeof raw === 'string'
          ? raw
          : raw && typeof raw === 'object' && typeof raw.data === 'string'
            ? raw.data
            : ''
      var trimmed = txt.trim()
      if (trimmed) {
        return {
          host: 'Outlook',
          empty: false,
          kind: 'text',
          kindLabel: 'Selección de correo',
          text: trimmed.slice(0, 1800),
          preview: trimmed.length > 140 ? trimmed.slice(0, 140) + '…' : trimmed,
        }
      }
    }
    return { host: 'Outlook', empty: true }
  })
}

function readLiveSelectionNow() {
  if (selectionReading || commandRunning) return
  var host = detectHost()
  if (!host) return
  var p = null
  if (host.name === 'Word') p = readWordSelection()
  else if (host.name === 'Excel') p = readExcelSelection()
  else if (host.name === 'Outlook') p = readOutlookSelection()
  if (!p) return

  selectionReading = true
  p.then((info) => {
    if (info) emitSelection(info)
  })
    .catch(() => {})
    .finally(() => {
      selectionReading = false
    })
}

function scheduleSelectionRead(delayMs) {
  if (selectionDebounce !== null) clearTimeout(selectionDebounce)
  selectionDebounce = setTimeout(() => {
    selectionDebounce = null
    readLiveSelectionNow()
  }, typeof delayMs === 'number' ? delayMs : 220)
}

function initLiveSelectionTracker() {
  try {
    if (window.Office && Office.context && Office.context.document && Office.EventType && Office.EventType.DocumentSelectionChanged) {
      Office.context.document.addHandlerAsync(Office.EventType.DocumentSelectionChanged, () => {
        scheduleSelectionRead(220)
      })
    }
  } catch (_e) {}
  try {
    var host = detectHost()
    if (host && host.name === 'Excel' && typeof Excel !== 'undefined' && Excel.run) {
      Excel.run(async (context) => {
        if (context.workbook.onSelectionChanged && context.workbook.onSelectionChanged.add) {
          context.workbook.onSelectionChanged.add(() => {
            scheduleSelectionRead(180)
            return Promise.resolve()
          })
        }
        if (context.workbook.worksheets.onActivated && context.workbook.worksheets.onActivated.add) {
          context.workbook.worksheets.onActivated.add(() => {
            scheduleSelectionRead(220)
            return Promise.resolve()
          })
        }
        await context.sync()
      }).catch(() => {})
    }
    if (host && host.name === 'Outlook' && Office.context && Office.context.mailbox && Office.EventType && Office.EventType.ItemChanged) {
      Office.context.mailbox.addHandlerAsync(Office.EventType.ItemChanged, () => {
        syncOutlookContactsAndEnvelope()
        scheduleSelectionRead(300)
        try {
          window.dispatchEvent(new CustomEvent('office-host-ready', { detail: { host: 'Outlook' } }))
        } catch (_e) {}
      })
    }
  } catch (_e) {}
  window.addEventListener('focus', () => scheduleSelectionRead(150))
  scheduleSelectionRead(600)
}

window.refreshOfficeSelection = () => readLiveSelectionNow()

/* Clickable citation navigation: jumps straight to Paragraph #N in Word or Sheet!Range in Excel */
window.navigateToOfficeCitation = (ref) => {
  if (!ref || commandRunning) return Promise.resolve(false)
  var host = detectHost()
  if (!host) return Promise.resolve(false)

  if (host.name === 'Word' && ref.type === 'paragraph' && typeof ref.index === 'number' && ref.index >= 0) {
    return Word.run(async (context) => {
      var paras = context.document.body.paragraphs
      paras.load('items')
      await context.sync()
      if (ref.index < paras.items.length) {
        paras.items[ref.index].select(Word.SelectionMode.select)
        await context.sync()
        return true
      }
      return false
    }).catch(() => false)
  }

  if (host.name === 'Excel' && ref.type === 'excelRange' && typeof ref.address === 'string' && ref.address) {
    return Excel.run(async (context) => {
      var bang = ref.address.lastIndexOf('!')
      var rawSheet = bang !== -1 ? ref.address.slice(0, bang).trim() : ''
      if (rawSheet.startsWith("'") && rawSheet.endsWith("'")) {
        rawSheet = rawSheet.slice(1, -1).replace(/''/g, "'")
      }
      var sheet = rawSheet
        ? context.workbook.worksheets.getItem(rawSheet)
        : context.workbook.worksheets.getActiveWorksheet()
      var addr = (bang !== -1 ? ref.address.slice(bang + 1) : ref.address).replace(/\$/g, '').trim()
      sheet.activate()
      sheet.getRange(addr).select()
      await context.sync()
      return true
    }).catch(() => false)
  }
  return Promise.resolve(false)
}
