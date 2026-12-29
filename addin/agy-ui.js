/* Gemini for Msft — Pro Minimalist Antigravity Chat UI + History + Context Bar + Draggable Composer */
(() => {
  var MODEL_STORAGE_KEY = 'agy-office-selected-model'
  var THEME_STORAGE_KEY = 'agy-office-theme'
  var INPUT_HEIGHT_KEY = 'agy-office-input-height'
  var EDIT_POLICY_KEY = 'agy-office-edit-policy'
  var TC_PREF_KEY = 'agy-office-track-changes'
  var CROSS_FILE_KEY = 'agy-office-cross-file'
  var DEFAULT_MODEL_ID = 'gemini-4-neon-low'
  var MAX_FILE_BYTES = 25 * 1024 * 1024
  var DEFAULT_INPUT_HEIGHT = 62
  var MIN_INPUT_HEIGHT = 52

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
  }

  var REPORT_PROMPT =
    'Genera un informe técnico breve, claro y listo para copiar y pegar en Google Antigravity con: ' +
    '(1) qué he pedido en esta conversación y qué ha funcionado o faltado, ' +
    '(2) mejoras recomendadas para que Gemini for Msft controle mejor Word/Excel (formato avanzado, tipografía, interlineado, imágenes, tablas/fórmulas), ' +
    '(3) necesidades de integración futuras (como conexión con Zotero para bibliografías automáticas desde URLs o catálogos PDF, o acceso directo a NotebookLM/Google Drive), y ' +
    '(4) mejoras de interfaz o del selector de modelos.'

  var IMG_GEMINI = '<img src="assets/icon-32.png?v=4" alt="">'

  var ICONS = {
    shield:
      '<svg class="ui-ico ui-ico-sm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 2.5L4 5v4.8c0 3.8 2.6 6.6 6 7.7 3.4-1.1 6-3.9 6-7.7V5l-6-2.5z" stroke-linejoin="round"/><path d="M10 7v3.5M10 13.3v.2" stroke-linecap="round"/></svg>',
    fastFwd:
      '<svg class="ui-ico ui-ico-sm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.5 5.5l5 4.5-5 4.5V5.5zM10.5 5.5l5 4.5-5 4.5V5.5z" stroke-linejoin="round"/></svg>',
    trash:
      '<svg class="ui-ico ui-ico-sm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.5 6h11M7.5 6V4.2c0-.4.3-.7.7-.7h3.6c.4 0 .7.3.7.7V6M6.2 6l.7 9.8c0 .5.4.8.9.8h4.4c.5 0 .9-.3.9-.8L13.8 6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clip:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M14.5 9.2l-5.6 5.6a3.2 3.2 0 0 1-4.5-4.5l6.4-6.4a2.1 2.1 0 1 1 3 3l-6.4 6.4a1 1 0 0 1-1.5-1.5l5.4-5.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    doc:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3.5h6.5L15 7v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z" stroke-linejoin="round"/><path d="M11.5 3.5V7H15M7 10.5h6M7 13.5h4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pdf:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3.5h6.5L15 7v9.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z" stroke-linejoin="round"/><path d="M11.5 3.5V7H15M7 12h6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    text:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.5 5.5h11M4.5 9.5h11M4.5 13.5h7" stroke-linecap="round"/></svg>',
    sheet:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="4" width="13" height="12" rx="1.5"/><path d="M3.5 8.5h13M3.5 12.5h13M8.5 8.5v7.5" stroke-linecap="round"/></svg>',
    slide:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4.5" width="14" height="9.5" rx="1.5"/><path d="M10 14v3M7 17h6" stroke-linecap="round"/></svg>',
    mail:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4.5" width="14" height="11" rx="1.5"/><path d="M3.5 6l6.5 5 6.5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    image:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="4.5" width="13" height="11" rx="1.5"/><circle cx="7.5" cy="8.2" r="1.2"/><path d="M4.5 14l3.5-3.3 2.5 2.3 2.2-2.2 2.8 3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    table:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="4" width="13" height="12" rx="1.5"/><path d="M3.5 8h13M10 4v12" stroke-linecap="round"/></svg>',
    quote:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.5 6.5h11M4.5 10h8M4.5 13.5h9.5" stroke-linecap="round"/></svg>',
    loc:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M6 14L14 6M8.5 6H14v5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check:
      '<svg class="ui-ico ui-ico-xs" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    edit:
      '<svg class="ui-ico ui-ico-sm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M13.8 3.6l2.6 2.6-9.2 9.2H4.6v-2.6l9.2-9.2z" stroke-linejoin="round"/></svg>',
    moon:
      '<svg class="ui-ico ui-ico-sm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.8 6.8 0 1 0 8.8 8.8z" stroke-linejoin="round"/></svg>',
    sun:
      '<svg class="ui-ico ui-ico-sm" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="3.5"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" stroke-linecap="round"/></svg>',
    spin:
      '<svg class="ui-ico ui-ico-xs ui-ico-spin" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 3.5a6.5 6.5 0 1 1-4.6 1.9" stroke-linecap="round"/></svg>',
  }

  var SVG_ORCH =
    '<svg viewBox="0 0 24 24" fill="none" stroke="#8ab4f8" stroke-width="1.8" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="8"/>' +
    '<circle cx="12" cy="12" r="3" fill="#8ab4f8"/>' +
    '</svg>'

  var SVG_CLAUDE =
    '<svg viewBox="0 0 24 24" stroke="#E07B53" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<line x1="12" y1="3" x2="12" y2="21"/>' +
    '<line x1="3" y1="12" x2="21" y2="12"/>' +
    '<line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>' +
    '<line x1="18.4" y1="5.6" x2="5.6" y2="18.4"/>' +
    '</svg>'

  var EFFORT_LABELS = {
    low: { name: 'Bajo', desc: 'Rápido y económico en cuota' },
    medium: { name: 'Medio', desc: 'Equilibrio entre velocidad y calidad' },
    high: { name: 'Alto', desc: 'Razonamiento profundo' },
    xhigh: { name: 'Muy alto', desc: 'Máxima profundidad para tareas complejas' },
  }

  var FAMILY_META = [
    { key: 'neon', name: 'Gemini Neon', kind: 'gemini', isNew: true, defaultEffort: 'low' },
    { key: 'carbon', name: 'Gemini Carbon', kind: 'gemini', isNew: false, defaultEffort: 'medium' },
    { key: 'helium', name: 'Gemini Helium', kind: 'gemini', isNew: true, defaultEffort: 'medium' },
    { key: 'hydrogen', name: 'Gemini Hydrogen', kind: 'gemini', isNew: false, defaultEffort: 'medium' },
    { key: 'orchestrator', name: 'Orchestrator', kind: 'orch', isNew: true, defaultEffort: 'neon' },
    { key: 'claude-opus', name: 'Claude Opus 5.5', kind: 'claude', isNew: false, defaultEffort: 'medium' },
    { key: 'claude-sonnet', name: 'Claude Sonnet 5.5', kind: 'claude', isNew: false, defaultEffort: 'medium' },
  ]

  function newChatId() {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
  }

  var state = {
    chatId: newChatId(),
    title: '',
    conversationId: null,
    busy: false,
    abortController: null,
    selectedModelId: DEFAULT_MODEL_ID,
    rawModels: [],
    families: [],
    popoverOpen: false,
    policyOpen: false,
    plusPopOpen: false,
    skillsPopOpen: false,
    connectedOpen: false,
    historyOpen: false,
    historyScope: 'doc', // 'doc' | 'all'
    renamingChatId: null,
    theme: 'light', // 'light' | 'dark'
    editPolicy: 'ask', // 'ask' | 'auto'
    trackChangesPref: 'ask', // 'ask' | 'on' | 'off'
    crossFileEnabled: true,
    skills: [],
    mentionsCatalog: [],
    openFiles: [],
    peerOpenFiles: [],
    collabStatus: null,
    activePeerNotif: null,
    autoSyncedIds: {},
    slashOpen: false,
    slashMatches: [],
    slashIndex: 0,
    slashToken: null,
    atOpen: false,
    atMatches: [],
    atIndex: 0,
    atToken: null,
    lastOpenFilesSig: '',
    sentAttachmentsSig: '',
    resumeCandidateId: null,
    dictating: false,
    recognition: null,
    pendingApprovalResolve: null,
    sessionTokens: 0,
    usageCache: null,
    maintCache: null,
    bannerDismissed: false,
    attachments: [], // { id, name, path, size, ext, uploading }
    liveSelection: null, // latest non-empty selection from Office.js
    dismissedSig: '', // signature of liveSelection user explicitly dismissed
    pinnedQuotes: [], // user-pinned @[Quote] items for multi-quote prompts
    messages: [], // { role, text, tools?, attachments?, quotes?, isReport?, error?, timestamp }
    savedChats: [],
  }

  var messagesEl = document.getElementById('agy-messages')
  var emptyEl = document.getElementById('agy-empty')
  var inputEl = document.getElementById('agy-input')
  var quoteZoneEl = document.getElementById('quote-zone')
  var resizerEl = document.getElementById('composer-resizer')
  var sendBtn = document.getElementById('agy-send')
  var stopBtn = document.getElementById('agy-stop')
  var newBtn = document.getElementById('agy-new')
  var historyBtn = document.getElementById('agy-history-btn')
  var historyDrawer = document.getElementById('history-drawer')
  var historyClose = document.getElementById('history-close')
  var historyTabDoc = document.getElementById('history-tab-doc')
  var historyTabAll = document.getElementById('history-tab-all')
  var historyCountDoc = document.getElementById('history-count-doc')
  var historyCountAll = document.getElementById('history-count-all')
  var historyDocHint = document.getElementById('history-doc-hint')
  var historyListEl = document.getElementById('history-list')
  var themeToggleBtn = document.getElementById('theme-toggle')
  var collabBtn = document.getElementById('collab-btn')
  var collabDot = document.getElementById('collab-dot')
  var collabModal = document.getElementById('collab-modal')
  var collabTabP2p = document.getElementById('collab-tab-p2p')
  var collabTabGraph = document.getElementById('collab-tab-graph')
  var collabPaneP2p = document.getElementById('collab-pane-p2p')
  var collabPaneGraph = document.getElementById('collab-pane-graph')
  var peerAlertBanner = document.getElementById('peer-alert-banner')
  var peerAlertText = document.getElementById('peer-alert-text')
  var peerAlertSyncBtn = document.getElementById('peer-alert-sync-btn')
  var peerAlertDismissBtn = document.getElementById('peer-alert-dismiss-btn')
  var peerEnabledToggle = document.getElementById('peer-enabled-toggle')
  var peerLiveStatus = document.getElementById('peer-live-status')
  var peerNameInput = document.getElementById('peer-name-input')
  var peerLocalUrls = document.getElementById('peer-local-urls')
  var peerKeyInput = document.getElementById('peer-key-input')
  var peerUrlInput = document.getElementById('peer-url-input')
  var peerFolderInput = document.getElementById('peer-folder-input')
  var peerFoldersList = document.getElementById('peer-folders-list')
  var peerAutosyncToggle = document.getElementById('peer-autosync-toggle')
  var peerGraphFilterToggle = document.getElementById('peer-graphfilter-toggle')
  var peerSaveMsg = document.getElementById('peer-save-msg')
  var peerRemoteItems = document.getElementById('peer-remote-items')
  var inviteEmailInput = document.getElementById('invite-email-input')
  var inviteResultBox = document.getElementById('invite-result-box')
  var invite2faCode = document.getElementById('invite-2fa-code')
  var inviteTokenPreview = document.getElementById('invite-token-preview')
  var inviteMailtoLink = document.getElementById('invite-mailto-link')
  var acceptInviteInput = document.getElementById('accept-invite-input')
  var accept2faInput = document.getElementById('accept-2fa-input')
  var acceptInviteMsg = document.getElementById('accept-invite-msg')
  var graphStatusText = document.getElementById('graph-status-text')
  var graphDisconnectBtn = document.getElementById('graph-disconnect-btn')
  var graphClientIdInput = document.getElementById('graph-client-id')
  var graphTenantIdInput = document.getElementById('graph-tenant-id')
  var graphConnectBtn = document.getElementById('graph-connect-btn')
  var graphRefreshBtn = document.getElementById('graph-refresh-btn')
  var graphDeviceBox = document.getElementById('graph-device-box')
  var graphDeviceCode = document.getElementById('graph-device-code')
  var graphDeviceMsg = document.getElementById('graph-device-msg')
  var graphDeviceLink = document.getElementById('graph-device-link')
  var graphMsg = document.getElementById('graph-msg')
  var graphSharedList = document.getElementById('graph-shared-list')

  var connectedBtn = document.getElementById('connected-files-btn')
  var connectedCountEl = document.getElementById('connected-files-count')
  var connectedDrawer = document.getElementById('connected-drawer')
  var connectedListEl = document.getElementById('connected-list')
  var connectedRefreshBtn = document.getElementById('connected-refresh')

  var plusBtn = document.getElementById('composer-plus-btn')
  var atBtn = document.getElementById('composer-at-btn')
  var plusPopover = document.getElementById('plus-popover')
  var dictateBtn = document.getElementById('agy-dictate-btn')
  var policyTrigger = document.getElementById('policy-trigger')
  var policyPopover = document.getElementById('policy-popover')
  var instTitleEl = document.getElementById('inst-section-title')
  var instInputEl = document.getElementById('persistent-inst-input')
  var instSaveBtn = document.getElementById('persistent-inst-save')
  var instMsgEl = document.getElementById('persistent-inst-msg')
  var resumeBanner = document.getElementById('resume-banner')
  var resumeBannerText = document.getElementById('resume-banner-text')
  var resumeContinueBtn = document.getElementById('resume-continue-btn')
  var resumeDismissBtn = document.getElementById('resume-dismiss-btn')
  var skillsPopover = document.getElementById('skills-popover')
  var skillsPopTitle = document.getElementById('skills-pop-title')
  var skillsPopSearch = document.getElementById('skills-pop-search')
  var skillsPopList = document.getElementById('skills-pop-list')
  var slashAcEl = document.getElementById('slash-autocomplete')
  var slashAcLabel = document.getElementById('slash-ac-label')
  var slashAcList = document.getElementById('slash-ac-list')
  var atAcEl = document.getElementById('at-autocomplete')
  var atAcLabel = document.getElementById('at-ac-label')
  var atAcList = document.getElementById('at-ac-list')
  var detectedSkillsBar = document.getElementById('detected-skills-bar')
  var emptyTitleEl = document.getElementById('empty-title')
  var emptySkillsPills = document.getElementById('empty-skills-pills')
  var openSkillsEmptyBtn = document.getElementById('open-skills-manager-empty')
  var policyTcDivider = document.getElementById('policy-tc-divider')
  var policyTcSection = document.getElementById('policy-tc-section')
  var openAppsList = document.getElementById('open-apps-list')
  var crossFileToggle = document.getElementById('cross-file-toggle')
  var tcPrefSelect = document.getElementById('tc-pref-select')
  var checkPolicyAsk = document.getElementById('check-policy-ask')
  var checkPolicyAuto = document.getElementById('check-policy-auto')

  var approvalOverlay = document.getElementById('approval-overlay')
  var approvalHeading = document.getElementById('approval-heading')
  var approvalCrossAlert = document.getElementById('approval-cross-alert')
  var approvalSubtitle = document.getElementById('approval-subtitle')
  var approvalDangerBox = document.getElementById('approval-danger-box')
  var approvalDangerList = document.getElementById('approval-danger-list')
  var approvalEditsBox = document.getElementById('approval-edits-box')
  var approvalEditsList = document.getElementById('approval-edits-list')
  var approvalTcRow = document.getElementById('approval-tc-row')
  var approvalTcCheck = document.getElementById('approval-tc-check')
  var approvalDenyBtn = document.getElementById('approval-deny')
  var approvalAlwaysBtn = document.getElementById('approval-always')
  var approvalAlwaysLabel = document.getElementById('approval-always-label')
  var approvalOnceBtn = document.getElementById('approval-once')

  var skillsModal = document.getElementById('skills-modal')
  var skillCmdInput = document.getElementById('skill-cmd-input')
  var skillTitleInput = document.getElementById('skill-title-input')
  var skillPromptInput = document.getElementById('skill-prompt-input')
  var skillFormMsg = document.getElementById('skill-form-msg')
  var skillsSectionLabel = document.getElementById('skills-section-label')
  var skillsSearchInput = document.getElementById('skills-search-input')
  var skillsManageList = document.getElementById('skills-manage-list')

  var contextBar = document.getElementById('context-bar')
  var contextCountEl = document.getElementById('context-count')
  var contextAddBtn = document.getElementById('context-add-btn')
  var fileInput = document.getElementById('agy-file-input')
  var attachmentsBar = document.getElementById('agy-attachments')
  var dropOverlay = document.getElementById('drop-overlay')

  var updateBanner = document.getElementById('update-banner')
  var updateBannerTitle = document.getElementById('update-banner-title')
  var updateBannerSub = document.getElementById('update-banner-sub')
  var bannerUpdateBtn = document.getElementById('banner-update-btn')
  var bannerDismissBtn = document.getElementById('banner-dismiss-btn')

  var modelTrigger = document.getElementById('model-trigger')
  var triggerIcon = document.getElementById('model-trigger-icon')
  var triggerName = document.getElementById('model-trigger-name')
  var triggerEffort = document.getElementById('model-trigger-effort')

  var popover = document.getElementById('model-popover')
  var viewMain = document.getElementById('pop-view-main')
  var viewEffort = document.getElementById('pop-view-effort')
  var viewUsage = document.getElementById('pop-view-usage')
  var viewMaint = document.getElementById('pop-view-maint')
  var familyListEl = document.getElementById('pop-family-list')
  var effortTitleEl = document.getElementById('pop-effort-title')
  var effortListEl = document.getElementById('pop-effort-list')
  var usageBodyEl = document.getElementById('pop-usage-body')
  var usagePillEl = document.getElementById('pop-usage-pill')
  var maintPillEl = document.getElementById('pop-maint-pill')
  var maintBodyEl = document.getElementById('pop-maint-body')
  var updateFeedbackEl = document.getElementById('pop-update-feedback')

  function applyTheme(theme, persist) {
    var next = theme === 'dark' ? 'dark' : 'light'
    state.theme = next
    if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark')
    else document.documentElement.removeAttribute('data-theme')
    if (themeToggleBtn) {
      themeToggleBtn.innerHTML = next === 'dark' ? ICONS.sun : ICONS.moon
      themeToggleBtn.title = next === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
    }
    if (persist) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch (_e) {}
    }
  }

  ;(function initTheme() {
    var saved = 'light'
    try {
      var raw = window.localStorage.getItem(THEME_STORAGE_KEY)
      if (raw === 'dark' || raw === 'light') saved = raw
    } catch (_e) {}
    applyTheme(saved, false)
    window.addEventListener('storage', (e) => {
      if (e && e.key === THEME_STORAGE_KEY && (e.newValue === 'dark' || e.newValue === 'light')) {
        applyTheme(e.newValue, false)
      }
    })
  })()

  function authHeaders(extra) {
    var headers = Object.assign({}, extra || {})
    if (typeof window.__BRIDGE_TOKEN__ === 'string' && window.__BRIDGE_TOKEN__) {
      headers['X-Bridge-Token'] = window.__BRIDGE_TOKEN__
    }
    return headers
  }

  function iconHtml(kind) {
    if (kind === 'claude') return SVG_CLAUDE
    if (kind === 'orch') return SVG_ORCH
    return IMG_GEMINI
  }

  function fileBadgeIcon(ext) {
    if (ext === '.pdf') return ICONS.pdf
    if (ext === '.md' || ext === '.markdown' || ext === '.txt') return ICONS.text
    if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') return ICONS.sheet
    if (ext === '.docx' || ext === '.doc') return ICONS.doc
    if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp' || ext === '.gif') return ICONS.image
    return ICONS.clip
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return (bytes || 0) + ' B'
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  function currentHostInfo() {
    var hostName = window.__OFFICE_HOST__ || 'Office'
    var docUrl = ''
    try {
      if (typeof detectHost === 'function') {
        var h = detectHost()
        if (h && h.name) hostName = h.name
      }
    } catch (_e) {}
    try {
      if (window.Office && Office.context && Office.context.document && Office.context.document.url) {
        docUrl = Office.context.document.url
      }
    } catch (_e) {}
    return { host: hostName, documentUrl: docUrl }
  }

  function scrollBottom() {
    messagesEl.scrollTop = messagesEl.scrollHeight
  }

  function setBusy(busy) {
    state.busy = busy
    window.__AGY_TURN_ACTIVE_HERE__ = busy
    sendBtn.disabled = busy
    sendBtn.classList.toggle('hidden', busy)
    stopBtn.classList.toggle('hidden', !busy)
    modelTrigger.disabled = busy
    if (plusBtn) plusBtn.disabled = busy
    if (atBtn) atBtn.disabled = busy
    contextAddBtn.disabled = busy
    if (busy) {
      closeAllPopovers()
    }
  }

  function closePlusPopover() {
    state.plusPopOpen = false
    if (plusPopover) plusPopover.classList.add('hidden')
    if (plusBtn) plusBtn.classList.remove('active')
  }

  function openPlusPopover() {
    closeAllPopovers()
    state.plusPopOpen = true
    if (plusPopover) plusPopover.classList.remove('hidden')
    if (plusBtn) plusBtn.classList.add('active')
  }

  function closeAllPopovers() {
    closePopover()
    closePolicyPopover()
    closePlusPopover()
    closeSkillsPopover()
    closeSlashAutocomplete()
    closeAtAutocomplete()
    closeConnectedDrawer()
    closeHistory()
  }

  function fileDisplayName(file) {
    if (!file) return 'Documento'
    var raw = file.filePath || file.id || 'Sin título'
    if (String(raw).indexOf('outlook:') === 0) return String(raw).slice(8)
    var parts = String(raw).split(/[\\/]/)
    return parts[parts.length - 1] || raw
  }

  function hostIcon(host) {
    if (host === 'Excel') return ICONS.sheet
    if (host === 'PowerPoint') return ICONS.slide
    if (host === 'Outlook') return ICONS.mail
    return ICONS.doc
  }

  function backgroundOpenFiles() {
    if (!state.crossFileEnabled) return []
    var myId = window.__OFFICE_DOC_ID__ || ''
    return (state.openFiles || []).filter((f) => f && f.ready && (!myId || f.id !== myId))
  }

  function renderConnectedDrawer() {
    var openAll = state.openFiles || []
    var peerOpen = state.peerOpenFiles || []
    var bgOpen = backgroundOpenFiles()
    var myId = window.__OFFICE_DOC_ID__ || ''
    var peerModeOn = Boolean(state.collabStatus && state.collabStatus.config && state.collabStatus.config.enabled)
    var totalCount = openAll.length + peerOpen.length + state.attachments.length
    connectedCountEl.textContent = String(Math.max(1, totalCount))

    connectedListEl.innerHTML = ''

    var openHeader = document.createElement('div')
    openHeader.className = 'connected-group-label'
    openHeader.textContent = 'Abiertos en tu Office (' + openAll.length + ')'
    connectedListEl.appendChild(openHeader)

    if (!openAll.length) {
      var emptyOpen = document.createElement('div')
      emptyOpen.className = 'connected-item'
      emptyOpen.textContent = 'Solo este documento activo'
      connectedListEl.appendChild(emptyOpen)
    } else {
      openAll.forEach((f) => {
        var isCurrent = Boolean(myId && f.id === myId)
        var row = document.createElement('div')
        row.className = 'connected-item'
        row.innerHTML =
          '<span class="connected-item-left">' +
          '<span>' +
          hostIcon(f.host) +
          '</span>' +
          '<span class="connected-item-name" title="' +
          escapeHtml(f.filePath || f.id) +
          '"></span>' +
          '</span>'
        row.querySelector('.connected-item-name').textContent = fileDisplayName(f)

        var rightWrap = document.createElement('span')
        rightWrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;flex-shrink:0;'

        if (peerModeOn) {
          var shareBtn = document.createElement('button')
          shareBtn.type = 'button'
          shareBtn.className = 'btn-skill-use'
          var isShared = Boolean(f.sharedReason)
          shareBtn.textContent = isShared ? 'Compartido' : 'Privado'
          shareBtn.title = isShared
            ? 'Visible para tu par (' + f.sharedReason + '). Clic para cambiar.'
            : 'Solo visible en tu PC. Clic para compartir con tu par.'
          shareBtn.addEventListener('click', (e) => {
            e.stopPropagation()
            toggleLocalFileShare(f.id, !isShared)
          })
          rightWrap.appendChild(shareBtn)
        }

        var badge = document.createElement('span')
        badge.className = 'source-badge ' + (isCurrent ? 'current' : 'bg-open')
        badge.textContent = isCurrent ? 'Actual' : state.crossFileEnabled ? 'Abierto' : 'Pausado'
        rightWrap.appendChild(badge)
        row.appendChild(rightWrap)
        connectedListEl.appendChild(row)
      })
    }

    if (peerOpen.length > 0) {
      var peerHeader = document.createElement('div')
      peerHeader.className = 'connected-group-label'
      peerHeader.textContent = 'Abiertos en equipo par (' + peerOpen.length + ')'
      connectedListEl.appendChild(peerHeader)

      peerOpen.forEach((pf) => {
        var row = document.createElement('div')
        row.className = 'connected-item'
        row.innerHTML =
          '<span class="connected-item-left">' +
          '<span>' +
          hostIcon(pf.host) +
          '</span>' +
          '<span class="connected-item-name"></span>' +
          '</span>'
        row.querySelector('.connected-item-name').textContent = pf.fileName || pf.id

        var readBtn = document.createElement('button')
        readBtn.type = 'button'
        readBtn.className = 'btn-skill-use'
        readBtn.textContent = 'Leer · ' + (pf.peerName || 'Par')
        readBtn.title = 'Cargar instantánea de solo lectura en tu contexto sin abrir el archivo'
        readBtn.addEventListener('click', () => loadPeerOpenDocIntoChat(pf.id, readBtn))
        row.appendChild(readBtn)
        connectedListEl.appendChild(row)
      })
    }

    var attHeader = document.createElement('div')
    attHeader.className = 'connected-group-label'
    attHeader.textContent = 'Adjuntos locales y compartidos (' + state.attachments.length + ')'
    connectedListEl.appendChild(attHeader)

    if (!state.attachments.length) {
      var emptyAtt = document.createElement('div')
      emptyAtt.className = 'connected-item'
      emptyAtt.innerHTML = '<span style="color:var(--muted);font-size:11.5px;">Ningún archivo adjunto todavía</span>'
      connectedListEl.appendChild(emptyAtt)
    } else {
      state.attachments.forEach((a) => {
        var row = document.createElement('div')
        row.className = 'connected-item'
        row.innerHTML =
          '<span class="connected-item-left">' +
          '<span>' +
          fileBadgeIcon(a.ext || '') +
          '</span>' +
          '<span class="connected-item-name"></span>' +
          '</span>' +
          '<span class="source-badge attached">' +
          escapeHtml(a.sourceLabel || 'Adjunto') +
          '</span>'
        row.querySelector('.connected-item-name').textContent = a.name
        connectedListEl.appendChild(row)
      })
    }

    if (bgOpen.length >= 0) {
      renderAttachments()
    }
  }

  function openConnectedDrawer() {
    if (state.busy) return
    closePopover()
    closePolicyPopover()
    closeSkillsPopover()
    closeHistory()
    state.connectedOpen = true
    connectedDrawer.classList.remove('hidden')
    connectedBtn.classList.add('active')
    connectedBtn.setAttribute('aria-expanded', 'true')
    loadOpenFiles()
  }

  function closeConnectedDrawer() {
    state.connectedOpen = false
    connectedDrawer.classList.add('hidden')
    connectedBtn.classList.remove('active')
    connectedBtn.setAttribute('aria-expanded', 'false')
  }

  /* ---- Edit Policy, Track Changes & Cross-File Controls ---- */
  function syncPolicyGlobals() {
    window.__AGY_EDIT_POLICY__ = state.editPolicy
    window.__AGY_TRACK_CHANGES_PREF__ = state.trackChangesPref
    policyTrigger.innerHTML = state.editPolicy === 'ask' ? ICONS.shield : ICONS.fastFwd
    policyTrigger.title =
      state.editPolicy === 'ask'
        ? 'Pedir permiso antes de editar (clic para cambiar o ver archivos abiertos)'
        : 'Aceptar todas las ediciones (clic para cambiar o ver archivos abiertos)'
    checkPolicyAsk.classList.toggle('hidden', state.editPolicy !== 'ask')
    checkPolicyAuto.classList.toggle('hidden', state.editPolicy !== 'auto')
    tcPrefSelect.value = state.trackChangesPref
    crossFileToggle.checked = state.crossFileEnabled
    var isWord = currentHostInfo().host === 'Word'
    if (policyTcDivider) policyTcDivider.classList.toggle('hidden', !isWord)
    if (policyTcSection) policyTcSection.classList.toggle('hidden', !isWord)
  }

  ;(function loadPolicyPrefs() {
    try {
      var ep = window.localStorage.getItem(EDIT_POLICY_KEY)
      if (ep === 'ask' || ep === 'auto') state.editPolicy = ep
      var tc = window.localStorage.getItem(TC_PREF_KEY)
      if (tc === 'ask' || tc === 'on' || tc === 'off') state.trackChangesPref = tc
      var cf = window.localStorage.getItem(CROSS_FILE_KEY)
      if (cf === '0') state.crossFileEnabled = false
      else if (cf === '1') state.crossFileEnabled = true
    } catch (_e) {}
    syncPolicyGlobals()
  })()

  function setEditPolicy(val) {
    state.editPolicy = val === 'auto' ? 'auto' : 'ask'
    try {
      window.localStorage.setItem(EDIT_POLICY_KEY, state.editPolicy)
    } catch (_e) {}
    syncPolicyGlobals()
  }

  function renderOpenApps() {
    var byHost = { Word: [], Excel: [], PowerPoint: [], Outlook: [] }
    ;(state.openFiles || []).forEach((f) => {
      if (byHost[f.host]) byHost[f.host].push(f)
    })
    openAppsList.innerHTML = ''
    ;['Word', 'Excel', 'PowerPoint', 'Outlook'].forEach((h) => {
      var list = byHost[h]
      var connected = list.length > 0
      var row = document.createElement('div')
      row.className = 'open-app-row' + (connected ? '' : ' inactive')
      row.innerHTML =
        '<span>' +
        (connected ? '<span class="open-app-ok">✓</span> ' : '○ ') +
        'Gemini for ' +
        h +
        '</span>' +
        '<span class="open-app-count">' +
        (connected ? list.length + (list.length === 1 ? ' abierto' : ' abiertos') : 'Inactivo') +
        '</span>'
      openAppsList.appendChild(row)
    })
  }

  function loadOpenFiles(forceRender) {
    fetch('/agy/open-files', { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        var nextFiles = data && Array.isArray(data.files) ? data.files : []
        var nextPeerFiles = data && Array.isArray(data.peerFiles) ? data.peerFiles : []
        var sig =
          JSON.stringify(nextFiles) +
          '|' +
          JSON.stringify(nextPeerFiles) +
          '|' +
          (window.__OFFICE_DOC_ID__ || '') +
          '|' +
          (state.crossFileEnabled ? '1' : '0')
        if (!forceRender && sig === state.lastOpenFilesSig) return
        state.lastOpenFilesSig = sig
        state.openFiles = nextFiles
        state.peerOpenFiles = nextPeerFiles
        renderOpenApps()
        renderConnectedDrawer()
      })
      .catch(() => {
        if (forceRender) {
          renderOpenApps()
          renderConnectedDrawer()
        }
      })
  }

  function loadPersistentInstructions() {
    var host = currentHostInfo().host || 'Word'
    instTitleEl.textContent = 'Instrucciones persistentes (' + host + ')'
    instInputEl.placeholder =
      host === 'Excel'
        ? 'Ej.: Separador de miles, entradas en azul y fórmulas en negro, moneda EUR…'
        : host === 'PowerPoint'
          ? 'Ej.: Títulos orientados a conclusiones, máximo 4 puntos por diapositiva…'
          : host === 'Outlook'
            ? 'Ej.: Respuestas concisas y cordiales en español, firma profesional breve…'
            : 'Ej.: Usa español neutro, formato APA 7 e interlineado 1.5…'
    instMsgEl.textContent = ''
    fetch('/agy/instructions?host=' + encodeURIComponent(host), { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        instInputEl.value = (data && data.instructions) || ''
      })
      .catch(() => {})
  }

  function savePersistentInstructions() {
    var host = currentHostInfo().host || 'Word'
    instMsgEl.textContent = 'Guardando…'
    fetch('/agy/instructions', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ host: host, instructions: instInputEl.value }),
    })
      .then((res) => res.json())
      .then(() => {
        instMsgEl.textContent = '✓ Guardado para ' + host
        setTimeout(() => {
          instMsgEl.textContent = ''
        }, 2000)
      })
      .catch(() => {
        instMsgEl.textContent = 'Error al guardar'
      })
  }

  function openPolicyPopover() {
    closePopover()
    closeSkillsPopover()
    closeConnectedDrawer()
    closeHistory()
    state.policyOpen = true
    policyPopover.classList.remove('hidden')
    policyTrigger.classList.add('active')
    syncPolicyGlobals()
    loadOpenFiles(true)
    loadPersistentInstructions()
  }

  function closePolicyPopover() {
    state.policyOpen = false
    policyPopover.classList.add('hidden')
    policyTrigger.classList.remove('active')
  }

  /* ---- Real Approval Modal (called directly by app.js before mutating Office) ---- */
  function settleApproval(decision) {
    var resolver = state.pendingApprovalResolve
    state.pendingApprovalResolve = null
    approvalOverlay.classList.add('hidden')
    if (resolver) resolver(decision)
  }

  window.__AGY_REQUEST_APPROVAL__ = (req) => {
    return new Promise((resolve) => {
      state.pendingApprovalResolve = resolve
      var hostName = (req && req.host) || 'Office'
      var isCross = Boolean(req && req.isCrossDoc)
      var destructive = req && Array.isArray(req.destructive) ? req.destructive : []
      var isDestructive = destructive.length > 0
      var edits = req && Array.isArray(req.edits) ? req.edits : []

      approvalHeading.textContent = isCross ? 'Aviso: cambio en otro documento' : 'Permiso requerido'
      approvalCrossAlert.classList.toggle('hidden', !isCross)
      approvalSubtitle.textContent =
        'Gemini quiere ' +
        (isDestructive ? 'eliminar o modificar contenido en ' : 'editar tu documento de ') +
        hostName +
        (req && req.docId ? ' (' + req.docId + ')' : '')

      // Red "Potential data loss" box for destructive operations
      approvalDangerBox.classList.toggle('hidden', !isDestructive)
      approvalDangerList.innerHTML = ''
      destructive.forEach((label) => {
        var li = document.createElement('li')
        li.textContent = label
        approvalDangerList.appendChild(li)
      })

      // Regular pending edits box
      var showNormalEdits = edits.length > 0 || !isDestructive
      approvalEditsBox.classList.toggle('hidden', !showNormalEdits)
      approvalEditsList.innerHTML = ''
      var listToRender = edits.length ? edits : ['Modificar contenido del documento']
      listToRender.forEach((label) => {
        var li = document.createElement('li')
        li.textContent = label
        approvalEditsList.appendChild(li)
      })

      // Label middle button "Permitir siempre (peligroso)" when destructive
      approvalAlwaysLabel.textContent = isDestructive ? 'Permitir siempre (peligroso)' : 'Permitir siempre'
      approvalAlwaysBtn.classList.toggle('btn-perm-danger', isDestructive)
      approvalAlwaysBtn.dataset.dangerous = isDestructive ? '1' : '0'

      var showTc = hostName === 'Word'
      approvalTcRow.classList.toggle('hidden', !showTc)
      if (showTc) {
        approvalTcCheck.checked = state.trackChangesPref !== 'off'
      }

      approvalOverlay.classList.remove('hidden')
      approvalOnceBtn.focus()
    })
  }

  approvalDenyBtn.addEventListener('click', () => settleApproval({ allow: false }))
  approvalOnceBtn.addEventListener('click', () =>
    settleApproval({
      allow: true,
      mode: 'once',
      trackChanges: approvalTcRow.classList.contains('hidden') ? null : approvalTcCheck.checked ? 'on' : 'off',
    }),
  )
  approvalAlwaysBtn.addEventListener('click', () => {
    setEditPolicy('auto')
    if (approvalAlwaysBtn.dataset.dangerous === '1') {
      window.__AGY_ALLOW_DANGEROUS__ = true
    }
    settleApproval({
      allow: true,
      mode: 'always',
      trackChanges: approvalTcRow.classList.contains('hidden') ? null : approvalTcCheck.checked ? 'on' : 'off',
    })
  })

  /* ---- Skills System (Full GitHub Catalog + Multi-Skill + Inline / Autocomplete) ---- */
  function runSkill(skill) {
    closeSkillsPopover()
    closeSlashAutocomplete()
    if (!skill) return
    void sendMessage(skill.command, skill.command + ' · ' + (skill.title || ''), false)
  }

  function insertSkillAtCaret(skill) {
    if (!skill) return
    closeSkillsPopover()
    closeSlashAutocomplete()
    var val = inputEl.value
    var start = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : val.length
    var end = typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : val.length
    var before = val.slice(0, start)
    var after = val.slice(end)
    var prefix = before && !/[\s([{"']$/.test(before) ? ' ' : ''
    var inserted = prefix + skill.command + ' '
    inputEl.value = before + inserted + after
    var nextPos = before.length + inserted.length
    inputEl.focus()
    try {
      inputEl.setSelectionRange(nextPos, nextPos)
    } catch (_e) {}
    renderDetectedSkillsBar()
  }

  function isFeaturedForHost(skill, hostName) {
    if (!skill) return false
    var target =
      hostName === 'Excel' || hostName === 'PowerPoint' || hostName === 'Word' || hostName === 'Outlook'
        ? hostName
        : 'Word'
    if (Array.isArray(skill.featuredHosts) && skill.featuredHosts.length > 0) {
      return skill.featuredHosts.indexOf(target) !== -1
    }
    return target === 'Word' && Boolean(skill.featured)
  }

  function filterSkillsByQuery(rawQuery) {
    var host = currentHostInfo().host
    var q = String(rawQuery || '').trim().toLowerCase().replace(/^\/+/, '')
    if (!q) {
      return state.skills.slice().sort((a, b) => {
        var fa = isFeaturedForHost(a, host) ? 1 : 0
        var fb = isFeaturedForHost(b, host) ? 1 : 0
        if (fa !== fb) return fb - fa
        if (Boolean(a.builtin) !== Boolean(b.builtin)) return a.builtin ? 1 : -1
        return a.command.localeCompare(b.command)
      })
    }
    var scored = []
    state.skills.forEach((s) => {
      var cmd = (s.command || '').toLowerCase().replace(/^\/+/, '')
      var title = (s.title || '').toLowerCase()
      var cat = (s.category || '').toLowerCase()
      var desc = (s.description || '').toLowerCase()
      var score = -1
      if (cmd === q) score = 100
      else if (cmd.indexOf(q) === 0) score = 80
      else if (cmd.indexOf(q) !== -1) score = 60
      else if (title.indexOf(q) !== -1) score = 40
      else if (cat.indexOf(q) !== -1) score = 25
      else if (desc.indexOf(q) !== -1) score = 15
      if (score > 0) {
        if (isFeaturedForHost(s, host)) score += 8
        scored.push({ skill: s, score: score })
      }
    })
    scored.sort((a, b) => b.score - a.score || a.skill.command.localeCompare(b.skill.command))
    return scored.map((x) => x.skill)
  }

  function detectSkillsInText(text) {
    if (!text || text.indexOf('/') === -1) return []
    var byCmd = {}
    state.skills.forEach((s) => {
      byCmd[s.command.toLowerCase()] = s
    })
    var found = []
    var seen = {}
    var re = /(?:^|[\s([{"'])(\/[a-z0-9][a-z0-9_-]{1,39})(?=$|[\s.,;:!?)\]}"'])/gi
    var m
    while ((m = re.exec(text)) !== null) {
      var cmd = m[1].toLowerCase()
      if (!seen[cmd] && byCmd[cmd]) {
        seen[cmd] = true
        found.push(byCmd[cmd])
      }
    }
    return found
  }

  function allAvailableMentions() {
    var list = (state.mentionsCatalog || []).slice()
    var seen = {}
    list.forEach((m) => {
      seen[(m.handle || '').toLowerCase()] = true
    })
    // Include currently attached local files
    state.attachments.forEach((a) => {
      if (!a || a.uploading || !a.name) return
      var clean = a.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '_')
        .replace(/^[_.-]+|[_.-]+$/g, '')
        .slice(0, 32)
      var h = '@' + (clean || 'adjunto')
      if (!seen[h.toLowerCase()]) {
        seen[h.toLowerCase()] = true
        list.push({
          handle: h,
          kind: 'attachment',
          label: a.name,
          subtitle: a.sourceLabel || 'Archivo adjunto en el chat',
          category: 'Adjunto',
        })
      }
    })
    if (activeLiveSelection()) {
      list.unshift({
        handle: '@Seleccion',
        kind: 'selection',
        label: 'Selección activa',
        subtitle: selectionLocationText(activeLiveSelection()),
        category: 'Selección',
      })
    }
    return list
  }

  function detectMentionsInText(text) {
    if (!text || text.indexOf('@') === -1) return []
    var all = allAvailableMentions()
    var byHandle = {}
    all.forEach((m) => {
      byHandle[(m.handle || '').toLowerCase()] = m
    })
    var found = []
    var seen = {}
    var re = /(?:^|[\s([{"'])(@[a-zA-Z0-9._-]{2,40})(?=$|[\s.,;:!?)\]}"'])/g
    var m
    while ((m = re.exec(text)) !== null) {
      var h = m[1].toLowerCase()
      if (!seen[h] && byHandle[h]) {
        seen[h] = true
        found.push(byHandle[h])
      }
    }
    return found
  }

  function renderDetectedSkillsBar() {
    var matchedSkills = detectSkillsInText(inputEl.value)
    var matchedMentions = detectMentionsInText(inputEl.value)
    detectedSkillsBar.innerHTML = ''
    if (!matchedSkills.length && !matchedMentions.length) {
      detectedSkillsBar.classList.add('hidden')
      return
    }
    detectedSkillsBar.classList.remove('hidden')
    if (matchedSkills.length) {
      var lbl = document.createElement('span')
      lbl.className = 'detected-skills-label'
      lbl.textContent = matchedSkills.length === 1 ? 'Skill:' : 'Skills (' + matchedSkills.length + '):'
      detectedSkillsBar.appendChild(lbl)
      matchedSkills.forEach((s) => {
        var chip = document.createElement('span')
        chip.className = 'detected-skill-chip'
        chip.title = s.title + (s.description ? ' — ' + s.description : '')
        chip.textContent = s.command
        detectedSkillsBar.appendChild(chip)
      })
    }
    if (matchedMentions.length) {
      var mlbl = document.createElement('span')
      mlbl.className = 'detected-skills-label'
      mlbl.textContent = matchedMentions.length === 1 ? 'Mención:' : 'Menciones (' + matchedMentions.length + '):'
      detectedSkillsBar.appendChild(mlbl)
      matchedMentions.forEach((mn) => {
        var mchip = document.createElement('span')
        mchip.className = 'detected-mention-chip'
        mchip.title = mn.label + (mn.subtitle ? ' — ' + mn.subtitle : '')
        mchip.textContent = mn.handle
        detectedSkillsBar.appendChild(mchip)
      })
    }
  }

  /* ---- Inline @ Mention Autocomplete (Personas, Outlook, P2P, Archivos) ---- */
  function loadMentionsCatalog() {
    fetch('/agy/mentions', { headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d && Array.isArray(d.mentions)) {
          state.mentionsCatalog = d.mentions
          if (state.atOpen) updateAtAutocomplete()
          renderDetectedSkillsBar()
        }
      })
      .catch(() => {})
  }

  function getActiveAtToken() {
    var val = inputEl.value
    var pos = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : val.length
    var endPos = typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : pos
    if (pos !== endPos) return null
    var before = val.slice(0, pos)
    var m = before.match(/(?:^|[\s([{"'])(@[a-zA-Z0-9._-]*)$/)
    if (!m) return null
    var rawToken = m[1]
    return {
      query: rawToken.slice(1),
      start: pos - rawToken.length,
      end: pos,
    }
  }

  function filterMentionsByQuery(rawQuery) {
    var q = String(rawQuery || '').trim().toLowerCase().replace(/^@+/, '')
    var all = allAvailableMentions()
    if (!q) return all
    return all.filter((m) => {
      var h = (m.handle || '').toLowerCase()
      var lbl = (m.label || '').toLowerCase()
      var sub = (m.subtitle || '').toLowerCase()
      var cat = (m.category || '').toLowerCase()
      return h.indexOf(q) !== -1 || lbl.indexOf(q) !== -1 || sub.indexOf(q) !== -1 || cat.indexOf(q) !== -1
    })
  }

  function closeAtAutocomplete() {
    state.atOpen = false
    state.atMatches = []
    state.atIndex = 0
    state.atToken = null
    if (atAcEl) atAcEl.classList.add('hidden')
    if (atBtn) atBtn.classList.remove('active')
  }

  function acceptAtMention(item) {
    if (!item || !state.atToken) return
    var tok = state.atToken
    var val = inputEl.value
    var before = val.slice(0, tok.start)
    var after = val.slice(tok.end)
    var trailingSpace = after.startsWith(' ') ? '' : ' '
    inputEl.value = before + item.handle + trailingSpace + after
    var nextPos = before.length + item.handle.length + 1
    closeAtAutocomplete()
    inputEl.focus()
    try {
      inputEl.setSelectionRange(nextPos, nextPos)
    } catch (_e) {}
    renderDetectedSkillsBar()
  }

  function renderAtAutocompleteList() {
    if (!atAcList) return
    atAcList.innerHTML = ''
    var total = state.atMatches.length
    var visible = state.atMatches.slice(0, 20)
    if (atAcLabel) {
      atAcLabel.textContent =
        total === 0
          ? 'Sin personas o archivos coincidentes'
          : 'Etiquetar (@) · ' + total + (total === 1 ? ' resultado' : ' resultados')
    }
    if (!visible.length) {
      var emptyRow = document.createElement('div')
      emptyRow.className = 'history-empty'
      emptyRow.style.padding = '10px'
      emptyRow.textContent = 'Conecta P2P, Outlook o adjunta archivos para etiquetarlos con @.'
      atAcList.appendChild(emptyRow)
      return
    }
    visible.forEach((m, idx) => {
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'slash-ac-item' + (idx === state.atIndex ? ' selected' : '')
      btn.setAttribute('role', 'option')

      var top = document.createElement('div')
      top.className = 'slash-ac-top'
      var left = document.createElement('span')
      var hSpan = document.createElement('span')
      hSpan.className = 'at-ac-handle'
      hSpan.textContent = m.handle
      left.appendChild(hSpan)
      if (m.label && '@' + m.label !== m.handle) {
        var lblSpan = document.createElement('span')
        lblSpan.className = 'slash-ac-title'
        lblSpan.textContent = m.label
        left.appendChild(lblSpan)
      }
      top.appendChild(left)
      if (m.category) {
        var catSpan = document.createElement('span')
        catSpan.className = 'slash-ac-cat'
        catSpan.textContent = m.category
        top.appendChild(catSpan)
      }
      btn.appendChild(top)
      if (m.subtitle) {
        var sub = document.createElement('div')
        sub.className = 'slash-ac-desc'
        sub.textContent = m.subtitle
        btn.appendChild(sub)
      }
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault()
        acceptAtMention(m)
      })
      atAcList.appendChild(btn)
    })
    var activeEl = atAcList.children[state.atIndex]
    if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' })
  }

  function updateAtAutocomplete() {
    var tok = getActiveAtToken()
    if (!tok) {
      if (state.atOpen) closeAtAutocomplete()
      return
    }
    closePopover()
    closePolicyPopover()
    closePlusPopover()
    closeSkillsPopover()
    closeSlashAutocomplete()
    state.atToken = tok
    state.atMatches = filterMentionsByQuery(tok.query)
    state.atIndex = 0
    state.atOpen = true
    if (atAcEl) atAcEl.classList.remove('hidden')
    if (atBtn) atBtn.classList.add('active')
    renderAtAutocompleteList()
  }

  function triggerAtInsert() {
    closeAllPopovers()
    loadMentionsCatalog()
    var val = inputEl.value
    var pos = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : val.length
    var before = val.slice(0, pos)
    var after = val.slice(pos)
    var prefix = before && !/[\s([{"']$/.test(before) ? ' ' : ''
    inputEl.value = before + prefix + '@' + after
    var nextPos = before.length + prefix.length + 1
    inputEl.focus()
    try {
      inputEl.setSelectionRange(nextPos, nextPos)
    } catch (_e) {}
    updateAtAutocomplete()
  }

  function getActiveSlashToken() {
    var val = inputEl.value
    var pos = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : val.length
    var endPos = typeof inputEl.selectionEnd === 'number' ? inputEl.selectionEnd : pos
    if (pos !== endPos) return null
    var before = val.slice(0, pos)
    var m = before.match(/(?:^|[\s([{"'])(\/[a-zA-Z0-9_-]*)$/)
    if (!m) return null
    var rawToken = m[1]
    return {
      query: rawToken.slice(1),
      start: pos - rawToken.length,
      end: pos,
    }
  }

  function closeSlashAutocomplete() {
    state.slashOpen = false
    state.slashMatches = []
    state.slashIndex = 0
    state.slashToken = null
    slashAcEl.classList.add('hidden')
  }

  function acceptSlashSkill(skill) {
    if (!skill || !state.slashToken) return
    var tok = state.slashToken
    var val = inputEl.value
    var before = val.slice(0, tok.start)
    var after = val.slice(tok.end)
    var trailingSpace = after.startsWith(' ') ? '' : ' '
    inputEl.value = before + skill.command + trailingSpace + after
    var nextPos = before.length + skill.command.length + 1
    closeSlashAutocomplete()
    inputEl.focus()
    try {
      inputEl.setSelectionRange(nextPos, nextPos)
    } catch (_e) {}
    renderDetectedSkillsBar()
  }

  function renderSlashAutocompleteList() {
    slashAcList.innerHTML = ''
    var total = state.slashMatches.length
    var visible = state.slashMatches.slice(0, 24)
    slashAcLabel.textContent =
      total === 0
        ? 'Sin coincidencias'
        : 'Skills · ' + total + (total === 1 ? ' coincidencia' : ' coincidencias')

    if (!visible.length) {
      var emptyRow = document.createElement('div')
      emptyRow.className = 'history-empty'
      emptyRow.style.padding = '10px'
      emptyRow.textContent = 'No hay ninguna skill con ese nombre.'
      slashAcList.appendChild(emptyRow)
      return
    }

    visible.forEach((s, idx) => {
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'slash-ac-item' + (idx === state.slashIndex ? ' selected' : '')
      btn.setAttribute('role', 'option')
      btn.setAttribute('aria-selected', idx === state.slashIndex ? 'true' : 'false')

      var top = document.createElement('div')
      top.className = 'slash-ac-top'
      var left = document.createElement('span')
      var cmdSpan = document.createElement('span')
      cmdSpan.className = 'slash-ac-cmd'
      cmdSpan.textContent = s.command
      left.appendChild(cmdSpan)
      if (s.title && s.title !== s.command) {
        var titleSpan = document.createElement('span')
        titleSpan.className = 'slash-ac-title'
        titleSpan.textContent = s.title
        left.appendChild(titleSpan)
      }
      top.appendChild(left)

      if (s.category) {
        var catSpan = document.createElement('span')
        catSpan.className = 'slash-ac-cat'
        catSpan.textContent = s.category
        top.appendChild(catSpan)
      }
      btn.appendChild(top)

      if (s.description) {
        var desc = document.createElement('div')
        desc.className = 'slash-ac-desc'
        desc.textContent = s.description
        btn.appendChild(desc)
      }

      btn.addEventListener('mousedown', (e) => {
        e.preventDefault()
        acceptSlashSkill(s)
      })
      slashAcList.appendChild(btn)
    })

    var activeEl = slashAcList.children[state.slashIndex]
    if (activeEl && activeEl.scrollIntoView) {
      activeEl.scrollIntoView({ block: 'nearest' })
    }
  }

  function updateSlashAutocomplete() {
    var tok = getActiveSlashToken()
    if (!tok) {
      if (state.slashOpen) closeSlashAutocomplete()
      return
    }
    closePopover()
    closePolicyPopover()
    closeSkillsPopover()
    state.slashToken = tok
    state.slashMatches = filterSkillsByQuery(tok.query)
    state.slashIndex = 0
    state.slashOpen = true
    slashAcEl.classList.remove('hidden')
    renderSlashAutocompleteList()
  }

  function renderSkillsPopoverList(filterText) {
    var matches = filterSkillsByQuery(filterText || '')
    skillsPopTitle.textContent = 'Skills (' + matches.length + '/' + state.skills.length + ')'
    skillsPopList.innerHTML = ''
    if (!matches.length) {
      skillsPopList.innerHTML = '<div class="history-empty">Sin coincidencias</div>'
      return
    }
    matches.slice(0, 60).forEach((s) => {
      var row = document.createElement('button')
      row.type = 'button'
      row.className = 'pop-row'
      row.innerHTML =
        '<span class="pop-row-left" style="flex-direction:column;align-items:flex-start;gap:1px;">' +
        '<span class="row-name">' +
        escapeHtml(s.command) +
        (s.title && s.title !== s.command ? ' <span class="row-effort">· ' + escapeHtml(s.title) + '</span>' : '') +
        '</span>' +
        (s.description ? '<span class="effort-sub">' + escapeHtml(s.description) + '</span>' : '') +
        '</span>' +
        (s.category ? '<span class="slash-ac-cat">' + escapeHtml(s.category) + '</span>' : '')
      row.addEventListener('click', () => insertSkillAtCaret(s))
      skillsPopList.appendChild(row)
    })
  }

  function renderSkillsManagerList(filterText) {
    var matches = filterSkillsByQuery(filterText || '')
    skillsSectionLabel.textContent =
      'Skills disponibles (' + matches.length + ' de ' + state.skills.length + ')'
    skillsManageList.innerHTML = ''
    if (!matches.length) {
      var empty = document.createElement('div')
      empty.className = 'context-empty-hint'
      empty.textContent = 'No se encontraron skills con ese filtro.'
      skillsManageList.appendChild(empty)
      return
    }
    matches.forEach((s) => {
      var item = document.createElement('div')
      item.className = 'skill-manage-item'
      var info = document.createElement('div')
      info.className = 'skill-manage-info'
      var cmd = document.createElement('div')
      cmd.className = 'skill-manage-cmd'
      cmd.textContent = s.command
      var cat = document.createElement('span')
      cat.className = 'skill-cat-tag'
      cat.textContent = s.builtin ? s.category || 'Integrada' : 'Propia'
      cmd.appendChild(cat)
      var desc = document.createElement('div')
      desc.className = 'skill-manage-desc'
      desc.textContent = (s.title ? s.title + ' — ' : '') + (s.description || s.prompt.slice(0, 90))
      info.appendChild(cmd)
      info.appendChild(desc)
      item.appendChild(info)

      var actions = document.createElement('div')
      actions.className = 'skill-manage-actions'

      var useBtn = document.createElement('button')
      useBtn.type = 'button'
      useBtn.className = 'btn-skill-use'
      useBtn.title = 'Insertar ' + s.command + ' en el mensaje'
      useBtn.textContent = 'Insertar'
      useBtn.addEventListener('click', () => {
        closeSkillsModal()
        insertSkillAtCaret(s)
      })
      actions.appendChild(useBtn)

      if (!s.builtin) {
        var del = document.createElement('button')
        del.type = 'button'
        del.className = 'btn-skill-del'
        del.title = 'Eliminar skill'
        del.innerHTML = ICONS.trash
        del.addEventListener('click', () => deleteCustomSkill(s.id))
        actions.appendChild(del)
      }
      item.appendChild(actions)
      skillsManageList.appendChild(item)
    })
  }

  function renderSkillsUI() {
    var host = currentHostInfo().host
    if (emptyTitleEl) {
      emptyTitleEl.textContent =
        host === 'Excel'
          ? 'Empieza con estas skills de Excel:'
          : host === 'PowerPoint'
            ? 'Empieza con estas skills de PowerPoint:'
            : host === 'Outlook'
              ? 'Empieza con estas skills de Outlook:'
              : host === 'Word'
                ? 'Empieza con estas skills de Word:'
                : 'Empieza con estas skills:'
    }

    // 1. Empty state pills (host-specific featured subset: Excel vs Word vs PowerPoint)
    emptySkillsPills.innerHTML = ''
    var featured = state.skills.filter((s) => isFeaturedForHost(s, host))
    if (!featured.length) featured = state.skills.slice(0, 6)
    featured.slice(0, 6).forEach((s) => {
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'skill-pill-btn'
      btn.title = s.title + (s.description ? ' — ' + s.description : '')
      btn.textContent = s.command
      btn.addEventListener('click', () => runSkill(s))
      emptySkillsPills.appendChild(btn)
    })
    if (openSkillsEmptyBtn) {
      openSkillsEmptyBtn.textContent = 'Explorar las ' + state.skills.length + ' skills y crear propias'
    }

    // 2. Quick "/" popover list
    renderSkillsPopoverList(skillsPopSearch ? skillsPopSearch.value : '')

    // 3. Skills manager modal list
    renderSkillsManagerList(skillsSearchInput ? skillsSearchInput.value : '')

    // 4. Refresh detected skills strip
    renderDetectedSkillsBar()
  }

  function loadSkills() {
    fetch('/agy/skills', { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.skills)) {
          state.skills = data.skills
          renderSkillsUI()
        }
      })
      .catch(() => {})
  }

  function saveCustomSkill() {
    var cmd = skillCmdInput.value.trim()
    var title = skillTitleInput.value.trim()
    var prompt = skillPromptInput.value.trim()
    if (!cmd || !prompt) {
      skillFormMsg.textContent = 'Indica un comando (ej. /revisar-apa) y el prompt.'
      skillFormMsg.style.color = '#d93025'
      skillFormMsg.classList.remove('hidden')
      return
    }
    fetch('/agy/skills', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ command: cmd, title: title || cmd, description: title || '', prompt: prompt }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.skills) {
          state.skills = data.skills
          renderSkillsUI()
          skillCmdInput.value = ''
          skillTitleInput.value = ''
          skillPromptInput.value = ''
          skillFormMsg.textContent = '✓ Skill guardada y lista para usar con ' + data.skill.command
          skillFormMsg.style.color = '#1e8e3e'
          skillFormMsg.classList.remove('hidden')
        }
      })
      .catch(() => {})
  }

  function deleteCustomSkill(id) {
    fetch('/agy/skills/' + encodeURIComponent(id), { method: 'DELETE', headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.skills) {
          state.skills = data.skills
          renderSkillsUI()
        }
      })
      .catch(() => {})
  }

  function openSkillsPopover() {
    closePopover()
    closePolicyPopover()
    closePlusPopover()
    closeSlashAutocomplete()
    closeAtAutocomplete()
    closeHistory()
    state.skillsPopOpen = true
    skillsPopover.classList.remove('hidden')
    if (plusBtn) plusBtn.classList.add('active')
    if (skillsPopSearch) {
      skillsPopSearch.value = ''
      renderSkillsPopoverList('')
      setTimeout(() => skillsPopSearch.focus(), 0)
    }
  }

  function closeSkillsPopover() {
    state.skillsPopOpen = false
    skillsPopover.classList.add('hidden')
    if (plusBtn && !state.plusPopOpen) plusBtn.classList.remove('active')
  }

  function openSkillsModal() {
    closeAllPopovers()
    skillFormMsg.classList.add('hidden')
    skillsModal.classList.remove('hidden')
    skillCmdInput.focus()
  }

  function closeSkillsModal() {
    skillsModal.classList.add('hidden')
  }

  function enhanceCitations(container) {
    var host = currentHostInfo().host
    var citeRe =
      host === 'Excel'
        ? /('[^']{1,40}'!\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|[A-Za-zÁÉÍÓÚÑáéíóúñ0-9_-]{1,31}!\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\b\$?[A-Z]{1,3}\$?\d+:\$?[A-Z]{1,3}\$?\d+\b)/g
        : /(Párrafos?\s*#(\d+)(?:\s*[–-]\s*#?\d+)?)/gi

    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null)
    var textNodes = []
    var node
    while ((node = walker.nextNode())) {
      if (!node.parentElement) continue
      var tag = node.parentElement.tagName
      if (tag === 'PRE' || tag === 'BUTTON' || tag === 'A') continue
      if (citeRe.test(node.nodeValue || '')) textNodes.push(node)
      citeRe.lastIndex = 0
    }

    textNodes.forEach((tn) => {
      var val = tn.nodeValue || ''
      citeRe.lastIndex = 0
      var frag = document.createDocumentFragment()
      var last = 0
      var m
      while ((m = citeRe.exec(val)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)))
        var btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'cite-link'
        btn.innerHTML = ICONS.loc + '<span></span>'
        btn.querySelector('span').textContent = m[0]
        if (host === 'Excel') {
          var addr = m[0].trim()
          btn.title = 'Ir a ' + addr + ' en Excel'
          btn.addEventListener('click', () => {
            if (typeof window.navigateToOfficeCitation === 'function') {
              void window.navigateToOfficeCitation({ type: 'excelRange', address: addr })
            }
          })
        } else {
          var pNum = parseInt(m[2], 10)
          btn.title = 'Ir al Párrafo #' + pNum + ' en Word'
          btn.addEventListener('click', () => {
            if (typeof window.navigateToOfficeCitation === 'function') {
              void window.navigateToOfficeCitation({ type: 'paragraph', index: Math.max(0, pNum - 1) })
            }
          })
        }
        frag.appendChild(btn)
        last = m.index + m[0].length
      }
      if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)))
      tn.parentNode.replaceChild(frag, tn)
    })
  }

  function renderMarkdown(container, text) {
    if (window.OfficeMarkdown && typeof window.OfficeMarkdown.render === 'function') {
      container.replaceChildren(window.OfficeMarkdown.render(text))
    } else {
      container.textContent = text
    }
    enhanceCitations(container)
  }

  /* ---- Draggable Vertical Composer Resizer ---- */
  function maxInputHeight() {
    return Math.max(140, Math.round(window.innerHeight * 0.62))
  }

  function setInputHeight(px, persist) {
    var clamped = Math.max(MIN_INPUT_HEIGHT, Math.min(maxInputHeight(), Math.round(px)))
    inputEl.style.height = clamped + 'px'
    if (persist) {
      try {
        window.localStorage.setItem(INPUT_HEIGHT_KEY, String(clamped))
      } catch (_e) {}
    }
  }

  ;(function initResizer() {
    try {
      var savedH = Number(window.localStorage.getItem(INPUT_HEIGHT_KEY))
      if (savedH >= MIN_INPUT_HEIGHT) setInputHeight(savedH, false)
    } catch (_e) {}

    var dragging = false
    var startY = 0
    var startH = DEFAULT_INPUT_HEIGHT

    resizerEl.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      dragging = true
      startY = e.clientY
      startH = inputEl.getBoundingClientRect().height
      document.body.classList.add('resizing')
      if (resizerEl.setPointerCapture) resizerEl.setPointerCapture(e.pointerId)
    })

    resizerEl.addEventListener('pointermove', (e) => {
      if (!dragging) return
      var delta = startY - e.clientY
      setInputHeight(startH + delta, false)
    })

    var endDrag = (e) => {
      if (!dragging) return
      dragging = false
      document.body.classList.remove('resizing')
      if (resizerEl.releasePointerCapture && e && e.pointerId !== undefined) {
        try {
          resizerEl.releasePointerCapture(e.pointerId)
        } catch (_err) {}
      }
      setInputHeight(inputEl.getBoundingClientRect().height, true)
    }

    resizerEl.addEventListener('pointerup', endDrag)
    resizerEl.addEventListener('pointercancel', endDrag)

    resizerEl.addEventListener('dblclick', () => {
      var current = inputEl.getBoundingClientRect().height
      if (current > 120) setInputHeight(DEFAULT_INPUT_HEIGHT, true)
      else setInputHeight(Math.min(240, maxInputHeight()), true)
    })
  })()

  /* ---- Persistent Chat History ---- */
  function currentDocumentKey() {
    var info = currentHostInfo()
    return info.documentUrl || window.__OFFICE_DOC_ID__ || ''
  }

  function checkAutoResumeForDocument() {
    if (state.messages.length > 0 || state.resumeCandidateId) return
    var docKey = currentDocumentKey()
    if (!docKey || /^untitled-/i.test(docKey)) return
    fetch('/agy/chats', { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        var list = data && Array.isArray(data.chats) ? data.chats : []
        var match = list.find((c) => c.documentKey && c.documentKey === docKey && c.id !== state.chatId)
        if (!match) return
        state.resumeCandidateId = match.id
        resumeBannerText.textContent = 'Conversación previa: «' + (match.title || 'Sin título') + '»'
        resumeBanner.classList.remove('hidden')
      })
      .catch(() => {})
  }

  function persistCurrentChat() {
    if (!state.messages.length && !state.attachments.length) return
    var info = currentHostInfo()
    var firstUser = state.messages.find((m) => m.role === 'user')
    var title = state.title || (firstUser ? firstUser.text.replace(/\s+/g, ' ').trim().slice(0, 56) : 'Conversación con adjuntos')
    state.title = title

    var readyAtts = state.attachments
      .filter((a) => !a.uploading && a.path)
      .map((a) => ({ id: a.id, name: a.name, path: a.path, size: a.size, ext: a.ext }))

    fetch('/agy/chats/save', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        id: state.chatId,
        agyConversationId: state.conversationId,
        title: title,
        model: state.selectedModelId,
        host: info.host,
        documentKey: currentDocumentKey(),
        attachments: readyAtts,
        messages: state.messages,
      }),
    })
      .then(() => {
        if (state.historyOpen) loadHistoryList()
      })
      .catch(() => {})
  }

  function formatChatTime(iso) {
    if (!iso) return ''
    var d = new Date(iso)
    if (isNaN(d.getTime())) return ''
    var now = new Date()
    var sameDay = d.toDateString() === now.toDateString()
    if (sameDay) {
      return 'Hoy ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    }
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) +
      ' ' +
      d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  }

  function normalizeDocKey(key) {
    return String(key || '').trim().replace(/\\/g, '/').toLowerCase()
  }

  function docNameFromKey(key) {
    var raw = String(key || '').trim()
    if (!raw || /^untitled-/i.test(raw)) return ''
    var parts = raw.split(/[\\/]/)
    return parts[parts.length - 1] || raw
  }

  function chatsForCurrentDocument() {
    var curNorm = normalizeDocKey(currentDocumentKey())
    return state.savedChats.filter((chat) => {
      if (curNorm && normalizeDocKey(chat.documentKey) === curNorm) return true
      if (!curNorm && chat.id === state.chatId) return true
      return false
    })
  }

  function renameSavedChat(chatId, nextTitle) {
    var clean = String(nextTitle || '').replace(/\s+/g, ' ').trim().slice(0, 80)
    state.renamingChatId = null
    if (!clean) {
      renderHistoryList()
      return
    }
    var target = state.savedChats.find((c) => c.id === chatId)
    if (target) target.title = clean
    if (chatId === state.chatId) state.title = clean
    renderHistoryList()
    fetch('/agy/chats/' + encodeURIComponent(chatId) + '/rename', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title: clean }),
    }).catch(() => {})
  }

  function renderHistoryList() {
    var docChats = chatsForCurrentDocument()
    var allChats = state.savedChats
    if (historyCountDoc) historyCountDoc.textContent = String(docChats.length)
    if (historyCountAll) historyCountAll.textContent = String(allChats.length)

    var isDocTab = state.historyScope === 'doc'
    if (historyTabDoc) {
      historyTabDoc.classList.toggle('active', isDocTab)
      historyTabDoc.setAttribute('aria-selected', isDocTab ? 'true' : 'false')
    }
    if (historyTabAll) {
      historyTabAll.classList.toggle('active', !isDocTab)
      historyTabAll.setAttribute('aria-selected', !isDocTab ? 'true' : 'false')
    }

    var curKey = currentDocumentKey()
    var curDocName = docNameFromKey(curKey)
    if (historyDocHint) {
      if (isDocTab) {
        historyDocHint.textContent = curDocName
          ? 'Documento actual: ' + curDocName
          : 'Documento sin guardar · guarda el archivo para vincular su historial permanente'
        historyDocHint.classList.remove('hidden')
      } else {
        historyDocHint.classList.add('hidden')
      }
    }

    var list = isDocTab ? docChats : allChats
    historyListEl.innerHTML = ''
    if (!list.length) {
      var emptyDiv = document.createElement('div')
      emptyDiv.className = 'history-empty'
      emptyDiv.textContent = isDocTab
        ? allChats.length > 0
          ? 'No hay conversaciones guardadas para este documento todavía.'
          : 'Todavía no hay conversaciones guardadas.'
        : 'Todavía no hay conversaciones guardadas.'
      historyListEl.appendChild(emptyDiv)
      return
    }

    list.forEach((chat) => {
      var isCurrent = chat.id === state.chatId
      var isEditing = state.renamingChatId === chat.id
      var row = document.createElement('div')
      row.className = 'history-item' + (isCurrent ? ' active' : '')
      row.setAttribute('role', 'button')
      row.tabIndex = 0

      var main = document.createElement('div')
      main.className = 'history-item-main'

      if (isEditing) {
        var input = document.createElement('input')
        input.type = 'text'
        input.className = 'history-rename-input'
        input.maxLength = 80
        input.value = chat.title || ''
        var committed = false
        var commit = () => {
          if (committed) return
          committed = true
          renameSavedChat(chat.id, input.value)
        }
        input.addEventListener('click', (e) => e.stopPropagation())
        input.addEventListener('keydown', (e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            committed = true
            state.renamingChatId = null
            renderHistoryList()
          }
        })
        input.addEventListener('blur', commit)
        main.appendChild(input)
        setTimeout(() => {
          input.focus()
          input.select()
        }, 0)
      } else {
        var titleEl = document.createElement('div')
        titleEl.className = 'history-item-title'
        titleEl.textContent = chat.title || 'Conversación'
        main.appendChild(titleEl)
      }

      var metaEl = document.createElement('div')
      metaEl.className = 'history-item-meta'
      var docLabel = !isDocTab ? chat.documentName || docNameFromKey(chat.documentKey) : ''
      metaEl.innerHTML =
        '<span class="history-host-tag">' +
        escapeHtml(chat.host || 'Office') +
        '</span>' +
        (docLabel ? '<span class="history-doc-tag" title="' + escapeHtml(docLabel) + '"></span>' : '') +
        '<span>' +
        escapeHtml(formatChatTime(chat.updatedAt)) +
        '</span>' +
        (chat.attachmentCount > 0
          ? '<span class="history-att-tag">' + ICONS.clip + ' ' + Number(chat.attachmentCount) + '</span>'
          : '')
      if (docLabel) {
        var docSpan = metaEl.querySelector('.history-doc-tag')
        if (docSpan) docSpan.textContent = docLabel
      }

      main.appendChild(metaEl)

      var actions = document.createElement('div')
      actions.className = 'history-actions'

      var editBtn = document.createElement('button')
      editBtn.type = 'button'
      editBtn.className = 'history-edit'
      editBtn.title = 'Renombrar conversación'
      editBtn.innerHTML = ICONS.edit
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        state.renamingChatId = chat.id
        renderHistoryList()
      })

      var delBtn = document.createElement('button')
      delBtn.type = 'button'
      delBtn.className = 'history-del'
      delBtn.title = 'Eliminar conversación'
      delBtn.innerHTML = ICONS.trash
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        deleteSavedChat(chat.id)
      })

      actions.appendChild(editBtn)
      actions.appendChild(delBtn)

      row.appendChild(main)
      row.appendChild(actions)
      row.addEventListener('click', () => {
        if (state.renamingChatId === chat.id) return
        openSavedChat(chat.id)
      })
      row.addEventListener('keydown', (e) => {
        if (state.renamingChatId === chat.id) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          openSavedChat(chat.id)
        }
      })
      historyListEl.appendChild(row)
    })
  }

  function loadHistoryList() {
    fetch('/agy/chats', { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        state.savedChats = data && Array.isArray(data.chats) ? data.chats : []
        renderHistoryList()
      })
      .catch(() => {})
  }

  function openSavedChat(chatId) {
    if (state.busy) return
    fetch('/agy/chats/' + encodeURIComponent(chatId), { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (!data || !data.chat) return
        var c = data.chat
        state.chatId = c.id
        state.title = c.title || ''
        state.conversationId = c.agyConversationId || null
        state.attachments = Array.isArray(c.attachments)
          ? c.attachments.map((a) => ({ id: a.id, name: a.name, path: a.path, size: a.size, ext: a.ext, uploading: false }))
          : []
        state.messages = Array.isArray(c.messages) ? c.messages.slice() : []
        if (c.model && state.rawModels.some((m) => m.id === c.model)) {
          state.selectedModelId = c.model
          updateTriggerUI()
        }
        renderAttachments()
        rerenderAllMessages()
        closeHistory()
        inputEl.focus()
      })
      .catch(() => {})
  }

  function deleteSavedChat(chatId) {
    fetch('/agy/chats/' + encodeURIComponent(chatId), {
      method: 'DELETE',
      headers: authHeaders(),
    })
      .then(() => {
        state.savedChats = state.savedChats.filter((c) => c.id !== chatId)
        renderHistoryList()
        if (chatId === state.chatId) {
          resetChat()
        }
      })
      .catch(() => {})
  }

  function openHistory() {
    if (state.busy) return
    closePopover()
    closePolicyPopover()
    closeSkillsPopover()
    state.historyOpen = true
    historyDrawer.classList.remove('hidden')
    historyBtn.classList.add('active')
    historyBtn.setAttribute('aria-expanded', 'true')
    loadHistoryList()
  }

  function closeHistory() {
    state.historyOpen = false
    historyDrawer.classList.add('hidden')
    historyBtn.classList.remove('active')
    historyBtn.setAttribute('aria-expanded', 'false')
  }

  /* ---- Top Context Documents Bar (Live Open + Peer Remote Open + Attachments) ---- */
  function renderAttachments() {
    var bgOpen = backgroundOpenFiles()
    var peerOpen = state.peerOpenFiles || []
    var totalSources = bgOpen.length + peerOpen.length + state.attachments.length
    var readyCount = state.attachments.filter((a) => !a.uploading).length

    connectedCountEl.textContent = String(
      Math.max(1, (state.openFiles || []).length + peerOpen.length + state.attachments.length),
    )
    contextCountEl.textContent = 'Contexto (' + totalSources + ')'
    contextBar.classList.toggle('has-files', totalSources > 0)

    attachmentsBar.innerHTML = ''
    if (totalSources === 0) {
      var hint = document.createElement('span')
      hint.className = 'context-empty-hint'
      hint.textContent = 'Sin fuentes externas · Adjunta archivos, conecta un par o abre otro Word/Excel'
      attachmentsBar.appendChild(hint)
      return
    }

    // 1. Live open files in background (local Office)
    bgOpen.forEach((f) => {
      var chip = document.createElement('span')
      chip.className = 'att-chip live-open'
      chip.title =
        (f.filePath || f.id) + ' · Abierto en segundo plano: Gemini puede leer su contenido (solo edita el documento activo)'

      var iconSpan = document.createElement('span')
      iconSpan.innerHTML = hostIcon(f.host)

      var nameSpan = document.createElement('span')
      nameSpan.className = 'att-chip-name'
      nameSpan.textContent = fileDisplayName(f)

      var tagSpan = document.createElement('span')
      tagSpan.className = 'att-chip-tag'
      tagSpan.textContent = 'Abierto'

      chip.appendChild(iconSpan)
      chip.appendChild(nameSpan)
      chip.appendChild(tagSpan)
      attachmentsBar.appendChild(chip)
    })

    // 2. Peer remote open shared files (clickable to load snapshot without opening the file locally)
    peerOpen.forEach((pf) => {
      var chip = document.createElement('button')
      chip.type = 'button'
      chip.className = 'att-chip peer-open'
      chip.title =
        (pf.fileName || pf.id) +
        ' · Abierto en equipo de ' +
        (pf.peerName || 'Par') +
        '. Haz clic para cargarlo en lectura a tu chat sin abrirlo.'
      chip.addEventListener('click', () => loadPeerOpenDocIntoChat(pf.id, chip))

      var iconSpan = document.createElement('span')
      iconSpan.innerHTML = hostIcon(pf.host)

      var nameSpan = document.createElement('span')
      nameSpan.className = 'att-chip-name'
      nameSpan.textContent = pf.fileName || pf.id

      var tagSpan = document.createElement('span')
      tagSpan.className = 'att-chip-tag'
      tagSpan.textContent = 'Remoto · ' + (pf.peerName || 'Par')

      chip.appendChild(iconSpan)
      chip.appendChild(nameSpan)
      chip.appendChild(tagSpan)
      attachmentsBar.appendChild(chip)
    })

    // 3. Uploaded local / peer-synced / Outlook Shared-with-me attachments
    state.attachments.forEach((att, idx) => {
      var chip = document.createElement('span')
      chip.className = 'att-chip' + (att.uploading ? ' uploading' : '')
      chip.title = att.name + (att.uploading ? ' (subiendo…)' : ' · Archivo de contexto activo en esta conversación')

      var iconSpan = document.createElement('span')
      iconSpan.innerHTML = att.uploading ? ICONS.spin : fileBadgeIcon(att.ext || '')

      var nameSpan = document.createElement('span')
      nameSpan.className = 'att-chip-name'
      nameSpan.textContent = att.name

      var tagSpan = document.createElement('span')
      tagSpan.className = 'att-chip-tag'
      tagSpan.textContent = att.uploading ? 'subiendo…' : att.sourceLabel || 'Adjunto'

      chip.appendChild(iconSpan)
      chip.appendChild(nameSpan)
      chip.appendChild(tagSpan)

      if (!att.uploading) {
        var rmBtn = document.createElement('button')
        rmBtn.type = 'button'
        rmBtn.className = 'att-chip-rm'
        rmBtn.title = 'Quitar documento del contexto'
        rmBtn.textContent = '×'
        rmBtn.addEventListener('click', () => removeAttachment(idx))
        chip.appendChild(rmBtn)
      }
      attachmentsBar.appendChild(chip)
    })

    if (readyCount > 0 && state.messages.length > 0) {
      persistCurrentChat()
    }
  }

  function removeAttachment(index) {
    var removed = state.attachments.splice(index, 1)[0]
    renderAttachments()
    if (state.messages.length > 0) persistCurrentChat()
    if (removed && removed.path) {
      fetch('/agy/detach', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ path: removed.path }),
      }).catch(() => {})
    }
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      var reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(new Error('No se pudo leer ' + file.name))
      reader.readAsDataURL(file)
    })
  }

  async function uploadFiles(fileList) {
    if (!fileList || !fileList.length) return
    var files = Array.prototype.slice.call(fileList)
    for (var i = 0; i < files.length; i++) {
      var file = files[i]
      if (file.size > MAX_FILE_BYTES) {
        var errBubble = createAssistantBubble()
        errBubble.setError('El archivo "' + file.name + '" supera el límite de 25 MB.')
        continue
      }
      var placeholder = { id: 'tmp-' + Date.now() + '-' + i, name: file.name, size: file.size, ext: '', uploading: true }
      state.attachments.push(placeholder)
      renderAttachments()

      try {
        var b64 = await readFileAsBase64(file)
        var res = await fetch('/agy/upload', {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            filename: file.name,
            contentBase64: b64,
            sessionKey: state.chatId,
            documentKey: currentDocumentKey(),
          }),
        })
        var data = await res.json()
        if (!res.ok || !data || !data.path) {
          throw new Error((data && data.error) || 'Error subiendo ' + file.name)
        }
        placeholder.id = data.id
        placeholder.name = data.name
        placeholder.path = data.path
        placeholder.size = data.size
        placeholder.ext = data.ext
        placeholder.uploading = false
      } catch (err) {
        var pos = state.attachments.indexOf(placeholder)
        if (pos !== -1) state.attachments.splice(pos, 1)
        var b = createAssistantBubble()
        b.setError('No se pudo adjuntar "' + file.name + '": ' + (err && err.message ? err.message : String(err)))
      }
      renderAttachments()
    }
    if (state.attachments.some((a) => !a.uploading)) {
      persistCurrentChat()
    }
  }

  /* ---- Model family parsing ---- */
  function classifyModel(model) {
    var id = model.id.toLowerCase()
    if (id.indexOf('orchestrator') !== -1) {
      var variant = id.indexOf('neon') !== -1 ? 'neon' : 'carbon'
      return {
        familyKey: 'orchestrator',
        effortKey: variant,
        effortLabel: variant === 'neon' ? 'Gemini Neon' : 'Gemini Carbon',
        effortDesc: variant === 'neon' ? 'Planificador Neon + ejecutor rápido' : 'Planificador Carbon + ejecutor rápido',
        order: variant === 'neon' ? 0 : 1,
      }
    }
    var familyKey = null
    if (id.indexOf('neon') !== -1) familyKey = 'neon'
    else if (id.indexOf('carbon') !== -1) familyKey = 'carbon'
    else if (id.indexOf('helium') !== -1) familyKey = 'helium'
    else if (id.indexOf('hydrogen') !== -1) familyKey = 'hydrogen'
    else if (id.indexOf('claude-opus') !== -1) familyKey = 'claude-opus'
    else if (id.indexOf('claude-sonnet') !== -1) familyKey = 'claude-sonnet'
    if (!familyKey) return null

    var effortKey = 'medium'
    if (/-xhigh$/.test(id)) effortKey = 'xhigh'
    else if (/-high$/.test(id)) effortKey = 'high'
    else if (/-low$/.test(id)) effortKey = 'low'
    else if (/-medium$/.test(id)) effortKey = 'medium'

    var info = EFFORT_LABELS[effortKey] || { name: effortKey, desc: '' }
    var orderMap = { low: 0, medium: 1, high: 2, xhigh: 3 }
    return {
      familyKey: familyKey,
      effortKey: effortKey,
      effortLabel: info.name,
      effortDesc: info.desc,
      order: orderMap[effortKey] !== undefined ? orderMap[effortKey] : 9,
    }
  }

  function buildFamilies(models) {
    var buckets = {}
    models.forEach((m) => {
      var c = classifyModel(m)
      if (!c) return
      if (!buckets[c.familyKey]) buckets[c.familyKey] = []
      buckets[c.familyKey].push({
        id: m.id,
        label: m.label,
        effortKey: c.effortKey,
        effortLabel: c.effortLabel,
        effortDesc: c.effortDesc,
        order: c.order,
      })
    })

    var result = []
    FAMILY_META.forEach((meta) => {
      var opts = buckets[meta.key]
      if (!opts || !opts.length) return
      opts.sort((a, b) => a.order - b.order)
      result.push({
        key: meta.key,
        name: meta.name,
        kind: meta.kind,
        isNew: meta.isNew,
        defaultEffort: meta.defaultEffort,
        options: opts,
      })
    })
    return result
  }

  function findSelectedContext() {
    for (var i = 0; i < state.families.length; i++) {
      var fam = state.families[i]
      for (var j = 0; j < fam.options.length; j++) {
        if (fam.options[j].id === state.selectedModelId) {
          return { family: fam, option: fam.options[j] }
        }
      }
    }
    if (state.families.length) {
      return { family: state.families[0], option: state.families[0].options[0] }
    }
    return null
  }

  function updateTriggerUI() {
    var ctx = findSelectedContext()
    if (!ctx) {
      triggerIcon.innerHTML = IMG_GEMINI
      triggerName.textContent = 'Gemini Neon'
      triggerEffort.textContent = 'Bajo'
      return
    }
    triggerIcon.innerHTML = iconHtml(ctx.family.kind)
    triggerName.textContent = ctx.family.name
    triggerEffort.textContent = ctx.option.effortLabel
  }

  function selectModel(modelId) {
    state.selectedModelId = modelId
    try {
      window.localStorage.setItem(MODEL_STORAGE_KEY, modelId)
    } catch (_e) {}
    updateTriggerUI()
    closePopover()
  }

  function showPopView(which) {
    viewMain.classList.toggle('hidden', which !== 'main')
    viewEffort.classList.toggle('hidden', which !== 'effort')
    viewUsage.classList.toggle('hidden', which !== 'usage')
    viewMaint.classList.toggle('hidden', which !== 'maint')
  }

  function renderMainFamilies() {
    familyListEl.innerHTML = ''
    var selectedCtx = findSelectedContext()

    state.families.forEach((fam) => {
      var isSelectedFamily = selectedCtx && selectedCtx.family.key === fam.key
      var displayOpt = isSelectedFamily
        ? selectedCtx.option
        : fam.options.find((o) => o.effortKey === fam.defaultEffort) || fam.options[0]

      var row = document.createElement('button')
      row.type = 'button'
      row.className = 'pop-row' + (isSelectedFamily ? ' active' : '')
      row.innerHTML =
        '<span class="pop-row-left">' +
        '<span class="row-icon">' +
        iconHtml(fam.kind) +
        '</span>' +
        '<span class="row-name">' +
        escapeHtml(fam.name) +
        '</span>' +
        '<span class="row-effort">' +
        escapeHtml(displayOpt.effortLabel) +
        '</span>' +
        (fam.isNew ? '<span class="badge-new">Nuevo</span>' : '') +
        '</span>' +
        '<span class="pop-row-right"><span class="chevron">›</span></span>'

      row.addEventListener('click', () => openEffortSubmenu(fam))
      familyListEl.appendChild(row)
    })
  }

  function openEffortSubmenu(fam) {
    effortTitleEl.textContent = fam.key === 'orchestrator' ? fam.name : fam.name + ' · Esfuerzo'
    effortListEl.innerHTML = ''

    fam.options.forEach((opt) => {
      var isCurrent = opt.id === state.selectedModelId
      var row = document.createElement('button')
      row.type = 'button'
      row.className = 'pop-row' + (isCurrent ? ' active' : '')
      row.innerHTML =
        '<span class="pop-row-left" style="flex-direction:column;align-items:flex-start;gap:1px;">' +
        '<span class="row-name">' +
        escapeHtml(opt.effortLabel) +
        '</span>' +
        (opt.effortDesc ? '<span class="effort-sub">' + escapeHtml(opt.effortDesc) + '</span>' : '') +
        '</span>' +
        '<span class="pop-row-right">' +
        (isCurrent ? '<span class="check-mark">✓</span>' : '') +
        '</span>'

      row.addEventListener('click', () => selectModel(opt.id))
      effortListEl.appendChild(row)
    })

    showPopView('effort')
  }

  /* ---- Antigravity-exact Live Usage View with Circular SVG Rings ---- */
  function formatResetShort(iso) {
    if (!iso) return ''
    var diffMs = new Date(iso).getTime() - Date.now()
    if (isNaN(diffMs) || diffMs <= 0) return 'Resets soon'
    var mins = Math.round(diffMs / 60000)
    var days = Math.floor(mins / 1440)
    var hours = Math.floor((mins % 1440) / 60)
    var remMins = mins % 60
    if (days > 0) return 'Resets in ' + days + 'd ' + hours + 'h'
    if (hours > 0) return 'Resets in ' + hours + 'h ' + remMins + 'm'
    return 'Resets in ' + remMins + 'm'
  }

  function pctClass(pct) {
    if (pct <= 20) return 'low'
    if (pct <= 45) return 'warn'
    return ''
  }

  function ringSvgHtml(pct, cls) {
    var r = 7.5
    var circ = 2 * Math.PI * r
    var clamped = Math.max(0, Math.min(100, pct))
    var offset = circ * (1 - clamped / 100)
    return (
      '<svg class="usage-ring-svg" viewBox="0 0 20 20" aria-hidden="true">' +
      '<circle class="usage-ring-track" cx="10" cy="10" r="' +
      r +
      '"/>' +
      '<circle class="usage-ring-fill ' +
      cls +
      '" cx="10" cy="10" r="' +
      r +
      '" stroke-dasharray="' +
      circ.toFixed(2) +
      '" stroke-dashoffset="' +
      offset.toFixed(2) +
      '"/>' +
      '</svg>'
    )
  }

  function updateUsageMiniPill(payload) {
    var groups = payload && payload.data && Array.isArray(payload.data.groups) ? payload.data.groups : []
    var geminiGroup = groups.find((g) => /gemini/i.test(g.name || '')) || groups[0]
    if (!geminiGroup || !Array.isArray(geminiGroup.buckets)) return
    var b5h = geminiGroup.buckets.find((b) => b.window === '5h') || geminiGroup.buckets[0]
    if (!b5h || typeof b5h.remaining_fraction !== 'number') return
    var pct = Math.round(b5h.remaining_fraction * 100)
    usagePillEl.textContent = pct + '% libre'
    usagePillEl.className = 'usage-mini-pill ' + pctClass(pct)
    usagePillEl.classList.remove('hidden')
  }

  function renderUsageBody(payload) {
    var groups = payload && payload.data && Array.isArray(payload.data.groups) ? payload.data.groups : []
    if (!groups.length) {
      usageBodyEl.innerHTML = '<div class="usage-error">No se encontraron datos de cuota.</div>'
      return
    }
    usageBodyEl.innerHTML = ''

    groups.forEach((grp) => {
      var box = document.createElement('div')
      box.className = 'usage-group'
      var title = document.createElement('div')
      title.className = 'usage-group-title'
      title.textContent = grp.name || 'Models'
      box.appendChild(title)

      ;(grp.buckets || []).forEach((b) => {
        var pct = typeof b.remaining_fraction === 'number' ? Math.round(b.remaining_fraction * 100) : 100
        var label = b.window === 'weekly' ? 'Weekly limit' : b.window === '5h' ? '5h limit' : b.name || 'Limit'
        var resetText = formatResetShort(b.reset_time)
        var cls = pctClass(pct)

        var row = document.createElement('div')
        row.className = 'usage-ring-row'
        row.innerHTML =
          '<div class="usage-ring-left">' +
          '<span class="usage-ring-label">' +
          escapeHtml(label) +
          '</span>' +
          (resetText ? '<span class="usage-ring-reset">' + escapeHtml(resetText) + '</span>' : '') +
          '</div>' +
          '<div class="usage-ring-right">' +
          '<span class="usage-ring-pct">' +
          Number(pct) +
          ' % restante</span>' +
          ringSvgHtml(pct, cls) +
          '</div>'
        box.appendChild(row)
      })
      usageBodyEl.appendChild(box)
    })

    if (state.sessionTokens > 0) {
      var sess = document.createElement('div')
      sess.className = 'usage-session-box'
      sess.textContent = 'Tokens procesados en esta sesión: ' + state.sessionTokens.toLocaleString('es-ES')
      usageBodyEl.appendChild(sess)
    }
  }

  function loadUsage(forceRefresh, renderIfVisible) {
    if (renderIfVisible) {
      usageBodyEl.innerHTML = '<div class="usage-loading">Consultando límites en vivo…</div>'
    }
    var url = '/agy/usage' + (forceRefresh ? '?refresh=1' : '')
    fetch(url, { headers: authHeaders() })
      .then((res) => res.json())
      .then((payload) => {
        if (payload && payload.error) throw new Error(payload.error)
        state.usageCache = payload
        updateUsageMiniPill(payload)
        if (renderIfVisible) renderUsageBody(payload)
      })
      .catch((err) => {
        if (renderIfVisible) {
          usageBodyEl.innerHTML =
            '<div class="usage-error">No se pudo leer la cuota: ' +
            escapeHtml(err && err.message ? err.message : 'error') +
            '</div>'
        }
      })
  }

  /* ---- Weekly MCP Maintenance ---- */
  function formatRemainingDaysHours(ms) {
    var totalHours = Math.ceil(ms / 3600000)
    var d = Math.floor(totalHours / 24)
    var h = totalHours % 24
    return d + ' d ' + h + ' h'
  }

  function updateMaintenanceIndicators(m) {
    if (!m) return
    var shortCounter = m.days + ' d ' + m.hours + ' h'
    if (m.stale) {
      maintPillEl.textContent = 'Actualizar (' + shortCounter + ')'
      maintPillEl.className = 'maint-mini-pill stale'
      if (!state.bannerDismissed) {
        updateBannerTitle.textContent = 'Hace ' + m.days + ' d ' + m.hours + ' h sin actualizar este MCP'
        updateBannerSub.textContent = 'Se recomienda actualizar: puede haber nuevos modelos, formatos o mejoras.'
        updateBanner.classList.remove('hidden')
      }
    } else {
      maintPillEl.textContent = 'Hace ' + shortCounter
      maintPillEl.className = 'maint-mini-pill'
      updateBanner.classList.add('hidden')
    }
  }

  function renderMaintenanceBody(m) {
    if (!m) {
      maintBodyEl.innerHTML = '<div class="usage-error">No se pudo cargar el estado de mantenimiento.</div>'
      return
    }
    var lastDate = new Date(m.lastUpdatedAt).toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    var counterText = m.days + (m.days === 1 ? ' día' : ' días') + ' y ' + m.hours + (m.hours === 1 ? ' hora' : ' horas')

    var statusBanner = m.stale
      ? '<div class="maint-alert">Se recomienda actualizar: ha pasado más de 1 semana desde la última revisión. Puede haber novedades en este MCP y en los modelos.</div>'
      : '<div class="maint-ok">MCP al día · Próxima actualización recomendada en ' +
        formatRemainingDaysHours(m.remainingMs) +
        '.</div>'

    var rawRepoHref = m.releasesUrl || m.repoUrl || 'https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases'
    var repoHref = /^https:\/\//i.test(rawRepoHref)
      ? rawRepoHref
      : 'https://github.com/enmanuelhdzzz/Gemini_for_Msft_local/releases'
    maintBodyEl.innerHTML =
      '<div class="maint-card">' +
      '<div>Tiempo desde la última actualización</div>' +
      '<div class="maint-counter">' +
      escapeHtml(counterText) +
      '</div>' +
      '<div class="usage-ring-reset">Última revisión: ' +
      escapeHtml(lastDate) +
      '</div>' +
      '<div style="margin-top:6px;"><a href="' +
      escapeHtml(repoHref) +
      '" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-weight:600;text-decoration:none;">Ver novedades en GitHub (Gemini_for_Msft_local) ↗</a></div>' +
      '</div>' +
      statusBanner +
      '<div class="maint-card">' +
      '<strong class="maint-title-strong">Qué hace la actualización en Antigravity:</strong>' +
      '<ul class="maint-list">' +
      '<li>Compara si tu versión actual coincide con el GitHub oficial (<code>Gemini_for_Msft_local</code>) y adquiere solo las novedades o modificaciones pendientes sin perder tus características locales.</li>' +
      '<li>Si una actualización entra en conflicto con algo existente en tu instalación local, se detiene, te pregunta y te explica exactamente qué choca entre tu versión local y la de GitHub antes de sobrescribir.</li>' +
      '<li>Actualiza <code>agy</code> y sincroniza todos los modelos, nombres y niveles disponibles.</li>' +
      '<li>Optimiza el código, limpia cachés antiguas y verifica la seguridad local (<code>127.0.0.1</code>).</li>' +
      '</ul>' +
      '</div>'
  }

  function loadMaintenance(renderIfVisible) {
    fetch('/agy/maintenance', { headers: authHeaders() })
      .then((res) => res.json())
      .then((m) => {
        if (m && m.error) throw new Error(m.error)
        state.maintCache = m
        updateMaintenanceIndicators(m)
        if (renderIfVisible) renderMaintenanceBody(m)
      })
      .catch(() => {
        if (renderIfVisible) {
          maintBodyEl.innerHTML = '<div class="usage-error">No se pudo consultar el estado del MCP.</div>'
        }
      })
  }

  function launchWeeklyUpdate(btn) {
    var prev = btn ? btn.textContent : ''
    if (btn) btn.textContent = 'Abriendo Antigravity…'
    if (updateFeedbackEl) updateFeedbackEl.classList.add('hidden')

    fetch('/agy/launch-update', { method: 'POST', headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (btn) {
          btn.textContent = '✓ Copiado y abierto (Ctrl+V)'
          setTimeout(() => {
            btn.textContent = prev
          }, 3000)
        }
        if (updateFeedbackEl) {
          updateFeedbackEl.textContent = data.copiedToClipboard
            ? 'Prompt de actualización copiado al portapapeles. Pega con Ctrl + V en Antigravity y pulsa Enter.'
            : 'Antigravity abierto. Copia el prompt de mantenimiento para ejecutarlo.'
          updateFeedbackEl.classList.remove('hidden')
        }
      })
      .catch(() => {
        if (btn) btn.textContent = prev
      })
  }

  function openAntigravityApp(btn) {
    var prev = btn ? btn.textContent : ''
    if (btn) btn.textContent = 'Abriendo…'
    fetch('/agy/open-app', { method: 'POST', headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (btn) {
          btn.textContent = data && data.opened ? '✓ Abierto' : 'No encontrado'
          setTimeout(() => {
            btn.textContent = prev
          }, 1500)
        }
      })
      .catch(() => {
        if (btn) btn.textContent = prev
      })
  }

  function openPopover() {
    if (state.busy) return
    closeHistory()
    closePolicyPopover()
    closeSkillsPopover()
    state.popoverOpen = true
    renderMainFamilies()
    showPopView('main')
    popover.classList.remove('hidden')
    modelTrigger.setAttribute('aria-expanded', 'true')
    loadUsage(false, false)
    loadMaintenance(false)
  }

  function closePopover() {
    state.popoverOpen = false
    popover.classList.add('hidden')
    modelTrigger.setAttribute('aria-expanded', 'false')
  }

  function loadModels(forceRefresh) {
    var saved = ''
    try {
      saved = window.localStorage.getItem(MODEL_STORAGE_KEY) || ''
    } catch (_e) {}

    var url = '/agy/models' + (forceRefresh ? '?refresh=1' : '')
    fetch(url, { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        var list = data && Array.isArray(data.models) && data.models.length ? data.models : null
        if (!list) throw new Error('empty')
        state.rawModels = list
        state.families = buildFamilies(list)
        var candidate = saved && list.some((m) => m.id === saved) ? saved : data.defaultModel || DEFAULT_MODEL_ID
        state.selectedModelId = list.some((m) => m.id === candidate) ? candidate : list[0].id
        updateTriggerUI()
        if (state.popoverOpen) renderMainFamilies()
      })
      .catch(() => {
        var fallback = [
          { id: 'gemini-4-neon-low', label: 'Gemini Neon (Low)' },
          { id: 'gemini-4-neon-medium', label: 'Gemini Neon (Medium)' },
          { id: 'gemini-4-neon-high', label: 'Gemini Neon (High)' },
          { id: 'gemini-4-neon-xhigh', label: 'Gemini Neon (XHigh)' },
          { id: 'gemini-4-carbon-low', label: 'Gemini Carbon (Low)' },
          { id: 'gemini-4-carbon-medium', label: 'Gemini Carbon (Medium)' },
          { id: 'gemini-4-carbon-high', label: 'Gemini Carbon (High)' },
          { id: 'gemini-helium-low', label: 'Gemini Helium (Low)' },
          { id: 'gemini-helium-medium', label: 'Gemini Helium (Medium)' },
          { id: 'gemini-helium-high', label: 'Gemini Helium (High)' },
          { id: 'gemini-4-hydrogen-low', label: 'Gemini Hydrogen (Low)' },
          { id: 'gemini-4-hydrogen-medium', label: 'Gemini Hydrogen (Medium)' },
          { id: 'gemini-4-hydrogen-high', label: 'Gemini Hydrogen (High)' },
          { id: 'gemini-pro-orchestrator-neon', label: 'Orchestrator (Neon)' },
          { id: 'gemini-pro-orchestrator', label: 'Orchestrator (Carbon)' },
        ]
        state.rawModels = fallback
        state.families = buildFamilies(fallback)
        state.selectedModelId = saved || DEFAULT_MODEL_ID
        updateTriggerUI()
      })
  }

  /* ---- Live Bidirectional @[Quote] Selection Cards ---- */
  function selectionSignature(sel) {
    if (!sel || sel.empty) return ''
    return [
      sel.host || '',
      sel.kind || '',
      sel.address || '',
      Array.isArray(sel.paragraphIndices) ? sel.paragraphIndices.join(',') : '',
      sel.text || '',
      sel.imageCount || 0,
    ].join('|')
  }

  function selectionLocationText(sel) {
    if (!sel) return ''
    if (sel.kind === 'excelRange') return sel.kindLabel || sel.address || 'Rango Excel'
    var loc = sel.kindLabel || 'Selección'
    if (Array.isArray(sel.paragraphIndices) && sel.paragraphIndices.length > 0) {
      var first = sel.paragraphIndices[0] + 1
      var last = sel.paragraphIndices[sel.paragraphIndices.length - 1] + 1
      loc += first === last ? ' · Párrafo #' + first : ' · Párrafos #' + first + '–#' + last
    }
    if (sel.font && sel.font.name) {
      loc += ' · ' + sel.font.name + (sel.font.size ? ' ' + sel.font.size + 'pt' : '')
    }
    return loc
  }

  function selectionBadgeIcon(kind) {
    if (kind === 'image') return ICONS.image
    if (kind === 'tableCell') return ICONS.table
    if (kind === 'excelRange') return ICONS.sheet
    return ICONS.quote
  }

  function activeLiveSelection() {
    if (!state.liveSelection || state.liveSelection.empty) return null
    if (state.dismissedSig && selectionSignature(state.liveSelection) === state.dismissedSig) return null
    return state.liveSelection
  }

  function renderQuoteZone() {
    quoteZoneEl.innerHTML = ''
    var live = activeLiveSelection()
    var hasPinned = state.pinnedQuotes.length > 0
    if (!live && !hasPinned) {
      quoteZoneEl.classList.add('hidden')
      return
    }
    quoteZoneEl.classList.remove('hidden')

    // Render pinned quotes first
    state.pinnedQuotes.forEach((q, idx) => {
      var card = document.createElement('div')
      card.className = 'quote-card pinned'

      var head = document.createElement('div')
      head.className = 'quote-card-head'

      var meta = document.createElement('span')
      meta.className = 'quote-card-meta'
      meta.innerHTML =
        '<span class="quote-at-tag">' +
        selectionBadgeIcon(q.kind) +
        ' @Quote ' +
        (idx + 1) +
        '</span><span class="quote-card-loc"></span>'
      meta.querySelector('.quote-card-loc').textContent = selectionLocationText(q)

      var rm = document.createElement('button')
      rm.type = 'button'
      rm.className = 'btn-quote-rm'
      rm.title = 'Quitar cita fijada'
      rm.textContent = '×'
      rm.addEventListener('click', () => {
        state.pinnedQuotes.splice(idx, 1)
        renderQuoteZone()
      })

      head.appendChild(meta)
      head.appendChild(rm)
      card.appendChild(head)

      if (q.preview) {
        var prev = document.createElement('div')
        prev.className = 'quote-card-preview'
        prev.textContent = q.kind === 'image' ? q.preview : '«' + q.preview + '»'
        card.appendChild(prev)
      }
      quoteZoneEl.appendChild(card)
    })

    // Render live active selection card
    if (live) {
      var liveSig = selectionSignature(live)
      var alreadyPinned = state.pinnedQuotes.some((p) => selectionSignature(p) === liveSig)
      if (!alreadyPinned) {
        var lCard = document.createElement('div')
        lCard.className = 'quote-card'

        var lHead = document.createElement('div')
        lHead.className = 'quote-card-head'

        var lMeta = document.createElement('span')
        lMeta.className = 'quote-card-meta'
        lMeta.innerHTML =
          '<span class="quote-at-tag">' +
          selectionBadgeIcon(live.kind) +
          ' @Selección</span><span class="quote-card-loc"></span>'
        lMeta.querySelector('.quote-card-loc').textContent = selectionLocationText(live)

        var lBtns = document.createElement('span')
        lBtns.className = 'quote-card-btns'

        var pinBtn = document.createElement('button')
        pinBtn.type = 'button'
        pinBtn.className = 'btn-quote-pin'
        pinBtn.title = 'Fijar esta cita para combinarla con otras selecciones'
        pinBtn.textContent = '+ Fijar'
        pinBtn.addEventListener('click', () => {
          state.pinnedQuotes.push(Object.assign({}, live))
          renderQuoteZone()
          inputEl.focus()
        })

        var ignBtn = document.createElement('button')
        ignBtn.type = 'button'
        ignBtn.className = 'btn-quote-rm'
        ignBtn.title = 'Ignorar esta selección en el próximo mensaje'
        ignBtn.textContent = '×'
        ignBtn.addEventListener('click', () => {
          state.dismissedSig = liveSig
          renderQuoteZone()
        })

        lBtns.appendChild(pinBtn)
        lBtns.appendChild(ignBtn)
        lHead.appendChild(lMeta)
        lHead.appendChild(lBtns)
        lCard.appendChild(lHead)

        if (live.preview) {
          var lPrev = document.createElement('div')
          lPrev.className = 'quote-card-preview'
          lPrev.textContent = live.kind === 'image' ? live.preview : '«' + live.preview + '»'
          lCard.appendChild(lPrev)
        }
        quoteZoneEl.appendChild(lCard)
      }
    }
  }

  window.addEventListener('office-selection-changed', (e) => {
    var detail = e && e.detail ? e.detail : null
    if (!detail || detail.empty) {
      state.liveSelection = null
      state.dismissedSig = ''
    } else {
      var nextSig = selectionSignature(detail)
      if (nextSig !== state.dismissedSig) {
        state.dismissedSig = ''
      }
      state.liveSelection = detail
    }
    renderQuoteZone()
  })

  if (window.__OFFICE_SELECTION__ && !window.__OFFICE_SELECTION__.empty) {
    state.liveSelection = window.__OFFICE_SELECTION__
  }

  /* ---- Chat Messages ---- */
  function addUserBubble(text, activeAtts, usedQuotes, usedSkills) {
    if (emptyEl) emptyEl.classList.add('hidden')
    var div = document.createElement('div')
    div.className = 'msg msg-user'
    if (usedSkills && usedSkills.length) {
      var skRow = document.createElement('div')
      skRow.className = 'msg-user-skills'
      usedSkills.forEach((cmd) => {
        var st = document.createElement('span')
        st.className = 'msg-user-skill-tag'
        st.textContent = cmd
        skRow.appendChild(st)
      })
      div.appendChild(skRow)
    }
    if (usedQuotes && usedQuotes.length) {
      var qWrap = document.createElement('div')
      qWrap.className = 'msg-user-quotes'
      usedQuotes.forEach((q) => {
        var qc = document.createElement('div')
        qc.className = 'msg-user-quote-card'
        var tag = document.createElement('span')
        tag.className = 'msg-user-quote-tag'
        tag.textContent = '@' + (q.kindLabel || 'Quote')
        var body = document.createElement('span')
        body.textContent = q.preview ? (q.kind === 'image' ? q.preview : '«' + q.preview + '»') : ''
        qc.appendChild(tag)
        qc.appendChild(body)
        qWrap.appendChild(qc)
      })
      div.appendChild(qWrap)
    }
    if (activeAtts && activeAtts.length) {
      var filesRow = document.createElement('div')
      filesRow.className = 'msg-user-files'
      activeAtts.forEach((a) => {
        var tag = document.createElement('span')
        tag.className = 'msg-user-file-tag'
        tag.innerHTML = fileBadgeIcon(a.ext || '') + '<span></span>'
        tag.querySelector('span').textContent = a.name
        filesRow.appendChild(tag)
      })
      div.appendChild(filesRow)
    }
    var txtNode = document.createElement('div')
    txtNode.textContent = text
    div.appendChild(txtNode)
    messagesEl.appendChild(div)
    scrollBottom()
  }

  function copyText(text, btn) {
    var done = () => {
      var prev = btn.textContent
      btn.textContent = '✓ Copiado'
      setTimeout(() => {
        btn.textContent = prev
      }, 1600)
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {})
    } else {
      var ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        done()
      } catch (_e) {}
      ta.remove()
    }
  }

  function createAssistantBubble() {
    if (emptyEl) emptyEl.classList.add('hidden')
    var wrap = document.createElement('div')
    wrap.className = 'msg msg-assistant'

    var toolsEl = document.createElement('div')
    toolsEl.className = 'msg-tools hidden'

    var bodyEl = document.createElement('div')
    bodyEl.className = 'msg-body'
    bodyEl.innerHTML = '<span class="thinking">Pensando…</span>'

    var actionsEl = document.createElement('div')
    actionsEl.className = 'msg-actions hidden'

    wrap.appendChild(toolsEl)
    wrap.appendChild(bodyEl)
    wrap.appendChild(actionsEl)
    messagesEl.appendChild(wrap)
    scrollBottom()

    var toolPills = {}
    var toolNames = []
    var rawFinalText = ''

    return {
      wrap: wrap,
      getTools: () => toolNames.slice(),
      setTool: (name, status) => {
        toolsEl.classList.remove('hidden')
        var cleanName = String(name || 'tool').replace(/^mcp__office-live-mcp__/, '')
        var pill = toolPills[cleanName]
        if (!pill) {
          pill = document.createElement('span')
          pill.className = 'tool-pill'
          toolPills[cleanName] = pill
          toolNames.push(cleanName)
          toolsEl.appendChild(pill)
        }
        var isDone = status === 'DONE'
        pill.classList.toggle('done', isDone)
        pill.innerHTML = (isDone ? ICONS.check : ICONS.spin) + '<span></span>'
        pill.querySelector('span').textContent = cleanName
        scrollBottom()
      },
      setText: (text) => {
        rawFinalText = text
        renderMarkdown(bodyEl, text)
        scrollBottom()
      },
      showActions: (isReportReply, confirmedModelId) => {
        actionsEl.innerHTML = ''
        var copyBtn = document.createElement('button')
        copyBtn.type = 'button'
        copyBtn.className = 'btn-mini'
        copyBtn.textContent = 'Copiar'
        copyBtn.addEventListener('click', () => copyText(rawFinalText, copyBtn))
        actionsEl.appendChild(copyBtn)

        if (!isReportReply) {
          var repBtn = document.createElement('button')
          repBtn.type = 'button'
          repBtn.className = 'btn-mini'
          repBtn.textContent = 'Informe para Antigravity'
          repBtn.addEventListener('click', () => {
            if (!state.busy) void sendMessage(REPORT_PROMPT, 'Generar informe de mejoras para Antigravity', true)
          })
          actionsEl.appendChild(repBtn)
        }

        if (confirmedModelId) {
          var mObj = state.rawModels.find((x) => x.id === confirmedModelId)
          var mTag = document.createElement('span')
          mTag.className = 'msg-model-tag'
          mTag.title = 'Modelo real ejecutado por Antigravity CLI: ' + confirmedModelId
          mTag.textContent = (mObj && mObj.label) || confirmedModelId
          actionsEl.appendChild(mTag)
        }
        actionsEl.classList.remove('hidden')
        scrollBottom()
      },
      setError: (errText) => {
        wrap.classList.add('msg-error')
        bodyEl.textContent = errText
        scrollBottom()
      },
    }
  }

  function rerenderAllMessages() {
    messagesEl.innerHTML = ''
    if (!state.messages.length) {
      if (emptyEl) {
        emptyEl.classList.remove('hidden')
        messagesEl.appendChild(emptyEl)
      }
      return
    }
    state.messages.forEach((m) => {
      if (m.role === 'user') {
        addUserBubble(m.text, m.attachments || [], m.quotes || [], m.skills || [])
      } else {
        var b = createAssistantBubble()
        ;(m.tools || []).forEach((t) => b.setTool(t, 'DONE'))
        if (m.error) {
          b.setError(m.text)
        } else {
          b.setText(m.text)
          b.showActions(Boolean(m.isReport), m.model || '')
        }
      }
    })
    scrollBottom()
  }

  async function sendMessage(overridePrompt, displayLabel, isReportRequest) {
    if (state.busy) return
    if (state.attachments.some((a) => a.uploading)) return
    var text = typeof overridePrompt === 'string' ? overridePrompt.trim() : inputEl.value.trim()
    if (!text) return

    if (typeof overridePrompt !== 'string') {
      inputEl.value = ''
      closeSlashAutocomplete()
      renderDetectedSkillsBar()
    }
    var matchedSkills = detectSkillsInText(text).map((s) => s.command)
    var readyAttachments = state.attachments
      .filter((a) => !a.uploading && a.path)
      .map((a) => ({ name: a.name, path: a.path, size: a.size, ext: a.ext }))

    var attSig = readyAttachments.map((a) => a.path).join('|')
    var includeAttachments = !state.conversationId || attSig !== state.sentAttachmentsSig
    state.sentAttachmentsSig = attSig
    resumeBanner.classList.add('hidden')

    var liveSel = isReportRequest ? null : activeLiveSelection()
    var pinnedSnapshot = isReportRequest ? [] : state.pinnedQuotes.slice()
    var liveSig = liveSel ? selectionSignature(liveSel) : ''
    var includeLive = liveSel && !pinnedSnapshot.some((p) => selectionSignature(p) === liveSig) ? liveSel : null

    var displayQuotes = pinnedSnapshot.concat(includeLive ? [includeLive] : []).map((q) => ({
      kind: q.kind,
      kindLabel: q.kindLabel,
      preview: q.preview,
    }))

    var shownText = displayLabel || text
    addUserBubble(shownText, readyAttachments, displayQuotes, matchedSkills)
    state.messages.push({
      role: 'user',
      text: shownText,
      skills: matchedSkills,
      attachments: readyAttachments.map((a) => ({ name: a.name, ext: a.ext })),
      quotes: displayQuotes,
      timestamp: new Date().toISOString(),
    })

    if (!isReportRequest && pinnedSnapshot.length) {
      state.pinnedQuotes = []
      renderQuoteZone()
    }

    var bubble = createAssistantBubble()
    setBusy(true)

    var info = currentHostInfo()
    var controller = new AbortController()
    state.abortController = controller
    var accumulated = ''
    var confirmedModelId = state.selectedModelId

    try {
      var res = await fetch('/agy/chat', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          message: text,
          model: state.selectedModelId,
          conversationId: state.conversationId,
          host: info.host,
          documentUrl: info.documentUrl,
          activeDocumentId: window.__OFFICE_DOC_ID__ || '',
          crossFileEnabled: state.crossFileEnabled,
          editPolicy: state.editPolicy,
          trackChangesPref: state.trackChangesPref,
          attachments: readyAttachments,
          includeAttachments: includeAttachments,
          selection: includeLive,
          quotes: pinnedSnapshot,
        }),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        var errBody = await res.text().catch(() => '')
        throw new Error(errBody || 'Error HTTP ' + res.status)
      }

      var reader = res.body.getReader()
      var decoder = new TextDecoder('utf-8')
      var buffer = ''
      var currentEvent = 'message'

      while (true) {
        var chunk = await reader.read()
        if (chunk.done) break
        buffer += decoder.decode(chunk.value, { stream: true })

        var blocks = buffer.split('\n\n')
        buffer = blocks.pop() || ''

        for (var i = 0; i < blocks.length; i++) {
          var block = blocks[i].trim()
          if (!block) continue
          currentEvent = 'message'
          var dataStr = ''
          var lines = block.split('\n')
          for (var j = 0; j < lines.length; j++) {
            var line = lines[j]
            if (line.indexOf('event:') === 0) currentEvent = line.slice(6).trim()
            else if (line.indexOf('data:') === 0) dataStr += line.slice(5).trim()
          }
          if (!dataStr) continue
          var payload
          try {
            payload = JSON.parse(dataStr)
          } catch (_e) {
            continue
          }

          if (currentEvent === 'init') {
            if (payload.conversationId) state.conversationId = payload.conversationId
            if (payload.model) confirmedModelId = payload.model
          } else if (currentEvent === 'tool') {
            bubble.setTool(payload.name, payload.state)
          } else if (currentEvent === 'delta') {
            if (typeof payload.text === 'string') {
              accumulated += payload.text
              bubble.setText(accumulated)
            }
          } else if (currentEvent === 'done') {
            if (payload.conversationId) state.conversationId = payload.conversationId
            if (payload.usage && typeof payload.usage.total_tokens === 'number') {
              state.sessionTokens += payload.usage.total_tokens
            }
            if (payload.error) {
              bubble.setError(payload.error)
              state.messages.push({
                role: 'assistant',
                text: payload.error,
                tools: bubble.getTools(),
                error: true,
                timestamp: new Date().toISOString(),
              })
            } else {
              var finalText = (typeof payload.response === 'string' && payload.response.trim()) || accumulated.trim()
              var outText = finalText || '(Listo)'
              bubble.setText(outText)
              bubble.showActions(Boolean(isReportRequest), confirmedModelId)
              state.messages.push({
                role: 'assistant',
                text: outText,
                model: confirmedModelId,
                tools: bubble.getTools(),
                isReport: Boolean(isReportRequest),
                timestamp: new Date().toISOString(),
              })
            }
            persistCurrentChat()
            loadUsage(true, false)
          }
        }
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        var stoppedText = accumulated ? accumulated + '\n\n*(Detenido)*' : '*(Detenido)*'
        bubble.setText(stoppedText)
        state.messages.push({ role: 'assistant', text: stoppedText, tools: bubble.getTools(), timestamp: new Date().toISOString() })
        persistCurrentChat()
      } else {
        var errMsg = 'Error: ' + (err && err.message ? err.message : String(err))
        bubble.setError(errMsg)
        state.messages.push({ role: 'assistant', text: errMsg, error: true, timestamp: new Date().toISOString() })
        persistCurrentChat()
      }
    } finally {
      state.abortController = null
      setBusy(false)
      inputEl.focus()
    }
  }

  function stopTurn() {
    if (state.abortController) {
      state.abortController.abort()
    }
    fetch('/agy/stop', { method: 'POST', headers: authHeaders() }).catch(() => {})
  }

  function resetChat() {
    if (state.busy) stopTurn()
    closeHistory()
    state.chatId = newChatId()
    state.title = ''
    state.conversationId = null
    state.attachments = []
    state.sentAttachmentsSig = ''
    state.pinnedQuotes = []
    state.messages = []
    resumeBanner.classList.add('hidden')
    renderAttachments()
    renderQuoteZone()
    rerenderAllMessages()
    inputEl.focus()
  }

  /* ---- Events ---- */
  function openFilePicker() {
    closePlusPopover()
    if (!state.busy) fileInput.click()
  }
  contextAddBtn.addEventListener('click', openFilePicker)
  if (plusBtn) {
    plusBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      if (state.plusPopOpen) closePlusPopover()
      else openPlusPopover()
    })
  }
  if (atBtn) {
    atBtn.addEventListener('click', (e) => {
      e.stopPropagation()
      triggerAtInsert()
    })
  }
  document.getElementById('plus-opt-attach').addEventListener('click', openFilePicker)
  document.getElementById('plus-opt-skills').addEventListener('click', (e) => {
    e.stopPropagation()
    openSkillsPopover()
  })
  document.getElementById('plus-opt-mention').addEventListener('click', (e) => {
    e.stopPropagation()
    triggerAtInsert()
  })

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length) {
      void uploadFiles(fileInput.files)
      fileInput.value = ''
    }
  })

  var dragDepth = 0
  document.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.types || Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') === -1) return
    e.preventDefault()
    dragDepth++
    dropOverlay.classList.remove('hidden')
  })
  document.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.types || Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') === -1) return
    e.preventDefault()
  })
  document.addEventListener('dragleave', (e) => {
    if (dragDepth > 0) dragDepth--
    if (dragDepth === 0) dropOverlay.classList.add('hidden')
  })
  document.addEventListener('drop', (e) => {
    e.preventDefault()
    dragDepth = 0
    dropOverlay.classList.add('hidden')
    if (!state.busy && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      void uploadFiles(e.dataTransfer.files)
    }
  })

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark', true)
    })
  }

  if (historyTabDoc) {
    historyTabDoc.addEventListener('click', () => {
      state.historyScope = 'doc'
      state.renamingChatId = null
      renderHistoryList()
    })
  }
  if (historyTabAll) {
    historyTabAll.addEventListener('click', () => {
      state.historyScope = 'all'
      state.renamingChatId = null
      renderHistoryList()
    })
  }

  historyBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    if (state.historyOpen) closeHistory()
    else openHistory()
  })
  historyClose.addEventListener('click', closeHistory)

  modelTrigger.addEventListener('click', (e) => {
    e.stopPropagation()
    if (state.popoverOpen) closePopover()
    else openPopover()
  })

  document.getElementById('pop-refresh-models').addEventListener('click', () => loadModels(true))
  document.getElementById('pop-back-effort').addEventListener('click', () => showPopView('main'))
  document.getElementById('pop-back-usage').addEventListener('click', () => showPopView('main'))
  document.getElementById('pop-back-maint').addEventListener('click', () => showPopView('main'))
  document.getElementById('pop-refresh-usage').addEventListener('click', () => loadUsage(true, true))
  document.getElementById('pop-refresh-maint').addEventListener('click', () => loadMaintenance(true))

  document.getElementById('pop-open-usage').addEventListener('click', () => {
    showPopView('usage')
    if (state.usageCache) renderUsageBody(state.usageCache)
    loadUsage(true, true)
  })
  document.getElementById('pop-open-maint').addEventListener('click', () => {
    showPopView('maint')
    if (updateFeedbackEl) updateFeedbackEl.classList.add('hidden')
    if (state.maintCache) renderMaintenanceBody(state.maintCache)
    loadMaintenance(true)
  })

  document.getElementById('pop-open-app-footer').addEventListener('click', (e) => openAntigravityApp(e.currentTarget))
  document.getElementById('pop-open-app-usage').addEventListener('click', (e) => openAntigravityApp(e.currentTarget))
  document.getElementById('pop-launch-update').addEventListener('click', (e) => launchWeeklyUpdate(e.currentTarget))

  bannerUpdateBtn.addEventListener('click', (e) => launchWeeklyUpdate(e.currentTarget))
  bannerDismissBtn.addEventListener('click', () => {
    state.bannerDismissed = true
    updateBanner.classList.add('hidden')
  })

  policyTrigger.addEventListener('click', (e) => {
    e.stopPropagation()
    if (state.policyOpen) closePolicyPopover()
    else openPolicyPopover()
  })

  document.getElementById('policy-opt-ask').addEventListener('click', () => setEditPolicy('ask'))
  document.getElementById('policy-opt-auto').addEventListener('click', () => setEditPolicy('auto'))

  tcPrefSelect.addEventListener('change', () => {
    state.trackChangesPref = tcPrefSelect.value
    try {
      window.localStorage.setItem(TC_PREF_KEY, state.trackChangesPref)
    } catch (_e) {}
    syncPolicyGlobals()
  })

  connectedBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    if (state.connectedOpen) closeConnectedDrawer()
    else openConnectedDrawer()
  })
  connectedRefreshBtn.addEventListener('click', loadOpenFiles)

  crossFileToggle.addEventListener('change', () => {
    state.crossFileEnabled = crossFileToggle.checked
    try {
      window.localStorage.setItem(CROSS_FILE_KEY, state.crossFileEnabled ? '1' : '0')
    } catch (_e) {}
    renderConnectedDrawer()
  })

  document.getElementById('open-skills-manager-empty').addEventListener('click', openSkillsModal)
  document.getElementById('open-skills-manager-pop').addEventListener('click', openSkillsModal)
  document.getElementById('skills-modal-close').addEventListener('click', closeSkillsModal)
  document.getElementById('skill-save-btn').addEventListener('click', saveCustomSkill)

  document.getElementById('skill-ai-draft').addEventListener('click', () => {
    var idea = (skillPromptInput.value || skillTitleInput.value || skillCmdInput.value).trim()
    if (!idea) {
      skillFormMsg.textContent = 'Escribe una breve idea en el cuadro de texto antes de redactarla con Gemini.'
      skillFormMsg.style.color = '#d93025'
      skillFormMsg.classList.remove('hidden')
      return
    }
    var cmdHint = skillCmdInput.value.trim() || '/mi-skill'
    closeSkillsModal()
    void sendMessage(
      'Actúa como diseñador de skills para Gemini for Msft. A partir de esta idea del usuario: "' +
        idea +
        '", redacta un prompt reutilizable, claro y directo en español para guardar como la skill `' +
        cmdHint +
        '` (que el usuario podrá copiar y pegar en "Crear y gestionar skills"). No modifiques el documento.',
      'Diseñar skill ' + cmdHint,
      false,
    )
  })

  if (skillsPopSearch) {
    skillsPopSearch.addEventListener('input', () => renderSkillsPopoverList(skillsPopSearch.value))
    skillsPopSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        var first = filterSkillsByQuery(skillsPopSearch.value)[0]
        if (first) insertSkillAtCaret(first)
      }
    })
  }
  if (skillsSearchInput) {
    skillsSearchInput.addEventListener('input', () => renderSkillsManagerList(skillsSearchInput.value))
  }

  document.addEventListener('click', (e) => {
    if (state.popoverOpen && !popover.contains(e.target) && !modelTrigger.contains(e.target)) {
      closePopover()
    }
    if (state.policyOpen && !policyPopover.contains(e.target) && !policyTrigger.contains(e.target)) {
      closePolicyPopover()
    }
    if (state.plusPopOpen && plusPopover && !plusPopover.contains(e.target) && plusBtn && !plusBtn.contains(e.target)) {
      closePlusPopover()
    }
    if (state.skillsPopOpen && !skillsPopover.contains(e.target) && (!plusBtn || !plusBtn.contains(e.target))) {
      closeSkillsPopover()
    }
    if (state.slashOpen && !slashAcEl.contains(e.target) && !inputEl.contains(e.target)) {
      closeSlashAutocomplete()
    }
    if (state.atOpen && atAcEl && !atAcEl.contains(e.target) && !inputEl.contains(e.target) && (!atBtn || !atBtn.contains(e.target))) {
      closeAtAutocomplete()
    }
    if (state.historyOpen && !historyDrawer.contains(e.target) && !historyBtn.contains(e.target)) {
      closeHistory()
    }
    if (state.connectedOpen && !connectedDrawer.contains(e.target) && !connectedBtn.contains(e.target)) {
      closeConnectedDrawer()
    }
  })

  document.addEventListener('keydown', (e) => {
    if (state.pendingApprovalResolve) {
      if (e.key === 'Escape') {
        e.preventDefault()
        approvalDenyBtn.click()
        return
      }
      if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault()
        approvalAlwaysBtn.click()
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        approvalOnceBtn.click()
        return
      }
    }
    if (e.key === 'Escape') {
      if (!skillsModal.classList.contains('hidden')) closeSkillsModal()
      if (!collabModal.classList.contains('hidden')) closeCollabModal()
      closeAllPopovers()
    }
  })

  inputEl.addEventListener('input', () => {
    updateSlashAutocomplete()
    updateAtAutocomplete()
    renderDetectedSkillsBar()
  })

  inputEl.addEventListener('click', () => {
    updateSlashAutocomplete()
    updateAtAutocomplete()
  })

  inputEl.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      updateSlashAutocomplete()
      updateAtAutocomplete()
    }
  })

  inputEl.addEventListener('keydown', (e) => {
    if (state.atOpen) {
      var atVisible = Math.min(20, state.atMatches.length)
      if (e.key === 'ArrowDown' && atVisible > 0) {
        e.preventDefault()
        state.atIndex = (state.atIndex + 1) % atVisible
        renderAtAutocompleteList()
        return
      }
      if (e.key === 'ArrowUp' && atVisible > 0) {
        e.preventDefault()
        state.atIndex = (state.atIndex - 1 + atVisible) % atVisible
        renderAtAutocompleteList()
        return
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && atVisible > 0) {
        e.preventDefault()
        acceptAtMention(state.atMatches[state.atIndex])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        closeAtAutocomplete()
        return
      }
    }
    if (state.slashOpen) {
      var visibleCount = Math.min(24, state.slashMatches.length)
      if (e.key === 'ArrowDown' && visibleCount > 0) {
        e.preventDefault()
        state.slashIndex = (state.slashIndex + 1) % visibleCount
        renderSlashAutocompleteList()
        return
      }
      if (e.key === 'ArrowUp' && visibleCount > 0) {
        e.preventDefault()
        state.slashIndex = (state.slashIndex - 1 + visibleCount) % visibleCount
        renderSlashAutocompleteList()
        return
      }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && visibleCount > 0) {
        e.preventDefault()
        acceptSlashSkill(state.slashMatches[state.slashIndex])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        closeSlashAutocomplete()
        return
      }
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendMessage()
    }
  })

  sendBtn.addEventListener('click', () => {
    void sendMessage()
  })
  stopBtn.addEventListener('click', stopTurn)
  newBtn.addEventListener('click', resetChat)

  /* ---- Voice Dictation (Web Speech API es-ES) ---- */
  function toggleDictation() {
    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      var b = createAssistantBubble()
      b.setError('El dictado por voz no está disponible en este WebView. Puedes usar Win + H de Windows directamente en el cuadro de texto.')
      return
    }
    if (state.dictating && state.recognition) {
      state.recognition.stop()
      return
    }
    var rec = new SpeechRec()
    rec.lang = 'es-ES'
    rec.interimResults = false
    rec.continuous = false
    state.recognition = rec
    state.dictating = true
    dictateBtn.classList.add('recording')
    dictateBtn.title = 'Escuchando… (clic para detener)'

    rec.onresult = (ev) => {
      var transcript = ''
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript
      }
      if (transcript.trim()) {
        inputEl.value = (inputEl.value ? inputEl.value.trimEnd() + ' ' : '') + transcript.trim()
        inputEl.focus()
      }
    }
    rec.onerror = () => {
      state.dictating = false
      dictateBtn.classList.remove('recording')
      dictateBtn.title = 'Dictado por voz (es-ES)'
    }
    rec.onend = () => {
      state.dictating = false
      state.recognition = null
      dictateBtn.classList.remove('recording')
      dictateBtn.title = 'Dictado por voz (es-ES)'
    }
    try {
      rec.start()
    } catch (_e) {
      state.dictating = false
      dictateBtn.classList.remove('recording')
    }
  }

  /* ---- Peer Collaboration & Outlook Shared with me ---- */
  function addSyncedAttachmentToContext(att, sourceLabel) {
    if (!att || !att.path) return
    if (state.attachments.some((a) => a.path === att.path)) return
    state.attachments.push({
      id: att.id,
      name: att.name,
      path: att.path,
      size: att.size,
      ext: att.ext,
      sourceLabel: sourceLabel || 'Adjunto',
      uploading: false,
    })
    renderAttachments()
    persistCurrentChat()
  }

  function toggleLocalFileShare(docId, share) {
    fetch('/agy/collab/toggle-file', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ docId: docId, share: share }),
    })
      .then(() => {
        loadOpenFiles(true)
        loadCollabStatus(false)
      })
      .catch(() => {})
  }

  function loadPeerOpenDocIntoChat(docId, btnEl) {
    var prev = btnEl ? btnEl.textContent : ''
    if (btnEl) btnEl.disabled = true
    fetch('/agy/collab/read-peer-doc', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ docId: docId, sessionKey: state.chatId }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.ok && data.attachment) {
          addSyncedAttachmentToContext(data.attachment, 'Remoto · ' + (data.attachment.fromPeer || 'Par'))
        } else {
          throw new Error((data && data.error) || 'No se pudo leer el archivo remoto')
        }
      })
      .catch((err) => {
        var b = createAssistantBubble()
        b.setError('Error leyendo archivo del par: ' + (err && err.message ? err.message : String(err)))
      })
      .finally(() => {
        if (btnEl) {
          btnEl.disabled = false
          if (prev && btnEl.tagName === 'BUTTON' && !btnEl.classList.contains('att-chip')) btnEl.textContent = prev
        }
      })
  }

  function syncPeerAttachment(attId, btnEl) {
    if (btnEl) btnEl.disabled = true
    return fetch('/agy/collab/sync-attachment', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ attId: attId, sessionKey: state.chatId }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.synced && data.attachment) {
          addSyncedAttachmentToContext(data.attachment, 'Adjunto · ' + (data.attachment.fromPeer || 'Par'))
          peerAlertBanner.classList.add('hidden')
          state.activePeerNotif = null
          loadCollabStatus(false)
        } else {
          throw new Error((data && data.error) || 'Error sincronizando adjunto')
        }
      })
      .catch((err) => {
        var b = createAssistantBubble()
        b.setError('Error sincronizando adjunto del par: ' + (err && err.message ? err.message : String(err)))
      })
      .finally(() => {
        if (btnEl) btnEl.disabled = false
      })
  }

  function renderPeerFoldersList(folders) {
    peerFoldersList.innerHTML = ''
    ;(folders || []).forEach((f, idx) => {
      var chip = document.createElement('span')
      chip.className = 'att-chip'
      chip.innerHTML = '<span class="att-chip-name" title="' + escapeHtml(f) + '"></span>'
      chip.querySelector('.att-chip-name').textContent = f
      var rm = document.createElement('button')
      rm.type = 'button'
      rm.className = 'att-chip-rm'
      rm.textContent = '×'
      rm.addEventListener('click', () => {
        var cur = (state.collabStatus && state.collabStatus.config && state.collabStatus.config.sharedFolders) || []
        var next = cur.filter((_, i) => i !== idx)
        saveCollabConfig({ sharedFolders: next })
      })
      chip.appendChild(rm)
      peerFoldersList.appendChild(chip)
    })
  }

  function renderPeerRemoteItems(data) {
    peerRemoteItems.innerHTML = ''
    var peer = data && data.peer
    var openFiles = (peer && peer.openFiles) || []
    var atts = (peer && peer.attachments) || []
    if (!peer || !peer.online) {
      peerRemoteItems.innerHTML =
        '<div class="context-empty-hint">' +
        escapeHtml((peer && peer.lastError) || 'Sin conexión activa con un par.') +
        '</div>'
      return
    }
    if (!openFiles.length && !atts.length) {
      peerRemoteItems.innerHTML =
        '<div class="context-empty-hint">Conectado con ' +
        escapeHtml(peer.peerName || 'Par') +
        ', sin archivos compartidos abiertos ni adjuntos aún.</div>'
      return
    }
    openFiles.forEach((pf) => {
      var item = document.createElement('div')
      item.className = 'skill-manage-item'
      item.innerHTML =
        '<div class="skill-manage-info">' +
        '<div class="skill-manage-cmd"></div>' +
        '<div class="skill-manage-desc"></div>' +
        '</div>'
      item.querySelector('.skill-manage-cmd').textContent = pf.fileName || pf.id
      item.querySelector('.skill-manage-desc').textContent =
        pf.host + ' abierto en ' + (pf.peerName || 'Par') + ' (' + (pf.sharedVia || 'compartido') + ')'
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'btn-skill-use'
      btn.textContent = 'Leer al chat'
      btn.addEventListener('click', () => loadPeerOpenDocIntoChat(pf.id, btn))
      item.appendChild(btn)
      peerRemoteItems.appendChild(item)
    })
    atts.forEach((a) => {
      var item = document.createElement('div')
      item.className = 'skill-manage-item'
      item.innerHTML =
        '<div class="skill-manage-info">' +
        '<div class="skill-manage-cmd"></div>' +
        '<div class="skill-manage-desc"></div>' +
        '</div>'
      item.querySelector('.skill-manage-cmd').textContent = a.name
      item.querySelector('.skill-manage-desc').textContent =
        'Adjunto de ' + (a.uploadedBy || peer.peerName || 'Par') + ' en ' + (a.documentName || 'archivo compartido') + ' (' + formatBytes(a.size) + ')'
      var btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'btn-skill-use'
      btn.textContent = '+ Añadir'
      btn.addEventListener('click', () => syncPeerAttachment(a.id, btn))
      item.appendChild(btn)
      peerRemoteItems.appendChild(item)
    })
  }

  function renderCollabModalState(data) {
    if (!data) return
    var cfg = data.config || {}
    peerEnabledToggle.checked = Boolean(cfg.enabled)
    peerNameInput.value = cfg.displayName || ''
    peerKeyInput.value = cfg.pairingKey || ''
    peerUrlInput.value = cfg.peerUrl || ''
    peerAutosyncToggle.checked = Boolean(cfg.autoSyncAttachments)
    peerGraphFilterToggle.checked = cfg.useGraphFilter !== false
    graphClientIdInput.value = cfg.graphClientId || ''
    graphTenantIdInput.value = cfg.graphTenantId || 'common'

    var urls = Array.isArray(data.localUrls) ? data.localUrls : []
    peerLocalUrls.textContent = data.listenerRunning
      ? urls.length
        ? urls.join('  |  ')
        : 'https://127.0.0.1:' + (cfg.peerPort || 8793)
      : 'Activa el enlace P2P y guarda para ver tus direcciones.'

    if (!cfg.enabled) {
      peerLiveStatus.textContent = 'Enlace P2P desactivado'
    } else if (data.peer && data.peer.online) {
      peerLiveStatus.textContent =
        'Conectado con ' + (data.peer.peerName || 'Par') + ' (' + ((data.peer.openFiles || []).length) + ' abiertos)'
    } else {
      peerLiveStatus.textContent =
        'Escuchando en :' + (cfg.peerPort || 8793) + (cfg.peerUrl ? ' · Par sin conexión' : ' · Falta URL del par')
    }

    renderPeerFoldersList(cfg.sharedFolders || [])
    renderPeerRemoteItems(data)

    if (data.activeInvite && inviteResultBox) {
      invite2faCode.textContent = data.activeInvite.code2fa
      inviteTokenPreview.textContent = data.activeInvite.inviteCode
      inviteResultBox.classList.remove('hidden')
    }

    var g = data.graph || {}
    if (g.connected) {
      graphStatusText.textContent = 'Conectado: ' + (g.accountEmail || g.accountName || 'Cuenta Microsoft')
      graphDisconnectBtn.classList.remove('hidden')
      graphRefreshBtn.classList.remove('hidden')
      graphDeviceBox.classList.add('hidden')
    } else {
      graphStatusText.textContent = 'Outlook / OneDrive no conectado'
      graphDisconnectBtn.classList.add('hidden')
      graphRefreshBtn.classList.add('hidden')
      if (g.pendingCode) {
        graphDeviceCode.textContent = g.pendingCode.userCode
        graphDeviceMsg.textContent = g.pendingCode.message || 'Introduce el código en microsoft.com/devicelogin.'
        graphDeviceLink.href = g.pendingCode.verificationUri || 'https://microsoft.com/devicelogin'
        graphDeviceBox.classList.remove('hidden')
      }
    }
  }

  function handleIncomingPeerNotifications(data) {
    var cfg = (data && data.config) || {}
    var notifs = (data && Array.isArray(data.notifications) && data.notifications) || []
    if (!notifs.length) {
      if (state.activePeerNotif) {
        state.activePeerNotif = null
        peerAlertBanner.classList.add('hidden')
      }
      return
    }
    var latest = notifs[0]
    if (cfg.autoSyncAttachments && !state.autoSyncedIds[latest.attId]) {
      state.autoSyncedIds[latest.attId] = true
      void syncPeerAttachment(latest.attId, null)
      return
    }
    state.activePeerNotif = latest
    peerAlertText.textContent =
      (latest.peerName || 'Par') +
      ' adjuntó «' +
      latest.fileName +
      '» (' +
      formatBytes(latest.size) +
      ') en ' +
      (latest.documentName || 'archivo compartido')
    peerAlertBanner.classList.remove('hidden')
  }

  function loadCollabStatus(forcePeerRefresh) {
    fetch('/agy/collab/status' + (forcePeerRefresh ? '?refresh=1' : ''), { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (!data || data.error) return
        state.collabStatus = data
        var isConnected = Boolean((data.peer && data.peer.online) || (data.graph && data.graph.connected))
        if (collabDot) collabDot.classList.toggle('hidden', !isConnected)
        handleIncomingPeerNotifications(data)
        if (!collabModal.classList.contains('hidden')) {
          renderCollabModalState(data)
        }
      })
      .catch(() => {})
  }

  function saveCollabConfig(overrides) {
    var payload = Object.assign(
      {
        enabled: peerEnabledToggle.checked,
        displayName: peerNameInput.value.trim() || 'Mi equipo',
        pairingKey: peerKeyInput.value.trim(),
        peerUrl: peerUrlInput.value.trim(),
        autoSyncAttachments: peerAutosyncToggle.checked,
        useGraphFilter: peerGraphFilterToggle.checked,
        graphClientId: graphClientIdInput.value.trim(),
        graphTenantId: graphTenantIdInput.value.trim() || 'common',
      },
      overrides || {},
    )
    fetch('/agy/collab/config', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.saved) {
          peerSaveMsg.textContent = 'Configuración guardada'
          peerSaveMsg.classList.remove('hidden')
          setTimeout(() => peerSaveMsg.classList.add('hidden'), 2200)
          loadCollabStatus(true)
          loadOpenFiles(true)
        }
      })
      .catch(() => {})
  }

  function loadGraphSharedWithMe(forceRefresh) {
    graphSharedList.innerHTML = '<div class="context-empty-hint">Consultando Shared with me en Outlook / OneDrive…</div>'
    fetch('/agy/collab/graph/shared-with-me' + (forceRefresh ? '?refresh=1' : ''), { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => {
        if (!data || data.error) {
          graphSharedList.innerHTML =
            '<div class="context-empty-hint">' + escapeHtml((data && data.error) || 'No conectado') + '</div>'
          return
        }
        var items = Array.isArray(data.items) ? data.items : []
        graphSharedList.innerHTML = ''
        if (!items.length) {
          graphSharedList.innerHTML = '<div class="context-empty-hint">No hay archivos en «Compartido conmigo».</div>'
          return
        }
        items.forEach((it) => {
          var row = document.createElement('div')
          row.className = 'skill-manage-item'
          row.innerHTML =
            '<div class="skill-manage-info">' +
            '<div class="skill-manage-cmd"></div>' +
            '<div class="skill-manage-desc"></div>' +
            '</div>'
          row.querySelector('.skill-manage-cmd').textContent = it.name
          row.querySelector('.skill-manage-desc').textContent =
            (it.ownerName || it.ownerEmail || 'Compartido') + (it.isFolder ? ' · Carpeta' : ' · ' + formatBytes(it.size))
          if (!it.isFolder) {
            var btn = document.createElement('button')
            btn.type = 'button'
            btn.className = 'btn-skill-use'
            btn.textContent = '+ Cargar'
            btn.addEventListener('click', () => {
              btn.disabled = true
              btn.textContent = 'Cargando…'
              fetch('/agy/collab/graph/download', {
                method: 'POST',
                headers: authHeaders({ 'Content-Type': 'application/json' }),
                body: JSON.stringify({
                  driveId: it.driveId,
                  itemId: it.itemId,
                  name: it.name,
                  sessionKey: state.chatId,
                }),
              })
                .then((r) => r.json())
                .then((resDl) => {
                  if (resDl && resDl.ok && resDl.attachment) {
                    addSyncedAttachmentToContext(resDl.attachment, 'Outlook · Shared')
                    btn.textContent = 'Añadido'
                  } else {
                    btn.textContent = 'Error'
                  }
                })
                .catch(() => {
                  btn.textContent = 'Error'
                })
                .finally(() => {
                  btn.disabled = false
                })
            })
            row.appendChild(btn)
          }
          graphSharedList.appendChild(row)
        })
      })
      .catch(() => {
        graphSharedList.innerHTML = '<div class="context-empty-hint">Error consultando Microsoft Graph.</div>'
      })
  }

  function openCollabModal() {
    closeAllPopovers()
    collabModal.classList.remove('hidden')
    loadCollabStatus(true)
    if (state.collabStatus && state.collabStatus.graph && state.collabStatus.graph.connected) {
      loadGraphSharedWithMe(false)
    }
  }

  function closeCollabModal() {
    collabModal.classList.add('hidden')
  }

  if (collabBtn) collabBtn.addEventListener('click', openCollabModal)
  document.getElementById('collab-modal-close').addEventListener('click', closeCollabModal)
  collabTabP2p.addEventListener('click', () => {
    collabTabP2p.classList.add('active')
    collabTabGraph.classList.remove('active')
    collabPaneP2p.classList.remove('hidden')
    collabPaneGraph.classList.add('hidden')
  })
  collabTabGraph.addEventListener('click', () => {
    collabTabGraph.classList.add('active')
    collabTabP2p.classList.remove('active')
    collabPaneGraph.classList.remove('hidden')
    collabPaneP2p.classList.add('hidden')
    if (state.collabStatus && state.collabStatus.graph && state.collabStatus.graph.connected) {
      loadGraphSharedWithMe(false)
    }
  })

  document.getElementById('peer-save-btn').addEventListener('click', () => saveCollabConfig())
  document.getElementById('peer-test-btn').addEventListener('click', () => loadCollabStatus(true))
  peerAutosyncToggle.addEventListener('change', () => saveCollabConfig({ autoSyncAttachments: peerAutosyncToggle.checked }))
  peerGraphFilterToggle.addEventListener('change', () => saveCollabConfig({ useGraphFilter: peerGraphFilterToggle.checked }))

  document.getElementById('invite-create-btn').addEventListener('click', () => {
    fetch('/agy/collab/invite/create', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        displayName: peerNameInput.value.trim() || 'Mi equipo',
        peerEmail: inviteEmailInput.value.trim(),
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          invite2faCode.textContent = d.code2fa
          inviteTokenPreview.textContent = d.inviteCode
          inviteMailtoLink.href = d.mailtoUrl || '#'
          inviteResultBox.classList.remove('hidden')
          loadCollabStatus(false)
        }
      })
      .catch(() => {})
  })

  document.getElementById('invite-copy-btn').addEventListener('click', (e) => {
    var code = inviteTokenPreview.textContent.trim()
    if (code) copyText(code, e.currentTarget)
  })

  document.getElementById('accept-invite-btn').addEventListener('click', () => {
    acceptInviteMsg.classList.add('hidden')
    var inv = acceptInviteInput.value.trim()
    var c2fa = accept2faInput.value.trim()
    if (!inv || !c2fa) {
      acceptInviteMsg.textContent = 'Pega el código de invitación (GMSFT1-...) y el código 2FA de 6 dígitos.'
      acceptInviteMsg.style.color = '#d93025'
      acceptInviteMsg.classList.remove('hidden')
      return
    }
    acceptInviteMsg.textContent = 'Vinculando con 2FA…'
    acceptInviteMsg.style.color = '#656d76'
    acceptInviteMsg.classList.remove('hidden')
    fetch('/agy/collab/invite/accept', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        inviteCode: inv,
        code2fa: c2fa,
        displayName: peerNameInput.value.trim() || 'Mi equipo',
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.linked) {
          acceptInviteMsg.textContent = 'Vinculado correctamente con ' + (d.peerName || 'tu compañero')
          acceptInviteMsg.style.color = '#1e8e3e'
          acceptInviteInput.value = ''
          accept2faInput.value = ''
          loadCollabStatus(true)
          loadOpenFiles(true)
          loadMentionsCatalog()
        } else {
          acceptInviteMsg.textContent = (d && d.error) || 'No se pudo completar la vinculación.'
          acceptInviteMsg.style.color = '#d93025'
        }
      })
      .catch(() => {
        acceptInviteMsg.textContent = 'Error de conexión con el equipo par.'
        acceptInviteMsg.style.color = '#d93025'
      })
  })
  document.getElementById('peer-gen-key-btn').addEventListener('click', () => {
    fetch('/agy/collab/generate-key', { method: 'POST', headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.pairingKey) peerKeyInput.value = d.pairingKey
      })
      .catch(() => {})
  })
  document.getElementById('peer-copy-key-btn').addEventListener('click', (e) => {
    if (peerKeyInput.value) copyText(peerKeyInput.value, e.currentTarget)
  })
  document.getElementById('peer-add-folder-btn').addEventListener('click', () => {
    var folder = peerFolderInput.value.trim()
    if (!folder) return
    var cur = (state.collabStatus && state.collabStatus.config && state.collabStatus.config.sharedFolders) || []
    if (cur.indexOf(folder) === -1) cur = cur.concat([folder])
    peerFolderInput.value = ''
    saveCollabConfig({ sharedFolders: cur })
  })

  peerAlertSyncBtn.addEventListener('click', () => {
    if (state.activePeerNotif) void syncPeerAttachment(state.activePeerNotif.attId, peerAlertSyncBtn)
  })
  peerAlertDismissBtn.addEventListener('click', () => {
    var id = state.activePeerNotif ? state.activePeerNotif.id : ''
    state.activePeerNotif = null
    peerAlertBanner.classList.add('hidden')
    fetch('/agy/collab/dismiss-notification', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ id: id }),
    }).catch(() => {})
  })

  graphConnectBtn.addEventListener('click', () => {
    graphMsg.classList.add('hidden')
    fetch('/agy/collab/graph/start', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        clientId: graphClientIdInput.value.trim(),
        tenantId: graphTenantIdInput.value.trim() || 'common',
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.userCode) {
          graphDeviceCode.textContent = d.userCode
          graphDeviceMsg.textContent = d.message || 'Abre microsoft.com/devicelogin e introduce este código.'
          graphDeviceLink.href = d.verificationUri || 'https://microsoft.com/devicelogin'
          graphDeviceBox.classList.remove('hidden')
        } else {
          graphMsg.textContent = (d && d.error) || 'No se pudo iniciar la conexión.'
          graphMsg.style.color = '#d93025'
          graphMsg.classList.remove('hidden')
        }
      })
      .catch(() => {})
  })

  document.getElementById('graph-poll-btn').addEventListener('click', () => {
    fetch('/agy/collab/graph/poll', { method: 'POST', headers: authHeaders() })
      .then((r) => r.json())
      .then((d) => {
        if (d && d.status === 'connected') {
          graphDeviceBox.classList.add('hidden')
          graphMsg.textContent = 'Conectado con ' + (d.accountEmail || d.accountName || 'Microsoft 365')
          graphMsg.style.color = '#1e8e3e'
          graphMsg.classList.remove('hidden')
          loadCollabStatus(false)
          loadGraphSharedWithMe(true)
        } else if (d && d.status === 'pending') {
          graphMsg.textContent = 'Esperando confirmación en microsoft.com/devicelogin…'
          graphMsg.style.color = '#e37400'
          graphMsg.classList.remove('hidden')
        } else {
          graphMsg.textContent = (d && d.error) || 'Error verificando inicio de sesión.'
          graphMsg.style.color = '#d93025'
          graphMsg.classList.remove('hidden')
        }
      })
      .catch(() => {})
  })

  graphDisconnectBtn.addEventListener('click', () => {
    fetch('/agy/collab/graph/disconnect', { method: 'POST', headers: authHeaders() })
      .then(() => {
        loadCollabStatus(false)
        graphSharedList.innerHTML = '<div class="context-empty-hint">Cuenta desconectada.</div>'
      })
      .catch(() => {})
  })
  graphRefreshBtn.addEventListener('click', () => loadGraphSharedWithMe(true))

  dictateBtn.addEventListener('click', toggleDictation)
  instSaveBtn.addEventListener('click', savePersistentInstructions)
  resumeContinueBtn.addEventListener('click', () => {
    var cid = state.resumeCandidateId
    resumeBanner.classList.add('hidden')
    if (cid) openSavedChat(cid)
  })
  resumeDismissBtn.addEventListener('click', () => {
    resumeBanner.classList.add('hidden')
  })

  window.addEventListener('office-host-ready', () => {
    syncPolicyGlobals()
    renderSkillsUI()
  })
  window.addEventListener('office-registered', () => {
    syncPolicyGlobals()
    renderSkillsUI()
    loadOpenFiles(true)
    checkAutoResumeForDocument()
  })
  window.addEventListener('focus', () => loadOpenFiles(false))

  renderAttachments()
  renderQuoteZone()
  loadModels(false)
  loadSkills()
  loadOpenFiles(true)
  loadCollabStatus(false)
  loadMentionsCatalog()
  loadUsage(false, false)
  loadMaintenance(false)
  setInterval(() => loadOpenFiles(false), 6000)
  setInterval(() => {
    loadCollabStatus(false)
    loadMentionsCatalog()
  }, 10000)
  setInterval(() => loadMaintenance(false), 60000)
})()
