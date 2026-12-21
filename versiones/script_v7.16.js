// ============================================================================
// AUTO SOLVED — MOTOR GENÉRICO + ENVASADO SEMIAUTOMÁTICO (v7.16)
// Repositorio: akramjabbari95-afk/solved (rama main) — Ruta: script.js
// ============================================================================
(async () => {
  const D = document, L = localStorage, J = JSON, M = Math;
  const VERSION = '7.16';
  const UI_ID = 'sv003_panel', PILL_ID = 'sv003_pill';
  const old = D.getElementById(UI_ID);
  const oldPill = D.getElementById(PILL_ID);
  if (old || oldPill) {
    if (old) old.remove();
    if (oldPill) oldPill.remove();
    return;
  }

  // --- Utilidades DOM y Tiempo ---
  const Q = (s, p = D) => p.querySelector(s);
  const QA = (s, p = D) => [...p.querySelectorAll(s)];
  const U = s => (s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const T = e => (e && e.innerText ? e.innerText : '').trim();
  const Z = n => (n < 10 ? '0' : '') + n;
  const W = ms => new Promise(r => setTimeout(r, ms));
  const TODAY = () => { const d = new Date(); return d.getFullYear() + '-' + Z(d.getMonth() + 1) + '-' + Z(d.getDate()); };
  const NOW_HHMM = () => { const d = new Date(); return Z(d.getHours()) + ':' + Z(d.getMinutes()); };
  // Identifica el parte: la dirección lleva el código del registro y cambia solo la sección.
  // Sirve para no arrastrar la cuenta de envases de un parte al siguiente del mismo día.
  const parteId = () => String(location.pathname || '').replace(/\/section\/.*$/, '');
  const vis = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const inPanel = el => {
    const bx = D.getElementById(UI_ID), pl = D.getElementById(PILL_ID);
    return !!((bx && bx.contains(el)) || (pl && pl.contains(el)));
  };

  const cleanText = el => {
    if (!el) return '';
    const cl = el.cloneNode(true);
    cl.querySelectorAll('mat-icon, .material-icons, .material-icons-outlined, .material-symbols-outlined, svg, [class*="icon"]').forEach(x => x.remove());
    return (cl.textContent || '').replace(/\s+/g, ' ').trim();
  };
  const iconText = b => QA('mat-icon, .material-icons, .material-icons-outlined, .material-symbols-outlined', b).map(T).join(' ').toLowerCase() + ' ' +
    QA('[data-mat-icon-name], [fonticon], [svgicon]', b).map(x => (x.getAttribute('data-mat-icon-name') || x.getAttribute('fonticon') || x.getAttribute('svgicon') || '')).join(' ').toLowerCase();
  const attrText = b => ['aria-label', 'title', 'mattooltip', 'ng-reflect-message'].map(a => b.getAttribute(a) || '').join(' ').toLowerCase();

  // --- Sistema de Log y Diagnóstico en memoria ---
  const LOG_KEY = 'sv003_log_v1';
  let diagLogs = [];
  try { const guardado = localStorage.getItem(LOG_KEY); if (guardado) diagLogs = JSON.parse(guardado) || []; } catch (e) { diagLogs = []; }
  let logSaveT = null;
  const guardaLog = () => {
    if (logSaveT) return;
    logSaveT = setTimeout(() => {
      logSaveT = null;
      try { localStorage.setItem(LOG_KEY, JSON.stringify(diagLogs.slice(-250))); } catch (e) {}
    }, 1200);
  };
  let recordFotosOk = [];
  let recordFotosKo = [];
  let lastDiagSnapshot = null;
  let lastRunInfo = null;
  let logBoxEl = null;
  const addLog = (level, msg, data = null) => {
    const t = new Date().toTimeString().slice(0, 8);
    const entry = { t, level, msg };
    if (data !== null && data !== undefined) entry.data = data;
    diagLogs.push(entry);
    if (diagLogs.length > 500) diagLogs.shift();
    guardaLog();
    if (logBoxEl && logBoxEl.isConnected) {
      logBoxEl.textContent = diagLogs.slice(-100).map(e => `[${e.t}] ${e.msg}`).join('\n');
      logBoxEl.scrollTop = logBoxEl.scrollHeight;
    }
  };

  // Guarda un resumen de la ultima tanda (grabar / rellenar / envasado / cierre) para el diagnostico
  const setLastRun = (kind, fails, info = null) => {
    lastRunInfo = {
      kind,
      at: new Date().toISOString(),
      failsCount: (fails || []).length,
      fails: (fails || []).slice(0, 40),
      info: info || null
    };
  };

  const makeDailyLote = (isoDate, seq = '01') => {
    const d = isoDate || TODAY();
    const p = d.split('-');
    if (p.length !== 3) return '';
    return `${p[0].slice(-2)}${p[1]}${p[2]}${seq}`;
  };

  const nativeSet = (el, v) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const d = Object.getOwnPropertyDescriptor(proto, 'value');
    if (d && d.set) d.set.call(el, v); else el.value = v;
  };
  const setVal = (el, val, noBlur) => {
    if (!el) return;
    let v = String(val ?? '');
    if (el.type === 'number') v = v.replace(',', '.');
    try { el.focus(); } catch (e) {}
    nativeSet(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (!noBlur) {
      try { el.blur(); } catch (e) {}
      if (D.activeElement === el) {
        el.dispatchEvent(new Event('blur', { bubbles: false }));
        el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      }
    }
  };

  const RANGE_DEC = /^\s*(\d+[.,]\d+)\s*-\s*(\d+[.,]\d+)\s*$/;
  const RANGE_ANY = /^\s*(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)\s*$/;
  const PM_RE = /^\s*(-?\d+(?:[.,]\d+)?)\s*(?:±|\+\/?-)\s*(\d+(?:[.,]\d+)?)\s*$/;
  const decOf = t => (String(t).split(/[.,]/)[1] || '').length;
  const resolveRange = (v, allowInt, minLimit = null) => {
    let a, b, dec;
    const pm = String(v).match(PM_RE);
    if (pm) {
      const c = +pm[1].replace(',', '.'), mg = +pm[2].replace(',', '.');
      dec = M.max(decOf(pm[1]), decOf(pm[2]));
      a = c - mg; b = c + mg;
      if (!(mg > 0)) return c.toFixed(dec);
    } else {
      const m = String(v).match(allowInt ? RANGE_ANY : RANGE_DEC);
      if (!m) return String(v);
      a = +m[1].replace(',', '.'); b = +m[2].replace(',', '.');
      if (!(b > a)) return String(v);
      dec = M.max(decOf(m[1]), decOf(m[2]));
    }
    if (minLimit != null && a <= minLimit) a = minLimit + M.pow(10, -M.max(dec, 1));
    if (!(b > a)) return b.toFixed(dec);
    return (M.random() * (b - a) + a).toFixed(dec);
  };
  const labelMin = label => { const m = String(label || '').match(/>\s*=?\s*(\d+(?:[.,]\d+)?)/); return m ? +m[1].replace(',', '.') : null; };
  const fmtN = (x, d) => String(parseFloat(x.toFixed(d)));
  const splitPM = t => {
    t = String(t || '').trim();
    let m = t.match(PM_RE);
    if (m) return [m[1], m[2]];
    m = t.match(RANGE_ANY);
    if (m) {
      const a = +m[1].replace(',', '.'), b = +m[2].replace(',', '.'), d = M.max(decOf(m[1]), decOf(m[2])) + 1;
      if (b > a) return [fmtN((a + b) / 2, d), fmtN((b - a) / 2, d)];
    }
    return [t, ''];
  };
  const rangeTxt = (v, mg) => {
    const c = parseFloat(String(v).replace(',', '.')), g = parseFloat(String(mg).replace(',', '.'));
    if (isNaN(c)) return '';
    if (isNaN(g) || g <= 0) return '→ siempre ' + c;
    const d = M.max(decOf(String(v).replace(',', '.')), decOf(String(mg).replace(',', '.')));
    return '→ entre ' + (c - g).toFixed(d) + ' y ' + (c + g).toFixed(d);
  };

  const toSec = t => {
    const p = (t || '08:00').split(':');
    return (+p[0] || 0) * 3600 + (+p[1] || 0) * 60;
  };
  const fromSec = x => {
    let n = M.round(Number(x) || 0);
    while (n < 0) n += 86400;
    while (n >= 86400) n -= 86400;
    const h = (n / 3600) | 0;
    return Z(h) + ':' + Z(((n - h * 3600) / 60) | 0);
  };
  const relSec = (sec, baseSec) => (sec < baseSec - 21600 ? sec + 86400 : sec);

  // =========================================================================
  // BASE DE DATOS DE FOTOS ALEATORIAS EN INDEXEDDB
  // =========================================================================
  const DB_NAME = 'sv003_random_photos_v3', STORE = 'pools';
  const PHOTO_SLOTS = [
    { id: 'primario', label: 'Envase Primario (Etiqueta proveedor)' },
    { id: 'secundario', label: 'Envase Secundario (Etiqueta proveedor)' },
    { id: 'terciario', label: 'Envase Terciario (Etiqueta proveedor)' },
    { id: 'inicio_malla', label: 'Control Inicio — Filtro de malla' },
    { id: 'inicio_metal', label: 'Control Inicio — Filtro metálico' },
    { id: 'final_malla', label: 'Control Final — Filtro de malla' },
    { id: 'final_metal', label: 'Control Final — Filtro metálico' }
  ];

  let dbP = null;
  const openDB = () => dbP || (dbP = new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => { dbP = null; rej(req.error); };
  }));

  const makeThumb = (file) => new Promise(resolve => {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const c = D.createElement('canvas');
        const scale = M.min(1, 90 / M.max(img.width, img.height));
        c.width = M.max(1, M.round(img.width * scale));
        c.height = M.max(1, M.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.65));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
      img.src = url;
    } catch (e) { resolve(''); }
  });

  const compressImageFile = (file, maxSide = 1400, quality = 0.82) => new Promise(resolve => {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = M.min(1, maxSide / M.max(img.width, img.height));
        const c = D.createElement('canvas');
        c.width = M.max(1, M.round(img.width * scale));
        c.height = M.max(1, M.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(blob => {
          if (blob) resolve(new File([blob], (file.name || 'foto.jpg').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }));
          else resolve(file);
        }, 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    } catch (e) { resolve(file); }
  });

  const getPool = async (slotId) => {
    const db = await openDB();
    return new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(slotId);
      req.onsuccess = () => res(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => rej(req.error);
    });
  };

  const savePool = async (slotId, arr) => {
    const db = await openDB();
    return new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(arr, slotId);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  };

  const addPhotosToPool = async (slotId, fileList) => {
    const existing = await getPool(slotId);
    for (const raw of [...fileList]) {
      const file = await compressImageFile(raw, 1400, 0.82);
      const buf = await file.arrayBuffer();
      const thumb = await makeThumb(file);
      existing.push({
        uid: Date.now() + '_' + M.random().toString(36).slice(2, 7),
        name: file.name, type: file.type || 'image/jpeg', buf, thumb, ts: Date.now()
      });
    }
    await savePool(slotId, existing);
    return existing.length;
  };

  const removePhotoFromPool = async (slotId, uid) => {
    const existing = await getPool(slotId);
    await savePool(slotId, existing.filter(x => x.uid !== uid));
  };

  const injectFileIntoInput = (fileInput, file) => {
    if (!fileInput || !file) return false;
    try { fileInput.value = ''; } catch (e) {}
    const dt = new DataTransfer();
    dt.items.add(file);
    try {
      fileInput.files = dt.files;
    } catch (e) {
      try { Object.defineProperty(fileInput, 'files', { value: dt.files, configurable: true }); } catch (e2) {}
    }
    fileInput.dispatchEvent(new Event('input', { bubbles: true }));
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    return !!(fileInput.files && fileInput.files.length);
  };

  const LAST_KEY = 'sv003_lastpick';
  const lastPick = (() => { try { return J.parse(L[LAST_KEY] || '{}') || {}; } catch (e) { return {}; } })();
  const attachRandomPhotoToInput = async (fileInput, slotId) => {
    const pool = await getPool(slotId);
    if (!pool.length || !fileInput) return null;
    let cands = pool.map((r, i) => i);
    if (pool.length > 1) cands = cands.filter(i => pool[i].uid !== lastPick[slotId]);
    const idx = cands[M.floor(M.random() * cands.length)];
    const rec = pool[idx];
    lastPick[slotId] = rec.uid;
    try { L[LAST_KEY] = J.stringify(lastPick); } catch (e) {}
    const rawFile = new File([rec.buf], rec.name || (slotId + '_' + (idx + 1) + '.jpg'), { type: rec.type || 'image/jpeg' });
    const readyFile = await compressImageFile(rawFile, 1400, 0.82);
    injectFileIntoInput(fileInput, readyFile);
    return { name: rec.name, index: idx + 1, total: pool.length };
  };

  // Pegatina del bidón (una por día)
  const PEG_KEY = '__pegatina_bidon__';
  const getPegatina = async () => {
    try {
      const db = await openDB();
      return await new Promise((res, rej) => {
        const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(PEG_KEY);
        req.onsuccess = () => res(req.result || null);
        req.onerror = () => rej(req.error);
      });
    } catch (e) { return null; }
  };
  const savePegatina = async (file) => {
    const cFile = await compressImageFile(file, 1400, 0.85);
    const rec = { date: cfg.date, name: cFile.name || 'pegatina.jpg', type: cFile.type || 'image/jpeg', buf: await cFile.arrayBuffer() };
    const db = await openDB();
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(rec, PEG_KEY);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  };
  const attachPegatina = async (fileInput) => {
    const rec = await getPegatina();
    if (!rec || rec.date !== cfg.date || !fileInput) return false;
    const readyFile = new File([rec.buf], rec.name, { type: rec.type });
    return injectFileIntoInput(fileInput, readyFile);
  };

  // =========================================================================
  // ESTADO Y PRESETS PERSISTENTES EN LOCALSTORAGE (100% COMPATIBLE CON v5.3)
  // =========================================================================
  const CFG_KEY = 'sv003_cfg_v4';
  let OLD_CFG = null;
  try { OLD_CFG = J.parse(L['sv003_cfg_v3'] || 'null'); } catch (e) {}
  const DEFAULT_ENV = {
    bidones: {
      t1: '08:00', t2: '09:30', e1: '1', e2: '98', m: 'bi', peso: '',
      f: { 'Cabezal': 'ALT', 'Operario': '286' }
    },
    bib10: {
      t1: '08:00', t2: '12:00', e1: '1', e2: '120', m: '30', peso: '',
      f: {
        'Caudal Paster 2': '3500', 'Tª Pasteurización': '89.1-91.9',
        'Tª Enfriamiento': '15.1-17.7', 'Tª Cámara': '94.5-96.9',
        'Presión Tanque': '0.20-0.35', 'Pulsos': '9700', 'Operario': '286'
      }
    },
    bib20: {
      t1: '08:00', t2: '12:00', e1: '1', e2: '120', m: '30', peso: '',
      f: {
        'Caudal Paster 2': '3500', 'Tª Pasteurización': '89.1-91.9',
        'Tª Enfriamiento': '15.1-17.7', 'Tª Cámara': '94.5-96.9',
        'Presión Tanque': '0.20-0.35', 'Pulsos': '19600', 'Operario': '286'
      }
    }
  };
  const DEFAULT_CFG = {
    tab: 'gen',
    date: TODAY(),
    loteSeq: '01',
    operario: (OLD_CFG && OLD_CFG.operario) || '286',
    activePreset: (OLD_CFG && OLD_CFG.activePreset) || 'Bidones Bicabezal',
    presets: (OLD_CFG && OLD_CFG.presets) || { 'Bidones Bicabezal': {}, 'Cajas BIB': {} },
    envMode: (OLD_CFG && OLD_CFG.envMode) || 'bidones',
    env: (OLD_CFG && OLD_CFG.env) || DEFAULT_ENV,
    customEnvPresets: (OLD_CFG && OLD_CFG.customEnvPresets) || {},
    includeCierreInBatch: false,
    includeInicioInBatch: true,
    cierre: {
      t1: '', t2: '', t3: '',
      horaFin: '',
      cantTotal: '',
      merma1: '0', merma2: '0', merma3: '0',
      responsable: '',
      limpiezaMem: {}
    }
  };

  let cfg = null;
  try { cfg = J.parse(L[CFG_KEY] || 'null'); } catch (e) {}
  const normalizeCfg = (target, resetSession = false) => {
    const c = target || DEFAULT_CFG;
    c.date = TODAY();
    if (!c.loteSeq) c.loteSeq = '01';
    if (!c.presets || !Object.keys(c.presets).length) c.presets = { 'Bidones Bicabezal': {}, 'Cajas BIB': {} };
    if (!c.presets[c.activePreset]) c.activePreset = Object.keys(c.presets)[0];
    if (!c.env) c.env = J.parse(J.stringify(DEFAULT_ENV));
    for (const k of ['bidones', 'bib10', 'bib20']) if (!c.env[k]) c.env[k] = J.parse(J.stringify(DEFAULT_ENV[k]));
    if (!c.customEnvPresets) c.customEnvPresets = {};
    if (!c.cierre) c.cierre = J.parse(J.stringify(DEFAULT_CFG.cierre));
    if (!c.cierre.limpiezaMem) c.cierre.limpiezaMem = {};
    if (typeof c.includeCierreInBatch !== 'boolean') c.includeCierreInBatch = false;
    if (typeof c.includeInicioInBatch !== 'boolean') c.includeInicioInBatch = true;
    c.envJumpMin = M.max(1, Number(c.envJumpMin) || 15);
    if (typeof c.envAutoNow !== 'boolean') c.envAutoNow = true;
    if (resetSession || !c.envSession || typeof c.envSession !== 'object') c.envSession = null;
    return c;
  };
  cfg = normalizeCfg(cfg, false);

  const saveCfg = () => { try { L[CFG_KEY] = J.stringify(cfg); } catch (e) { alert('No se pudo guardar la configuración: ' + e.message); } };
  const getLote = () => (cfg.loteManual && cfg.loteManualDate === cfg.date) ? cfg.loteManual : makeDailyLote(cfg.date, cfg.loteSeq || '01');
  const getActivePresetData = () => cfg.presets[cfg.activePreset] || (cfg.presets[cfg.activePreset] = {});

  // =========================================================================
  // DETECCIÓN GENÉRICA DE CONTROLES Y SECCIONES EN SOLVED (CUALQUIER FORMATO)
  // =========================================================================
  const ENV_SEC_RE = /CONTROL\s+DE\s+ENVASADO/i;
  const CIERRE_SEC_RE = /(CONTROL\s+FINAL|INCIDENCIAS|LIMPIEZAS\s+DE|NOMBRE\s+RESPONSABLE)/i;
  const AUTO_INICIO_RE = /(DATOS GENERALES|PRESIONES\s+PASTER|INTEGRIDAD\s+PANELES|ENVASE\s+PRIMARIO|ENVASE\s+SECUNDARIO|ENVASE\s+TERCIARIO|ACCESORIOS|CONTROL\s+DE\s+INICIO)/i;

  const cleanSectionName = (s) => U(s)
    .replace(/^\d{1,3}\s+/, '')
    .replace(/\s*(KEYBOARD_ARROW_DOWN|KEYBOARD_ARROW_UP|EXPAND_MORE|EXPAND_LESS|CHEVRON_RIGHT)\b.*$/i, '')
    .replace(/\s*\d+\/\d+.*$/, '')
    .replace(/\s+ALERGENO.*$/, '')
    .replace(/\s+N[º°O.]?\s*\d+$/i, '')
    .trim();

  const cleanLabelName = (s) => U(String(s || '').split('\n')[0]).replace(/^\d{1,3}(?:\.\d{1,3})?\s+/, '').replace(/\s*\*$/, '').trim();

  let forcedSec = '';

  const getSectionHeader = () => {
    if (forcedSec) return cleanSectionName(forcedSec);
    // 1. Cualquier h1 visible en la vista de controles (vale para cualquier formato nuevo)
    const h1s = QA('h1, h2').filter(e => !inPanel(e) && vis(e))
      .map(e => ({ el: e, txt: cleanText(e), r: e.getBoundingClientRect() }))
      .filter(x => x.r.top >= 0 && x.r.top < 240 && x.txt.length >= 3 && x.txt.length <= 100 && !/^(solved|secciones|menu)$/i.test(x.txt));
    h1s.sort((a, b) => a.r.top - b.r.top || a.txt.length - b.txt.length);
    if (h1s.length) return cleanSectionName(h1s[0].txt);
    return '';
  };

  const CARD_SEL = 'solved-control-card-expanded, solved-control-card-collapsed';
  const cardCount = () => QA(CARD_SEL).filter(c => !inPanel(c)).length;
  const anyCards = () => cardCount() > 0;

  const ICON_WORDS = /^(cancel|close|clear|search|arrow_drop_down|arrow_drop_up|expand_more|expand_less|keyboard_arrow_down|keyboard_arrow_up|chevron_right|chevron_left|check|check_circle|error_outline|add|remove|delete|edit|done|more_vert|info|help|camera_alt|photo_camera|attach_file|save|x|v|>)$/i;

  const collapsedValue = c => {
    const h3 = Q('h3', c);
    const sib = h3 && h3.nextElementSibling;
    const mob = Q('div[class*="md:hidden"] .truncate', c);
    const direct = ((sib && cleanText(sib)) || (mob && cleanText(mob)) || '').trim();
    if (direct && !ICON_WORDS.test(direct)) return direct;
    // Fallback genérico: buscar primer texto corto de valor dentro de la tarjeta colapsada distinto del título
    const lblU = U(h3 ? cleanText(h3) : '');
    const cands = QA('span, p, div', c)
      .filter(e => !e.closest('h3, mat-icon, .material-icons, button'))
      .filter(e => [...e.children].every(ch => /^(MAT-ICON|SVG|I)$/i.test(ch.tagName)))
      .map(cleanText)
      .filter(t => t && t.length <= 100 && !ICON_WORDS.test(t) && U(t) !== lblU && !/^\d+\/\d+$/.test(t) && !/obligatori|requerid|modificado por/i.test(t));
    return cands[0] || '';
  };

  const isDoneCollapsed = c => !!collapsedValue(c) || /check_circle|error_outline|cancel/.test(QA('mat-icon', c).map(e => e.textContent).join(' '));

  // Una tarjeta de foto se reconoce por su etiqueta o porque ya enseña la imagen subida,
  // no solo por tener el botón de adjuntar a la vista (al grabar un parte hecho no lo tiene)
  const RE_FOTO_LBL = /ADJUNTAR\s*(UNA\s*)?(IMAGEN|FOTO)|\bFOTO\b|\bFOTOGRAF/;
  const pareceFotoTexto = (t) => RE_FOTO_LBL.test(U(t || ''));
  const pareceFotoCardEl = (el) => { const h = Q('h3', el); return pareceFotoTexto(h ? h.textContent : ''); };
  const imgHttpDe = (card) => card
    ? [...card.querySelectorAll('img')].find(im => /^https?:/.test(String(im.currentSrc || im.src || ''))) || null
    : null;

  // Al rellenar: solo despliega pendientes. Al grabar: despliega también las completadas cuyo valor no se lea bien colapsadas,
  // y SIEMPRE las de foto, porque plegadas no enseñan la imagen que hay que copiar.
  const expandAllCardsIfNeeded = async (forRecord = false) => {
    const allCollapsed = QA('solved-control-card-collapsed').filter(c => !inPanel(c));
    const toOpen = forRecord
      ? allCollapsed.filter(c => !collapsedValue(c) || pareceFotoCardEl(c))
      : allCollapsed.filter(c => !isDoneCollapsed(c));
    for (const c of toOpen) {
      if (stopFlag) break;
      (Q('button', c) || c).click();
      await W(240);
    }
  };

  const getCards = () => {
    const sec = forcedSec || getSectionHeader();
    const nodes = QA(CARD_SEL).filter(c => !inPanel(c));
    return nodes.map(card => {
      const h3 = Q('h3', card);
      const label = (h3 ? cleanText(h3) : '').replace(/\s+/g, ' ').trim();
      const cSec = cleanSectionName(sec);
      const cLbl = cleanLabelName(label);
      const key = (cSec ? cSec + ' :: ' : '') + cLbl;

      if (card.tagName.toLowerCase() === 'solved-control-card-collapsed') {
        return {
          card, sec: cSec, label, cLbl, key, kind: 'done',
          value: isDoneCollapsed(card) ? collapsedValue(card) : '',
          autoInput: null, chips: [], toggleBtns: [], fileInput: null, matSel: null, nativeSel: null, radios: [], checkEl: null, textInputs: []
        };
      }

      const autoInput = Q('[placeholder*="usc"], input[role="combobox"]', card);
      const chips = QA('button.chip', card);
      const toggleBtns = QA('mat-button-toggle', card);
      const fileInput = Q('input[type="file"]', card) || (card.parentElement && Q('input[type="file"]', card.parentElement));
      const matSel = Q('mat-select, [role="combobox"]:not(input), [aria-haspopup="listbox"]:not(input)', card);
      const nativeSel = Q('select', card);
      const radios = QA('mat-radio-button, [role="radio"], input[type="radio"]', card);
      const checkEl = Q('mat-slide-toggle, mat-checkbox, input[type="checkbox"], [role="switch"], [role="checkbox"]', card);
      const textInputs = QA('input:not([type="file"]):not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea', card)
        .filter(i => i.id !== 'controlComment' && !/comentario/i.test(i.getAttribute('placeholder') || '') && !(i.labels && [...i.labels].some(l => /comentario/i.test(l.textContent))));

      let kind = 'text';
      if (fileInput) kind = 'file';
      else if (autoInput) kind = 'auto';
      else if (chips.length) kind = 'chip';
      else if (toggleBtns.length) kind = 'togglegroup';
      else if (nativeSel) kind = 'nsel';
      else if (radios.length) kind = 'radio';
      else if (checkEl && !textInputs.length) kind = 'checkbox';
      else if (matSel && !textInputs.length) kind = 'select';
      else if (textInputs.some(i => i.type === 'date' || i.type === 'time' || i.type === 'datetime-local' || /fecha|hora/i.test(label))) kind = 'datetime';

      return { card, sec: cSec, label, cLbl, key, kind, autoInput, chips, toggleBtns, fileInput, matSel, nativeSel, radios, checkEl, textInputs };
    });
  };

  const parseRGB = s => {
    const m = (s || '').match(/[\d.]+/g);
    if (!m || m.length < 3) return null;
    return { r: +m[0], g: +m[1], b: +m[2], a: m[3] !== undefined ? +m[3] : 1 };
  };
  const colorScore = s => {
    const c = parseRGB(s);
    if (!c || c.a < 0.05) return 0;
    const mx = M.max(c.r, c.g, c.b) / 255, mn = M.min(c.r, c.g, c.b) / 255;
    const l = (mx + mn) / 2;
    return c.a * ((mx - mn) * 1.5 + (1 - l) * 0.8);
  };
  const CLS_ON = /(^|[\s_-])(selected|active|checked|chosen)($|[\s_-])/i;
  const CLS_OFF = /unselected|inactive|not-selected|deselected|no-selected/i;
  const getSelectedChipText = (chips) => {
    if (!chips || !chips.length) return '';
    for (const b of chips) {
      if (['aria-pressed', 'aria-selected', 'aria-checked'].some(a => b.getAttribute(a) === 'true')) return cleanText(b) || T(b);
    }
    const solvedHit = chips.filter(b => /(^|\s)bg-(?!transparent\b)[a-z]+-\d{2,3}(\s|$)/.test(String(b.className || '')));
    if (solvedHit.length === 1) return cleanText(solvedHit[0]) || T(solvedHit[0]);
    if (chips.every(b => /(^|\s)bg-transparent(\s|$)/.test(String(b.className || '')))) return '';
    const clsHit = chips.filter(b => { const c = String(b.className || ''); return CLS_ON.test(c) && !CLS_OFF.test(c); });
    if (clsHit.length === 1) return cleanText(clsHit[0]) || T(clsHit[0]);
    const scored = chips.map(b => {
      let s = 0;
      try { s = colorScore(getComputedStyle(b).backgroundColor); } catch (e) {}
      return { b, s };
    }).sort((x, y) => y.s - x.s);
    if (scored.length === 1) return scored[0].s > 0.25 ? (cleanText(scored[0].b) || T(scored[0].b)) : '';
    if (scored[0].s - scored[1].s > 0.05) return cleanText(scored[0].b) || T(scored[0].b);
    return '';
  };

  const readAutoValue = (c) => {
    const iv = (c.autoInput.value || '').trim();
    if (iv) return iv;
    const bad = t => !t || t.length < 2 || t.length > 90 || ICON_WORDS.test(t) ||
      U(t) === U(c.label) || U(t) === c.cLbl || /buscar|search|obligatori|requerid|required|\d+\s+controles|modificado por|detalles|comentarios|^(no )?ok:/i.test(t) || /^\d+\/\d+$/.test(t) || /^\*$/.test(t);
    const chipVals = QA('mat-chip, mat-chip-option, mat-chip-row, .mat-mdc-chip, .mdc-evolution-chip', c.card)
      .filter(x => !x.matches('button.chip')).map(cleanText).filter(t => !bad(t));
    if (chipVals.length) return chipVals[0];
    const leaves = QA('span, div, p, li, a', c.card).filter(e => {
      if (e.closest('h3, label, button.chip, mat-icon, .material-icons')) return false;
      if ([...e.children].some(ch => !/^(MAT-ICON|SVG|I)$/i.test(ch.tagName))) return false;
      return !bad(cleanText(e));
    });
    const after = leaves.find(e => c.autoInput.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
    const pick = after || leaves[0];
    return pick ? cleanText(pick) : '';
  };

  const readCheckState = (el) => {
    if (!el) return null;
    const inp = el.tagName === 'INPUT' ? el : Q('input[type="checkbox"]', el);
    if (inp) return !!inp.checked;
    const aria = el.getAttribute('aria-checked');
    if (aria === 'true' || aria === 'false') return aria === 'true';
    const b = Q('button[role="switch"], button[role="checkbox"]', el);
    if (b && b.getAttribute('aria-checked')) return b.getAttribute('aria-checked') === 'true';
    return /checked|selected/i.test(String(el.className || ''));
  };

  const readCardCurrentValue = (c) => {
    if (c.kind === 'done') return c.value || '';
    if (c.kind === 'chip') return getSelectedChipText(c.chips);
    if (c.kind === 'togglegroup') {
      const on = c.toggleBtns.find(b => /checked/i.test(String(b.className || '')) || Q('button[aria-pressed="true"]', b));
      return on ? cleanText(on) : '';
    }
    if (c.kind === 'radio') {
      const on = c.radios.find(r => {
        const inp = r.tagName === 'INPUT' ? r : Q('input[type="radio"]', r);
        return (inp && inp.checked) || r.getAttribute('aria-checked') === 'true' || /radio-checked/i.test(String(r.className || ''));
      });
      return on ? (cleanText(on) || on.value || '') : '';
    }
    if (c.kind === 'checkbox') {
      const st = readCheckState(c.checkEl);
      return st === null ? '' : (st ? 'TRUE' : 'FALSE');
    }
    if (c.kind === 'nsel' && c.nativeSel) {
      const opt = c.nativeSel.options[c.nativeSel.selectedIndex];
      const txt = opt ? cleanText(opt) : '';
      return c.nativeSel.value ? (txt || c.nativeSel.value) : '';
    }
    if (c.kind === 'auto' && c.autoInput) return readAutoValue(c);
    if (c.kind === 'select' && c.matSel) {
      const txt = cleanText(c.matSel);
      return /^(seleccionar|elegir|select)\b/i.test(txt) ? '' : txt;
    }
    if (c.textInputs[0]) return (c.textInputs[0].value || '').trim();
    return '';
  };

  // =========================================================================
  // DETECTOR UNIVERSAL DE TARJETAS DE SECCIÓN EN LA VISTA ÍNDICE DE SOLVED
  // =========================================================================
  const extractSectionTitleFromCard = (box, fallbackIdx) => {
    const bTxt = T(box);
    const m = bTxt.match(/^(\d{1,3})\s+([^\n]+)/);
    let num = fallbackIdx;
    let rawTitle = '';
    if (m) {
      num = +m[1];
      rawTitle = m[2];
    } else {
      const firstLine = bTxt.split('\n').map(x => x.trim()).find(x => x && !ICON_WORDS.test(x) && !/^\d+\s+Controles\b/i.test(x) && !/^\d+\/\d+$/.test(x));
      rawTitle = firstLine || '';
    }
    rawTitle = rawTitle
      .replace(/\s*(keyboard_arrow_down|keyboard_arrow_up|expand_more|expand_less|chevron_right)\b.*$/i, '')
      .replace(/\s*\d+\/\d+.*$/i, '')
      .replace(/\s*\d+\s+Controles.*$/i, '')
      .trim();
    return { num, rawTitle };
  };

  // filterRe = null -> devuelve TODAS las secciones del parte abierto (Motor Genérico)
  const findSectionListItems = (filterRe = null, includeEnv = true) => {
    const ctrlLinks = QA('a, button, span, div').filter(el => {
      if (!el.offsetWidth || inPanel(el)) return false;
      if (el.closest('[data-testid="add-section-btn"]')) return false;
      const txt = T(el);
      return txt.length > 0 && txt.length < 40 && /^\d+\s+Controles\b/i.test(txt);
    });
    const items = [];
    const seenCards = new Set();
    let seq = 1;
    for (const link of ctrlLinks) {
      let box = link.parentElement;
      let picked = null;
      for (let up = 0; up < 9 && box && box !== D.body; up++) {
        if (box.tagName.toLowerCase() === 'solved-checklist-preview-tidy') break;
        const bTxt = T(box);
        const childCtrlCount = QA('a, button, span, div', box).filter(x => x.offsetWidth && /^\d+\s+Controles\b/i.test(T(x)) && !x.children.length).length;
        if (childCtrlCount > 1) break;
        if (bTxt.length < 450 && /\b\d+\s+Controles\b/i.test(bTxt)) {
          if (/^\d{1,3}\s+/.test(bTxt)) { picked = box; break; }
          picked = box;
        }
        box = box.parentElement;
      }
      if (!picked || seenCards.has(picked)) continue;
      seenCards.add(picked);

      const { num, rawTitle } = extractSectionTitleFromCard(picked, seq++);
      if (!rawTitle) continue;
      if (!includeEnv && ENV_SEC_RE.test(rawTitle)) continue;
      if (filterRe && !filterRe.test(rawTitle) && !(includeEnv && ENV_SEC_RE.test(rawTitle))) continue;

      const clickTarget = link.closest('button, a, [role="button"]') || link;
      items.push({ num, title: rawTitle, cleanSec: cleanSectionName(rawTitle), card: picked, link: clickTarget });
    }
    return items.sort((a, b) => a.num - b.num);
  };

  const onIndexPage = () => findSectionListItems(null, true).length > 0;

  // =========================================================================
  // CORRESPONDENCIA DE FOTOS, PRESETS Y REGLAS AUTOMÁTICAS
  // =========================================================================
  const matchPhotoSlot = (c) => {
    const sU = U(c.sec), lU = U(c.label);
    if (/BIDON|PEGATINA/.test(lU)) return null;
    if (/PRIMARIO/.test(sU) || /^5\.3\b/.test(lU) || (/PROVEEDOR/.test(lU) && /PRIMARIO/.test(lU))) return 'primario';
    if (/SECUNDARIO/.test(sU) || /^6\.3\b/.test(lU) || (/PROVEEDOR/.test(lU) && /SECUNDARIO/.test(lU))) return 'secundario';
    if (/TERCIARIO/.test(sU) || /^7\.3\b/.test(lU) || (/PROVEEDOR/.test(lU) && /TERCIARIO/.test(lU))) return 'terciario';
    if (/ETIQUET/.test(lU) && (/INICIO|FINAL|ENVASADO/.test(sU) || !sU)) return null;
    if ((/INICIO/.test(sU) || /^9\.3\b/.test(lU)) && /MALLA/.test(lU)) return 'inicio_malla';
    if ((/INICIO/.test(sU) || /^9\.6\b/.test(lU)) && /METAL/.test(lU)) return 'inicio_metal';
    if ((/FINAL/.test(sU) || /^29\.6\b/.test(lU)) && /MALLA/.test(lU)) return 'final_malla';
    if ((/FINAL/.test(sU) || /^29\.8\b/.test(lU)) && /METAL/.test(lU)) return 'final_metal';
    return null;
  };

  // =========================================================================
  // VARIANTES DE FOTO (solo para el filtro de malla del control final)
  // =========================================================================
  const VARIANT_SLOT = 'final_malla';
  const slugV = x => U(x).replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();

  const effSlotId = (baseId) => {
    if (baseId !== VARIANT_SLOT) return baseId;
    const v = String(cfg.variante || '').trim();
    return v ? VARIANT_SLOT + '__' + slugV(v) : VARIANT_SLOT;
  };

  const allSlotIds = () => {
    const ids = PHOTO_SLOTS.map(x => x.id);
    for (const v of (cfg.variantes || [])) {
      const id = VARIANT_SLOT + '__' + slugV(v);
      if (!ids.includes(id)) ids.push(id);
    }
    for (const r of Object.values(cfg.fotosSeccion || {})) {
      if (r && r.slotId && !ids.includes(r.slotId)) ids.push(r.slotId);
    }
    return ids;
  };

  // Si la variante activa no tiene fotos propias, se usan las comunes
  const resolveSlotForFill = async (baseId) => {
    const eff = effSlotId(baseId);
    if (eff === baseId) return baseId;
    try { const p = await getPool(eff); return p.length ? eff : baseId; } catch (e) { return baseId; }
  };

  // =========================================================================
  // FOTOS POR SECCION Y PRESET (envases y etiquetas; los filtros no se tocan)
  // =========================================================================
  const FILTER_SLOTS = ['inicio_malla', 'final_malla', 'inicio_metal', 'final_metal'];

  // Una tarjeta de foto es "de banco" solo si cae en una ranura de filtro
  const esFotoDeFiltro = (c) => FILTER_SLOTS.includes(matchPhotoSlot(c) || '');

  const slugCorto = (x, n) => U(x).replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase().slice(0, n);

  // Identificador de la ranura propia de esta seccion dentro de este preset
  const secSlotId = (preset, key) => 'sec__' + slugCorto(preset, 26) + '__' + slugCorto(key, 46);

  const fotoSecRegistro = () => (cfg.fotosSeccion = cfg.fotosSeccion || {});

  const fotoSecDe = (c, preset) => {
    const reg = fotoSecRegistro();
    const k = (preset || cfg.activePreset) + '|' + c.key;
    return reg[k] || null;
  };

  // Baja la imagen que ya esta subida en la tarjeta y la deja reducida
  const comprimirBlob = async (blob, maxLado, calidad) => {
    try {
      const bmp = await createImageBitmap(blob);
      const esc = Math.min(1, maxLado / Math.max(bmp.width, bmp.height));
      const w = M.round(bmp.width * esc), h = M.round(bmp.height * esc);
      const cv = D.createElement('canvas');
      cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
      const out = await new Promise(res => cv.toBlob(res, 'image/jpeg', calidad));
      try { bmp.close(); } catch (e) {}
      return out || blob;
    } catch (e) { return blob; }
  };

  const capturarFotoDeTarjeta = async (c) => {
    let card = c.card;
    let img = imgHttpDe(card);
    if (!img && card && card.tagName.toLowerCase() === 'solved-control-card-collapsed') {
      try { (Q('button', card) || card).click(); } catch (e) {}
      await W(520);
      // al desplegarse, Solved cambia la tarjeta por otra: hay que localizarla de nuevo por su etiqueta
      const nueva = QA(CARD_SEL).filter(x => !inPanel(x)).find(x => {
        const h = Q('h3', x);
        return h && cleanLabelName(cleanText(h).replace(/\s+/g, ' ').trim()) === c.cLbl;
      });
      if (nueva) { card = nueva; img = imgHttpDe(card); }
    }
    if (!img) return { ok: false, motivo: 'no se ve la imagen en la tarjeta' };
    const url = String(img.currentSrc || img.src);
    let blob;
    try {
      const r = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!r.ok) return { ok: false, motivo: 'el servidor respondió ' + r.status };
      blob = await r.blob();
    } catch (e) {
      return { ok: false, motivo: 'el servidor de fotos no deja leerla desde aquí' };
    }
    if (!blob || !blob.size) return { ok: false, motivo: 'la descarga vino vacía' };
    const small = await comprimirBlob(blob, 1280, 0.82);
    const sid = secSlotId(cfg.activePreset, c.key);
    const nombre = (url.split('/').pop() || 'foto.jpg').split('?')[0].slice(-60);
    try {
      await savePool(sid, [{
        uid: 'sec-' + Date.now().toString(36) + '-' + M.random().toString(36).slice(2, 7),
        name: nombre,
        type: 'image/jpeg',
        buf: await small.arrayBuffer()
      }]);
    } catch (e) {
      return { ok: false, motivo: 'no se pudo guardar en la tablet: ' + e.message };
    }
    fotoSecRegistro()[cfg.activePreset + '|' + c.key] = {
      slotId: sid, sec: c.sec, label: c.cLbl, nombre,
      ts: new Date().toISOString(), kb: M.round(small.size / 1024)
    };
    saveCfg();
    return { ok: true, sid, kb: M.round(small.size / 1024) };
  };

  // =========================================================================
  // LOTES DE ENVASE: la foto de la etiqueta debe ser del lote que se usa
  // =========================================================================
  const LOTE_SLOTS = ['primario', 'secundario', 'terciario'];

  const envLoteKeys = (pData) => Object.keys(pData || {})
    .filter(k => k.includes('::') && /LOTE/.test(U(k.split('::')[1] || '')) && /ENVASE/.test(U(k.split('::')[0] || '')))
    .sort();

  const loteSlotOf = (k) => {
    const sU = U(k.split('::')[0] || '');
    if (/PRIMARIO/.test(sU)) return 'primario';
    if (/SECUNDARIO/.test(sU)) return 'secundario';
    if (/TERCIARIO/.test(sU)) return 'terciario';
    return null;
  };

  // Huella de los lotes que alimentan una ranura de foto
  const loteFirma = (slotId, pData) => envLoteKeys(pData)
    .filter(k => loteSlotOf(k) === slotId)
    .map(k => k + '=' + String(pData[k] || '').trim())
    .join('|');

  // Solo avisa si alguna vez se subio una foto con un lote distinto al de ahora
  const lotDesfasado = (slotId, pData) => {
    const f = loteFirma(slotId, pData);
    if (!f) return false;
    const guard = (cfg.lotesFoto || {})[cfg.activePreset + '|' + slotId];
    return !!guard && guard !== f;
  };

  const marcarFotoConLote = (slotId) => {
    const base = String(slotId).split('__')[0];
    if (!LOTE_SLOTS.includes(base)) return;
    const pData = (cfg.presets || {})[cfg.activePreset] || {};
    const f = loteFirma(base, pData);
    if (!f) return;
    cfg.lotesFoto = cfg.lotesFoto || {};
    cfg.lotesFoto[cfg.activePreset + '|' + base] = f;
    saveCfg();
  };

  const lotesDesfasados = () => {
    const pData = (cfg.presets || {})[cfg.activePreset] || {};
    return LOTE_SLOTS.filter(sl => lotDesfasado(sl, pData));
  };

  const isPegatinaInicio = c => /INICIO/.test(U(c.sec)) && /ETIQUET|PEGATINA|BIDON/.test(U(c.label)) && !/MALLA|METAL/.test(U(c.label));
  const isLoteDG = c => (/DATOS GENERALES/.test(c.sec) || /^1\./.test(U(c.label))) && /^LOTE\b/.test(c.cLbl);
  const isTempOrigen = c => /^T\W{0,2}\s*(DE\s+)?DEP|^T\W{0,2}\s*ORIGEN|TEMP\w*\s+.*(DEP|ORIGEN)/.test(c.cLbl);

  const isExcludedFromRecording = (c) => {
    if (c.kind === 'file' || c.kind === 'datetime') return true;
    if (/^FECHA\b|HORA/.test(c.cLbl)) return true;
    if (/ADJUNTAR|IMAGEN|FOTO/.test(c.cLbl) || /\.(jpe?g|png|heic|webp)\b/i.test(c.value || '')) return true;
    if (/OPERARIO/.test(c.cLbl)) return true;
    if (isLoteDG(c) || isTempOrigen(c)) return true;
    return false;
  };

  const secFam = s => U(s).split(' ').slice(0, 3).join(' ');

  const presetHasSectionData = (pData, cleanSec) => {
    if (!cleanSec) return false;
    const prefix = cleanSec + ' :: ';
    if (Object.keys(pData).some(k => k.startsWith(prefix) && pData[k] !== '')) return true;
    const pp = cfg.presetPos && cfg.presetPos[cfg.activePreset];
    if (pp && Array.isArray(pp[cleanSec]) && pp[cleanSec].some(x => x && x.v)) return true;
    return Object.keys(pData).some(k => {
      const i = k.indexOf(' :: ');
      return i > 0 && pData[k] !== '' && secFam(k.slice(0, i)) === secFam(cleanSec);
    });
  };

  const lookupPreset = (pData, c) => {
    // 1. Coincidencia exacta por SECCION :: ETIQUETA
    if (c.key in pData && pData[c.key] !== '') return pData[c.key];
    const legacyKey = (c.sec ? c.sec + ' :: ' : '') + c.label;
    if (legacyKey in pData && pData[legacyKey] !== '') return pData[legacyKey];
    if (c.cLbl in pData && pData[c.cLbl] !== '') return pData[c.cLbl];
    if (c.label in pData && pData[c.label] !== '') return pData[c.label];

    // 2. Misma sección exacta + etiqueta limpia
    const exactSecKey = Object.keys(pData).find(k => {
      if (pData[k] === '') return false;
      const i = k.indexOf(' :: ');
      if (i < 0) return false;
      return U(k.slice(0, i)) === c.sec && U(k.slice(i + 4)) === c.cLbl;
    });
    if (exactSecKey) return pData[exactSecKey];

    // 3. Misma familia de sección + etiqueta limpia
    const foundKey = Object.keys(pData).find(k => {
      if (pData[k] === '') return false;
      const i = k.indexOf(' :: ');
      if (i < 0) return false;
      if (U(k.slice(i + 4)) !== c.cLbl) return false;
      return !c.sec || /OPERARIO/.test(c.cLbl) || secFam(k.slice(0, i)) === secFam(c.sec);
    });
    if (foundKey) return pData[foundKey];

    // 4. Coincidencia difusa de prefijo dentro de la misma sección
    const fuzzy = Object.keys(pData).find(k => {
      if (pData[k] === '') return false;
      const i = k.indexOf(' :: ');
      if (i < 0 || !c.cLbl || c.cLbl.length < 3) return false;
      const ks = U(k.slice(0, i)), kl = U(k.slice(i + 4));
      if (c.sec && secFam(ks) !== secFam(c.sec)) return false;
      return kl === c.cLbl || kl.startsWith(c.cLbl + ' ') || c.cLbl.startsWith(kl + ' ');
    });
    return fuzzy ? pData[fuzzy] : '';
  };

  const opVal = () => { const o = String(cfg.operario || '286').trim(); const m = o.match(/^\d+/); return m ? m[0] : o; };
  const fixCod = v => String(v || '').trim().toUpperCase().replace(/^([A-Z]{3})([0-9O]+)$/, (m, a, b) => a + b.replace(/O/g, '0'));
  const posValue = (c, i) => {
    const pp = cfg.presetPos && cfg.presetPos[cfg.activePreset];
    const arr = pp && c.sec && pp[c.sec];
    if (!arr || arr.length !== getCards().length) return '';
    const it = arr[i];
    return it && it.v ? it.v : '';
  };
  const getAutoValueForCard = (c, i = -1) => {
    const lU = c.cLbl;
    const pData = getActivePresetData();
    if (/^FECHA\b/.test(lU)) return cfg.date || TODAY();
    if (isLoteDG(c)) return getLote();
    if (cfg.codProd && /^PRODUCTO\b/.test(lU) && (!c.sec || /DATOS GENERALES/.test(c.sec))) return fixCod(cfg.codProd);
    if (/OPERARIO/.test(lU)) return opVal();
    if (isTempOrigen(c)) return '6.1-7.9';
    const saved = lookupPreset(pData, c) || (i >= 0 ? posValue(c, i) : '');
    if (saved) return saved;
    if (/OPERARIO/.test(lU)) return opVal();
    if (/ALERGENO/.test(lU)) return 'No';
    if (c.kind === 'chip') {
      const okBtn = c.chips.find(b => U(cleanText(b) || T(b)) === 'OK');
      if (okBtn) return cleanText(okBtn) || T(okBtn);
    }
    return '';
  };

  const clickChipSafe = (chips, targetText) => {
    const btn = chips.find(b => U(cleanText(b) || T(b)) === U(targetText));
    if (!btn) return false;
    const curSel = getSelectedChipText(chips);
    if (U(curSel) !== U(targetText)) btn.click();
    return true;
  };

  const overlayOpts = () => QA('.cdk-overlay-container mat-option, .cdk-overlay-container .mat-mdc-option, .cdk-overlay-container [role="option"], .cdk-overlay-pane button, .cdk-overlay-pane li, [role="listbox"] [role="option"]')
    .filter(o => vis(o) && !inPanel(o));
  const pickOption = (opts, val, strict) => {
    const v = U(val), txt = o => U(cleanText(o));
    return opts.find(o => txt(o) === v) || opts.find(o => txt(o).startsWith(v)) || opts.find(o => txt(o).includes(v)) ||
      (strict ? null : opts.find(o => txt(o).length >= 3 && v.includes(txt(o))) || (opts.length === 1 ? opts[0] : null));
  };
  // Algunos buscadores de Solved solo arrancan si las letras entran una a una
  const tecleaLento = async (input, txt) => {
    setVal(input, '', true);
    let acc = '';
    for (const ch of String(txt)) {
      acc += ch;
      setVal(input, acc, true);
      try {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: ch, bubbles: true }));
      } catch (e) {}
      await W(70);
    }
  };

  // Muchos buscadores de Solved no buscan hasta que se pulsa Intro
  const pulsaEnter = (el) => {
    for (const tipo of ['keydown', 'keypress', 'keyup']) {
      try {
        el.dispatchEvent(new KeyboardEvent(tipo, {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true
        }));
      } catch (e) {}
    }
  };

  // Tras elegir, dejar el buscador cerrado para que Solved no se quede pensando
  const cierraBuscador = async (input) => {
    try { input.blur(); } catch (e) {}
    await W(150);
    if (overlayOpts().length) {
      D.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await W(200);
    }
  };

  // Algunos buscadores no usan el desplegable de siempre: sacan la lista dentro de la propia tarjeta o en una ventana
  const opcionesAmplias = (card) => {
    const fuera = overlayOpts();
    if (fuera.length) return fuera;
    const zonas = [Q('[role="dialog"]'), Q('mat-dialog-container'), card].filter(Boolean);
    const out = [];
    for (const z of zonas) {
      for (const e of QA('[role="option"], mat-option, .mat-mdc-option, li, tr, .result, .item, .option', z)) {
        const t = cleanText(e);
        if (!vis(e) || inPanel(e) || !t || t.length > 120) continue;
        if ([...e.children].some(ch => cleanText(ch) === t)) continue;
        out.push(e);
      }
      if (out.length) break;
    }
    return out;
  };

  const esperaOpciones = async (veces, card) => {
    let opts = [];
    for (let t = 0; t < veces; t++) { await W(200); opts = card ? opcionesAmplias(card) : overlayOpts(); if (opts.length) break; }
    return opts;
  };

  // Último recurso: si el valor exacto está escrito en algún sitio de la página, pulsarlo
  const clicaValorEnPagina = (val) => {
    const v = U(val);
    if (v.length < 4) return null;
    const cands = QA('[role="option"], mat-option, li, tr, td, button, a, span, div')
      .filter(e => vis(e) && !inPanel(e) && !e.closest('h3') && U(cleanText(e)).includes(v) && cleanText(e).length <= 120);
    const hoja = cands.find(e => !cands.some(o => o !== e && e.contains(o)));
    if (!hoja) return null;
    (hoja.closest('[role="option"], mat-option, li, tr, button, a') || hoja).click();
    return hoja;
  };

  // Para saber dónde saca Solved la lista cuando no la encontramos
  const radiografiaBuscador = (c) => {
    const n = sel => QA(sel).filter(e => vis(e) && !inPanel(e)).length;
    const dentro = QA('li, [role="option"], tr, .result, .item', c.card)
      .filter(e => vis(e)).slice(0, 4).map(e => cleanText(e).slice(0, 28));
    return `overlay=${Q('.cdk-overlay-container') ? 'sí' : 'no'} opciones=${n('[role="option"], mat-option, .mat-mdc-option')} ` +
      `listbox=${n('[role="listbox"]')} ventana=${n('[role="dialog"], mat-dialog-container')} ` +
      `enTarjeta=${QA('li, tr', c.card).filter(vis).length}[${dentro.join(' | ')}]`;
  };

  const selectAutocomplete = async (c, val) => {
    const input = c.autoInput;
    if (!input || !val) return true;
    const cur = readAutoValue(c);
    if (cur && (U(cur) === U(val) || U(cur).includes(U(val)))) return true;
    const first = String(val).split(/\s+-\s+|\s+/)[0];
    const tries = [String(val)];
    if (first && first !== val && first.length >= 2) tries.push(first);
    let vistas = [];
    let salioAlgo = false;
    for (const q of tries) {
      for (const modo of ['rapido', 'lento']) {
        input.click();
        if (modo === 'rapido') setVal(input, q, true); else await tecleaLento(input, q);
        let opts = await esperaOpciones(modo === 'rapido' ? 4 : 6, c.card);
        if (!opts.length) {
          // no ha buscado solo: se le da a Intro, que es como se hace a mano
          pulsaEnter(input);
          opts = await esperaOpciones(18, c.card);
        }
        if (!opts.length) continue;
        salioAlgo = true;
        vistas = opts.slice(0, 5).map(o => cleanText(o).replace(/\s+/g, ' ').slice(0, 40));
        const m = pickOption(opts, val);
        if (m) {
          m.click();
          await W(300);
          await cierraBuscador(input);
          return true;
        }
        break;
      }
      if (!salioAlgo) break;
    }
    // último recurso: puede que el resultado esté escrito en la pantalla aunque no lo veamos como lista
    const suelto = clicaValorEnPagina(val);
    if (suelto) {
      await W(400);
      addLog('ok', `🔎 ${c.cLbl}: "${val}" no salía como lista, lo encontré escrito en la pantalla y lo pulsé`);
      await cierraBuscador(input);
      return true;
    }
    addLog('warn', salioAlgo
      ? `🔎 ${c.cLbl}: busqué "${val}" y salieron opciones que no encajan → ${vistas.join(' | ')}`
      : `🔎 ${c.cLbl}: busqué "${val}" y no salió ninguna lista · ${radiografiaBuscador(c)}`);
    setVal(input, '', true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    input.blur();
    return false;
  };

  const selectNative = (sel, val) => {
    const v = U(val);
    const o = [...sel.options].find(x => U(x.textContent) === v || U(x.value) === v) || [...sel.options].find(x => U(x.textContent).includes(v) && v.length >= 2);
    if (!o) return false;
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if (d && d.set) d.set.call(sel, o.value); else sel.value = o.value;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };

  const clickByText = (card, val) => {
    const v = U(val);
    const els = QA('button, [role="option"], [role="radio"], [role="button"], label, mat-radio-button, mat-button-toggle, mat-chip, mat-chip-option, li, span, div', card)
      .filter(e => vis(e) && !e.closest('h3, textarea') && !/comentario/i.test(e.textContent) && U(cleanText(e)) === v);
    if (!els.length) return false;
    const leaf = els.find(e => !els.some(o => o !== e && e.contains(o))) || els[0];
    (leaf.closest('button, [role="option"], [role="radio"], label, mat-radio-button, mat-button-toggle') || leaf).click();
    return true;
  };

  const busyIn = root => QA('mat-progress-spinner, mat-spinner, mat-progress-bar, [role="progressbar"], .animate-spin', root).some(e => vis(e) && !inPanel(e));
  const waitUpload = async (card, before, maxMs = 18000) => {
    const t0 = Date.now();
    await W(800);
    while (Date.now() - t0 < maxMs && !stopFlag) {
      if (!card.isConnected) return true;
      const imgs = QA('img', card).length, txt = card.textContent;
      const hasPreview = QA('img[src^="blob:"], img[src^="data:"], img[src*="solved"], img[src*="amazonaws"], img[src*="storage"]', card).length > before.imgs;
      const shown = hasPreview || imgs > before.imgs || (/\.(jpe?g|png|heic|webp)\b/i.test(txt) && !before.hasName) || (/modificado por|eliminar|borrar|ver imagen/i.test(txt) && !before.hasMod);
      if (shown && !busyIn(card)) {
        await W(400);
        return true;
      }
      await W(400);
    }
    return false;
  };
  const snapCard = card => ({ imgs: QA('img', card).length, hasName: /\.(jpe?g|png|heic|webp)\b/i.test(card.textContent), hasMod: /modificado por/i.test(card.textContent) });
  const waitIdle = async (maxMs = 20000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < maxMs && !stopFlag && busyIn(D)) await W(400);
  };
  const selectMatOption = async (matSel, val) => {
    if (!matSel || !val) return true;
    matSel.click();
    let opts = [];
    for (let t = 0; t < 12; t++) { await W(200); opts = overlayOpts(); if (opts.length) break; }
    const match = pickOption(opts, val);
    if (match) { match.click(); await W(250); return true; }
    D.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return false;
  };

  const findSaveBtn = () => QA('button, [role="button"], a').filter(b => {
    if (!vis(b) || inPanel(b)) return false;
    const r = b.getBoundingClientRect();
    if (r.top > 260) return false;
    return /(^|\s)save(\s|$)/.test(iconText(b)) || /guardar|\bsave\b/.test(attrText(b)) || /^guardar$/i.test(T(b));
  }).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];

  const saveSection = async () => {
    const b = findSaveBtn();
    if (!b) return false;
    b.click();
    await W(1500);
    return true;
  };

  const findBackBtn = () => {
    const volver = QA('button[aria-label*="Volver"], a[aria-label*="Volver"]').find(b => vis(b) && !inPanel(b));
    if (volver) return volver;
    const cands = QA('button, a, [role="button"]').filter(b => vis(b) && !inPanel(b))
      .map(b => ({ b, r: b.getBoundingClientRect() }))
      .filter(({ r }) => r.top >= 0 && r.top < 220 && r.left < innerWidth * 0.4);
    const byIcon = cands.filter(({ b }) => /arrow_back|keyboard_backspace|chevron_left|arrow_left|volver|atr[aá]s/.test(iconText(b) + ' ' + attrText(b)));
    const pool = byIcon.length ? byIcon : cands.filter(({ r }) => r.left < 85 && r.width > 15 && r.width < 80);
    pool.sort((x, y) => x.r.left - y.r.left || x.r.top - y.r.top);
    return pool[0] ? pool[0].b : null;
  };

  let stopFlag = false;

  // =========================================================================
  // GRABACIÓN Y RELLENADO DE UNA SECCIÓN (MOTOR GENÉRICO)
  // =========================================================================
  const recordCurrentSection = async () => {
    await expandAllCardsIfNeeded(true);
    const cards = getCards();
    const pData = getActivePresetData();
    let recorded = 0;
    const posArr = [];
    recordFotosOk = [];
    recordFotosKo = [];
    // Resumen de capturas que sobrevive al recorte del log: se reinicia solo si la última fue hace más de 10 min
    const ahoraMs = Date.now();
    if (!cfg.capturaUlt || ahoraMs - (cfg.capturaUlt.ms || 0) > 600000) {
      cfg.capturaUlt = { ms: ahoraMs, at: new Date().toISOString(), ok: [], ko: [], vistas: 0 };
    }
    const regCap = cfg.capturaUlt;
    regCap.ms = ahoraMs;
    for (const c of cards) {
      // Las fotos de envase y etiquetas se guardan en este preset; las de filtro siguen con su banco
      const esFoto = c.kind === 'file' || !!imgHttpDe(c.card) || pareceFotoTexto(c.label);
      if (esFoto && !esFotoDeFiltro(c) && !isPegatinaInicio(c)) {
        regCap.vistas = (regCap.vistas || 0) + 1;
        const cap = await capturarFotoDeTarjeta(c);
        if (cap.ok) {
          recordFotosOk.push(`${c.cLbl} (${cap.kb} KB)`);
          regCap.ok.push(`[${c.sec}] ${c.cLbl} (${cap.kb} KB)`);
          addLog('ok', `📸 Foto guardada en el preset: [${c.sec}] ${c.cLbl} (${cap.kb} KB)`);
        } else {
          recordFotosKo.push(`${c.cLbl}: ${cap.motivo}`);
          regCap.ko.push(`[${c.sec}] ${c.cLbl}: ${cap.motivo}`);
          addLog('warn', `⚠️ No se pudo guardar la foto de [${c.sec}] ${c.cLbl}: ${cap.motivo}`);
        }
        if (regCap.ok.length > 40) regCap.ok = regCap.ok.slice(-40);
        if (regCap.ko.length > 40) regCap.ko = regCap.ko.slice(-40);
        saveCfg();
        posArr.push(null);
        continue;
      }
      if (isExcludedFromRecording(c)) { posArr.push(null); continue; }
      const val = readCardCurrentValue(c);
      posArr.push(val ? { k: c.kind, v: val } : null);
      if (val) {
        pData[c.key] = val;
        recorded++;
        addLog('ok', `⏺️ [${c.sec}] ${c.cLbl} (${c.kind}) = "${val}"`);
      }
    }
    const sec = cards[0] && cards[0].sec;
    if (sec) {
      cfg.presetPos = cfg.presetPos || {};
      const pp = cfg.presetPos[cfg.activePreset] || (cfg.presetPos[cfg.activePreset] = {});
      pp[sec] = posArr;
    }
    saveCfg();
    return recorded;
  };

  const setDateTime = (inp, isoDate, timeStr, label) => {
    const t = String(inp.type || 'text').toLowerCase(), lu = U(label);
    const dmy = isoDate.split('-').reverse().join('/');
    let cands;
    if (t === 'datetime-local') cands = [isoDate + 'T' + timeStr];
    else if (t === 'date') cands = [isoDate];
    else if (t === 'time') cands = [timeStr];
    else {
      const hint = (inp.getAttribute('placeholder') || '') + ' ' + (inp.value || '');
      if ((/FECHA/.test(lu) && /HORA/.test(lu)) || /\d{1,2}\/\d{1,2}\/\d{2,4}[ ,T]+\d{1,2}:\d{2}/.test(hint) || (/dd/i.test(hint) && /hh/i.test(hint))) cands = [dmy + ' ' + timeStr];
      else if (/FECHA/.test(lu) && !/HORA/.test(lu)) cands = [dmy];
      else cands = [timeStr, dmy + ' ' + timeStr];
    }
    for (const v of cands) { setVal(inp, v); if (inp.value) return true; }
    return false;
  };

  // Helper genérico para escribir cualquier valor resuelto en una tarjeta
  const applyValueToCard = async (c, val, failed) => {
    if (val === '' || val == null) return;
    if (c.kind === 'datetime') {
      c.textInputs.forEach(inp => {
        if (inp.type === 'date') setVal(inp, val);
        else if (inp.type === 'time') setVal(inp, val);
        else if (inp.type === 'datetime-local') setVal(inp, val.includes('T') ? val : cfg.date + 'T' + val);
        else setVal(inp, /^\d{4}-\d{2}-\d{2}$/.test(val) ? val.split('-').reverse().join('/') : val);
      });
    } else if (c.kind === 'chip') {
      if (!clickChipSafe(c.chips, val)) failed.push(c.label);
    } else if (c.kind === 'togglegroup') {
      const btn = c.toggleBtns.find(b => U(cleanText(b)) === U(val));
      if (btn) (Q('button', btn) || btn).click();
      else failed.push(c.label + ' (toggle "' + val + '" no hallado)');
    } else if (c.kind === 'checkbox') {
      const want = /^(true|1|si|sí|yes|ok)$/i.test(String(val));
      const cur = readCheckState(c.checkEl);
      if (cur !== want) {
        const clickEl = Q('button, input, label', c.checkEl) || c.checkEl;
        clickEl.click();
      }
    } else if (c.kind === 'auto') {
      if (!(await selectAutocomplete(c, val))) failed.push(c.label);
    } else if (c.kind === 'nsel') {
      if (!selectNative(c.nativeSel, val)) failed.push(c.label + ' (opción "' + val + '" no está en la lista)');
    } else if (c.kind === 'radio') {
      if (!clickByText(c.card, val)) failed.push(c.label + ' (opción "' + val + '" no encontrada)');
    } else if (c.kind === 'select') {
      if (!(await selectMatOption(c.matSel, val)) && !clickByText(c.card, val)) failed.push(c.label + ' (no pude elegir "' + val + '")');
    } else if (c.textInputs[0]) {
      const inp = c.textInputs[0];
      let out = resolveRange(val, false, labelMin(c.label));
      if (/^-?\d+,\d+$/.test(out)) out = out.replace(',', '.');
      const isNum = /^-?\d+([.,]\d+)?$/.test(out);
      if (inp.type === 'number' && !isNum) {
        failed.push(c.label + ' (la casilla es numérica y el valor es "' + val + '")');
      } else if (!isNum) {
        inp.click();
        setVal(inp, out, true);
        await W(650);
        const m = pickOption(overlayOpts(), out, true);
        if (m) { m.click(); await W(300); }
        try { inp.blur(); } catch (e) {}
        await W(150);
        if (!m && U(inp.value) !== U(out) && !clickByText(c.card, out)) failed.push(c.label + ' (no se quedó "' + val + '")');
      } else {
        setVal(inp, out);
        // Intro para que Solved dé la casilla por puesta (es lo que se hace a mano)
        pulsaEnter(inp);
        await W(120);
      }
    } else if (!clickByText(c.card, val)) {
      failed.push(c.label + ' (no encontré dónde poner "' + val + '")');
    }
  };

  const applyPresetToCurrentSection = async (statusFn) => {
    await expandAllCardsIfNeeded(false);
    const cards = getCards();
    const failed = [];
    for (let ci = 0; ci < cards.length; ci++) {
      const c = cards[ci];
      if (stopFlag) return failed;
      if (c.kind === 'done') continue;
      if (statusFn) statusFn(c.label);

      if (c.kind === 'file') {
        // Si la tarjeta ya enseña una foto subida, no se le pone otra encima
        if (imgHttpDe(c.card)) {
          addLog('info', `📷 [${c.sec}] ${c.cLbl}: ya tiene foto puesta, la dejo como está`);
          continue;
        }
        if (isPegatinaInicio(c)) {
          const b0 = snapCard(c.card);
          if (await attachPegatina(c.fileInput)) {
            if (statusFn) statusFn(`📷 ${c.label} → subiendo la pegatina de hoy...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (no pude confirmar que la foto se subiera: revísala)');
            else addLog('ok', `📷 Pegatina subida en [${c.sec}] ${c.cLbl}`);
          } else failed.push(c.label + ' (falta la foto de la pegatina de hoy)');
          continue;
        }
        // Foto propia de esta sección en este preset (envases y etiquetas)
        const regSec = fotoSecDe(c, cfg.activePreset);
        if (regSec && !esFotoDeFiltro(c)) {
          const b0 = snapCard(c.card);
          const resSec = await attachRandomPhotoToInput(c.fileInput, regSec.slotId);
          if (resSec) {
            if (statusFn) statusFn(`📷 ${c.label} → subiendo la foto guardada...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (no pude confirmar que la foto se subiera: revísala)');
            else addLog('ok', `📷 Foto del preset subida en [${c.sec}] ${c.cLbl}`);
          } else failed.push(c.label + ' (la foto guardada de esta sección ya no está: vuelve a grabarla)');
          continue;
        }

        const slotId = matchPhotoSlot(c);
        if (slotId) {
          const b0 = snapCard(c.card);
          const useSlot = await resolveSlotForFill(slotId);
          const res = await attachRandomPhotoToInput(c.fileInput, useSlot);
          if (res) {
            if (statusFn) statusFn(`📷 ${c.label} → subiendo foto #${res.index}/${res.total}...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (no pude confirmar que la foto se subiera: revísala)');
            else addLog('ok', `📷 Foto (${useSlot}) subida en [${c.sec}] ${c.cLbl}`);
          } else failed.push(c.label + ' (NO HAY FOTOS en la pestaña 3 para ' + (PHOTO_SLOTS.find(x => x.id === slotId) || {}).label + ')');
        } else {
          addLog('warn', `⚠️ Foto sin categoría asignada: [${c.sec}] ${c.label}`);
        }
        continue;
      }

      const val = getAutoValueForCard(c, ci);
      if (!val) {
        if (c.kind !== 'datetime' && !/HORA/.test(c.cLbl)) {
          failed.push(c.label.split('\n')[0] + ' (sin dato grabado en el preset)');
          addLog('warn', `⚠️ Sin dato para [${c.sec}] ${c.cLbl} (${c.kind})`);
        }
        continue;
      }
      const prevFails = failed.length;
      await applyValueToCard(c, val, failed);
      if (failed.length === prevFails) addLog('ok', `✅ [${c.sec}] ${c.cLbl} = "${val}"`);
      else addLog('err', `❌ Fallo en [${c.sec}] ${c.cLbl}: ${failed[failed.length - 1]}`);
      await W(90);
    }
    return failed;
  };

  // =========================================================================
  // MOTOR DE RECORRIDO 100% AUTOMÁTICO (ENTRA, GRABA/RELLENA, GUARDA, SALE)
  // =========================================================================
  // Cuántos controles de envasado se abren al grabar: con 4 ya sale el patrón y el recorrido
  const ENV_MUESTRAS = 4;

  const buildAutoPlan = (mode) => {
    const allItems = findSectionListItems(null, true);
    const pData = getActivePresetData();
    const plan = [];
    let envRecordedOnce = false;
    const envGrupos = new Set();
    const seenClean = new Set();
    // Los envasados aparecen como "12. CONTROL DE ENVASADO nº1" y luego como "12. Controles":
    // comparten número, así que ese número marca toda la familia
    const envNums = new Set(allItems.filter(x => ENV_SEC_RE.test(x.title)).map(x => String(x.num)));

    for (const it of allItems) {
      const isEnv = ENV_SEC_RE.test(it.title);
      const isCierre = CIERRE_SEC_RE.test(it.title);

      if (mode === 'record') {
        if (isEnv || envNums.has(String(it.num))) {
          // Cada envasado ocupa varias secciones con el mismo número: basta con una de cada,
          // y con unos pocos envasados distintos ya sale el patrón y el recorrido
          const grupo = String(it.num);
          if (envGrupos.has(grupo) || envGrupos.size >= ENV_MUESTRAS) continue;
          if (!isEnv && allItems.some(x => String(x.num) === grupo && ENV_SEC_RE.test(x.title))) continue;
          envGrupos.add(grupo);
          const papel = envRecordedOnce ? 'env2' : 'env';
          envRecordedOnce = true;
          plan.push({ num: it.num, title: it.title, cleanSec: it.cleanSec, role: papel });
          continue;
        }
        if (/LIMPIEZA/i.test(it.title)) {
          if (!cfg.includeCierreInBatch) continue;
          plan.push({ num: it.num, title: it.title, cleanSec: it.cleanSec, role: 'limp' });
          continue;
        }
        if (isCierre && !cfg.includeCierreInBatch) continue;
        if (seenClean.has(it.cleanSec) && /\bn[º°o.]?\s*[2-9]\d*\b/i.test(it.title)) continue;
        seenClean.add(it.cleanSec);
        plan.push({ num: it.num, title: it.title, cleanSec: it.cleanSec, role: 'gen' });
      } else {
        if (isEnv || envNums.has(String(it.num))) continue;
        if (isCierre && !cfg.includeCierreInBatch) continue;
        if (!isCierre && !cfg.includeInicioInBatch) continue;
        if (presetHasSectionData(pData, it.cleanSec) || AUTO_INICIO_RE.test(it.title) || Object.keys(pData).length === 0) {
          plan.push({ num: it.num, title: it.title, cleanSec: it.cleanSec, role: isCierre ? 'cierre' : 'gen' });
        }
      }
    }
    return plan;
  };

  // De varios valores del mismo parámetro saca el recorrido real: "92.0-92.6"
  const rangoDe = (vals) => {
    const limpios = (vals || []).map(v => String(v == null ? '' : v).trim()).filter(Boolean);
    if (!limpios.length) return null;
    const ns = limpios.map(v => parseFloat(v.replace(',', '.'))).filter(n => Number.isFinite(n));
    if (ns.length !== limpios.length) return limpios[limpios.length - 1];
    const mn = M.min(...ns), mx = M.max(...ns);
    const dec = M.max(...limpios.map(v => (v.split(/[.,]/)[1] || '').length));
    if (mn === mx) return mn.toFixed(dec);
    return mn.toFixed(dec) + '-' + mx.toFixed(dec);
  };

  // Guarda en el preset lo leído en TODOS los controles de envasado del parte
  const aplicaEnvAcumulado = (acum) => {
    if (!acum || acum.muestras < 2) return null;
    const e = getPresetEnv();
    const puestos = [];
    for (const [id, vals] of Object.entries(acum.p)) {
      const pr = ENV_PARAMS.find(x => x.id === id);
      if (pr && pr.chip) continue; // los de botón (OK / NO OK) se quedan como se grabaron
      const r = rangoDe(vals);
      if (!r) continue;
      e.p[id] = r;
      if (r.includes('-')) puestos.push(`${pr ? pr.name : id}: ${r}`);
    }
    const rPeso = rangoDe(acum.peso);
    if (rPeso) { e.peso = rPeso; if (rPeso.includes('-')) puestos.push(`Peso: ${rPeso}`); }
    for (const [lbl, vals] of Object.entries(acum.f)) {
      const r = rangoDe(vals);
      if (r) e.f[lbl] = r;
    }
    saveCfg();
    addLog('ok', `🧪 Parámetros de envasado grabados de ${acum.muestras} envasados del parte` +
      (puestos.length ? `: ${puestos.join(' · ')}` : ''));
    return { muestras: acum.muestras, puestos };
  };

  // Deja en el preset cómo va la tirada, a partir de los envases leídos
  const aplicaSecuenciaDetectada = (nums) => {
    const det = deduceSecuencia(nums);
    if (!det) return null;
    const e = getPresetEnv();
    const antes = String(e.m || '');
    if (antes.toLowerCase() === det.m.toLowerCase()) {
      addLog('ok', `🔢 Secuencia de envases confirmada: ${det.texto}`);
      return null;
    }
    e.m = det.m;
    // el tipo de envase (bidones / BIB) NO se toca: un bidón también puede ir de uno en uno
    saveCfg();
    addLog('ok', `🔢 Secuencia de envases aprendida del parte: ${det.texto} (antes estaba "${antes}")`);
    return det;
  };

  // Corrige UN solo dato en todos los controles de envasado del parte, sin tocar nada más.
  // Reabre la tarjeta aunque ya esté contestada y vuelve a guardar la sección.
  const corrigeDatoEnEnvasados = async (que, valorTxt, statusFn) => {
    let items = findSectionListItems(null, true);
    // Si está dentro de una sección no ve la lista: se sale solo y lo vuelve a intentar
    if (!items.length) {
      if (statusFn) statusFn('Saliendo a la lista de secciones...');
      addLog('info', '↩️ No estoy en la lista de secciones: salgo para poder recorrer los envasados');
      for (let intento = 0; intento < 3 && !items.length && !stopFlag; intento++) {
        const atras = findBackBtn();
        if (atras) atras.click(); else history.back();
        for (let t = 0; t < 28 && !stopFlag; t++) {
          await W(200);
          items = findSectionListItems(null, true);
          if (items.length) break;
        }
      }
    }
    const envN = new Set(items.filter(x => ENV_SEC_RE.test(x.title)).map(x => String(x.num)));
    const dianas = items.filter(x => ENV_SEC_RE.test(x.title) || envN.has(String(x.num)));
    if (!dianas.length) {
      addLog('warn', `⚠️ No encontré controles de envasado en la lista (${items.length} secciones vistas)`);
      return { hechas: 0, cambiados: 0, total: 0, fallos: [],
        aviso: items.length
          ? 'Vi la lista pero no hay ninguna sección de CONTROL DE ENVASADO en este parte.'
          : 'No consigo ver la lista de secciones. Sal del control de envasado con la flecha ← hasta ver la lista de todas las secciones del parte y vuelve a darle.' };
    }
    const fallos = [];
    let hechas = 0, cambiados = 0;
    const volverALista = async () => {
      if (onIndexPage()) return;
      for (let tryBack = 0; tryBack < 2 && !stopFlag && !onIndexPage(); tryBack++) {
        const backBtn = findBackBtn();
        if (backBtn) backBtn.click(); else history.back();
        for (let t = 0; t < 28 && !stopFlag; t++) {
          if (onIndexPage()) break;
          await W(200);
        }
      }
      await W(450);
    };
    addLog('info', `=== CORRIGIENDO "${que.nombre}" EN ${dianas.length} SECCIONES DE ENVASADO ===`);
    for (let i = 0; i < dianas.length; i++) {
      if (stopFlag) break;
      const it = dianas[i];
      const tag = `[${i + 1}/${dianas.length}] ${it.num}. ${it.title}`;
      if (statusFn) statusFn(`Corrigiendo ${tag}...`);

      let cur = null;
      for (let t = 0; t < 30 && !stopFlag; t++) {
        const l = findSectionListItems(null, true);
        cur = l.find(x => x.num === it.num && x.title === it.title) || l.find(x => x.title === it.title);
        if (cur) break;
        await W(200);
      }
      if (!cur) { fallos.push(`${it.title}: no la encontré en la lista`); await volverALista(); continue; }

      cur.card.scrollIntoView({ block: 'center' });
      await W(200);
      cur.link.click();
      let abierta = false;
      for (let t = 0; t < 45 && !stopFlag; t++) {
        if (anyCards() || (t > 6 && !onIndexPage())) { abierta = true; break; }
        await W(200);
      }
      if (!abierta) { fallos.push(`${it.title}: no se abrió`); await volverALista(); continue; }
      for (let t = 0; t < 50 && !stopFlag; t++) {
        if (anyCards() || QA('button.chip, input:not([type="hidden"]), textarea').some(e => !inPanel(e) && vis(e))) break;
        await W(200);
      }
      await W(500);
      await expandAllCardsIfNeeded(false);

      let diana = getCards().find(que.test);
      if (diana && diana.kind === 'done') {
        try { (Q('button', diana.card) || diana.card).click(); } catch (e) {}
        await W(550);
        diana = getCards().find(que.test);
      }
      if (!diana || !diana.textInputs[0]) {
        fallos.push(`${it.title}: no encontré la casilla de ${que.nombre}`);
        addLog('warn', `⚠️ ${tag}: no encontré la casilla de ${que.nombre}`);
      } else {
        const antes = String(diana.textInputs[0].value || '');
        setNum(diana.textInputs[0], resolveRange(valorTxt, true, labelMin(diana.label)));
        pulsaEnter(diana.textInputs[0]);
        await W(250);
        const ahora = String(diana.textInputs[0].value || '');
        if (ahora && ahora !== antes) {
          cambiados++;
          addLog('ok', `🔧 ${tag}: ${que.nombre} ${antes || '(vacío)'} → ${ahora}`);
        } else {
          fallos.push(`${it.title}: no cambió (sigue en "${ahora}")`);
          addLog('warn', `⚠️ ${tag}: ${que.nombre} no cambió, sigue en "${ahora}"`);
        }
      }
      await waitIdle();
      if (!(await saveSection())) {
        fallos.push(`${it.title}: no se encontró el botón Guardar`);
        addLog('warn', `⚠️ ${tag}: no se encontró el botón Guardar`);
      } else {
        addLog('ok', `💾 Guardada ${tag}`);
      }
      hechas++;
      await W(400);

      // volver a la lista de secciones, o no podría entrar en el siguiente envasado
      if (statusFn) statusFn(`${tag}: volviendo a Secciones...`);
      await volverALista();
    }
    addLog(fallos.length ? 'warn' : 'ok',
      `=== FIN CORRECCIÓN: ${cambiados} cambiados en ${hechas} secciones, ${fallos.length} avisos ===`);
    return { hechas, cambiados, fallos, total: dianas.length };
  };

  const runBatchSections = async (mode, statusFn) => {
    const failedAll = [];
    const plan = buildAutoPlan(mode);
    addLog('info', `=== INICIO ${mode === 'record' ? 'GRABACIÓN AUTO 100%' : 'RELLENADO AUTO 100%'} (${plan.length} secciones) ===`);

    if (!plan.length) {
      if (anyCards()) {
        if (mode === 'record') {
          const n = ENV_SEC_RE.test(getSectionHeader()) ? await recordEnvSection(getPresetEnv()) : await recordCurrentSection();
          return { n, sections: 1, failedAll };
        }
        failedAll.push(...await applyPresetToCurrentSection(statusFn));
        await waitIdle();
        await saveSection();
        return { n: 1, sections: 1, failedAll };
      }
      alert('No se detectan secciones en pantalla. Abre un parte de Solved (pantalla de Secciones) o entra en una sección.');
      return { n: 0, sections: 0, failedAll };
    }

    let totalCount = 0;
    let sectionsDone = 0;
    const numsEnvase = [];
    const acumEnv = { p: {}, peso: [], f: {}, muestras: 0 };

    for (let idx = 0; idx < plan.length; idx++) {
      if (stopFlag) break;
      const target = plan[idx];

      let currentItem = null;
      for (let t = 0; t < 35 && !stopFlag; t++) {
        const list = findSectionListItems(null, true);
        currentItem = list.find(x => x.num === target.num && x.title === target.title) || list.find(x => x.title === target.title) || list.find(x => x.cleanSec === target.cleanSec);
        if (currentItem) break;
        await W(200);
      }
      if (!currentItem) {
        addLog('warn', `No se encontró en lista la sección: ${target.num}. ${target.title}`);
        continue;
      }

      const verb = mode === 'record' ? 'Grabando' : 'Rellenando';
      const tag = `[${idx + 1}/${plan.length}] ${target.num}. ${target.title}`;
      if (statusFn) statusFn(`${verb} ${tag}...`);
      addLog('info', `➡️ Entrando en ${tag}`);

      currentItem.card.scrollIntoView({ block: 'center' });
      await W(250);
      currentItem.link.click();

      let opened = false;
      for (let t = 0; t < 45 && !stopFlag; t++) {
        if (anyCards() || (t > 6 && !onIndexPage())) { opened = true; break; }
        if (statusFn && t && !(t % 5)) statusFn(`${tag}: abriendo (${(t / 5) | 0} s)...`);
        await W(200);
      }
      if (opened) {
        for (let t = 0; t < 50 && !stopFlag; t++) {
          if (anyCards() || QA('button.chip, input:not([type="hidden"]), textarea').some(e => !inPanel(e) && vis(e))) break;
          if (statusFn && t && !(t % 5)) statusFn(`${tag}: cargando controles (${(t / 5) | 0} s)...`);
          await W(200);
        }
      }
      await W(650);

      if (!opened) {
        failedAll.push(`${target.num}. ${target.title} (no se abrió)`);
        addLog('err', `❌ No se abrió ${tag}`);
      } else {
        forcedSec = target.cleanSec;
        try {
          await expandAllCardsIfNeeded(mode === 'record');
          if (!cardCount()) {
            failedAll.push(`${target.num}. ${target.title} (sin controles visibles)`);
            addLog('warn', `⚠️ Sin controles visibles en ${tag}`);
          } else if (mode === 'record') {
            let n = 0;
            if (target.role === 'env' || target.role === 'env2') {
              const suelto = { p: {}, peso: '', f: {} };
              const leidos = await recordEnvSection(suelto); // esto despliega las tarjetas
              const num = leeNumEnvase();
              if (num) numsEnvase.push(num);
              if (leidos) {
                acumEnv.muestras++;
                for (const [k, v] of Object.entries(suelto.p)) (acumEnv.p[k] = acumEnv.p[k] || []).push(v);
                if (suelto.peso) acumEnv.peso.push(suelto.peso);
                for (const [k, v] of Object.entries(suelto.f)) (acumEnv.f[k] = acumEnv.f[k] || []).push(v);
              }
              if (target.role === 'env') n = await recordEnvSection(getPresetEnv());
              addLog('info', `🧪 ${tag}: envase nº ${num || '?'}, ${leidos} datos de envasado leídos`);
            } else if (target.role === 'limp') n = await recordLimpiezaSection();
            else n = await recordCurrentSection();
            totalCount += n;
            sectionsDone++;
            if (statusFn) statusFn(`${tag}: grabados ${n} datos`);
            addLog('ok', `✅ ${tag}: ${n} datos grabados`);
          } else {
            const f = target.role === 'cierre'
              ? await applyCierreToSection(target.title, lbl => { if (statusFn) statusFn(`${tag} → ${lbl}`); })
              : await applyPresetToCurrentSection(lbl => { if (statusFn) statusFn(`${tag} → ${lbl}`); });
            f.forEach(x => failedAll.push(`${target.num}. ${x}`));
            totalCount++;
            sectionsDone++;
            await W(1000);
            if (statusFn) statusFn(`${tag}: esperando subidas...`);
            await waitIdle();
            if (statusFn) statusFn(`${tag}: guardando...`);
            if (!(await saveSection())) {
              failedAll.push(`${target.num}. ${target.title} (no se encontró botón Guardar)`);
              addLog('warn', `⚠️ No se encontró botón Guardar en ${tag}`);
            } else {
              addLog('ok', `💾 Guardada ${tag}`);
            }
          }
        } finally { forcedSec = ''; }
      }
      await W(400);

      if (!onIndexPage()) {
        if (statusFn) statusFn(`${tag}: volviendo a Secciones...`);
        for (let tryBack = 0; tryBack < 2 && !stopFlag && !onIndexPage(); tryBack++) {
          const backBtn = findBackBtn();
          if (backBtn) backBtn.click(); else history.back();
          for (let t = 0; t < 28 && !stopFlag; t++) {
            if (onIndexPage()) break;
            await W(200);
          }
        }
        await W(450);
      }
    }

    // si se ha parado a medias, no se toca el preset con datos incompletos
    const puedeAprender = mode === 'record' && !stopFlag;
    const secDet = puedeAprender ? aplicaSecuenciaDetectada(numsEnvase) : null;
    const envAcum = puedeAprender ? aplicaEnvAcumulado(acumEnv) : null;
    if (mode === 'record' && stopFlag && (numsEnvase.length || acumEnv.muestras)) {
      addLog('warn', '⏹️ Grabación parada a medias: no se ha tocado la secuencia ni los parámetros del preset');
    }
    addLog(failedAll.length ? 'warn' : 'ok', `=== FIN AUTO: ${sectionsDone}/${plan.length} secciones, ${totalCount} ops, ${failedAll.length} avisos ===`);
    return { n: totalCount, sections: sectionsDone, failedAll, secDet, envAcum };
  };

  // =========================================================================
  // MOTOR DE CONTROL DE ENVASADO (Bidones / Cajas BIB)
  // =========================================================================
  const guessBase = o => {
    if (!o) return 'bidones';
    if (o.base) return o.base;
    const vals = Object.values(o.f || {}).join(' ');
    if (/19600/.test(vals)) return 'bib20';
    if (/9700/.test(vals)) return 'bib10';
    return String(o.m).toLowerCase() === 'bi' ? 'bidones' : 'bib10';
  };
  const ENV_BASES = { bidones: 'Bidones bicabezal', bib10: 'Cajas BIB 10 kg', bib20: 'Cajas BIB 20 kg' };
  const ENV_PARAMS = [
    { id: 'pesoVer', name: 'Peso verificado', re: /VERIFICAD/, chip: ['OK', 'NO OK'] },
    { id: 'caudal', name: 'Caudal Paster 2 (FT-01)', re: /FT-01|CAUDAL/, ph: 'Ej: 8500' },
    { id: 'tt02', name: 'Tª pasteurización (TT-02)', re: /TT-02|PASTEURIZACI/, ph: 'Ej: 92.0-92.8' },
    { id: 'tt06', name: 'Tª enfriamiento (TT-06)', re: /TT-06|ENFRIAMIENTO/, ph: 'Ej: 16.5-17.5' },
    { id: 'tcab', name: 'Tª cabezal (TT-A01/B01)', re: /TT-A01|TT-B01|^T\W{0,2}\s*CABEZAL|TEMP\w*\s+CABEZAL|^T\W{0,2}\s*CAMARA/, ph: 'Ej: 99.5-100.9' },
    { id: 'pt0101', name: 'Presión tanque (PT0101)', re: /PT-?0101|PRESION TANQUE/, ph: 'Ej: 0.20-0.35', bib: true },
    { id: 'pulsos', name: 'Pulsos', re: /PULSOS/, ph: 'Ej: 9700', bib: true },
    { id: 'cabezal', name: 'Cabezal', re: /^CABEZAL\b/, chip: ['ALT', 'CABEZAL A', 'CABEZAL B'], bidones: true }
  ];
  const paramFor = c => ENV_PARAMS.find(p => p.re.test(c.cLbl));
  const envBaseDefaults = base => base === 'bidones'
    ? { pesoVer: 'OK', caudal: '', tt02: '', tt06: '', tcab: '', pt0101: '', pulsos: '', cabezal: 'ALT' }
    : { pesoVer: 'OK', caudal: '3500', tt02: '89.1-91.9', tt06: '15.1-17.7', tcab: '94.5-96.9', pt0101: '0.20-0.35', pulsos: base === 'bib20' ? '19600' : '9700', cabezal: '' };

  const isPesoLabel = u => /PESO/.test(u) && !/VERIFICAD/.test(u);

  // Número de envase de la sección de envasado que esté abierta
  const leeNumEnvase = () => {
    for (const c of getCards()) {
      if (c.kind === 'file') continue;
      const u = c.cLbl;
      if (!/ENVASE|BIDON|BIB\b/.test(u) || isPesoLabel(u) || /ARTICULO|LOTE|PROV|COMPLET/.test(u)) continue;
      const v = String(readCardCurrentValue(c) || '').trim();
      const m = v.match(/\d+/);
      if (m) return +m[0];
    }
    return null;
  };

  // De los números vistos en el parte, saca cómo va la tirada
  const deduceSecuencia = (nums) => {
    const u = [...new Set((nums || []).filter(n => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
    if (u.length < 3) return null;
    const difs = [];
    for (let i = 1; i < u.length; i++) difs.push(u[i] - u[i - 1]);
    const unos = difs.filter(d => d === 1).length;
    const saltos = difs.filter(d => d > 1).sort((a, b) => a - b);
    if (unos && saltos.length) {
      // dos envases por tanda y luego el salto: es el bicabezal
      const salto = saltos[0] + 1;
      return { m: 'bi', texto: `de 2 en 2, por tandas de ${salto} (${u.slice(0, 4).join(', ')}…)` };
    }
    if (!unos && saltos.length) {
      const paso = saltos[(saltos.length / 2) | 0];
      if (saltos.every(d => d === paso)) {
        return { m: String(paso), texto: `de uno en uno, de ${paso} en ${paso} (${u.slice(0, 4).join(', ')}…)` };
      }
      return null;
    }
    if (unos === difs.length) return { m: '1', texto: `seguidos, de 1 en 1 (${u.slice(0, 4).join(', ')}…)` };
    return null;
  };

  const getPresetEnv = (name = cfg.activePreset) => {
    cfg.presetEnv = cfg.presetEnv || {};
    let e = cfg.presetEnv[name];
    if (!e) {
      const cust = cfg.customEnvPresets || {}, oldEnv = cfg.env || {};
      const legacy = cust[name] || oldEnv[cfg.envMode] || cust[cfg.envMode] || DEFAULT_ENV.bidones;
      const base = (ENV_BASES[cfg.envMode] && legacy === oldEnv[cfg.envMode]) ? cfg.envMode : guessBase(legacy);
      e = {
        base, t1: legacy.t1 || '08:00', t2: legacy.t2 || (base === 'bidones' ? '09:30' : '12:00'),
        e1: legacy.e1 || '1', e2: legacy.e2 || (base === 'bidones' ? '98' : '120'),
        m: legacy.m || (base === 'bidones' ? 'bi' : '30'), peso: legacy.peso || '', p: envBaseDefaults(base), f: {}
      };
      for (const [k, v] of Object.entries(legacy.f || {})) {
        if (v === '' || v == null) continue;
        const pr = ENV_PARAMS.find(x => x.re.test(cleanLabelName(k)));
        if (pr) e.p[pr.id] = v;
        else if (!/OPERARIO|ENVASE|HORA|FECHA/i.test(k)) e.f[k] = v;
      }
      cfg.presetEnv[name] = e;
    }
    if (!ENV_BASES[e.base]) e.base = 'bidones';
    if (!e.p) e.p = envBaseDefaults(e.base);
    if (!e.f) e.f = {};
    for (const pr of ENV_PARAMS) if (!pr.chip && e.p[pr.id] && !/^[\d.,\s±+\/-]+$/.test(e.p[pr.id])) e.p[pr.id] = '';
    return e;
  };

  // =========================================================================
  // DETECTOR DE PRESET EQUIVOCADO (compara lo que hay en pantalla con cada preset)
  // =========================================================================
  const FIT_SKIP_RE = /^FECHA\b|HORA|OPERARIO|^LOTE\b|ENVASE/;

  // Puntuacion en una seccion normal: cuantas etiquetas de pantalla tienen dato en ese preset
  const scorePresetGen = (name, cards) => {
    const pData = cfg.presets[name] || {};
    let hits = 0, total = 0;
    for (const c of cards) {
      if (!c.cLbl || FIT_SKIP_RE.test(c.cLbl)) continue;
      total++;
      if (lookupPreset(pData, c)) hits++;
    }
    return { hits, total };
  };

  // Puntuacion en la seccion de envasado: los valores viven en presetEnv, no en presets
  const scorePresetEnv = (name, cards) => {
    const e = (cfg.presetEnv && cfg.presetEnv[name]) || null;
    let hits = 0, total = 0;
    for (const c of cards) {
      const u = U(c.label);
      const pr = paramFor(c);
      if (pr) {
        if (pr.chip) continue;
        total++;
        if (e && String((e.p || {})[pr.id] || '').trim()) hits++;
      } else if (isPesoLabel(u)) {
        total++;
        if (e && String(e.peso || '').trim()) hits++;
      } else if (c.cLbl && !FIT_SKIP_RE.test(c.cLbl)) {
        total++;
        if (e && e.f && (e.f[c.label] != null || e.f[c.cLbl] != null)) hits++;
      }
    }
    return { hits, total };
  };

  // Puntuacion desde la lista de secciones (cuando no hay ninguna seccion abierta)
  const scorePresetBySections = (name) => {
    const pData = cfg.presets[name] || {};
    const items = findSectionListItems(null, true);
    let hits = 0;
    for (const it of items) if (presetHasSectionData(pData, it.cleanSec)) hits++;
    return { hits, total: items.length };
  };

  const presetFitScore = (name) => {
    const cards = getCards().filter(c => c.kind !== 'file');
    if (cards.length) {
      return ENV_SEC_RE.test(getSectionHeader() || '') ? scorePresetEnv(name, cards) : scorePresetGen(name, cards);
    }
    return scorePresetBySections(name);
  };

  // Avisa si otro preset encaja claramente mejor que el activo.
  // Devuelve true si se puede continuar; false si hay que parar (preset cambiado o duda).
  const confirmPresetFit = async () => {
    try {
      const names = Object.keys(cfg.presets || {});
      if (names.length < 2) return true;
      const act = presetFitScore(cfg.activePreset);
      if (!act.total) return true;
      // Si el preset activo está vacío, no es que no encaje: es que aún no se ha grabado.
      // Ahí no se molesta con este aviso; ya avisa luego de los parámetros que falten.
      if (!act.hits) return true;
      let best = cfg.activePreset, bestHits = act.hits;
      for (const n of names) {
        if (n === cfg.activePreset) continue;
        const sc = presetFitScore(n);
        if (sc.hits > bestHits) { best = n; bestHits = sc.hits; }
      }
      if (best === cfg.activePreset || bestHits < act.hits + 3) return true;
      const msg = `El preset activo no parece el de este parte.\n\n` +
        `Activo: "${cfg.activePreset}" → ${act.hits} de ${act.total} campos\n` +
        `Encaja mejor: "${best}" → ${bestHits} de ${act.total} campos\n\n` +
        `ACEPTAR = cambiar a "${best}" y volver a pulsar el botón\n\nCANCELAR = seguir con el tuyo, "${cfg.activePreset}"`;
      if (confirm(msg)) {
        cfg.activePreset = best;
        cfg.envSession = null;
        saveCfg();
        addLog('warn', `🔁 Preset cambiado a "${best}": encajaba mejor con esta sección`);
        await render();
        return false;
      }
      addLog('warn', `⚠️ Se continúa con "${cfg.activePreset}" aunque encajaba mejor "${best}"`);
      return true;
    } catch (e) {
      addLog('warn', '⚠️ No se pudo comprobar si el preset encaja: ' + e.message);
      return true;
    }
  };

  const normNum = v => {
    let t = String(v || '').trim();
    if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
    return t;
  };
  const setNum = (inp, v) => { let t = String(v); if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.'); setVal(inp, t); };

  const recordEnvSection = async (env = getPresetEnv()) => {
    await expandAllCardsIfNeeded(true);
    let n = 0;
    for (const c of getCards()) {
      const u = c.cLbl;
      if (c.kind === 'file' || /HORA|FECHA|OPERARIO/.test(u)) continue;
      const pr = paramFor(c);
      if (!pr && /ENVASE/.test(u) && !isPesoLabel(u)) continue;
      const v = readCardCurrentValue(c);
      if (!v) continue;
      if (pr) {
        if (pr.id === 'cabezal') continue;
        env.p[pr.id] = pr.chip ? v : normNum(v); n++;
      } else if (isPesoLabel(u)) { env.peso = normNum(v); n++; }
      else {
        // se guarda con la etiqueta tal cual Y con la etiqueta limpia: en otro registro
        // la numeración cambia ("5.3 X" pasa a ser "6.3 X") y si no, no se encuentra
        env.f[c.label] = normNum(v);
        if (c.cLbl && c.cLbl !== c.label) env.f[c.cLbl] = normNum(v);
        n++;
      }
    }
    saveCfg();
    return n;
  };

  const fillEnvasadoBlock = async (evNum, timeStr, idx, env, failed = []) => {
    const pesoVal = env.peso || (env.base === 'bib20' ? '20.0-20.6' : env.base === 'bib10' ? '10.0-10.4' : '');
    const preTimed = getCards().filter(c => c.kind === 'done' && !paramFor(c) && /HORA/.test(U(c.label)));
    for (const c of preTimed) { (Q('button', c.card) || c.card).click(); await W(350); }
    for (const c of getCards()) {
      if (stopFlag) return;
      if (c.kind === 'done' || c.kind === 'file') continue;
      const u = U(c.label);
      const pr = paramFor(c);

      if (!pr && /ENVASE/.test(u) && !isPesoLabel(u) && c.textInputs[0]) {
        setVal(c.textInputs[0], String(evNum));
      } else if (!pr && /HORA|FECHA/.test(u)) {
        const ins = c.textInputs;
        let ok = ins.length > 0;
        if (ins.length === 1) ok = setDateTime(ins[0], cfg.date, timeStr, c.label);
        else ins.forEach((p, i) => {
          if (p.type === 'date') setVal(p, cfg.date);
          else if (p.type === 'datetime-local') setVal(p, cfg.date + 'T' + timeStr);
          else if (p.type === 'time' || i > 0 || !/FECHA/.test(u)) setVal(p, timeStr);
          else setVal(p, cfg.date.split('-').reverse().join('/'));
          if (!p.value) ok = false;
        });
        if (!ok) failed.push(c.label + ' (no se pudo poner la hora ' + timeStr + ')');
      } else if (/OPERARIO/.test(u)) {
        if (c.kind === 'auto') { if (!(await selectAutocomplete(c, opVal()))) failed.push(c.label + ' (no encontré el operario ' + opVal() + ')'); }
        else if (c.textInputs[0]) setVal(c.textInputs[0], opVal());
      } else {
        const isPeso = !pr && isPesoLabel(u);
        const val = String((pr ? env.p[pr.id] : isPeso ? pesoVal : (env.f[c.label] ?? env.f[c.cLbl])) ?? '').trim();
        if (!val || val === '--') {
          if (pr || isPeso) failed.push(c.label + ' (sin valor en la pestaña 2)');
        } else if (c.kind === 'chip') {
          if (/^(ALT|ALTERNAR)$/i.test(val)) {
            const sorted = [...c.chips].sort((a, b) => T(a).localeCompare(T(b)));
            let n = (String(env.m).toLowerCase() === 'bi' && sorted.length === 2) ? (evNum & 1 ? 0 : 1) : idx;
            while (n >= sorted.length) n -= sorted.length;
            sorted[n].click();
          } else if (!clickChipSafe(c.chips, val)) failed.push(c.label + ' (no hay opción "' + val + '")');
        } else if (c.kind === 'auto') {
          if (!(await selectAutocomplete(c, val))) failed.push(c.label + ' (no encontré "' + val + '")');
        } else if (c.textInputs[0]) {
          setNum(c.textInputs[0], resolveRange(val, true, labelMin(c.label)));
        } else if (!clickByText(c.card, val)) {
          failed.push(c.label + ' (no encontré dónde poner "' + val + '")');
        }
      }
      await W(400);
    }
  };

  // =========================================================================
  // MOTOR DE CIERRE Y CONTROL FINAL
  // =========================================================================
  const calcTotalFabricado = () => {
    const c = cfg.cierre;
    const n1 = +c.t1 || 0, n2 = +c.t2 || 0, n3 = +c.t3 || 0;
    const sum = n1 + n2 + n3;
    if (sum > 0) return String(sum);
    if (c.cantTotal) return String(c.cantTotal);
    const env = getPresetEnv();
    const e1 = +env.e1 || 1, e2 = +env.e2 || 0;
    return e2 >= e1 ? String(e2 - e1 + 1) : '';
  };

  const applyCierreToSection = async (secTitle, statusFn) => {
    await expandAllCardsIfNeeded(false);
    const cards = getCards();
    const failed = [];
    const sU = U(secTitle || getSectionHeader());
    const cData = cfg.cierre;

    if (/INCIDENCIA/.test(sU)) {
      for (const c of cards) {
        if (stopFlag || c.kind === 'done') continue;
        if (statusFn) statusFn(c.label);
        if (c.kind === 'chip') {
          const naBtn = c.chips.find(b => /^(N\/A|NA|NO|SIN INCIDENCIAS)$/i.test(U(T(b))));
          if (naBtn) naBtn.click();
        } else if (c.textInputs[0]) {
          setVal(c.textInputs[0], 'N/A');
        }
        await W(80);
      }
      return failed;
    }

    if (/RESPONSABLE/.test(sU)) {
      for (const c of cards) {
        if (stopFlag || c.kind === 'done') continue;
        const lU = c.cLbl;
        if (/OPERARIO/.test(lU)) await applyValueToCard(c, opVal(), failed);
        else if (cData.responsable) await applyValueToCard(c, cData.responsable, failed);
        await W(80);
      }
      return failed;
    }

    if (/LIMPIEZA/.test(sU)) {
      for (const c of cards) {
        if (stopFlag || c.kind === 'done') continue;
        const lU = c.cLbl;
        if (/HORA/.test(lU)) continue;
        if (/OPERARIO/.test(lU)) {
          await applyValueToCard(c, opVal(), failed);
        } else {
          const saved = cData.limpiezaMem[c.key] || cData.limpiezaMem[c.cLbl];
          if (saved) await applyValueToCard(c, saved, failed);
          else if (c.kind === 'chip') {
            const okB = c.chips.find(b => U(T(b)) === 'OK');
            if (okB) okB.click();
          }
        }
        await W(80);
      }
      return failed;
    }

    const env = getPresetEnv();
    const hFin = cData.horaFin || env.t2 || '';
    const totCant = calcTotalFabricado();

    for (const c of cards) {
      if (stopFlag || c.kind === 'done') continue;
      const lU = c.cLbl;
      if (statusFn) statusFn(c.label);

      if (c.kind === 'file') {
        const regSecF = fotoSecDe(c, cfg.activePreset);
        if (regSecF && !esFotoDeFiltro(c)) {
          const b0f = snapCard(c.card);
          const resF = await attachRandomPhotoToInput(c.fileInput, regSecF.slotId);
          if (resF) {
            if (statusFn) statusFn(`📷 ${c.label} → subiendo la foto guardada...`);
            if (!(await waitUpload(c.card, b0f))) failed.push(c.label + ' (revisar subida de foto)');
          } else failed.push(c.label + ' (la foto guardada de esta sección ya no está)');
          continue;
        }
        const slotId = matchPhotoSlot(c);
        if (slotId) {
          const b0 = snapCard(c.card);
          const useSlot = await resolveSlotForFill(slotId);
          const res = await attachRandomPhotoToInput(c.fileInput, useSlot);
          if (res) {
            if (statusFn) statusFn(`📷 ${c.label} → foto #${res.index}/${res.total}...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (revisar subida de foto)');
          } else {
            failed.push(c.label + ' (sin fotos en banco para ' + useSlot + ')');
          }
        }
        continue;
      }

      if (/OPERARIO/.test(lU)) {
        await applyValueToCard(c, opVal(), failed);
      } else if (/TURNO\s*([123])\b/.test(lU)) {
        // El turno con cantidad lleva nombre + cantidad; los otros dos quedan a 0
        const nT = lU.match(/TURNO\s*([123])\b/)[1];
        const cant = String((nT === '1' ? cData.t1 : nT === '2' ? cData.t2 : cData.t3) || '').trim();
        const nom = String(cData.nombreTurno || '').trim();
        const txt = cant ? (nom ? nom + ' ' + cant : cant) : '0';
        if (c.textInputs[0]) setVal(c.textInputs[0], txt);
        else await applyValueToCard(c, txt, failed);
      } else if (/HORA\s*(DE\s*)?FIN/.test(lU) && hFin) {
        // Puede tener dos casillas (fecha y hora): rellenar las dos, no solo la primera
        const insFin = c.textInputs || [];
        if (!insFin.length) failed.push(c.label + ' (no encontré dónde poner la hora fin)');
        insFin.forEach(p => {
          if (p.type === 'date') setVal(p, cfg.date);
          else if (p.type === 'datetime-local') setVal(p, cfg.date + 'T' + hFin);
          else if (p.type === 'time') setVal(p, hFin);
          else setDateTime(p, cfg.date, hFin, c.label);
        });
      } else if (/CANTIDAD.*ENVASAD|TOTAL.*ENVASAD/.test(lU) && totCant) {
        await applyValueToCard(c, totCant, failed);
      } else if (/MERMA/.test(lU)) {
        // Las etiquetas reales dicen PRIMARIO / SECUNDARIO / TERCIARIO, no 1 / 2 / 3
        const mVal = (/PRIMARIO/.test(lU) || /\b1\b/.test(lU)) ? (cData.merma1 || '0')
          : (/SECUNDARIO/.test(lU) || /\b2\b/.test(lU)) ? (cData.merma2 || '0')
          : (/TERCIARIO/.test(lU) || /\b3\b/.test(lU)) ? (cData.merma3 || '0')
          : '0';
        await applyValueToCard(c, mVal, failed);
      } else if (c.kind === 'chip') {
        if (!clickChipSafe(c.chips, 'OK')) failed.push(c.label);
      }
      await W(90);
    }
    return failed;
  };

  const recordLimpiezaSection = async () => {
    await expandAllCardsIfNeeded(true);
    let n = 0;
    for (const c of getCards()) {
      if (c.kind === 'file' || c.kind === 'datetime' || /HORA|FECHA|OPERARIO/.test(c.cLbl)) continue;
      const v = readCardCurrentValue(c);
      if (v) {
        cfg.cierre.limpiezaMem[c.key] = v;
        cfg.cierre.limpiezaMem[c.cLbl] = v;
        n++;
      }
    }
    saveCfg();
    return n;
  };

  const runCierreSections = async (mode, statusFn) => {
    const reMap = {
      final: /CONTROL\s+FINAL/i,
      na: /INCIDENCIAS/i,
      limp: /LIMPIEZAS\s+DE/i,
      all: CIERRE_SEC_RE
    };
    const filterRe = reMap[mode] || reMap.all;
    const failedAll = [];
    const initialList = findSectionListItems(filterRe, false);

    if (!initialList.length) {
      if (anyCards()) {
        const f = await applyCierreToSection(getSectionHeader(), statusFn);
        failedAll.push(...f);
        await waitIdle();
        await saveSection();
        return { n: 1, failedAll };
      }
      alert('No se ven las secciones de cierre en pantalla. Ve a la lista principal del parte.');
      return { n: 0, failedAll };
    }

    const plan = initialList.map(it => ({ num: it.num, title: it.title, cleanSec: it.cleanSec }));
    let count = 0;

    for (let idx = 0; idx < plan.length; idx++) {
      if (stopFlag) break;
      const target = plan[idx];
      let currentItem = null;
      for (let t = 0; t < 30 && !stopFlag; t++) {
        const list = findSectionListItems(filterRe, false);
        currentItem = list.find(x => x.num === target.num && x.title === target.title) || list.find(x => x.title === target.title);
        if (currentItem) break;
        await W(200);
      }
      if (!currentItem) continue;

      if (statusFn) statusFn(`[${idx + 1}/${plan.length}] Abriendo ${target.num}. ${target.title}...`);
      currentItem.card.scrollIntoView({ block: 'center' });
      await W(200);
      currentItem.link.click();

      for (let t = 0; t < 35 && !stopFlag; t++) {
        if (anyCards()) break;
        await W(200);
      }
      await W(600);

      if (anyCards()) {
        forcedSec = target.cleanSec;
        try {
          const f = await applyCierreToSection(target.title, lbl => {
            if (statusFn) statusFn(`[${idx + 1}/${plan.length}] ${target.title} → ${lbl}`);
          });
          f.forEach(x => failedAll.push(`${target.num}. ${x}`));
          count++;
          await W(900);
          await waitIdle();
          await saveSection();
        } finally { forcedSec = ''; }
      }
      await W(350);

      for (let tryBack = 0; tryBack < 2 && !stopFlag && !onIndexPage(); tryBack++) {
        const backBtn = findBackBtn();
        if (backBtn) backBtn.click(); else history.back();
        for (let t = 0; t < 25 && !stopFlag; t++) {
          if (onIndexPage()) break;
          await W(200);
        }
      }
      await W(450);
    }
    return { n: count, failedAll };
  };

  // =========================================================================
  // GENERADOR DE DIAGNÓSTICO PROFUNDO PARA GEMINI (logs/diagnostico_ultimo.json)
  // =========================================================================
  const buildDiagnosticSnapshot = () => {
    const sectionsIndex = findSectionListItems(null, true).map(it => ({
      num: it.num,
      title: it.title,
      cleanSec: it.cleanSec,
      isEnv: ENV_SEC_RE.test(it.title),
      isCierre: CIERRE_SEC_RE.test(it.title)
    }));

    const cards = getCards().map((c, idx) => ({
      idx,
      tag: c.card.tagName.toLowerCase(),
      sec: c.sec,
      label: c.label,
      cLbl: c.cLbl,
      key: c.key,
      kind: c.kind,
      currentValue: readCardCurrentValue(c),
      chips: (c.chips || []).map(b => cleanText(b) || T(b)),
      toggles: (c.toggleBtns || []).map(b => cleanText(b)),
      radios: (c.radios || []).map(r => cleanText(r)),
      hasFileInput: !!c.fileInput,
      photoSlotGuess: c.kind === 'file' ? matchPhotoSlot(c) : null,
      imgs: (() => {
        try {
          return [...c.card.querySelectorAll('img')].slice(0, 4).map(im => ({
            src: String(im.currentSrc || im.src || '').slice(0, 300),
            w: im.naturalWidth || 0,
            h: im.naturalHeight || 0,
            alt: (im.getAttribute('alt') || '').slice(0, 60)
          }));
        } catch (e) { return []; }
      })(),
      links: (() => {
        try {
          return [...c.card.querySelectorAll('a[href]')].slice(0, 3)
            .map(a => String(a.getAttribute('href') || '').slice(0, 300));
        } catch (e) { return []; }
      })(),
      bgImgs: (() => {
        try {
          const out = [];
          for (const el of [...c.card.querySelectorAll('*')].slice(0, 120)) {
            const bg = getComputedStyle(el).backgroundImage || '';
            if (bg && bg !== 'none' && /url\(/.test(bg)) out.push(bg.slice(0, 220));
            if (out.length >= 3) break;
          }
          return out;
        } catch (e) { return []; }
      })(),
      textInputs: (c.textInputs || []).map(i => ({
        tag: i.tagName.toLowerCase(),
        type: i.type || '',
        placeholder: i.getAttribute('placeholder') || '',
        value: i.value || ''
      })),
      hasAuto: !!c.autoInput,
      hasMatSel: !!c.matSel,
      hasNativeSel: !!c.nativeSel
    }));

    const saveB = findSaveBtn();
    const backB = findBackBtn();

    lastDiagSnapshot = {
      generatedAt: new Date().toISOString(),
      version: VERSION,
      url: location.href,
      title: D.title,
      viewport: { w: innerWidth, h: innerHeight },
      activePreset: cfg.activePreset,
      sectionHeader: getSectionHeader(),
      onIndexPage: sectionsIndex.length > 0,
      hasSaveBtn: !!saveB,
      hasBackBtn: !!backB,
      sectionsIndex,
      cardsCount: cards.length,
      cards,
      presets: (() => {
        try {
          const all = {};
          for (const nm of Object.keys(cfg.presets || {})) all[nm] = Object.keys(cfg.presets[nm] || {}).length;
          const act = getActivePresetData();
          const keys = Object.keys(act).sort();
          const sample = {};
          for (const k of keys.slice(0, 40)) sample[k] = act[k];
          return { active: cfg.activePreset, counts: all, activeKeys: keys.length, activeSample: sample };
        } catch (x) { return null; }
      })(),
      envSession: cfg.envSession || null,
      envLast: cfg.envLast || null,
      envConfig: (() => {
        try {
          const e = getPresetEnv();
          return { base: e.base, t1: e.t1, t2: e.t2, e1: e.e1, e2: e.e2, m: e.m, peso: e.peso, p: e.p, f: e.f };
        } catch (x) { return null; }
      })(),
      envJumpMin: cfg.envJumpMin,
      envAutoNow: cfg.envAutoNow,
      limpiezaKeys: Object.keys((cfg.cierre && cfg.cierre.limpiezaMem) || {}).length,
      lastRun: lastRunInfo,
      capturaUlt: cfg.capturaUlt || null,
      fotosSeccionKeys: Object.keys(cfg.fotosSeccion || {}),
      repo: (() => {
        try { return { name: ghCfg.repo || '', branch: ghCfg.branch || '' }; } catch (x) { return null; }
      })(),
      recentLogs: diagLogs.slice(-150)
    };
    addLog('ok', `📸 Diagnóstico generado: ${sectionsIndex.length} secciones en lista, ${cards.length} tarjetas visibles.`);
    return lastDiagSnapshot;
  };

  // =========================================================================
  // MOTOR DE SINCRONIZACIÓN GITHUB PLUG & PLAY (Presets + Fotos + Script + Log)
  // =========================================================================
  const GH_KEY = 'sv003_gh_v1';
  let ghCfg = (() => {
    try { return J.parse(L[GH_KEY] || 'null'); } catch (e) { return null; }
  })() || { repo: 'akramjabbari95-afk/solved', branch: 'main', token: '' };
  if (!ghCfg.repo) ghCfg.repo = 'akramjabbari95-afk/solved';
  const saveGh = () => { try { L[GH_KEY] = J.stringify(ghCfg); } catch (e) {} };

  const bytesToB64 = (bytes) => {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  };
  const strToB64 = (str) => bytesToB64(new TextEncoder().encode(str));
  const b64ToBytes = (b64) => {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  };
  const b64ToStr = (b64) => new TextDecoder().decode(b64ToBytes(b64));

  const parseRepo = () => {
    const clean = String(ghCfg.repo || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
    const parts = clean.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    return { owner: parts[0], repo: parts[1], branch: (ghCfg.branch || 'main').trim() || 'main', token: (ghCfg.token || '').trim() };
  };

  const ghHeaders = (token) => {
    const h = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    if (token) h['Authorization'] = 'Bearer ' + token;
    return h;
  };

  const ghTest = async (requireWrite = false) => {
    const r = parseRepo();
    if (!r) throw new Error('Escribe el repo en formato usuario/repositorio (ej: akramjabbari95-afk/solved).');
    if (requireWrite && !r.token) throw new Error('Para SUBIR cambios a GitHub hace falta pegar tu Token PAT (para descargar en repo público no hace falta).');
    let resp;
    try {
      resp = await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}`, { headers: ghHeaders(r.token) });
    } catch (e) {
      throw new Error('Bloqueo de red o CSP en Chrome al conectar con GitHub: ' + e.message);
    }
    if (resp.status === 401) throw new Error('Token inválido o caducado (401).');
    if (resp.status === 403 && !r.token) {
      const rawCheck = await fetch(`https://raw.githubusercontent.com/${r.owner}/${r.repo}/${encodeURIComponent(r.branch)}/script.js?_=${Date.now()}`);
      if (rawCheck.ok) return { full_name: `${r.owner}/${r.repo}`, private: false, default_branch: r.branch };
      throw new Error('Límite temporal de API sin token y no se pudo leer script.js en raw.');
    }
    if (resp.status === 403) throw new Error('Sin permisos en el token (403). Activa Contents: Read and write.');
    if (resp.status === 404) throw new Error('Repositorio no encontrado (404). Si es privado, pega el Token PAT.');
    if (!resp.ok) throw new Error('Error GitHub HTTP ' + resp.status);
    const info = await resp.json();
    if (info.default_branch && !ghCfg.branch) { ghCfg.branch = info.default_branch; saveGh(); }
    return info;
  };

  const ghGetFile = async (path) => {
    const r = parseRepo();
    if (!r.token) {
      const rawUrl = `https://raw.githubusercontent.com/${r.owner}/${r.repo}/${encodeURIComponent(r.branch)}/${path}?_=${Date.now()}`;
      const resp = await fetch(rawUrl);
      if (resp.status === 404) return null;
      if (!resp.ok) throw new Error(`Error leyendo ${path} (HTTP ${resp.status})`);
      const ab = await resp.arrayBuffer();
      const u8 = new Uint8Array(ab);
      return { sha: null, b64: '', bytes: () => u8, text: () => new TextDecoder().decode(u8) };
    }
    const url = `https://api.github.com/repos/${r.owner}/${r.repo}/contents/${path}?ref=${encodeURIComponent(r.branch)}&_=${Date.now()}`;
    const resp = await fetch(url, { headers: ghHeaders(r.token) });
    if (resp.status === 404) return null;
    if (!resp.ok) throw new Error(`Error leyendo ${path} (HTTP ${resp.status})`);
    const data = await resp.json();
    let b64 = data.content || '';
    if (!b64 && data.sha) {
      const bResp = await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}/git/blobs/${data.sha}`, { headers: ghHeaders(r.token) });
      if (!bResp.ok) throw new Error(`Error leyendo blob ${path} (HTTP ${bResp.status})`);
      const bData = await bResp.json();
      b64 = bData.content || '';
    }
    return { sha: data.sha, b64, bytes: () => b64ToBytes(b64), text: () => b64ToStr(b64) };
  };

  const ghPutFile = async (path, contentB64, msg, knownSha = null) => {
    const r = parseRepo();
    let sha = knownSha;
    if (sha === null) {
      const cur = await ghGetFile(path);
      if (cur) sha = cur.sha;
    }
    const bodyObj = { message: msg, content: contentB64, branch: r.branch };
    if (sha) bodyObj.sha = sha;
    const resp = await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}/contents/${path}`, {
      method: 'PUT',
      headers: { ...ghHeaders(r.token), 'Content-Type': 'application/json' },
      body: J.stringify(bodyObj)
    });
    if (!resp.ok) {
      let detail = '';
      try { const j = await resp.json(); detail = j.message ? ' — ' + j.message : ''; } catch (e) {}
      throw new Error(`Error subiendo ${path} (HTTP ${resp.status}${detail})`);
    }
    return await resp.json();
  };

  // =========================================================================
  // HISTORICO DE PARTES (alimenta la pagina de estadisticas)
  // =========================================================================
  // Resumen de las fotos capturadas en la ultima grabacion, para que el usuario lo revise
  const resumenFotosGrabadas = () => {
    let t = '';
    if (recordFotosOk.length) t += `\n\n📸 Fotos guardadas en el preset (revísalas):\n- ${recordFotosOk.join('\n- ')}`;
    if (recordFotosKo.length) t += `\n\n⚠️ Fotos que NO se pudieron guardar:\n- ${recordFotosKo.join('\n- ')}`;
    return t;
  };

  const registrarParte = (extra = {}) => {
    try {
      const cData = cfg.cierre || {};
      let env = {};
      try { env = getPresetEnv(); } catch (e) { env = {}; }
      const k = cfg.date + '|' + cfg.activePreset;
      cfg.historico = Array.isArray(cfg.historico) ? cfg.historico : [];
      const prev = cfg.historico.find(x => x && x.k === k) || null;
      const ent = prev || { k };
      ent.fecha = cfg.date;
      ent.preset = cfg.activePreset;
      try { ent.lote = getLote(); } catch (e) {}
      ent.unidades = Number(calcTotalFabricado() || 0);
      ent.turnos = { t1: Number(cData.t1 || 0), t2: Number(cData.t2 || 0), t3: Number(cData.t3 || 0) };
      ent.nombreTurno = cData.nombreTurno || '';
      ent.mermas = { p: Number(cData.merma1 || 0), s: Number(cData.merma2 || 0), t: Number(cData.merma3 || 0) };
      ent.horaInicio = env.t1 || '';
      ent.horaFin = cData.horaFin || env.t2 || '';
      if (extra.envases != null) ent.envases = Number(extra.envases) || 0;
      if (extra.incidencias != null) ent.incidencias = Number(extra.incidencias) || 0;
      ent.ts = new Date().toISOString();
      ent.v = VERSION;
      if (!prev) cfg.historico.push(ent);
      if (cfg.historico.length > 800) cfg.historico = cfg.historico.slice(-800);
      saveCfg();
      addLog('ok', `📊 Parte registrado en el histórico (${ent.fecha} · ${ent.preset})`);
      return ent;
    } catch (e) {
      addLog('warn', '⚠️ No se pudo registrar el parte en el histórico: ' + e.message);
      return null;
    }
  };

  const syncPushToGitHub = async (statusFn) => {
    await ghTest(true);
    if (statusFn) statusFn('Subiendo presets.json...');
    const exportCfg = J.parse(J.stringify(cfg));
    delete exportCfg.loteManual;
    delete exportCfg.loteManualDate;
    delete exportCfg.envSession;
    await ghPutFile('presets.json', strToB64(J.stringify(exportCfg, null, 2)), 'Sync presets desde tablet');

    if (statusFn) statusFn('Subiendo historico.json...');
    const histOut = {
      version: 1,
      actualizado: new Date().toISOString(),
      partes: (cfg.historico || []).map(x => { const y = Object.assign({}, x); delete y.k; return y; })
    };
    await ghPutFile('historico.json', strToB64(J.stringify(histOut, null, 2)), 'Actualizar histórico de partes');

    if (statusFn) statusFn('Comprobando índice de fotos en GitHub...');
    let remoteIndex = {};
    let idxSha = null;
    const idxFile = await ghGetFile('fotos/index.json');
    if (idxFile) {
      idxSha = idxFile.sha;
      try { remoteIndex = J.parse(idxFile.text()) || {}; } catch (e) { remoteIndex = {}; }
    }

    const newIndex = {};
    let uploadedPhotos = 0;
    for (const sid of allSlotIds()) {
      const localPool = await getPool(sid);
      const remoteUids = new Set((remoteIndex[sid] || []).map(x => x.uid));
      newIndex[sid] = [];

      for (let i = 0; i < localPool.length; i++) {
        const item = localPool[i];
        const path = `fotos/${sid}/${item.uid}.jpg`;
        newIndex[sid].push({ uid: item.uid, name: item.name, type: item.type || 'image/jpeg', path });
        if (!remoteUids.has(item.uid)) {
          if (statusFn) statusFn(`Subiendo foto nueva (${sid} ${i + 1}/${localPool.length})...`);
          const bytes = new Uint8Array(item.buf);
          await ghPutFile(path, bytesToB64(bytes), `Foto ${sid} ${item.uid}`);
          uploadedPhotos++;
        }
      }
    }

    if (statusFn) statusFn('Actualizando fotos/index.json...');
    await ghPutFile('fotos/index.json', strToB64(J.stringify(newIndex, null, 2)), 'Actualizar índice de fotos', idxSha);
    return { uploadedPhotos };
  };

  const diagStamp = () => {
    const d = new Date();
    return `${d.getFullYear()}-${Z(d.getMonth() + 1)}-${Z(d.getDate())}_${Z(d.getHours())}${Z(d.getMinutes())}`;
  };

  // Sube el diagnostico con nombre fechado (historico) y ademas actualiza diagnostico_ultimo.json
  const syncPushLogToGitHub = async (statusFn) => {
    await ghTest(true);
    const snap = buildDiagnosticSnapshot();
    const txt = J.stringify(snap, null, 2);
    const stamp = diagStamp();
    const path = `logs/diagnostico_${stamp}.json`;
    if (statusFn) statusFn('Subiendo ' + path + '...');
    await ghPutFile(path, strToB64(txt), `Diagnóstico v${VERSION} ${stamp}`);
    if (statusFn) statusFn('Actualizando logs/diagnostico_ultimo.json...');
    await ghPutFile('logs/diagnostico_ultimo.json', strToB64(txt), `Diagnóstico v${VERSION} (último)`);
    addLog('ok', '☁️ Subido ' + path);
    return { snap, path, stamp, sizeKB: M.round(txt.length / 1024) };
  };

  const syncPushScriptToGitHub = async (file, statusFn) => {
    await ghTest(true);
    if (statusFn) statusFn('Leyendo archivo ' + file.name + '...');
    const txt = await file.text();
    if (!txt || txt.trim().length < 200) throw new Error('El archivo parece vacío o demasiado corto.');
    if (statusFn) statusFn('Subiendo ' + file.name + ' como script.js a GitHub...');
    await ghPutFile('script.js', strToB64(txt), 'Actualizar script.js (' + file.name + ')');
    try {
      const hub = J.parse(L['sv_hub'] || '{}') || {};
      const keyName = Object.keys(hub).find(k => /003|solved/i.test(k)) || 'Auto_Solved_003n';
      hub[keyName] = txt;
      L['sv_hub'] = J.stringify(hub);
    } catch (e) {}
    return { sizeKB: M.round(txt.length / 1024), txt };
  };

  const syncPullFromGitHub = async (statusFn) => {
    await ghTest(false);
    let presetsOk = false, downloadedPhotos = 0, scriptUpdated = false;

    if (statusFn) statusFn('Descargando presets.json...');
    const pFile = await ghGetFile('presets.json');
    if (pFile) {
      const parsed = J.parse(pFile.text());
      if (parsed && parsed.presets) {
        // Conservar el punto de la tirada y el lote del dia: traer presets del repo no debe perderlos
        const keepSession = cfg.envSession || null;
        const keepLast = cfg.envLast || null;
        const keepLote = cfg.loteManual || '';
        const keepLoteDate = cfg.loteManualDate || '';
        cfg = normalizeCfg(parsed, true);
        if (keepSession) cfg.envSession = keepSession;
        if (keepLast) cfg.envLast = keepLast;
        if (keepLote) { cfg.loteManual = keepLote; cfg.loteManualDate = keepLoteDate; }
        saveCfg();
        presetsOk = true;
        if (keepSession || keepLast) addLog('info', 'ℹ️ Sincronización: se conservó por dónde ibas en la tirada');
      }
    }

    if (statusFn) statusFn('Comprobando fotos/index.json...');
    const idxFile = await ghGetFile('fotos/index.json');
    if (idxFile) {
      const remoteIndex = J.parse(idxFile.text()) || {};
      const pullIds = [...new Set([...allSlotIds(), ...Object.keys(remoteIndex)])];
      for (const sid of pullIds) {
        const remoteList = remoteIndex[sid] || [];
        const localPool = await getPool(sid);
        const localMap = new Map(localPool.map(x => [x.uid, x]));
        const nextPool = [];

        for (let i = 0; i < remoteList.length; i++) {
          const meta = remoteList[i];
          if (localMap.has(meta.uid)) {
            nextPool.push(localMap.get(meta.uid));
            continue;
          }
          if (statusFn) statusFn(`Descargando foto (${sid} ${i + 1}/${remoteList.length})...`);
          const fObj = await ghGetFile(meta.path);
          if (fObj) {
            const bytes = fObj.bytes();
            const file = new File([bytes], meta.name || (meta.uid + '.jpg'), { type: meta.type || 'image/jpeg' });
            const thumb = await makeThumb(file);
            nextPool.push({
              uid: meta.uid,
              name: meta.name || (meta.uid + '.jpg'),
              type: meta.type || 'image/jpeg',
              buf: bytes.buffer,
              thumb,
              ts: Date.now()
            });
            downloadedPhotos++;
          }
        }
        await savePool(sid, nextPool);
      }
    }

    if (statusFn) statusFn('Comprobando script.js en el repositorio...');
    const sFile = await ghGetFile('script.js');
    if (sFile) {
      const remoteScript = sFile.text();
      if (remoteScript && remoteScript.length > 500) {
        try {
          const hub = J.parse(L['sv_hub'] || '{}') || {};
          const keyName = Object.keys(hub).find(k => /003|solved/i.test(k)) || 'Auto_Solved_003n';
          if (hub[keyName] !== remoteScript) {
            hub[keyName] = remoteScript;
            L['sv_hub'] = J.stringify(hub);
            scriptUpdated = true;
          }
        } catch (e) {}
      }
    }

    return { presetsOk, downloadedPhotos, scriptUpdated };
  };

  // =========================================================================
  // INTERFAZ VISUAL FLOTANTE + PASTILLA MINIMIZABLE
  // =========================================================================
  const E = (tag, txt, css) => {
    const e = D.createElement(tag);
    if (txt) e.textContent = txt;
    if (css) e.style.cssText = css;
    return e;
  };
  const BTN = (txt, bg, fn, extra = '') => {
    const b = E('button', txt, `background:${bg};color:#fff;border:0;padding:8px 10px;border-radius:6px;font-weight:bold;font-size:13px;cursor:pointer;${extra}`);
    b.onclick = fn;
    return b;
  };
  const INP = (type, val, ph = '', extra = '') => {
    const i = E('input', '', `flex:1;min-width:0;padding:6px;border:1px solid #cbd5e1;border-radius:5px;font-size:13px;background:#fff;color:#0f172a;${extra}`);
    i.type = type; i.value = val || ''; i.placeholder = ph;
    return i;
  };
  const ROW = (...els) => {
    const d = E('div', '', 'display:flex;gap:6px;align-items:center;margin:5px 0;flex-wrap:wrap');
    d.append(...els);
    return d;
  };

  const pill = E('div', '', 'position:fixed;bottom:72px;right:10px;z-index:99999;display:none;align-items:center;gap:4px;background:#0369a1;color:#fff;border:1.5px solid #e0f2fe;border-radius:999px;padding:5px 10px;font:bold 12px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);user-select:none');
  pill.id = PILL_ID;
  const pillOpenBtn = E('span', `⚡ v${VERSION} ▲`, 'cursor:pointer;padding-right:4px');
  const pillCloseBtn = E('span', '✕', 'cursor:pointer;background:rgba(255,255,255,.2);border-radius:50%;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:11px');
  pill.append(pillOpenBtn, pillCloseBtn);
  D.body.append(pill);

  const box = E('div', '', 'position:fixed;inset:6px 6px auto;z-index:99999;max-height:88vh;overflow:auto;background:#ffffff;color:#0f172a;border:2px solid #0284c7;border-radius:10px;padding:10px;font:13px/1.35 system-ui,sans-serif;box-shadow:0 10px 25px rgba(0,0,0,.28)');
  box.id = UI_ID;

  const minimizePanel = () => { box.style.display = 'none'; pill.style.display = 'flex'; };
  const restorePanel = () => { pill.style.display = 'none'; box.style.display = 'block'; render(); };
  const destroyAll = () => { stopFlag = true; box.remove(); pill.remove(); };

  pillOpenBtn.onclick = restorePanel;
  pillCloseBtn.onclick = destroyAll;

  const hdr = E('div', '', 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;gap:6px');
  const hdrBtns = E('div', '', 'display:flex;gap:5px;align-items:center');
  hdrBtns.append(
    BTN('— Minimizar', '#0284c7', minimizePanel, 'padding:4px 9px;font-size:12px'),
    BTN('✕', '#dc2626', destroyAll, 'padding:4px 9px;font-size:12px')
  );
  hdr.append(E('b', `Auto Solved Genérico (v${VERSION})`, 'font-size:14px;color:#0369a1'), hdrBtns);
  box.append(hdr);

  const tabsBar = E('div', '', 'display:flex;gap:3px;margin-bottom:8px');
  const body = E('div', '', 'max-height:52vh;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch');
  box.append(tabsBar, body);

  // Bloque plegable que recuerda si lo dejaste abierto o cerrado
  const FOLD = (titulo, id, ...hijos) => {
    const d = D.createElement('details');
    d.style.cssText = 'border:1px solid #cbd5e1;border-radius:7px;margin-bottom:6px;background:#fff;overflow:hidden';
    cfg.abiertos = cfg.abiertos || {};
    d.open = !!cfg.abiertos[id];
    const sm = D.createElement('summary');
    sm.style.cssText = 'cursor:pointer;padding:8px 9px;font-weight:800;font-size:12px;color:#0f172a;background:#f1f5f9;user-select:none';
    sm.textContent = titulo;
    d.append(sm);
    const inner = E('div', '', 'padding:7px 8px 8px 8px');
    for (const h of hijos) if (h) inner.append(h);
    d.append(inner);
    d.addEventListener('toggle', () => {
      cfg.abiertos = cfg.abiertos || {};
      cfg.abiertos[id] = d.open;
      saveCfg();
    });
    return d;
  };

  let showPresetEditor = false;
  let expandedPhotoSlot = null;

  const render = async () => {
    tabsBar.replaceChildren();
    body.replaceChildren();

    const mkTab = (id, label) => {
      const active = cfg.tab === id;
      return BTN(label, active ? '#0284c7' : '#e2e8f0', () => { cfg.tab = id; saveCfg(); render(); },
        `flex:1;color:${active ? '#fff' : '#334155'};padding:7px 2px;font-size:11px`);
    };
    tabsBar.append(
      mkTab('gen', '1.Inicio'),
      mkTab('env', '2.Envase'),
      mkTab('pho', '3.Fotos'),
      mkTab('end', '4.Cierre'),
      mkTab('gh', '☁️GH'),
      mkTab('log', '🔍Log')
    );

    // ---------------------------------------------------------------------
    // PESTAÑA 1: MOTOR GENÉRICO (GRABAR Y RELLENAR 100% AUTOMÁTICO)
    // ---------------------------------------------------------------------
    if (cfg.tab === 'gen') {
      const inSection = anyCards();
      const secTitle = inSection ? getSectionHeader() : '';
      const pData = getActivePresetData();
      const savedCount = Object.keys(pData).length;

      const pSel = E('select', '', 'flex:1;min-width:120px;padding:6px;border:1px solid #0284c7;border-radius:5px;font-weight:bold;background:#f0f9ff;color:#0369a1');
      Object.keys(cfg.presets).forEach(name => {
        const cnt = Object.keys(cfg.presets[name] || {}).length;
        const o = E('option', `${name} (${cnt})`);
        o.value = name; o.selected = cfg.activePreset === name;
        pSel.append(o);
      });
      pSel.onchange = () => { cfg.activePreset = pSel.value; saveCfg(); render(); };

      const newPresetBtn = BTN('+ Nuevo', '#0284c7', () => {
        const name = prompt('Nombre del nuevo Preset (ej. PET Aloe 0.5L, Bidones Zumo):')?.trim();
        if (!name) return;
        if (!cfg.presets[name]) cfg.presets[name] = {};
        cfg.activePreset = name;
        saveCfg(); render();
      }, 'padding:6px 9px;font-size:12px');

      const editPresetBtn = BTN(showPresetEditor ? 'Cerrar Editor' : '✏️ Editar', '#475569', () => {
        showPresetEditor = !showPresetEditor; render();
      }, 'flex:1;padding:6px 6px;font-size:11.5px');

      const renamePresetBtn = BTN('🏷️ Nombre', '#0369a1', () => {
        const oldName = cfg.activePreset;
        const newName = prompt('Nuevo nombre para este preset:', oldName)?.trim();
        if (!newName || newName === oldName) return;
        if (cfg.presets[newName] && !confirm(`Ya existe "${newName}". ¿Sobrescribirlo?`)) return;
        cfg.presets[newName] = cfg.presets[oldName];
        if (cfg.presetPos && cfg.presetPos[oldName]) { cfg.presetPos[newName] = cfg.presetPos[oldName]; delete cfg.presetPos[oldName]; }
        if (cfg.presetEnv && cfg.presetEnv[oldName]) { cfg.presetEnv[newName] = cfg.presetEnv[oldName]; delete cfg.presetEnv[oldName]; }
        delete cfg.presets[oldName];
        cfg.activePreset = newName;
        saveCfg(); render();
      }, 'flex:1;padding:6px 6px;font-size:11.5px');

      const newDayBtn = BTN('🔄 Nuevo día', '#0f766e', async () => {
        cfg.date = TODAY();
        cfg.loteManual = '';
        cfg.loteManualDate = '';
        cfg.cierre.t1 = ''; cfg.cierre.t2 = ''; cfg.cierre.t3 = '';
        cfg.cierre.horaFin = ''; cfg.cierre.cantTotal = '';
        cfg.cierre.merma1 = '0'; cfg.cierre.merma2 = '0'; cfg.cierre.merma3 = '0';
        cfg.envSession = null;
        saveCfg();
        render();
      }, 'flex:1;padding:6px 6px;font-size:11.5px');

      const delPresetBtn = BTN('🗑️', '#dc2626', () => {
        const names = Object.keys(cfg.presets);
        if (names.length <= 1) { alert('Debe quedar al menos un preset.'); return; }
        if (!confirm(`¿Borrar el preset "${cfg.activePreset}"?`)) return;
        delete cfg.presets[cfg.activePreset];
        if (cfg.presetPos) delete cfg.presetPos[cfg.activePreset];
        if (cfg.presetEnv) delete cfg.presetEnv[cfg.activePreset];
        cfg.activePreset = Object.keys(cfg.presets)[0];
        saveCfg(); render();
      }, 'padding:6px 8px;font-size:11.5px');

      body.append(ROW(pSel, newPresetBtn), ROW(editPresetBtn, renamePresetBtn, newDayBtn, delPresetBtn));

      // --- DATOS DEL DÍA ---
      const LBL = 'font-size:12px;font-weight:700;color:#0f172a;width:92px';
      const dInp = INP('date', cfg.date);
      const opInp = INP('text', cfg.operario, 'Op', 'max-width:52px;padding:5px');
      opInp.onchange = () => { cfg.operario = opInp.value.trim() || '286'; saveCfg(); };

      const codInp = INP('text', cfg.codProd || '', 'Ej: MAQ0037', 'font-weight:bold;text-transform:uppercase');
      codInp.oninput = () => { cfg.codProd = fixCod(codInp.value); saveCfg(); };
      codInp.onchange = () => { cfg.codProd = fixCod(codInp.value); codInp.value = cfg.codProd; saveCfg(); };

      const loteInp = INP('text', getLote(), 'Ej: 26121701', 'font-weight:bold');
      loteInp.oninput = loteInp.onchange = () => {
        cfg.loteManual = loteInp.value.trim();
        cfg.loteManualDate = cfg.date;
        saveCfg();
      };
      dInp.onchange = () => {
        cfg.date = dInp.value || TODAY();
        loteInp.value = getLote();
        saveCfg();
      };

      const peg = await getPegatina();
      const pegOk = !!(peg && peg.date === cfg.date);
      const pegInfo = E('span', pegOk ? '✅ Foto de hoy cargada' : '⚪ Sin foto de hoy',
        `flex:1;font-size:11.5px;font-weight:700;color:${pegOk ? '#15803d' : '#b45309'}`);
      const pegFile = E('input', '', 'display:none');
      pegFile.type = 'file'; pegFile.accept = 'image/*';
      pegFile.onchange = async () => {
        const f = pegFile.files && pegFile.files[0];
        if (!f) return;
        try { await savePegatina(f); } catch (e) { alert('No se pudo guardar la foto: ' + e.message); }
        render();
      };
      const pegBtn = BTN(pegOk ? '📷 Cambiar' : '📷 Hacer / subir foto', '#0284c7', () => pegFile.click(), 'padding:6px 9px;font-size:12px');

      const dayBox = E('div', '', 'border:2px solid #0284c7;border-radius:8px;padding:6px;margin:6px 0;background:#f0f9ff');
      dayBox.append(
        E('div', 'Datos de hoy (Orden de Producción)', 'font-weight:800;font-size:12.5px;color:#0369a1;margin-bottom:2px'),
        ROW(E('span', 'Cód. producto:', LBL), codInp),
        ROW(E('span', 'Lote:', LBL), loteInp),
        ROW(E('span', 'Pegatina bidón:', LBL), pegInfo, pegFile, pegBtn),
        ROW(E('span', 'Fecha:', 'font-size:12px;font-weight:600'), dInp, E('span', 'Op:', 'font-size:12px;font-weight:600'), opInp),
        E('div', 'Tª origen automática: 6.1–7.9 ºC', 'font-size:11px;color:#475569')
      );
      body.append(dayBox);

      const statusBox = E('div', '', 'font-size:12px;font-weight:600;color:#0369a1;margin:4px 0');
      body.append(statusBox);

      if (showPresetEditor) {
        const edBox = E('div', '', 'border:1px solid #94a3b8;border-radius:7px;padding:7px;margin:6px 0;background:#f8fafc;max-height:42vh;overflow:auto');
        edBox.append(E('div', `Editando Preset: "${cfg.activePreset}" (rangos: valor±margen, ej. 2.3±0.2)`, 'font-weight:bold;font-size:12px;color:#0f172a;margin-bottom:5px'));
        const keys = Object.keys(pData).sort();
        if (!keys.length) {
          edBox.append(E('div', 'Este preset está vacío. Usa "🔴 Grabar TODO (Auto 100%)" desde la lista de secciones.', 'font-size:12px;color:#64748b'));
        } else {
          keys.forEach(k => {
            const r = E('div', '', 'display:flex;gap:4px;align-items:center;margin:3px 0;border-bottom:1px dashed #e2e8f0;padding-bottom:2px');
            const inp = INP('text', pData[k], '', 'max-width:125px;padding:3px 5px;font-size:12px');
            inp.oninput = inp.onchange = () => { pData[k] = inp.value.trim(); saveCfg(); };
            const rm = BTN('×', '#dc2626', () => { delete pData[k]; saveCfg(); render(); }, 'padding:2px 6px;font-size:12px');
            r.append(E('span', k, 'flex:1;font-size:11px;color:#1e293b'), inp, rm);
            edBox.append(r);
          });
        }
        const expBtn = BTN('💾 Exportar Backup', '#0369a1', () => {
          const blob = new Blob([J.stringify(cfg, null, 2)], { type: 'application/json' });
          const a = D.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `Backup_Solved_${TODAY()}.json`;
          a.click();
          URL.revokeObjectURL(a.href);
        }, 'flex:1;padding:5px;font-size:11.5px');
        const impInp = E('input', '', 'display:none');
        impInp.type = 'file'; impInp.accept = '.json';
        impInp.onchange = async () => {
          const f = impInp.files && impInp.files[0];
          if (!f) return;
          try {
            const parsed = J.parse(await f.text());
            if (parsed && parsed.presets) {
              cfg = normalizeCfg(parsed, true);
              saveCfg();
              render();
              alert('✅ Presets restaurados correctamente.');
            }
          } catch (e) { alert('Archivo no válido: ' + e.message); }
        };
        const impBtn = BTN('📂 Importar Backup', '#475569', () => impInp.click(), 'flex:1;padding:5px;font-size:11.5px');
        edBox.append(ROW(expBtn, impInp, impBtn));
        body.append(edBox);
      }

      if (inSection) {
        body.append(E('div', 'Sección abierta: ' + (secTitle || 'Actual'), 'font-weight:bold;color:#0f766e;margin:4px 0'));
        body.append(ROW(
          BTN('🔴 Grabar sección', '#dc2626', async () => {
            const n = await recordCurrentSection();
            await render();
            alert(`✅ Grabados ${n} datos en "${cfg.activePreset}".` + resumenFotosGrabadas());
          }, 'flex:1'),
          BTN('▶ Rellenar sección', '#16a34a', async () => {
            if (!(await confirmPresetFit())) return;
            stopFlag = false;
            statusBox.textContent = 'Rellenando sección...';
            const failed = await applyPresetToCurrentSection(t => statusBox.textContent = t);
            statusBox.textContent = failed.length
              ? `⚠️ Revisa: ${failed.join(', ')}. Pulsa el disquete de Solved.`
              : '✅ Sección rellenada. Pulsa el disquete azul para guardar.';
          }, 'flex:1')
        ));
      } else {
        const recCount = buildAutoPlan('record').length;
        const fillCount = buildAutoPlan('fill').length;

        const queBox = E('div', '', 'border:1px solid #93c5fd;border-radius:7px;padding:7px 8px;margin:5px 0;background:#eff6ff');
        queBox.append(E('div', '¿Qué quieres que rellene?', 'font-weight:800;font-size:12px;color:#1e3a8a;margin-bottom:4px'));
        const casilla = (texto, valor, onch) => {
          const l = E('label', '', 'display:flex;align-items:flex-start;gap:7px;font-size:11.5px;font-weight:600;color:#1e293b;margin:3px 0;cursor:pointer');
          const i = E('input');
          i.type = 'checkbox';
          i.checked = !!valor;
          i.style.cssText = 'width:17px;height:17px;flex:0 0 auto;margin-top:1px';
          i.onchange = () => { onch(i.checked); saveCfg(); render(); };
          l.append(i, E('span', texto));
          return l;
        };
        queBox.append(
          casilla('Parte de inicio (datos, presiones, paneles, envases, control de inicio)',
            cfg.includeInicioInBatch, v => { cfg.includeInicioInBatch = v; }),
          casilla('Cierre (control final, incidencias, limpiezas, responsable)',
            cfg.includeCierreInBatch, v => { cfg.includeCierreInBatch = v; }),
          E('div', 'Los controles de envasado nunca se rellenan aquí: esos los haces tú desde la pestaña 2.',
            'font-size:10.5px;color:#1e40af;margin-top:4px')
        );
        body.append(queBox);

        body.append(E('div',
          savedCount
            ? `✅ Motor Genérico activo — Preset "${cfg.activePreset}" (${savedCount} datos). Detectadas ${recCount} secciones para grabar / ${fillCount} para rellenar.`
            : `ℹ️ Motor Genérico listo para cualquier formato. Detectadas ${recCount} secciones. Abre un parte ya hecho y pulsa "Grabar TODO".`,
          `font-size:11.5px;color:${savedCount ? '#166534' : '#1e40af'};background:${savedCount ? '#dcfce7' : '#dbeafe'};padding:6px;border-radius:6px;margin:4px 0`
        ));

        const runBatchUI = async (mode) => {
          if (mode === 'fill' && !(await confirmPresetFit())) return;
          stopFlag = false;
          const liveBar = E('div', '', 'display:flex;gap:6px;align-items:center');
          const liveTxt = E('span', mode === 'record' ? 'Iniciando grabación 100% automática...' : 'Iniciando rellenado 100% automático...', `flex:1;font-size:12px;font-weight:bold;color:${mode === 'record' ? '#b91c1c' : '#15803d'}`);
          const stopB = BTN('⏹ Parar', mode === 'record' ? '#64748b' : '#dc2626', () => { stopFlag = true; }, 'padding:5px 9px;font-size:12px');
          liveBar.append(liveTxt, stopB);
          tabsBar.style.display = 'none';
          body.replaceChildren(liveBar);
          let res = { n: 0, sections: 0, failedAll: [] };
          try { res = await runBatchSections(mode, t => { liveTxt.textContent = t; }); }
          catch (e) { addLog('err', 'EXCEPCIÓN: ' + e.message); alert('ERR: ' + e.message); }
          finally { forcedSec = ''; tabsBar.style.display = 'flex'; await render(); }
          setLastRun(mode === 'record' ? 'grabar-todo' : 'rellenar-todo', res.failedAll, { secciones: res.sections, ops: res.n, parado: !!stopFlag });
          const fotosTxt = (mode === 'record' ? resumenFotosGrabadas() : '')
            + (res.secDet ? `

🔢 Secuencia de envases aprendida de este parte: ${res.secDet.texto}.` : '')
            + (res.envAcum ? `

🧪 Parámetros de envasado grabados de ${res.envAcum.muestras} envasados.` + (res.envAcum.puestos.length ? `
Recorrido que han tenido:
- ${res.envAcum.puestos.join('\n- ')}
Revísalos y ajusta los márgenes a tu gusto en la pestaña 2.` : '') : '')
            + (res.secDet || res.envAcum ? `

Todo queda guardado en el preset "${cfg.activePreset}".` : '');
          const warn = (res.failedAll.length ? `\n\n⚠️ Revisa a mano (detalle en 🔍Log):\n- ${res.failedAll.slice(0, 15).join('\n- ')}` : '') + fotosTxt;
          if (stopFlag) alert((mode === 'record' ? 'Grabación' : 'Rellenado') + ' detenido.' + warn);
          else if (mode === 'record') alert(`✅ Grabación automática terminada: ${res.sections} secciones, ${res.n} datos en "${cfg.activePreset}".` + warn);
          else alert(`✅ Rellenadas y guardadas ${res.sections} secciones.` + warn);
        };

        body.append(
          ROW(BTN(`🔴 Grabar TODO Auto 100% [${recCount} secc.]`, '#dc2626', () => runBatchUI('record'), 'flex:1')),
          ROW(BTN(`🚀 Rellenar TODO Auto 100% [${fillCount} secc.]`, '#16a34a', () => runBatchUI('fill'), 'flex:1'))
        );
      }
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 2: CONTROL DE ENVASADO
    // ---------------------------------------------------------------------
    if (cfg.tab === 'env') {
      const env = getPresetEnv();
      const sv = () => saveCfg();
      const LB = 'font-size:12px;font-weight:600;width:92px';
      const SELCSS = 'flex:1;min-width:0;padding:6px;border:1px solid #cbd5e1;border-radius:5px;font-size:12.5px;background:#fff;color:#0f172a';

      const pSel = E('select', '', SELCSS + ';font-weight:bold;border-color:#0284c7;background:#f0f9ff;color:#0369a1');
      Object.keys(cfg.presets).forEach(name => { const o = E('option', name); o.value = name; o.selected = name === cfg.activePreset; pSel.append(o); });
      pSel.onchange = () => { cfg.activePreset = pSel.value; saveCfg(); render(); };

      const bSel = E('select', '', SELCSS + ';font-weight:bold');
      for (const k in ENV_BASES) { const o = E('option', ENV_BASES[k]); o.value = k; o.selected = env.base === k; bSel.append(o); }
      bSel.onchange = () => {
        const oldDef = envBaseDefaults(env.base), nb = bSel.value, def = envBaseDefaults(nb);
        env.base = nb;
        for (const k in def) if (!env.p[k] || env.p[k] === oldDef[k]) env.p[k] = def[k];
        if (nb === 'bidones') env.m = 'bi'; else if (String(env.m).toLowerCase() === 'bi') env.m = '30';
        saveCfg(); render();
      };

      body.append(
        ROW(E('span', 'Preset:', LB), pSel),
        ROW(E('span', 'Tipo:', LB), bSel)
      );

      const dI = INP('date', cfg.date); dI.onchange = () => { cfg.date = dI.value || TODAY(); sv(); };
      const t1I = INP('time', env.t1); t1I.oninput = t1I.onchange = () => { env.t1 = t1I.value.trim(); sv(); };
      const t2I = INP('time', env.t2); t2I.oninput = t2I.onchange = () => { env.t2 = t2I.value.trim(); cfg.cierre.horaFin = env.t2; sv(); };
      const e1I = INP('number', env.e1, 'Desde'); e1I.oninput = e1I.onchange = () => { env.e1 = e1I.value.trim(); sv(); };
      const e2I = INP('number', env.e2, 'Total'); e2I.oninput = e2I.onchange = () => { env.e2 = e2I.value.trim(); sv(); };
      const mI = INP('text', env.m, 'bi o paso'); mI.oninput = mI.onchange = () => { env.m = mI.value.trim(); sv(); };

      const pmRow = (label, get, set, ph, lcss) => {
        const [cv, mv] = splitPM(get());
        const vI = INP('text', cv, ph, 'font-size:12.5px;min-width:60px');
        const gI = INP('text', mv, 'margen', 'max-width:64px;font-size:12.5px');
        vI.inputMode = gI.inputMode = 'decimal';
        const hint = E('span', rangeTxt(cv, mv), 'font-size:11px;color:#0f766e;width:100%;padding-left:4px');
        const upd = () => {
          const v = vI.value.trim().replace(',', '.'), g = gI.value.trim().replace(',', '.');
          set(v ? (g && parseFloat(g) > 0 ? v + '±' + g : v) : '');
          hint.textContent = rangeTxt(v, g);
          sv();
        };
        vI.oninput = vI.onchange = gI.oninput = gI.onchange = upd;
        return ROW(E('span', label, lcss), vI, E('span', '±', 'font-weight:700'), gI, hint);
      };

      const jSel = E('select', '', SELCSS + ';max-width:96px;font-weight:bold');
      [5, 10, 15, 20, 30].forEach(mins => {
        const o = E('option', `+${mins} min`);
        o.value = String(mins);
        o.selected = Number(cfg.envJumpMin || 15) === mins;
        jSel.append(o);
      });
      jSel.onchange = () => { cfg.envJumpMin = Number(jSel.value) || 15; sv(); };

      const autoNowChk = E('input');
      autoNowChk.type = 'checkbox';
      autoNowChk.checked = cfg.envAutoNow !== false;
      autoNowChk.onchange = () => { cfg.envAutoNow = autoNowChk.checked; sv(); };
      const autoNowLbl = E('label', '', 'display:flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:#0f766e;cursor:pointer');
      autoNowLbl.append(autoNowChk, E('span', 'Hora fin = actual si es más tarde'));

      const sessKey = () => `${parteId()}|${cfg.date}|${cfg.activePreset}|${env.e1}|${env.e2}|${env.m}`;
      const resetSessIfChanged = () => {
        if (cfg.envSession && cfg.envSession.key !== sessKey()) { cfg.envSession = null; sv(); }
      };
      e1I.addEventListener('change', resetSessIfChanged);
      e2I.addEventListener('change', resetSessIfChanged);
      mI.addEventListener('change', resetSessIfChanged);

      body.append(
        ROW(E('span', 'Fecha/Horas:', LB), dI, t1I, t2I),
        ROW(E('span', 'Salto semiauto:', LB), jSel, autoNowLbl),
        ROW(E('span', 'Desde/Tot/Paso:', LB), e1I, e2I, mI),
        ROW(E('span', 'Pausa envases (s):', LB), (() => { const pI = INP('number', String(cfg.envPause ?? 4), '4', 'max-width:70px'); pI.oninput = pI.onchange = () => { cfg.envPause = M.max(1, +pI.value || 4); saveCfg(); }; return pI; })()),
        pmRow('Peso hoy (kg):', () => env.peso, v => { env.peso = v; }, env.base === 'bidones' ? 'Ej: 280.6' : 'Vacío = ' + (env.base === 'bib20' ? '20.3±0.3' : '10.2±0.2'), LB + ';font-weight:700;color:#0369a1')
      );

      const pBox = E('div', '', '');
      ENV_PARAMS.filter(pr => !(pr.bib && env.base === 'bidones') && !(pr.bidones && env.base !== 'bidones')).forEach(pr => {
        let el;
        if (pr.chip) {
          el = E('select', '', SELCSS);
          [['', '— no tocar —'], ...pr.chip.map(x => [x, x === 'ALT' ? 'Alternar A / B' : x])].forEach(([v, t]) => {
            const o = E('option', t); o.value = v; o.selected = (env.p[pr.id] || '') === v; el.append(o);
          });
          el.onchange = () => { env.p[pr.id] = el.value; sv(); };
        } else {
          pBox.append(pmRow(pr.name + ':', () => env.p[pr.id], v => { env.p[pr.id] = v; }, pr.ph.replace(/^Ej: /, '').replace(/-.*$/, ''), 'font-size:12px;width:150px'));
          return;
        }
        pBox.append(ROW(E('span', pr.name + ':', 'font-size:12px;width:150px'), el));
      });
      body.append(FOLD('⚙️ Parámetros de envasado (valor ± margen)', 'env_params', pBox));

      // Corregir un dato ya rellenado en todos los controles de envasado
      const corrBox = E('div');
      corrBox.append(E('div', 'Cambia UN dato en todos los controles de envasado que ya estén rellenados. No toca nada más.',
        'font-size:11px;color:#475569;margin-bottom:6px'));
      const corrSel = D.createElement('select');
      corrSel.style.cssText = 'width:100%;padding:7px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:5px';
      const opciones = [{ id: '__peso', nombre: 'Peso del envase' }]
        .concat(ENV_PARAMS.filter(pr => !pr.chip).map(pr => ({ id: pr.id, nombre: pr.name })));
      for (const o of opciones) {
        const op = D.createElement('option');
        op.value = o.id;
        op.textContent = o.nombre;
        corrSel.append(op);
      }
      const corrVal = INP('text', '', 'Valor nuevo: 200 · 200±0.2 · 199.8-200.2');
      corrVal.style.cssText += ';margin-bottom:5px';
      const corrEstado = E('div', '', 'font-size:11.5px;font-weight:600;color:#0369a1;margin:4px 0;min-height:14px');
      corrBox.append(corrSel, corrVal, corrEstado);
      corrBox.append(BTN('🔧 Corregir ese dato en todos los envasados', '#b45309', async () => {
        const elegido = opciones.find(o => o.id === corrSel.value);
        const txt = String(corrVal.value || '').trim();
        if (!txt) { alert('Escribe primero el valor nuevo.'); return; }
        const que = elegido.id === '__peso'
          ? { nombre: 'Peso del envase', test: c => c.kind !== 'file' && !paramFor(c) && isPesoLabel(U(c.label)) }
          : { nombre: elegido.nombre, test: c => { const pr = paramFor(c); return !!pr && pr.id === elegido.id; } };
        const ej = resolveRange(txt, true, null);
        if (!confirm(`Voy a cambiar "${que.nombre}" en TODOS los controles de envasado de este parte.\n\n` +
          `Valor nuevo: ${txt}` + (String(ej) !== txt ? ` (por ejemplo ${ej})` : '') + `\n\n` +
          `No se toca ningún otro dato.\n\nAceptar = corregir\nCancelar = dejarlo como está`)) return;
        stopFlag = false;
        corrEstado.textContent = 'Corrigiendo...';
        const r = await corrigeDatoEnEnvasados(que, txt, t => { corrEstado.textContent = t; });
        corrEstado.textContent = `Corregidos ${r.cambiados} de ${r.total}.`;
        await render();
        if (r.aviso) { alert('⚠️ ' + r.aviso); return; }
        alert(`🔧 ${que.nombre} corregido en ${r.cambiados} de ${r.total} controles de envasado.` +
          (r.fallos.length ? `\n\nNo pude en ${r.fallos.length}:\n- ${r.fallos.slice(0, 8).join('\n- ')}` : ''));
      }, 'width:100%;padding:9px;font-size:12px'));
      body.append(FOLD('🔧 Corregir un dato ya puesto', 'env_corregir', corrBox));

      const cards = getCards();
      if (cards.length) {
        body.append(ROW(BTN('🔴 Grabar este envase al preset', '#dc2626', async () => {
          const n = await recordEnvSection(env);
          await render();
          alert(n ? `✅ Grabados ${n} datos de envasado en "${cfg.activePreset}".` : 'No hay datos contestados.');
        }, 'flex:1')));
      } else {
        body.append(E('div', 'Abre una sección de "CONTROL DE ENVASADO" en Solved antes de pulsar Siguientes dos o Todo automático.', 'font-size:12px;color:#b45309;background:#fef3c7;padding:6px;border-radius:6px;margin:4px 0'));
      }

      const buildEnvSeq = () => {
        const a = M.max(1, +env.e1 || 1);
        const b = M.max(a, +env.e2 || a);
        const bi = String(env.m).toLowerCase() === 'bi';
        const sp = M.max(1, +env.m || 1);
        const sq = [];
        for (let v = a; v <= b;) {
          sq.push(v);
          v = bi ? (v & 1 ? v + 1 : v + 9) : v + sp;
        }
        return { a, b, bi, sp, sq };
      };

      const inspectCurrentEnvSection = () => {
        let envNum = null;
        let timeSec = null;
        let filledParams = 0;
        for (const c of getCards()) {
          if (c.kind === 'file') continue;
          const u = c.cLbl;
          const pr = paramFor(c);
          const v = String(readCardCurrentValue(c) || '').trim();
          if (!v) continue;
          if (!pr && /ENVASE/.test(u) && !isPesoLabel(u)) {
            const mNum = v.match(/\d+/);
            if (mNum) envNum = +mNum[0];
          } else if (!pr && /HORA/.test(u)) {
            const mTime = v.match(/(\d{1,2}):(\d{2})/);
            if (mTime) timeSec = (+mTime[1]) * 3600 + (+mTime[2]) * 60;
          } else if (pr || isPesoLabel(u) || (c.label in env.f) || (u in env.f)) {
            filledParams++;
          }
        }
        // Solo se considera ya rellena si hay >= 2 parámetros de proceso cubiertos (evita falsos positivos si Solved autonumera el envase)
        return { envNum, timeSec, filledParams, isAlreadyFilled: filledParams >= 2 };
      };

      const syncHoraFinAuto = (minSec = null) => {
        const baseSec = toSec(env.t1 || '08:00');
        let targetRel = relSec(toSec(env.t2 || env.t1 || '08:00'), baseSec);
        if (cfg.envAutoNow !== false) {
          const nowRel = relSec(toSec(NOW_HHMM()), baseSec);
          if (nowRel > targetRel) targetRel = nowRel;
        }
        if (minSec !== null && !isNaN(Number(minSec))) {
          const minRel = relSec(((Number(minSec) % 86400) + 86400) % 86400, baseSec);
          if (minRel > targetRel) targetRel = minRel;
        }
        const finalStr = fromSec(targetRel);
        if (finalStr !== env.t2) {
          env.t2 = finalStr;
          cfg.cierre.horaFin = finalStr;
          if (t2I && t2I.isConnected) t2I.value = finalStr;
          sv();
        }
        return env.t2;
      };

      const saveEnvSectionSafe = async (stopBtn, ev) => {
        stopBtn.textContent = `💾 Guardando envase ${ev}...`;
        await W(450);
        await waitIdle(10000);
        const saved = await saveSection();
        if (saved) {
          await waitIdle(8000);
          addLog('ok', `💾 Envase #${ev} guardado`);
        } else {
          addLog('info', `ℹ️ Envase #${ev}: sin botón Guardar visible (guardado automático de Solved)`);
        }
        return saved;
      };

      const openNextEnvSection = async (stopBtn, label) => {
        // Solved a veces devuelve al indice tras guardar: reentrar en la ultima seccion de envasado y seguir
        if (!anyCards() && onIndexPage()) {
          addLog('info', `↩️ Solved volvió a la lista de Secciones; reentrando para abrir ${label}`);
          stopBtn.textContent = `⏹ PARAR — Volviendo a la sección de envasado...`;
          const envItems = findSectionListItems(null, true).filter(it => ENV_SEC_RE.test(it.title));
          if (!envItems.length) {
            addLog('err', `❌ No se pudo abrir ${label}: no hay ninguna sección de "CONTROL DE ENVASADO" en la lista`);
            alert('No encuentro ninguna sección de "CONTROL DE ENVASADO" en la lista. Ábrela a mano y vuelve a pulsar.');
            return false;
          }
          const backTo = envItems[envItems.length - 1];
          backTo.card.scrollIntoView({ block: 'center' });
          await W(250);
          backTo.link.click();
          for (let k = 0; k < 40 && !stopFlag; k++) {
            if (anyCards()) break;
            await W(250);
          }
          await waitIdle(8000);
          await W(450);
          if (!anyCards()) {
            addLog('err', `❌ No se pudo abrir ${label}: la sección de envasado no cargó al reentrar`);
            alert('No pude volver a entrar en la sección de envasado. Ábrela a mano y vuelve a pulsar.');
            return false;
          }
          addLog('ok', `↩️ Reentrado en "${backTo.title}"`);
        }
        const addBtn = QA('button, a, div, span').reverse().find(x => x.offsetWidth && !inPanel(x) && x.children.length < 3 && /adir secc/i.test(T(x)));
        if (!addBtn) {
          addLog('err', `❌ No se pudo abrir ${label}: no se encontró el botón "Añadir sección"`);
          alert('No se encontró el botón Añadir sección');
          return false;
        }
        const u0 = location.href;
        const firstCard0 = Q(CARD_SEL);
        stopBtn.textContent = `⏹ PARAR — Abriendo ${label}...`;
        addBtn.scrollIntoView({ block: 'center' });
        await W(250);
        (addBtn.closest('button, a') || addBtn).click();
        for (let k = 0; k < 30 && !stopFlag; k++) {
          await W(250);
          if (location.href !== u0 || (firstCard0 && !firstCard0.isConnected)) break;
        }
        for (let k = 0; k < 32 && !stopFlag; k++) {
          if (anyCards()) break;
          await W(250);
        }
        await waitIdle(8000);
        await W(450);
        if (!stopFlag) await expandAllCardsIfNeeded(false);
        const okOpen = !stopFlag && anyCards();
        if (!okOpen && !stopFlag) addLog('err', `❌ No se pudo abrir ${label}: la sección nueva no cargó controles a tiempo`);
        return okOpen;
      };

      const runEnv = async (semiTwo) => {
        if (!anyCards()) { alert('Abre primero una sección de "CONTROL DE ENVASADO" en Solved.'); return; }
        if (!(await confirmPresetFit())) return;
        syncHoraFinAuto();
        saveCfg();
        const { a, b, bi, sq } = buildEnvSeq();
        const key = sessKey();
        const jumpSec = M.max(1, Number(cfg.envJumpMin || 15)) * 60;
        const insp = inspectCurrentEnvSection();

        // Aviso previo: parametros que esta seccion pide y que el preset activo tiene vacios
        const faltan = [];
        for (const c of getCards()) {
          if (c.kind === 'file') continue;
          const u = U(c.label);
          const pr = paramFor(c);
          if (pr) {
            if (!pr.chip && !String(env.p[pr.id] || '').trim()) faltan.push(pr.name);
          } else if (isPesoLabel(u)) {
            const pesoDef = env.peso || (env.base === 'bib20' ? '20.0-20.6' : env.base === 'bib10' ? '10.0-10.4' : '');
            if (!String(pesoDef).trim()) faltan.push('Peso hoy (kg)');
          }
        }
        const faltanUniq = [...new Set(faltan)];
        if (faltanUniq.length) {
          if (!confirm(`Faltan estos valores en la pestaña 2 para el preset "${cfg.activePreset}":\n\n- ${faltanUniq.join('\n- ')}\n\nSi sigues, esas casillas quedarán sin rellenar.\n\nAceptar = seguir igualmente\nCancelar = ir a ponerlos`)) {
            addLog('warn', `⚠️ Envasado cancelado: faltan en "${cfg.activePreset}": ${faltanUniq.join(', ')}`);
            await render();
            return;
          }
          addLog('warn', `⚠️ Se arranca con parámetros vacíos: ${faltanUniq.join(', ')}`);
        }

        const s1 = toSec(env.t1);
        let s2 = toSec(env.t2);
        if (s2 < s1) s2 += 86400;

        let startIdx = 0;
        let prevV = 0;
        let baseLastSec = null;
        let needNewForFirst = false;
        let startReason = '';

        // Marca del último envase del día, independiente de la clave de sesión:
        // sobrevive a cambios de rango y a las sincronizaciones con GitHub
        const lastMark = (cfg.envLast && cfg.envLast.date === cfg.date &&
          cfg.envLast.preset === cfg.activePreset && cfg.envLast.parte === parteId())
          ? cfg.envLast : null;

        // Ambos modos ("Siguientes dos" y "Todo automático") respetan la sesión activa y evitan sobrescribir envases ya rellenos
        const hasValidSess = !!(cfg.envSession && cfg.envSession.key === key);
        if (hasValidSess) {
          startReason = 'sesion';
          startIdx = Number(cfg.envSession.nextIdx || 0);
          prevV = Number(cfg.envSession.lastEv || 0);
          const sessSec = Number(cfg.envSession.lastSec);
          if (!isNaN(sessSec)) baseLastSec = relSec(((sessSec % 86400) + 86400) % 86400, s1);
          needNewForFirst = insp.isAlreadyFilled;
          // Si el usuario avanzó manualmente más envases en pantalla, resincronizar desde la pantalla actual
          if (insp.isAlreadyFilled && insp.envNum !== null && insp.envNum !== prevV) {
            startReason = 'sesion+pantalla';
            const nextPos = sq.findIndex(v => v > insp.envNum);
            startIdx = nextPos === -1 ? sq.length : nextPos;
            prevV = insp.envNum;
            if (insp.timeSec !== null) baseLastSec = relSec(insp.timeSec, s1);
          }
        } else if (insp.isAlreadyFilled) {
          // Sin sesión guardada pero la sección abierta ya tiene >= 2 parámetros rellenos: no sobrescribirla
          startReason = 'pantalla-rellena';
          needNewForFirst = true;
          if (insp.envNum !== null) {
            const nextPos = sq.findIndex(v => v > insp.envNum);
            startIdx = nextPos === -1 ? sq.length : nextPos;
            prevV = insp.envNum;
          } else {
            startIdx = M.min(1, sq.length);
          }
          baseLastSec = relSec(insp.timeSec !== null ? insp.timeSec : toSec(NOW_HHMM()), s1);
        } else if (lastMark && Number(lastMark.ev) > 0) {
          // Sin sesión y con la sección en pantalla vacía: usar la marca del último envase del día
          const nextPos = sq.findIndex(v => v > Number(lastMark.ev));
          const propIdx = nextPos === -1 ? sq.length : nextPos;
          if (propIdx >= sq.length) {
            cfg.envSession = null;
            sv();
            alert(`✅ La última marca de hoy dice que ya llegaste al envase ${lastMark.ev}, final de la tirada.`);
            await render();
            return;
          }
          const propEv = sq[propIdx];
          const horaTxt = lastMark.hhmm ? ` a las ${lastMark.hhmm}` : '';
          if (!confirm(`No tengo la sesión guardada, pero hoy ibas por el envase ${lastMark.ev}${horaTxt}.\n\n¿Sigo desde el envase ${propEv}?\n\nAceptar = seguir desde ${propEv}\nCancelar = no hacer nada`)) {
            await render();
            return;
          }
          startReason = 'marca-ultimo-envase';
          startIdx = propIdx;
          prevV = Number(lastMark.ev);
          needNewForFirst = insp.isAlreadyFilled;
          baseLastSec = relSec(lastMark.sec != null ? Number(lastMark.sec) : toSec(NOW_HHMM()), s1);
        } else {
          // Ni sesión, ni pantalla rellena, ni marca del día: no empezar la tirada de cero por mi cuenta
          if (!confirm(`No sé por dónde va la tirada: no hay sesión guardada y la sección en pantalla está vacía.\n\n¿Empiezo desde el primer envase (${sq[0]}) a las ${env.t1}?\n\nSi ibas por la mitad: pulsa Cancelar, abre la última sección ya rellenada y vuelve a pulsar.`)) {
            addLog('warn', '⚠️ Envasado cancelado: no se pudo determinar por dónde iba la tirada');
            await render();
            return;
          }
          startReason = 'desde-cero-confirmado';
          startIdx = 0;
          needNewForFirst = false;
          baseLastSec = null;
        }

        if (startIdx >= sq.length) {
          cfg.envSession = null;
          sv();
          alert(`✅ Ya completaste toda la tirada (${sq.length} envases). Se reinicia el contador para la próxima vez.`);
          await render();
          return;
        }

        const endIdx = semiTwo ? M.min(sq.length, startIdx + 2) : sq.length;
        const firstEv = sq[startIdx];
        const isFirstTwin = !!(bi && !(firstEv & 1) && prevV === firstEv - 1);

        let curT = s1;
        if (baseLastSec !== null) {
          if (isFirstTwin) {
            curT = baseLastSec + 70 + M.round(M.random() * 30);
          } else if (semiTwo) {
            curT = baseLastSec + jumpSec;
          } else {
            const remSpan = s2 - baseLastSec;
            if (remSpan > 60 && b > prevV) {
              const propT = baseLastSec + ((firstEv - prevV) / (b - prevV)) * remSpan;
              curT = M.max(baseLastSec + 60, M.round(propT));
            } else {
              curT = baseLastSec + jumpSec;
            }
          }
        }
        const remStartT = curT;
        const remStartEv = firstEv;
        const remDt = M.max(0, s2 - remStartT);

        stopFlag = false;
        const failedEnv = [];
        const stopBtn = BTN('⏹ PARAR', '#dc2626', () => { stopFlag = true; }, 'flex:1');
        tabsBar.style.display = 'none';
        body.replaceChildren(ROW(stopBtn));

        let doneCount = 0;
        let lastDoneEv = prevV;
        let lastDoneSec = curT;
        let completedAll = false;

        try {
          for (let i = startIdx; i < endIdx; i++) {
            if (stopFlag) break;
            const ev = sq[i];

            if (i === startIdx && needNewForFirst) {
              const okOpen = await openNextEnvSection(stopBtn, `envase ${ev}`);
              if (!okOpen) break;
            }

            if (i > startIdx) {
              const isTwin = !!(bi && !(ev & 1) && prevV === ev - 1);
              if (isTwin) {
                curT += 70 + M.round(M.random() * 30);
              } else if (semiTwo) {
                curT += jumpSec;
              } else if (remDt > 60 && b > remStartEv) {
                const tg = remStartT + ((ev - remStartEv) / (b - remStartEv)) * remDt;
                curT = M.max(curT + 60, M.round(tg + (M.random() * 2 - 1) * M.min(60, remDt / 20)));
              } else {
                const jitter = M.round((M.random() * 2 - 1) * M.min(90, jumpSec * 0.15));
                curT += M.max(75, jumpSec + jitter);
              }
            }

            prevV = ev;
            const tm = fromSec(curT);
            stopBtn.textContent = `⏹ PARAR — Envase ${ev} (${tm})`;
            await expandAllCardsIfNeeded(false);
            await fillEnvasadoBlock(ev, tm, i, env, failedEnv);
            if (stopFlag) break;

            // Guardar el envase ANTES de marcarlo como completado en sesión
            const savedOk = await saveEnvSectionSafe(stopBtn, ev);
            const domOk = savedOk || inspectCurrentEnvSection().isAlreadyFilled;
            if (!domOk) {
              failedEnv.push(`Envase #${ev} (no se pudo confirmar guardado)`);
              addLog('warn', `⚠️ Envase #${ev}: sin confirmación de guardado; sesión no avanzada`);
              break;
            }

            doneCount++;
            lastDoneEv = ev;
            lastDoneSec = curT;

            // Marcar progreso tras confirmar el guardado para poder alternar o reanudar sin saltarse envases
            const secNorm = ((lastDoneSec % 86400) + 86400) % 86400;
            cfg.envSession = {
              key,
              nextIdx: i + 1,
              lastEv: lastDoneEv,
              lastSec: secNorm
            };
            cfg.envLast = {
              date: cfg.date,
              preset: cfg.activePreset,
              parte: parteId(),
              ev: lastDoneEv,
              sec: secNorm,
              hhmm: fromSec(lastDoneSec)
            };
            sv();

            const isLastInRun = semiTwo ? (i === endIdx - 1) : (i === sq.length - 1);
            if (i === sq.length - 1 && !stopFlag) completedAll = true;
            if (stopFlag || isLastInRun) break;

            const pausa = M.max(1, +(cfg.envPause ?? 4) || 4);
            for (let sLeft = pausa; sLeft > 0 && !stopFlag; sLeft--) {
              stopBtn.textContent = `⏹ PARAR — Envase ${ev} guardado. Siguiente en ${sLeft} s`;
              await W(1000);
            }
            if (stopFlag) break;
            const okNext = await openNextEnvSection(stopBtn, `envase ${sq[i + 1]}`);
            if (!okNext) break;
          }
        } catch (e) {
          addLog('err', 'ERR envasado: ' + e.message);
          alert('ERR envasado: ' + e.message);
        } finally {
          if (doneCount > 0) syncHoraFinAuto(lastDoneSec);
          if (completedAll) {
            cfg.envSession = null;
            sv();
          }
          tabsBar.style.display = 'flex';
          await render();
        }

        registrarParte({
          envases: cfg.envSession ? cfg.envSession.nextIdx : sq.length,
          incidencias: [...new Set(failedEnv)].length
        });
        setLastRun(semiTwo ? 'envasado-siguientes-dos' : 'envasado-todo', [...new Set(failedEnv)], { hechos: doneCount, ultimoEnvase: lastDoneEv, ultimaHora: fromSec(lastDoneSec), parado: !!stopFlag, completado: completedAll, motivoArranque: startReason, arrancoEnEnvase: sq[startIdx], secuencia: sq, huboSesion: hasValidSess, pantallaRellena: insp.isAlreadyFilled, envaseEnPantalla: insp.envNum, parametrosVacios: faltanUniq });
        if (failedEnv.length) alert('⚠️ Revisa:\n- ' + [...new Set(failedEnv)].join('\n- '));
        else if (doneCount > 0 && !stopFlag) {
          const left = sq.length - (cfg.envSession ? cfg.envSession.nextIdx : sq.length);
          addLog('ok', `✅ ${semiTwo ? 'Siguientes dos' : 'Envasado'} completado (último: #${lastDoneEv} a las ${fromSec(lastDoneSec)}). Restantes: ${left}`);
        }
      };

      if (cfg.envSession && cfg.envSession.key === sessKey()) {
        const sessTxt = E('span', `⏯ Último: #${cfg.envSession.lastEv} (${fromSec(cfg.envSession.lastSec)}) · próx. +${cfg.envJumpMin || 15} min`, 'flex:1;font-size:11.5px;font-weight:600;color:#0369a1');
        const sessResetBtn = BTN('↺ Reiniciar', '#64748b', () => { cfg.envSession = null; sv(); render(); }, 'padding:4px 7px;font-size:11px');
        const sessBox = E('div', '', 'display:flex;align-items:center;gap:6px;background:#e0f2fe;padding:5px 7px;border-radius:6px;margin:4px 0');
        sessBox.append(sessTxt, sessResetBtn);
        body.append(sessBox);
      }

      const twoBtn = BTN('▶▶ Siguientes dos', '#0284c7', () => runEnv(true), 'flex:1');
      const goBtn = BTN('▶ Todo automático', '#16a34a', () => runEnv(false), 'flex:1');
      body.append(ROW(twoBtn, goBtn));
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 3: BANCO DE FOTOS ALEATORIAS
    // ---------------------------------------------------------------------
    if (cfg.tab === 'pho') {
      body.append(E('div', 'Sube 10 o más fotos en cada grupo. Se comprimen solas para que no pesen y suban al instante.',
        'font-size:11.5px;color:#334155;background:#f1f5f9;padding:6px;border-radius:6px;margin-bottom:6px'));

      // --- Variante: solo cambia las fotos del filtro de malla del control final ---
      const varBox = E('div', '', 'border:1px solid #bfdbfe;border-radius:7px;padding:7px;margin-bottom:7px;background:#eff6ff');
      varBox.append(E('div', '🍋 Variante para "Control Final — Filtro de malla"', 'font-weight:800;font-size:12px;color:#1d4ed8;margin-bottom:4px'));
      const vSel = E('select', '', 'flex:1;padding:5px;border:1px solid #93c5fd;border-radius:5px;font-size:12px;background:#fff');
      const optBase = E('option', 'Común (sin variante)');
      optBase.value = '';
      if (!cfg.variante) optBase.selected = true;
      vSel.append(optBase);
      for (const vv of (cfg.variantes || [])) {
        const o = E('option', vv);
        o.value = vv;
        if (vv === cfg.variante) o.selected = true;
        vSel.append(o);
      }
      vSel.onchange = () => { cfg.variante = vSel.value; saveCfg(); render(); };
      const vNewBtn = BTN('+ Nueva', '#1d4ed8', () => {
        const n = (prompt('Nombre de la variante (ej: naranja):') || '').trim();
        if (!n) return;
        cfg.variantes = cfg.variantes || [];
        if (!cfg.variantes.includes(n)) cfg.variantes.push(n);
        cfg.variante = n;
        saveCfg();
        render();
      }, 'padding:5px 8px;font-size:11.5px');
      const vDelBtn = BTN('🗑️', '#dc2626', () => {
        if (!cfg.variante) { alert('No hay ninguna variante seleccionada.'); return; }
        if (!confirm(`¿Quitar la variante "${cfg.variante}" de la lista?\n\nLas fotos que subiste en ella se quedan guardadas.`)) return;
        cfg.variantes = (cfg.variantes || []).filter(x => x !== cfg.variante);
        cfg.variante = '';
        saveCfg();
        render();
      }, 'padding:5px 7px;font-size:11.5px');
      varBox.append(ROW(vSel, vNewBtn, vDelBtn));
      varBox.append(E('div', 'Solo decide de dónde salen las fotos del filtro de malla final. Si la variante no tiene fotos propias, se usan las comunes. El resto de ranuras no cambia.',
        'font-size:10.5px;color:#1e3a8a;margin-top:3px'));
      body.append(FOLD('🍋 Variante de fruta (filtro malla final)', 'pho_var', varBox));

      // --- Lotes de envase del preset activo ---
      const pLot = (cfg.presets || {})[cfg.activePreset] || null;
      const lotKeys = pLot ? envLoteKeys(pLot) : [];
      if (lotKeys.length) {
        const lotBox = E('div', '', 'border:1px solid #fcd34d;border-radius:7px;padding:7px;margin-bottom:7px;background:#fffbeb');
        lotBox.append(E('div', `📦 Lotes de envase — ${cfg.activePreset}`, 'font-weight:800;font-size:12px;color:#92400e;margin-bottom:4px'));
        for (const lk of lotKeys) {
          const secName = lk.split('::')[0].trim();
          const lotSlot = loteSlotOf(lk);
          const row = E('div', '', 'display:flex;align-items:center;gap:5px;margin-bottom:3px');
          const lbl = E('div', secName, 'flex:1;min-width:0;font-size:11px;font-weight:700;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap');
          const lInp = INP('text', pLot[lk] || '', 'Lote');
          lInp.style.cssText += ';flex:0 0 128px;text-transform:uppercase;font-weight:bold';
          lInp.oninput = () => { pLot[lk] = lInp.value.trim().toUpperCase(); saveCfg(); };
          lInp.onchange = () => { pLot[lk] = lInp.value.trim().toUpperCase(); saveCfg(); render(); };
          row.append(lbl, lInp);
          lotBox.append(row);
          if (lotSlot && lotDesfasado(lotSlot, pLot)) {
            lotBox.append(E('div', `⚠️ Lote nuevo: sube abajo la foto de la etiqueta del ${lotSlot}.`,
              'font-size:10.5px;color:#b91c1c;font-weight:800;margin:0 0 5px 2px'));
          }
        }
        lotBox.append(E('div', 'Cambia aquí el lote cuando entre uno nuevo. El aviso se apaga solo al subir la foto de la etiqueta nueva.',
          'font-size:10.5px;color:#78350f;margin-top:3px'));
        body.append(FOLD(`📦 Lotes de envase — ${cfg.activePreset}`, 'pho_lotes', lotBox));
      }

      // --- Fotos propias de este preset, capturadas al grabar ---
      const regTodas = cfg.fotosSeccion || {};
      const misFotos = Object.keys(regTodas)
        .filter(k => k.startsWith(cfg.activePreset + '|'))
        .map(k => ({ k, r: regTodas[k] }))
        .sort((a, b) => (a.r.sec || '').localeCompare(b.r.sec || ''));
      const fotoBox = E('div', '', 'border:1px solid #bbf7d0;border-radius:7px;padding:7px;margin-bottom:7px;background:#f0fdf4');
      fotoBox.append(E('div', `📸 Fotos de envase y etiquetas — ${cfg.activePreset}`, 'font-weight:800;font-size:12px;color:#166534;margin-bottom:4px'));
      if (!misFotos.length) {
        fotoBox.append(E('div', 'Ninguna todavía. Se guardan solas al pulsar "Grabar sección" o "Grabar TODO" en una sección que tenga foto.',
          'font-size:11px;color:#166534'));
      } else {
        for (const { k, r } of misFotos) {
          const row = E('div', '', 'display:flex;align-items:center;gap:6px;margin-bottom:3px');
          const txt = E('div', '', 'flex:1;min-width:0;font-size:11px;overflow:hidden');
          txt.append(E('div', `${r.sec} · ${r.label}`, 'font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'));
          txt.append(E('div', `${r.kb || '?'} KB · ${String(r.ts || '').slice(0, 10)}`, 'color:#15803d;font-size:10.5px'));
          const delB = BTN('🗑️', '#dc2626', async () => {
            if (!confirm(`¿Borrar la foto guardada de "${r.label}"?\n\nLa próxima vez que grabes esa sección se volverá a guardar.`)) return;
            try { await savePool(r.slotId, []); } catch (e) {}
            delete cfg.fotosSeccion[k];
            saveCfg();
            render();
          }, 'padding:4px 7px;font-size:11px');
          row.append(txt, delB);
          fotoBox.append(row);
        }
        fotoBox.append(E('div', 'Cada grabación reemplaza la foto anterior de esa sección. Los filtros no entran aquí: siguen con su banco de abajo.',
          'font-size:10.5px;color:#166534;margin-top:3px'));
      }
      body.append(FOLD(`📸 Fotos de envase y etiquetas (${misFotos.length})`, 'pho_secfotos', fotoBox));

      const list = E('div', '', 'display:flex;flex-direction:column;gap:7px');

      for (const slot of PHOTO_SLOTS) {
        const sid = effSlotId(slot.id);
        let pool = [];
        try { pool = await getPool(sid); } catch (e) {}
        const count = pool.length;
        const ok10 = count >= 10;

        const card = E('div', '', `padding:7px;border:1px solid ${ok10 ? '#86efac' : '#cbd5e1'};border-radius:7px;background:${ok10 ? '#f0fdf4' : '#f8fafc'}`);
        const topRow = E('div', '', 'display:flex;align-items:center;gap:6px');
        const info = E('div', '', 'flex:1;min-width:0');
        info.append(
          E('div', sid !== slot.id ? `${slot.label} — ${cfg.variante}` : slot.label, 'font-weight:700;font-size:12px;color:#0f172a'),
          E('div',
            count === 0 ? '⚪ 0 fotos — Pulsa "+ Subir"'
              : ok10 ? `🎲 ${count} fotos guardadas`
                : `🟠 ${count} de 10 fotos`,
            `font-size:11px;font-weight:600;color:${ok10 ? '#15803d' : count ? '#b45309' : '#64748b'}`)
        );

        const fInp = E('input', '', 'display:none');
        fInp.type = 'file'; fInp.accept = 'image/*'; fInp.multiple = true;
        fInp.onchange = async () => {
          if (fInp.files && fInp.files.length) {
            try {
              await addPhotosToPool(sid, fInp.files);
              marcarFotoConLote(sid);
            }
            catch (e) { alert('No se pudieron guardar las fotos: ' + e.message); }
            expandedPhotoSlot = sid;
            render();
          }
        };

        const addBtn = BTN('+ Subir', '#0284c7', () => fInp.click(), 'padding:5px 8px;font-size:11.5px');
        const viewBtn = BTN(expandedPhotoSlot === sid ? 'Ocultar' : `Ver (${count})`, '#475569', () => {
          expandedPhotoSlot = expandedPhotoSlot === sid ? null : sid;
          render();
        }, 'padding:5px 7px;font-size:11.5px');

        topRow.append(info, fInp, addBtn);
        if (count > 0) topRow.append(viewBtn);
        card.append(topRow);

        if (expandedPhotoSlot === sid && count > 0) {
          const grid = E('div', '', 'display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1');
          pool.forEach((item, idx) => {
            const cell = E('div', '', 'position:relative;width:54px;height:54px;border:1px solid #94a3b8;border-radius:5px;overflow:hidden;background:#e2e8f0');
            if (item.thumb) {
              const im = E('img', '', 'width:100%;height:100%;object-fit:cover');
              im.src = item.thumb;
              cell.append(im);
            } else {
              cell.append(E('div', '#' + (idx + 1), 'font-size:10px;text-align:center;line-height:54px'));
            }
            const delOne = E('button', '×', 'position:absolute;top:1px;right:1px;background:rgba(220,38,38,.9);color:#fff;border:0;border-radius:3px;width:16px;height:16px;font-size:11px;line-height:14px;padding:0;cursor:pointer');
            delOne.onclick = async () => { await removePhotoFromPool(sid, item.uid); render(); };
            cell.append(delOne);
            grid.append(cell);
          });
          card.append(grid);
        }
        list.append(card);
      }
      body.append(FOLD('🗂️ Banco de fotos de filtros (malla y metálico)', 'pho_banco', list));

      if (getCards().some(c => c.kind === 'file')) {
        body.append(ROW(BTN('🎲 Subir foto aleatoria en esta sección ahora', '#16a34a', async () => {
          let attached = 0;
          for (const c of getCards()) {
            if (c.kind === 'file') {
              const s = matchPhotoSlot(c);
              if (s && await attachRandomPhotoToInput(c.fileInput, s)) attached++;
            }
          }
          alert(attached ? `✅ Subidas ${attached} foto(s) aleatorias.` : 'No hay fotos guardadas para esta sección.');
        }, 'flex:1')));
      }
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 4: CIERRE Y CONTROL FINAL
    // ---------------------------------------------------------------------
    if (cfg.tab === 'end') {
      const c = cfg.cierre;
      const env = getPresetEnv();
      const sv = () => saveCfg();
      const LB = 'font-size:12px;font-weight:700;width:96px;color:#0f172a';

      const t1I = INP('number', c.t1, 'T1');
      const t2I = INP('number', c.t2, 'T2');
      const t3I = INP('number', c.t3, 'T3');
      const totI = INP('number', calcTotalFabricado(), 'Total');
      const syncTot = () => {
        c.t1 = t1I.value.trim(); c.t2 = t2I.value.trim(); c.t3 = t3I.value.trim();
        const autoSum = (+c.t1 || 0) + (+c.t2 || 0) + (+c.t3 || 0);
        if (autoSum > 0) totI.value = String(autoSum);
        c.cantTotal = totI.value.trim();
        sv();
      };
      t1I.oninput = t2I.oninput = t3I.oninput = syncTot;
      totI.oninput = () => { c.cantTotal = totI.value.trim(); sv(); };

      const hFinI = INP('time', c.horaFin || env.t2 || '');
      hFinI.oninput = hFinI.onchange = () => { c.horaFin = hFinI.value.trim(); sv(); };

      const m1I = INP('number', c.merma1 ?? '0', 'M1');
      const m2I = INP('number', c.merma2 ?? '0', 'M2');
      const m3I = INP('number', c.merma3 ?? '0', 'M3');
      m1I.oninput = () => { c.merma1 = m1I.value.trim(); sv(); };
      m2I.oninput = () => { c.merma2 = m2I.value.trim(); sv(); };
      m3I.oninput = () => { c.merma3 = m3I.value.trim(); sv(); };

      const respI = INP('text', c.responsable || '', 'Opcional (vacío = no tocar)');
      respI.oninput = respI.onchange = () => { c.responsable = respI.value.trim(); sv(); };

      const nomI = INP('text', c.nombreTurno || '', 'Ej: AKRAM', 'text-transform:uppercase;font-weight:bold');
      nomI.oninput = nomI.onchange = () => { c.nombreTurno = nomI.value.trim().toUpperCase(); sv(); };

      const boxEnd = E('div', '', 'border:1.5px solid #0284c7;border-radius:8px;padding:7px;margin-bottom:6px;background:#f0f9ff');
      boxEnd.append(
        E('div', 'Control Final (suma turnos, OKs, mermas y fotos filtros)', 'font-weight:800;font-size:12px;color:#0369a1;margin-bottom:4px'),
        ROW(E('span', 'Nombre turno:', LB), nomI),
        ROW(E('span', 'Cant. turno 1/2/3:', LB), t1I, t2I, t3I),
        E('div', 'El turno que rellenes sale como "NOMBRE cantidad"; los otros dos se ponen a 0.', 'font-size:11px;color:#475569;margin:2px 0 4px 0'),
        ROW(E('span', 'Total / Hora fin:', LB), totI, hFinI),
        ROW(E('span', 'Mermas P/S/T:', LB), m1I, m2I, m3I),
        ROW(E('span', 'Resp. turno:', LB), respI)
      );
      body.append(boxEnd);

      const runEndUI = async (mode, labelBtn) => {
        stopFlag = false;
        const liveBar = E('div', '', 'display:flex;gap:6px;align-items:center');
        const liveTxt = E('span', `Ejecutando ${labelBtn}...`, 'flex:1;font-size:12px;font-weight:bold;color:#15803d');
        const stopB = BTN('⏹ Parar', '#dc2626', () => { stopFlag = true; }, 'padding:5px 9px;font-size:12px');
        liveBar.append(liveTxt, stopB);
        tabsBar.style.display = 'none';
        body.replaceChildren(liveBar);
        let res = { n: 0, failedAll: [] };
        try { res = await runCierreSections(mode, t => { liveTxt.textContent = t; }); }
        catch (e) { alert('ERR: ' + e.message); }
        finally { forcedSec = ''; tabsBar.style.display = 'flex'; await render(); }
        setLastRun('cierre-' + mode, res.failedAll, { secciones: res.n, parado: !!stopFlag });
        if (mode === 'final' && !stopFlag) registrarParte({ incidencias: res.failedAll.length });
        const warn = res.failedAll.length ? `\n\n⚠️ Revisa:\n- ${res.failedAll.join('\n- ')}` : '';
        if (!stopFlag) alert(`✅ Completado (${res.n} sección/es).` + warn);
      };

      body.append(
        ROW(BTN('🏁 Rellenar Control Final', '#16a34a', () => runEndUI('final', 'Control Final'), 'flex:1')),
        ROW(
          BTN('🚫 Sin incidencias (N/A)', '#0369a1', () => runEndUI('na', 'Incidencias N/A'), 'flex:1;font-size:12px'),
          BTN('🧹 Rellenar Limpiezas', '#0f766e', () => runEndUI('limp', 'Limpiezas'), 'flex:1;font-size:12px')
        )
      );

      if (anyCards() && /LIMPIEZA/i.test(getSectionHeader())) {
        body.append(ROW(BTN('🔴 Grabar esta Limpieza como plantilla', '#dc2626', async () => {
          const n = await recordLimpiezaSection();
          alert(`✅ Guardados ${n} datos de limpieza para futuros turnos.`);
        }, 'flex:1')));
      } else {
        const limpKeys = Object.keys(c.limpiezaMem || {}).length;
        body.append(E('div',
          limpKeys ? `✅ Plantilla de limpieza guardada (${limpKeys} campos).`
            : '💡 Consejo: abre una Limpieza ya hecha y pulsa el botón rojo para memorizarla.',
          'font-size:11px;color:#475569;margin-top:4px'));
      }
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 5: SINCRONIZACIÓN PLUG & PLAY CON GITHUB
    // ---------------------------------------------------------------------
    if (cfg.tab === 'gh') {
      const LB = 'font-size:12px;font-weight:700;width:84px;color:#0f172a';
      const repoI = INP('text', ghCfg.repo || '', 'akramjabbari95-afk/solved');
      repoI.oninput = repoI.onchange = () => { ghCfg.repo = repoI.value.trim(); saveGh(); };

      const brI = INP('text', ghCfg.branch || 'main', 'main', 'max-width:95px');
      brI.oninput = brI.onchange = () => { ghCfg.branch = brI.value.trim() || 'main'; saveGh(); };

      const tokI = INP('password', ghCfg.token || '', 'Opcional en público (solo para subir)');
      tokI.oninput = tokI.onchange = () => { ghCfg.token = tokI.value.trim(); saveGh(); };
      const eyeB = BTN('👁️', '#64748b', () => { tokI.type = tokI.type === 'password' ? 'text' : 'password'; }, 'padding:5px 8px;font-size:12px');

      const boxGh = E('div', '', 'border:1.5px solid #0284c7;border-radius:8px;padding:7px;margin-bottom:6px;background:#f0f9ff');
      boxGh.append(
        E('div', 'Conexión Plug & Play con GitHub (público o privado)', 'font-weight:800;font-size:12px;color:#0369a1;margin-bottom:4px'),
        ROW(E('span', 'Repo:', LB), repoI),
        ROW(E('span', 'Rama:', LB), brI, E('span', 'Repo público: descarga sin token', 'font-size:11px;color:#0f766e')),
        ROW(E('span', 'Token PAT:', LB), tokI, eyeB)
      );
      body.append(boxGh);

      const statusGh = E('div', '', 'font-size:12px;font-weight:600;color:#0369a1;margin:5px 0');
      body.append(statusGh);

      const setBusy = (msg) => { statusGh.style.color = '#0369a1'; statusGh.textContent = msg; };
      const setOk = (msg) => { statusGh.style.color = '#15803d'; statusGh.textContent = msg; };
      const setErr = (msg) => { statusGh.style.color = '#dc2626'; statusGh.textContent = '❌ ' + msg; };

      body.append(
        ROW(
          BTN('🔌 Probar conexión', '#475569', async () => {
            setBusy('Probando conexión con GitHub...');
            try {
              const info = await ghTest();
              setOk(`✅ Conectado a ${info.full_name} (${info.private ? 'Privado' : 'Público'}, rama: ${info.default_branch})`);
            } catch (e) { setErr(e.message); }
          }, 'flex:1;font-size:12px')
        ),
        ROW(
          BTN('🔄 Sincronizar DESDE GitHub (Descargar)', '#16a34a', async () => {
            setBusy('Conectando con GitHub...');
            try {
              const res = await syncPullFromGitHub(t => setBusy(t));
              const msg = `✅ Sincronizado: Presets=${res.presetsOk ? 'OK' : 'no había'}, Fotos nuevas=${res.downloadedPhotos}, Script actualizado=${res.scriptUpdated ? 'SÍ' : 'al día'}.`;
              setOk(msg);
              if (res.scriptUpdated && confirm(msg + '\n\nSe ha descargado una versión nueva de script.js desde GitHub. ¿Recargar el panel ahora?')) {
                const hub = J.parse(L['sv_hub'] || '{}');
                const k = Object.keys(hub).find(x => /003|solved/i.test(x));
                destroyAll();
                if (k && hub[k]) Function(hub[k])();
              } else {
                await render();
                alert(msg);
              }
            } catch (e) { setErr(e.message); }
          }, 'flex:1')
        ),
        ROW(
          BTN('☁️ Subir TODO A GitHub (Presets + Fotos)', '#0284c7', async () => {
            setBusy('Preparando subida a GitHub...');
            try {
              const res = await syncPushToGitHub(t => setBusy(t));
              const msg = `✅ Subido a GitHub: presets.json actualizado y ${res.uploadedPhotos} foto(s) nueva(s) subida(s).`;
              setOk(msg);
              alert(msg);
            } catch (e) { setErr(e.message); }
          }, 'flex:1')
        ),
        (() => {
          const scInp = E('input', '', 'display:none');
          scInp.type = 'file';
          scInp.accept = '.js,.txt';
          scInp.onchange = async () => {
            const fl = scInp.files && scInp.files[0];
            if (!fl) return;
            setBusy('Subiendo nueva versión a GitHub...');
            try {
              const res = await syncPushScriptToGitHub(fl, t => setBusy(t));
              const msg = `✅ script.js actualizado en GitHub (${res.sizeKB} KB). Todas las tablets recibirán esta versión al sincronizar.`;
              setOk(msg);
              if (confirm(msg + '\n\n¿Recargar el panel con la nueva versión ahora mismo?')) {
                destroyAll();
                Function(res.txt)();
              }
            } catch (e) { setErr(e.message); }
            scInp.value = '';
          };
          const upScBtn = BTN('📤 Subir archivo como script.js a GitHub', '#7c3aed', () => scInp.click(), 'flex:1;font-size:12px');
          return ROW(scInp, upScBtn);
        })(),
        E('div', 'Repo público: descarga sin token en cualquier tablet. Token PAT solo para subir cambios o logs.',
          'font-size:11px;color:#475569;background:#f8fafc;padding:6px;border-radius:6px;margin-top:4px')
      );
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 6: DIAGNÓSTICO Y LOG PARA GEMINI
    // ---------------------------------------------------------------------
    if (cfg.tab === 'log') {
      const statusLog = E('div', '', 'font-size:12px;font-weight:600;color:#0369a1;margin:4px 0');
      logBoxEl = E('div', '', 'background:#0f172a;color:#e2e8f0;border-radius:7px;padding:8px;font:11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;max-height:220px;overflow:auto;white-space:pre-wrap;word-break:break-word;margin:6px 0');
      logBoxEl.textContent = diagLogs.length
        ? diagLogs.slice(-100).map(e => `[${e.t}] ${e.msg}`).join('\n')
        : 'Sin eventos todavía. Usa Grabar, Rellenar o pulsa Escanear pantalla.';

      body.append(
        ROW(BTN('📸 Escanear pantalla actual (Diagnóstico)', '#0f766e', () => {
          const snap = buildDiagnosticSnapshot();
          statusLog.style.color = '#15803d';
          statusLog.textContent = `✅ Escaneado: ${snap.sectionsIndex.length} secciones en lista, ${snap.cardsCount} tarjetas en pantalla.`;
        }, 'flex:1')),
        ROW(
          BTN('📤 Diagnóstico para Claude', '#7c3aed', async () => {
            statusLog.style.color = '#0369a1';
            statusLog.textContent = 'Generando y subiendo diagnóstico...';
            try {
              const res = await syncPushLogToGitHub(t => { statusLog.textContent = t; });
              const repoName = (ghCfg.repo || 'akramjabbari95-afk/solved');
              const frase = `Claude: mira ${res.path} en el repo ${repoName} (rama ${ghCfg.branch || 'main'}).`;
              let copiado = true;
              try { await navigator.clipboard.writeText(frase); }
              catch (e2) {
                try {
                  const ta = E('textarea'); ta.value = frase; D.body.append(ta); ta.select(); D.execCommand('copy'); ta.remove();
                } catch (e3) { copiado = false; }
              }
              statusLog.style.color = '#15803d';
              statusLog.textContent = copiado
                ? `✅ Subido ${res.path} (${res.sizeKB} KB). Frase copiada: pégala en el chat de Claude.`
                : `✅ Subido ${res.path} (${res.sizeKB} KB). Dile a Claude que mire ese archivo.`;
            } catch (e) {
              statusLog.style.color = '#dc2626';
              statusLog.textContent = '❌ ' + e.message;
            }
          }, 'flex:1;font-size:12px'),
          BTN('📋 Copiar', '#0284c7', async () => {
            const snap = lastDiagSnapshot || buildDiagnosticSnapshot();
            const txt = J.stringify(snap, null, 2);
            try { await navigator.clipboard.writeText(txt); }
            catch (e) {
              const ta = E('textarea'); ta.value = txt; D.body.append(ta); ta.select(); D.execCommand('copy'); ta.remove();
            }
            statusLog.style.color = '#15803d';
            statusLog.textContent = '✅ Log JSON copiado al portapapeles.';
          }, 'padding:8px 10px;font-size:12px'),
          BTN('💾 .json', '#475569', () => {
            const snap = lastDiagSnapshot || buildDiagnosticSnapshot();
            const blob = new Blob([J.stringify(snap, null, 2)], { type: 'application/json' });
            const a = D.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `diagnostico_solved_${TODAY()}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
            statusLog.style.color = '#15803d';
            statusLog.textContent = '✅ Archivo .json descargado.';
          }, 'padding:8px 10px;font-size:12px')
        ),
        statusLog,
        logBoxEl,
        ROW(BTN('Limpiar log', '#64748b', () => { diagLogs.length = 0; try { localStorage.removeItem(LOG_KEY); } catch (e) {} lastDiagSnapshot = null; render(); }, 'padding:5px 10px;font-size:11.5px'))
      );
    }
  };

  D.body.append(box);
  addLog('ok', `Auto Solved Genérico v${VERSION} cargado en ${location.pathname}`);
  await render();
})();
