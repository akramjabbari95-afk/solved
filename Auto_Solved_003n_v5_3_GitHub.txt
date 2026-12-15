// ============================================================================
// AUTO SOLVED 003-n — TURNO COMPLETO + GITHUB SYNC PLUG & PLAY (v5.3)
// Cargar este archivo en el "Gestor Scripts Solved" (Solved Hub)
// ============================================================================
(async () => {
  const D = document, L = localStorage, J = JSON, M = Math;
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
    while (x >= 86400) x -= 86400;
    const h = (x / 3600) | 0;
    return Z(h) + ':' + Z(((x - h * 3600) / 60) | 0);
  };

  // =========================================================================
  // BASE DE DATOS DE FOTOS ALEATORIAS EN INDEXEDDB
  // =========================================================================
  const DB_NAME = 'sv003_random_photos_v3', STORE = 'pools';
  const PHOTO_SLOTS = [
    { id: 'primario', label: '5. Envase Primario (Etiqueta proveedor)' },
    { id: 'secundario', label: '6. Envase Secundario (Etiqueta proveedor)' },
    { id: 'terciario', label: '7. Envase Terciario (Etiqueta proveedor)' },
    { id: 'inicio_malla', label: '9. Control Inicio — Filtro de malla' },
    { id: 'inicio_metal', label: '9. Control Inicio — Filtro metálico' },
    { id: 'final_malla', label: '29. Control Final — Filtro de malla' },
    { id: 'final_metal', label: '29. Control Final — Filtro metálico' }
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
  // ESTADO Y PRESETS PERSISTENTES EN LOCALSTORAGE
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
  cfg = cfg || DEFAULT_CFG;
  cfg.date = TODAY();
  if (!cfg.loteSeq) cfg.loteSeq = '01';
  if (!cfg.presets || !Object.keys(cfg.presets).length) cfg.presets = { 'Bidones Bicabezal': {}, 'Cajas BIB': {} };
  if (!cfg.presets[cfg.activePreset]) cfg.activePreset = Object.keys(cfg.presets)[0];
  if (!cfg.env) cfg.env = DEFAULT_ENV;
  for (const k of ['bidones', 'bib10', 'bib20']) if (!cfg.env[k]) cfg.env[k] = DEFAULT_ENV[k];
  if (!cfg.customEnvPresets) cfg.customEnvPresets = {};
  if (!cfg.cierre) cfg.cierre = DEFAULT_CFG.cierre;
  if (!cfg.cierre.limpiezaMem) cfg.cierre.limpiezaMem = {};

  const saveCfg = () => { try { L[CFG_KEY] = J.stringify(cfg); } catch (e) { alert('No se pudo guardar la configuración: ' + e.message); } };
  const getLote = () => (cfg.loteManual && cfg.loteManualDate === cfg.date) ? cfg.loteManual : makeDailyLote(cfg.date, cfg.loteSeq || '01');
  const getActivePresetData = () => cfg.presets[cfg.activePreset] || (cfg.presets[cfg.activePreset] = {});

  // =========================================================================
  // DETECCIÓN DE CONTROLES Y SECCIONES EN SOLVED
  // =========================================================================
  const SECTION_NAMES_RE = /^(DATOS GENERALES|CONTROL DE PRESIONES PASTER 2|CONTROL INTEGRIDAD PANELES[^0-9\n]*|ENVASE PRIMARIO|ENVASE SECUNDARIO|ENVASE TERCIARIO|ACCESORIOS|CONTROL DE INICIO|CONTROL DE ENVASADO[^0-9\n]*|CONTROL FINAL|INCIDENCIAS|LIMPIEZAS DE LINEA|LIMPIEZAS DE AREA|NOMBRE RESPONSABLE DE TURNO)/i;

  const cleanSectionName = (s) => U(s).replace(/^\d{1,2}\s+/, '').replace(/\s*\d+\/\d+.*$/, '').replace(/\s+ALERGENO.*$/, '').trim();
  const cleanLabelName = (s) => U(String(s || '').split('\n')[0]).replace(/^\d{1,2}(?:\.\d{1,2})?\s+/, '').replace(/\s*\*$/, '').trim();

  let forcedSec = '';

  const getSectionHeader = () => {
    const h1 = QA('h1').filter(e => !inPanel(e) && vis(e)).map(e => e.textContent.replace(/\s+/g, ' ').trim())
      .find(t => t.length <= 80 && SECTION_NAMES_RE.test(t.replace(/^\d{1,2}\s+/, '')));
    if (h1) return cleanSectionName(h1);
    const candidates = QA('h1, h2, h3, span, div').filter(el => {
      if (!el.offsetWidth || inPanel(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.top > 220) return false;
      const txt = T(el);
      return txt.length >= 8 && txt.length <= 75 && SECTION_NAMES_RE.test(txt.replace(/^\d{1,2}\s+/, ''));
    });
    if (!candidates.length) return '';
    candidates.sort((a, b) => T(a).length - T(b).length);
    return cleanSectionName(T(candidates[0]));
  };

  const CARD_SEL = 'solved-control-card-expanded, solved-control-card-collapsed';
  const cardCount = () => QA(CARD_SEL).filter(c => !inPanel(c)).length;
  const anyCards = () => cardCount() > 0;

  const isDoneCollapsed = c => !!collapsedValue(c) || /check_circle|error_outline|cancel/.test(QA('mat-icon', c).map(e => e.textContent).join(' '));
  const collapsedValue = c => {
    const h3 = Q('h3', c);
    const sib = h3 && h3.nextElementSibling;
    const mob = Q('div[class*="md:hidden"] .truncate', c);
    return ((sib && sib.textContent) || (mob && mob.textContent) || '').replace(/\s+/g, ' ').trim();
  };
  const expandAllCardsIfNeeded = async () => {
    const pend = QA('solved-control-card-collapsed').filter(c => !inPanel(c) && !isDoneCollapsed(c));
    for (const c of pend) { (Q('button', c) || c).click(); await W(250); }
  };

  const getCards = () => {
    const sec = forcedSec || getSectionHeader();
    const nodes = QA(CARD_SEL).filter(c => !inPanel(c));
    return nodes.map(card => {
      const h3 = Q('h3', card);
      const label = (h3 ? h3.textContent : '').replace(/\s+/g, ' ').trim();
      if (card.tagName.toLowerCase() === 'solved-control-card-collapsed') {
        const cSec0 = cleanSectionName(sec), cLbl0 = cleanLabelName(label);
        return { card, sec: cSec0, label, cLbl: cLbl0, key: (cSec0 ? cSec0 + ' :: ' : '') + cLbl0, kind: 'done',
          value: isDoneCollapsed(card) ? collapsedValue(card) : '', autoInput: null, chips: [], fileInput: null, matSel: null, textInputs: [] };
      }
      const autoInput = Q('[placeholder*="usc"]', card);
      const chips = QA('button.chip', card);
      const fileInput = Q('input[type="file"]', card) || (card.parentElement && Q('input[type="file"]', card.parentElement));
      const matSel = Q('mat-select, [role="combobox"]:not(input), [aria-haspopup="listbox"]:not(input)', card);
      const nativeSel = Q('select', card);
      const radios = QA('[role="radio"], mat-radio-button, input[type="radio"]', card);
      const textInputs = QA('input:not([type="file"]):not([type="hidden"]), textarea', card)
        .filter(i => i.id !== 'controlComment' && !/comentario/i.test(i.getAttribute('placeholder') || '') && !(i.labels && [...i.labels].some(l => /comentario/i.test(l.textContent))));
      let kind = 'text';
      if (fileInput) kind = 'file';
      else if (autoInput) kind = 'auto';
      else if (chips.length) kind = 'chip';
      else if (nativeSel) kind = 'nsel';
      else if (radios.length) kind = 'radio';
      else if (matSel && !textInputs.length) kind = 'select';
      else if (textInputs.some(i => i.type === 'date' || i.type === 'time' || /fecha|hora/i.test(label))) kind = 'datetime';

      const cSec = cleanSectionName(sec);
      const cLbl = cleanLabelName(label);
      return { card, sec: cSec, label, cLbl, key: (cSec ? cSec + ' :: ' : '') + cLbl, kind, autoInput, chips, fileInput, matSel, nativeSel, radios, textInputs };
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
      if (['aria-pressed', 'aria-selected', 'aria-checked'].some(a => b.getAttribute(a) === 'true')) return T(b);
    }
    const solvedHit = chips.filter(b => /(^|\s)bg-(?!transparent\b)[a-z]+-\d{2,3}(\s|$)/.test(String(b.className || '')));
    if (solvedHit.length === 1) return T(solvedHit[0]);
    if (chips.every(b => /(^|\s)bg-transparent(\s|$)/.test(String(b.className || '')))) return '';
    const clsHit = chips.filter(b => { const c = String(b.className || ''); return CLS_ON.test(c) && !CLS_OFF.test(c); });
    if (clsHit.length === 1) return T(clsHit[0]);
    const scored = chips.map(b => {
      let s = 0;
      try { s = colorScore(getComputedStyle(b).backgroundColor); } catch (e) {}
      return { b, s };
    }).sort((x, y) => y.s - x.s);
    if (scored.length === 1) return scored[0].s > 0.25 ? T(scored[0].b) : '';
    if (scored[0].s - scored[1].s > 0.05) return T(scored[0].b);
    return '';
  };

  const ICON_WORDS = /^(cancel|close|clear|search|arrow_drop_down|arrow_drop_up|expand_more|expand_less|keyboard_arrow_down|keyboard_arrow_up|check|check_circle|add|remove|delete|edit|done|more_vert|info|help|camera_alt|photo_camera|attach_file|save|x|v|>)$/i;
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

  const readCardCurrentValue = (c) => {
    if (c.kind === 'done') return c.value || '';
    if (c.kind === 'chip') return getSelectedChipText(c.chips);
    if (c.kind === 'auto' && c.autoInput) return readAutoValue(c);
    if (c.kind === 'select' && c.matSel) return cleanText(c.matSel);
    if (c.textInputs[0]) return (c.textInputs[0].value || '').trim();
    return '';
  };

  const TARGET_SECTION_RE = /(DATOS GENERALES|PRESIONES\s+PASTER|INTEGRIDAD\s+PANELES|ENVASE\s+PRIMARIO|ENVASE\s+SECUNDARIO|ENVASE\s+TERCIARIO|ACCESORIOS|CONTROL\s+DE\s+INICIO)/i;
  const ENV_SEC_RE = /CONTROL\s+DE\s+ENVASADO/i;

  const findSectionListItems = (filterRe = TARGET_SECTION_RE, withEnv = false) => {
    const ctrlLinks = QA('a, button, span, div').filter(el => {
      if (!el.offsetWidth || inPanel(el)) return false;
      const txt = T(el);
      return txt.length < 35 && /^\d+\s+Controles\b/i.test(txt);
    });
    const items = [];
    const seenCards = new Set();
    for (const link of ctrlLinks) {
      let box = link.parentElement;
      for (let up = 0; up < 8 && box; up++) {
        const bTxt = T(box);
        const m = bTxt.match(/^(\d{1,2})\s+([^\n]+)/);
        if (m && bTxt.length < 380 && /\b\d+\s+Controles\b/i.test(bTxt)) {
          const num = +m[1];
          const rawTitle = m[2].replace(/\s*(keyboard_arrow_down|expand_more|v)?\s*\d+\/\d+.*$/i, '').trim();
          if (!seenCards.has(box) && (!filterRe || filterRe.test(rawTitle) || (withEnv && ENV_SEC_RE.test(rawTitle)))) {
            seenCards.add(box);
            items.push({ num, title: rawTitle, card: box, link });
          }
          break;
        }
        box = box.parentElement;
      }
    }
    return items.sort((a, b) => a.num - b.num);
  };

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
  const lookupPreset = (pData, c) => {
    if (c.key in pData && pData[c.key] !== '') return pData[c.key];
    const legacyKey = (c.sec ? c.sec + ' :: ' : '') + c.label;
    if (legacyKey in pData && pData[legacyKey] !== '') return pData[legacyKey];
    if (c.cLbl in pData && pData[c.cLbl] !== '') return pData[c.cLbl];
    if (c.label in pData && pData[c.label] !== '') return pData[c.label];
    const foundKey = Object.keys(pData).find(k => {
      if (pData[k] === '') return false;
      const i = k.indexOf(' :: ');
      if (i < 0) return false;
      if (U(k.slice(i + 4)) !== c.cLbl) return false;
      return !c.sec || /OPERARIO/.test(c.cLbl) || secFam(k.slice(0, i)) === secFam(c.sec);
    });
    if (foundKey) return pData[foundKey];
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
      const okBtn = c.chips.find(b => U(T(b)) === 'OK');
      if (okBtn) return T(okBtn);
    }
    return '';
  };

  const clickChipSafe = (chips, targetText) => {
    const btn = chips.find(b => U(T(b)) === U(targetText));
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
  const selectAutocomplete = async (c, val) => {
    const input = c.autoInput;
    if (!input || !val) return true;
    const cur = readAutoValue(c);
    if (cur && (U(cur) === U(val) || U(cur).includes(U(val)))) return true;
    const first = String(val).split(/\s+-\s+|\s+/)[0];
    const tries = [String(val)];
    if (first && first !== val && first.length >= 2) tries.push(first);
    for (const q of tries) {
      input.click();
      setVal(input, q, true);
      let opts = [];
      for (let t = 0; t < 15; t++) { await W(200); opts = overlayOpts(); if (opts.length) break; }
      const m = pickOption(opts, val);
      if (m) { m.click(); await W(350); return true; }
    }
    setVal(input, '', true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    input.blur();
    return false;
  };

  const selectNative = (sel, val) => {
    const v = U(val);
    const o = [...sel.options].find(x => U(x.textContent) === v) || [...sel.options].find(x => U(x.textContent).includes(v) && v.length >= 2);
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

  const recordCurrentSection = async () => {
    await expandAllCardsIfNeeded();
    const cards = getCards();
    const pData = getActivePresetData();
    let recorded = 0;
    const posArr = [];
    for (const c of cards) {
      if (isExcludedFromRecording(c)) { posArr.push(null); continue; }
      const val = readCardCurrentValue(c);
      posArr.push(val ? { k: c.kind, v: val } : null);
      if (val) {
        pData[c.key] = val;
        recorded++;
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
    if (!val) return;
    if (c.kind === 'datetime') {
      c.textInputs.forEach(inp => {
        if (inp.type === 'date') setVal(inp, val);
        else if (inp.type === 'time') setVal(inp, val);
        else if (inp.type === 'datetime-local') setVal(inp, val.includes('T') ? val : cfg.date + 'T' + val);
        else setVal(inp, /^\d{4}-\d{2}-\d{2}$/.test(val) ? val.split('-').reverse().join('/') : val);
      });
    } else if (c.kind === 'chip') {
      if (!clickChipSafe(c.chips, val)) failed.push(c.label);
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
      }
    } else if (!clickByText(c.card, val)) {
      failed.push(c.label + ' (no encontré dónde poner "' + val + '")');
    }
  };

  const applyPresetToCurrentSection = async (statusFn) => {
    await expandAllCardsIfNeeded();
    const cards = getCards();
    const failed = [];
    for (let ci = 0; ci < cards.length; ci++) {
      const c = cards[ci];
      if (stopFlag) return failed;
      if (c.kind === 'done') continue;
      if (statusFn) statusFn(c.label);

      if (c.kind === 'file') {
        if (isPegatinaInicio(c)) {
          const b0 = snapCard(c.card);
          if (await attachPegatina(c.fileInput)) {
            if (statusFn) statusFn(`📷 ${c.label} → subiendo la pegatina de hoy...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (no pude confirmar que la foto se subiera: revísala)');
          } else failed.push(c.label + ' (falta la foto de la pegatina de hoy)');
          continue;
        }
        const slotId = matchPhotoSlot(c);
        if (slotId) {
          const b0 = snapCard(c.card);
          const res = await attachRandomPhotoToInput(c.fileInput, slotId);
          if (res) {
            if (statusFn) statusFn(`📷 ${c.label} → subiendo foto #${res.index}/${res.total}...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (no pude confirmar que la foto se subiera: revísala)');
          } else failed.push(c.label + ' (NO HAY FOTOS en la pestaña 3 para ' + (PHOTO_SLOTS.find(x => x.id === slotId) || {}).label + ')');
        }
        continue;
      }

      const val = getAutoValueForCard(c, ci);
      if (!val) {
        if (c.kind !== 'datetime' && !/HORA/.test(c.cLbl)) failed.push(c.label.split('\n')[0] + ' (sin dato grabado en el preset)');
        continue;
      }
      await applyValueToCard(c, val, failed);
      await W(90);
    }
    return failed;
  };

  const runBatchSections = async (mode, statusFn) => {
    const failedAll = [];
    const withEnv = mode === 'record';
    let envTaken = false;
    const initialList = findSectionListItems(TARGET_SECTION_RE, withEnv).filter(it => {
      if (!ENV_SEC_RE.test(it.title)) return true;
      if (envTaken) return false;
      envTaken = true; return true;
    });
    if (!initialList.length) {
      if (anyCards()) {
        if (mode === 'record') return { n: ENV_SEC_RE.test(getSectionHeader()) ? await recordEnvSection(getPresetEnv()) : await recordCurrentSection(), failedAll };
        failedAll.push(...await applyPresetToCurrentSection(statusFn));
        await saveSection();
        return { n: 1, failedAll };
      }
      alert('No se detectan las secciones 1–9. Asegúrate de tener abierto el parte 003-n en pantalla.');
      return { n: 0, failedAll };
    }

    const plan = initialList.map(it => ({ num: it.num, title: it.title }));
    let totalCount = 0;

    for (let idx = 0; idx < plan.length; idx++) {
      if (stopFlag) break;
      const target = plan[idx];

      let currentItem = null;
      for (let t = 0; t < 35 && !stopFlag; t++) {
        const list = findSectionListItems(TARGET_SECTION_RE, withEnv);
        currentItem = list.find(x => x.num === target.num && x.title === target.title) || list.find(x => x.title === target.title);
        if (currentItem) break;
        await W(200);
      }
      if (!currentItem) continue;

      const verb = mode === 'record' ? 'Grabando' : 'Rellenando';
      if (statusFn) statusFn(`[${idx + 1}/${plan.length}] ${verb} ${target.num}. ${target.title}...`);
      currentItem.card.scrollIntoView({ block: 'center' });
      await W(250);
      currentItem.link.click();

      const tag = `[${idx + 1}/${plan.length}] ${target.title}`;
      let opened = false;
      for (let t = 0; t < 40 && !stopFlag; t++) {
        if (anyCards() || (t > 5 && findSectionListItems(TARGET_SECTION_RE, false).length === 0)) { opened = true; break; }
        if (statusFn && t && !(t % 5)) statusFn(`${tag}: esperando a que abra (${(t / 5) | 0} s)...`);
        await W(200);
      }
      if (opened) {
        for (let t = 0; t < 50 && !stopFlag; t++) {
          if (anyCards() || QA('button.chip, input:not([type="hidden"]), textarea').some(e => !inPanel(e) && vis(e))) break;
          if (statusFn && t && !(t % 5)) statusFn(`${tag}: cargando controles (${(t / 5) | 0} s)...`);
          await W(200);
        }
      }
      await W(700);

      if (!opened) failedAll.push(target.num + '. ' + target.title + ' (no se abrió)');
      else {
        forcedSec = cleanSectionName(target.title);
        try {
          await expandAllCardsIfNeeded();
          if (!cardCount()) {
            failedAll.push(`${target.num}. ${target.title} (sin controles visibles)`);
          } else if (mode === 'record') {
            const n = ENV_SEC_RE.test(target.title) ? await recordEnvSection(getPresetEnv()) : await recordCurrentSection();
            totalCount += n;
            if (statusFn) statusFn(`[${idx + 1}/${plan.length}] Grabados ${n} datos de ${target.title}`);
          } else {
            const f = await applyPresetToCurrentSection(lbl => { if (statusFn) statusFn(`[${idx + 1}/${plan.length}] ${target.title} → ${lbl}`); });
            f.forEach(x => failedAll.push(target.num + '. ' + x));
            totalCount++;
            await W(1200);
            if (statusFn) statusFn(`[${idx + 1}/${plan.length}] Esperando a que terminen las subidas...`);
            await waitIdle();
            if (statusFn) statusFn(`[${idx + 1}/${plan.length}] Guardando ${target.title}...`);
            if (!(await saveSection())) failedAll.push(target.num + '. (no se encontró el botón Guardar)');
          }
        } finally { forcedSec = ''; }
      }
      await W(400);

      if (statusFn) statusFn(`${tag}: volviendo a la lista...`);
      for (let tryBack = 0; tryBack < 2 && !stopFlag && findSectionListItems(TARGET_SECTION_RE, false).length === 0; tryBack++) {
        const backBtn = findBackBtn();
        if (backBtn) backBtn.click(); else history.back();
        for (let t = 0; t < 25 && !stopFlag; t++) {
          if (findSectionListItems(TARGET_SECTION_RE, false).length > 0) break;
          await W(200);
        }
      }
      await W(500);
    }
    return { n: totalCount, failedAll };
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

  const normNum = v => {
    let t = String(v || '').trim();
    if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
    return t;
  };
  const setNum = (inp, v) => { let t = String(v); if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.'); setVal(inp, t); };

  const recordEnvSection = async (env = getPresetEnv()) => {
    await expandAllCardsIfNeeded();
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
      else { env.f[c.label] = normNum(v); n++; }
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
        const val = String((pr ? env.p[pr.id] : isPeso ? pesoVal : env.f[c.label]) ?? '').trim();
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
  // MOTOR DE CIERRE Y CONTROL FINAL (Secciones 29 a 33)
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
    await expandAllCardsIfNeeded();
    const cards = getCards();
    const failed = [];
    const sU = U(secTitle || getSectionHeader());
    const cData = cfg.cierre;

    // Sección 30: Incidencias -> Todo N/A o Sin incidencias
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

    // Sección 33: Responsable de turno
    if (/RESPONSABLE/.test(sU)) {
      for (const c of cards) {
        if (stopFlag || c.kind === 'done') continue;
        const lU = c.cLbl;
        if (/OPERARIO/.test(lU)) {
          await applyValueToCard(c, opVal(), failed);
        } else if (cData.responsable) {
          await applyValueToCard(c, cData.responsable, failed);
        }
        await W(80);
      }
      return failed;
    }

    // Secciones 31 y 32: Limpiezas de línea y área (usa datos grabados + operario)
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

    // Sección 29: Control Final
    const env = getPresetEnv();
    const hFin = cData.horaFin || env.t2 || '';
    const totCant = calcTotalFabricado();

    for (const c of cards) {
      if (stopFlag || c.kind === 'done') continue;
      const lU = c.cLbl;
      if (statusFn) statusFn(c.label);

      if (c.kind === 'file') {
        const slotId = matchPhotoSlot(c);
        if (slotId) {
          const b0 = snapCard(c.card);
          const res = await attachRandomPhotoToInput(c.fileInput, slotId);
          if (res) {
            if (statusFn) statusFn(`📷 ${c.label} → foto #${res.index}/${res.total}...`);
            if (!(await waitUpload(c.card, b0))) failed.push(c.label + ' (revisar subida de foto)');
          } else {
            failed.push(c.label + ' (sin fotos en banco para ' + slotId + ')');
          }
        }
        continue;
      }

      if (/OPERARIO/.test(lU)) {
        await applyValueToCard(c, opVal(), failed);
      } else if (/TURNO\s*1\b/.test(lU) && cData.t1) {
        await applyValueToCard(c, cData.t1, failed);
      } else if (/TURNO\s*2\b/.test(lU) && cData.t2) {
        await applyValueToCard(c, cData.t2, failed);
      } else if (/TURNO\s*3\b/.test(lU) && cData.t3) {
        await applyValueToCard(c, cData.t3, failed);
      } else if (/HORA\s*(DE\s*)?FIN/.test(lU) && hFin) {
        if (c.textInputs[0]) setDateTime(c.textInputs[0], cfg.date, hFin, c.label);
      } else if (/CANTIDAD.*ENVASAD|TOTAL.*ENVASAD/.test(lU) && totCant) {
        await applyValueToCard(c, totCant, failed);
      } else if (/MERMA/.test(lU)) {
        const mVal = /1/.test(lU) ? (cData.merma1 || '0') : /2/.test(lU) ? (cData.merma2 || '0') : /3/.test(lU) ? (cData.merma3 || '0') : '0';
        await applyValueToCard(c, mVal, failed);
      } else if (c.kind === 'chip') {
        if (!clickChipSafe(c.chips, 'OK')) failed.push(c.label);
      }
      await W(90);
    }
    return failed;
  };

  const recordLimpiezaSection = async () => {
    await expandAllCardsIfNeeded();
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
    // mode: 'final' (solo 29), 'na' (solo 30), 'limp' (31-32), 'all' (29, 30, 31, 32, 33)
    const reMap = {
      final: /CONTROL\s+FINAL/i,
      na: /INCIDENCIAS/i,
      limp: /LIMPIEZAS\s+DE/i,
      all: /(CONTROL\s+FINAL|INCIDENCIAS|LIMPIEZAS\s+DE|NOMBRE\s+RESPONSABLE)/i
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
      alert('No se ven las secciones de cierre en pantalla. Ve a la lista principal del parte 003-n.');
      return { n: 0, failedAll };
    }

    const plan = initialList.map(it => ({ num: it.num, title: it.title }));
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
        forcedSec = cleanSectionName(target.title);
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

      for (let tryBack = 0; tryBack < 2 && !stopFlag && findSectionListItems(filterRe, false).length === 0; tryBack++) {
        const backBtn = findBackBtn();
        if (backBtn) backBtn.click(); else history.back();
        for (let t = 0; t < 25 && !stopFlag; t++) {
          if (findSectionListItems(filterRe, false).length > 0) break;
          await W(200);
        }
      }
      await W(450);
    }
    return { n: count, failedAll };
  };


  // =========================================================================
  // MOTOR DE SINCRONIZACIÓN GITHUB PLUG & PLAY (Presets + Fotos + Script)
  // Credenciales en clave separada para NO subir nunca el token al repo.
  // =========================================================================
  const GH_KEY = 'sv003_gh_v1';
  let ghCfg = (() => {
    try { return J.parse(L[GH_KEY] || 'null'); } catch (e) { return null; }
  })() || { repo: '', branch: 'main', token: '' };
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
    if (!r) throw new Error('Escribe el repo en formato usuario/repositorio (ej: miusuario/solved-003n).');
    if (requireWrite && !r.token) throw new Error('Para SUBIR cambios a GitHub hace falta pegar tu Token PAT (para descargar en repo público no hace falta).');
    let resp;
    try {
      resp = await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}`, { headers: ghHeaders(r.token) });
    } catch (e) {
      throw new Error('Bloqueo de red o CSP en Chrome al conectar con GitHub: ' + e.message);
    }
    if (resp.status === 401) throw new Error('Token inválido o caducado (401).');
    if (resp.status === 403 && !r.token) {
      // Límite sin token en api.github.com: validar directamente contra raw.githubusercontent.com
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
    // Modo público sin token: lectura directa por raw.githubusercontent.com (sin límite de 60 req/hora)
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

  // Subir Presets + Fotos incrementales a GitHub
  const syncPushToGitHub = async (statusFn) => {
    await ghTest(true);
    if (statusFn) statusFn('Subiendo presets.json...');
    const exportCfg = J.parse(J.stringify(cfg));
    delete exportCfg.loteManual;
    delete exportCfg.loteManualDate;
    await ghPutFile('presets.json', strToB64(J.stringify(exportCfg, null, 2)), 'Sync presets desde tablet');

    // Leer índice actual de fotos en GitHub para subir solo las fotos nuevas (ahorra tiempo y datos)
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
    for (const slot of PHOTO_SLOTS) {
      const localPool = await getPool(slot.id);
      const remoteUids = new Set((remoteIndex[slot.id] || []).map(x => x.uid));
      newIndex[slot.id] = [];

      for (let i = 0; i < localPool.length; i++) {
        const item = localPool[i];
        const path = `fotos/${slot.id}/${item.uid}.jpg`;
        newIndex[slot.id].push({ uid: item.uid, name: item.name, type: item.type || 'image/jpeg', path });
        if (!remoteUids.has(item.uid)) {
          if (statusFn) statusFn(`Subiendo foto nueva (${slot.id} ${i + 1}/${localPool.length})...`);
          const bytes = new Uint8Array(item.buf);
          await ghPutFile(path, bytesToB64(bytes), `Foto ${slot.id} ${item.uid}`);
          uploadedPhotos++;
        }
      }
    }

    if (statusFn) statusFn('Actualizando fotos/index.json...');
    await ghPutFile('fotos/index.json', strToB64(J.stringify(newIndex, null, 2)), 'Actualizar índice de fotos', idxSha);
    return { uploadedPhotos };
  };

  // Subir un archivo local (.js / .txt) como script.js directamente a GitHub
  const syncPushScriptToGitHub = async (file, statusFn) => {
    await ghTest(true);
    if (statusFn) statusFn('Leyendo archivo ' + file.name + '...');
    const txt = await file.text();
    if (!txt || txt.trim().length < 200) throw new Error('El archivo parece vacío o demasiado corto.');
    if (statusFn) statusFn('Subiendo ' + file.name + ' como script.js a GitHub...');
    await ghPutFile('script.js', strToB64(txt), 'Actualizar script.js (' + file.name + ')');
    // También actualizar la copia local en Solved Hub de esta misma tablet
    try {
      const hub = J.parse(L['sv_hub'] || '{}') || {};
      const keyName = Object.keys(hub).find(k => /003|solved/i.test(k)) || 'Auto_Solved_003n';
      hub[keyName] = txt;
      L['sv_hub'] = J.stringify(hub);
    } catch (e) {}
    return { sizeKB: M.round(txt.length / 1024), txt };
  };

  // Descargar Presets + Fotos + script.js (si existe) desde GitHub
  const syncPullFromGitHub = async (statusFn) => {
    await ghTest(false);
    let presetsOk = false, downloadedPhotos = 0, scriptUpdated = false;

    if (statusFn) statusFn('Descargando presets.json...');
    const pFile = await ghGetFile('presets.json');
    if (pFile) {
      const parsed = J.parse(pFile.text());
      if (parsed && parsed.presets) {
        cfg = parsed;
        cfg.date = TODAY();
        if (!cfg.cierre) cfg.cierre = DEFAULT_CFG.cierre;
        if (!cfg.cierre.limpiezaMem) cfg.cierre.limpiezaMem = {};
        saveCfg();
        presetsOk = true;
      }
    }

    if (statusFn) statusFn('Comprobando fotos/index.json...');
    const idxFile = await ghGetFile('fotos/index.json');
    if (idxFile) {
      const remoteIndex = J.parse(idxFile.text()) || {};
      for (const slot of PHOTO_SLOTS) {
        const remoteList = remoteIndex[slot.id] || [];
        const localPool = await getPool(slot.id);
        const localMap = new Map(localPool.map(x => [x.uid, x]));
        const nextPool = [];

        for (let i = 0; i < remoteList.length; i++) {
          const meta = remoteList[i];
          if (localMap.has(meta.uid)) {
            nextPool.push(localMap.get(meta.uid));
            continue;
          }
          if (statusFn) statusFn(`Descargando foto (${slot.id} ${i + 1}/${remoteList.length})...`);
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
        await savePool(slot.id, nextPool);
      }
    }

    // Comprobar si hay un script.js actualizado en el repositorio (editado por Claude u otra IA)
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
  // INTERFAZ VISUAL FLOTANTE + PASTILLA MINIMIZABLE + MODO SIGILO (X)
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

  // Pastilla flotante discretísima cuando está minimizado
  const pill = E('div', '', 'position:fixed;bottom:72px;right:10px;z-index:99999;display:none;align-items:center;gap:4px;background:#0369a1;color:#fff;border:1.5px solid #e0f2fe;border-radius:999px;padding:5px 10px;font:bold 12px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);user-select:none');
  pill.id = PILL_ID;
  const pillOpenBtn = E('span', '⚡ 003-n ▲', 'cursor:pointer;padding-right:4px');
  const pillCloseBtn = E('span', '✕', 'cursor:pointer;background:rgba(255,255,255,.2);border-radius:50%;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;font-size:11px');
  pill.append(pillOpenBtn, pillCloseBtn);
  D.body.append(pill);

  const box = E('div', '', 'position:fixed;inset:6px 6px auto;z-index:99999;max-height:88vh;overflow:auto;background:#ffffff;color:#0f172a;border:2px solid #0284c7;border-radius:10px;padding:10px;font:13px/1.35 system-ui,sans-serif;box-shadow:0 10px 25px rgba(0,0,0,.28)');
  box.id = UI_ID;

  const minimizePanel = () => {
    box.style.display = 'none';
    pill.style.display = 'flex';
  };
  const restorePanel = () => {
    pill.style.display = 'none';
    box.style.display = 'block';
    render();
  };
  const destroyAll = () => {
    stopFlag = true;
    box.remove();
    pill.remove();
  };

  pillOpenBtn.onclick = restorePanel;
  pillCloseBtn.onclick = destroyAll;

  const hdr = E('div', '', 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;gap:6px');
  const hdrBtns = E('div', '', 'display:flex;gap:5px;align-items:center');
  hdrBtns.append(
    BTN('— Minimizar', '#0284c7', minimizePanel, 'padding:4px 9px;font-size:12px'),
    BTN('✕', '#dc2626', destroyAll, 'padding:4px 9px;font-size:12px')
  );
  hdr.append(E('b', 'Auto Solved 003-n (v5.3)', 'font-size:14px;color:#0369a1'), hdrBtns);
  box.append(hdr);

  const tabsBar = E('div', '', 'display:flex;gap:4px;margin-bottom:8px');
  const body = E('div');
  box.append(tabsBar, body);

  let showPresetEditor = false;
  let expandedPhotoSlot = null;

  const render = async () => {
    tabsBar.replaceChildren();
    body.replaceChildren();

    const mkTab = (id, label) => {
      const active = cfg.tab === id;
      return BTN(label, active ? '#0284c7' : '#e2e8f0', () => { cfg.tab = id; saveCfg(); render(); },
        `flex:1;color:${active ? '#fff' : '#334155'};padding:7px 2px;font-size:11.5px`);
    };
    tabsBar.append(
      mkTab('gen', '1.Inicio'),
      mkTab('env', '2.Envase'),
      mkTab('pho', '3.Fotos'),
      mkTab('end', '4.Cierre'),
      mkTab('gh', '☁️GitHub')
    );

    // ---------------------------------------------------------------------
    // PESTAÑA 1: GRABAR DATOS Y PRESETS (Secciones 1 a 9)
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
        const name = prompt('Nombre del nuevo Preset (ej. Bidones Zumo, BIB 10kg):')?.trim();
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

      // Botón Nuevo Día: limpia foto de pegatina vieja, pone fecha de hoy y lote nuevo
      const newDayBtn = BTN('🔄 Nuevo día', '#0f766e', async () => {
        cfg.date = TODAY();
        cfg.loteManual = '';
        cfg.loteManualDate = '';
        cfg.cierre.t1 = ''; cfg.cierre.t2 = ''; cfg.cierre.t3 = '';
        cfg.cierre.horaFin = ''; cfg.cierre.cantTotal = '';
        cfg.cierre.merma1 = '0'; cfg.cierre.merma2 = '0'; cfg.cierre.merma3 = '0';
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

      const loteInp = INP('text', getLote(), 'Ej: 26121501', 'font-weight:bold');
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
          edBox.append(E('div', 'Este preset está vacío. Entra en una sección con datos y pulsa "🔴 Grabar esta sección".', 'font-size:12px;color:#64748b'));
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
        // Exportar / Importar copia de seguridad JSON
        const expBtn = BTN('💾 Exportar Backup', '#0369a1', () => {
          const blob = new Blob([J.stringify(cfg, null, 2)], { type: 'application/json' });
          const a = D.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `Backup_Solved_003n_${TODAY()}.json`;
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
              cfg = parsed;
              cfg.date = TODAY();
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
            alert(`✅ Grabados ${n} datos en "${cfg.activePreset}".`);
          }, 'flex:1'),
          BTN('▶ Rellenar sección', '#16a34a', async () => {
            stopFlag = false;
            statusBox.textContent = 'Rellenando sección...';
            const failed = await applyPresetToCurrentSection(t => statusBox.textContent = t);
            statusBox.textContent = failed.length
              ? `⚠️ Revisa: ${failed.join(', ')}. Pulsa el disquete de Solved.`
              : '✅ Sección rellenada. Pulsa el disquete azul para guardar.';
          }, 'flex:1')
        ));
      } else {
        const detectedNow = findSectionListItems(TARGET_SECTION_RE, false).length;
        body.append(E('div',
          savedCount
            ? `✅ Preset "${cfg.activePreset}" (${savedCount} datos) + automáticos (Lote ${getLote()}, Tª 6–8 ºC, OKs y fotos aleatorias).`
            : `ℹ️ Automático activo: Fecha, Lote (${getLote()}), Tª 6–8 ºC, Alérgeno=No y OKs. Graba un parte hecho con el botón rojo.`,
          `font-size:11.5px;color:${savedCount ? '#166534' : '#1e40af'};background:${savedCount ? '#dcfce7' : '#dbeafe'};padding:6px;border-radius:6px;margin:4px 0`
        ));

        const runBatchUI = async (mode) => {
          stopFlag = false;
          const liveBar = E('div', '', 'display:flex;gap:6px;align-items:center');
          const liveTxt = E('span', mode === 'record' ? 'Iniciando grabación...' : 'Iniciando rellenado...', `flex:1;font-size:12px;font-weight:bold;color:${mode === 'record' ? '#b91c1c' : '#15803d'}`);
          const stopB = BTN('⏹ Parar', mode === 'record' ? '#64748b' : '#dc2626', () => { stopFlag = true; }, 'padding:5px 9px;font-size:12px');
          liveBar.append(liveTxt, stopB);
          tabsBar.style.display = 'none';
          body.replaceChildren(liveBar);
          let res = { n: 0, failedAll: [] };
          try { res = await runBatchSections(mode, t => { liveTxt.textContent = t; }); }
          catch (e) { alert('ERR: ' + e.message); }
          finally { forcedSec = ''; tabsBar.style.display = 'flex'; await render(); }
          const warn = res.failedAll.length ? `\n\n⚠️ Revisa a mano:\n- ${res.failedAll.join('\n- ')}` : '';
          if (stopFlag) alert((mode === 'record' ? 'Grabación' : 'Rellenado') + ' detenido.' + warn);
          else if (mode === 'record') alert(`✅ Grabados ${res.n} datos en "${cfg.activePreset}".` + warn);
          else alert('✅ Secciones 1 a 9 rellenadas y guardadas. Solo falta la hora de inicio.' + warn);
        };

        body.append(
          ROW(BTN(`🔴 Grabar TODO (1–9 + envase 1) [${detectedNow}]`, '#dc2626', () => runBatchUI('record'), 'flex:1')),
          ROW(BTN(`🚀 Rellenar TODO (Secc. 1–9) [${detectedNow}]`, '#16a34a', () => runBatchUI('fill'), 'flex:1'))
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

      body.append(
        ROW(E('span', 'Fecha/Horas:', LB), dI, t1I, t2I),
        ROW(E('span', 'Desde/Tot/Paso:', LB), e1I, e2I, mI),
        ROW(E('span', 'Pausa envases (s):', LB), (() => { const pI = INP('number', String(cfg.envPause ?? 4), '4', 'max-width:70px'); pI.oninput = pI.onchange = () => { cfg.envPause = M.max(1, +pI.value || 4); saveCfg(); }; return pI; })()),
        pmRow('Peso hoy (kg):', () => env.peso, v => { env.peso = v; }, env.base === 'bidones' ? 'Ej: 280.6' : 'Vacío = ' + (env.base === 'bib20' ? '20.3±0.3' : '10.2±0.2'), LB + ';font-weight:700;color:#0369a1')
      );

      const pBox = E('div', '', 'border:1px solid #94a3b8;border-radius:7px;padding:6px;margin:6px 0;background:#f8fafc');
      pBox.append(E('div', 'Parámetros de envasado (valor ± margen):', 'font-weight:700;font-size:12px;margin-bottom:3px'));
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
      body.append(pBox);

      const cards = getCards();
      if (cards.length) {
        body.append(ROW(BTN('🔴 Grabar este envase al preset', '#dc2626', async () => {
          const n = await recordEnvSection(env);
          await render();
          alert(n ? `✅ Grabados ${n} datos de envasado en "${cfg.activePreset}".` : 'No hay datos contestados.');
        }, 'flex:1')));
      } else {
        body.append(E('div', 'Abre "CONTROL DE ENVASADO nº1" en Solved antes de pulsar Iniciar.', 'font-size:12px;color:#b45309;background:#fef3c7;padding:6px;border-radius:6px;margin:4px 0'));
      }

      const goBtn = BTN('▶ Iniciar Control de Envasado', '#16a34a', async () => {
        if (!anyCards()) { alert('Abre primero "CONTROL DE ENVASADO nº1" en Solved.'); return; }
        saveCfg();
        const a = M.max(1, +env.e1 || 1);
        const b = M.max(a, +env.e2 || a);
        const bi = String(env.m).toLowerCase() === 'bi';
        const sp = M.max(1, +env.m || 1);
        const sq = [];
        for (let v = a; v <= b;) {
          sq.push(v);
          v = bi ? (v & 1 ? v + 1 : v + 9) : v + sp;
        }

        const s1 = toSec(env.t1);
        let s2 = toSec(env.t2);
        if (s2 < s1) s2 += 86400;
        const dt = s2 - s1;
        let curT = s1, prevV = 0;

        stopFlag = false;
        const failedEnv = [];
        const stopBtn = BTN('⏹ PARAR', '#dc2626', () => { stopFlag = true; }, 'flex:1');
        body.replaceChildren(ROW(stopBtn));

        try {
          for (let i = 0; i < sq.length; i++) {
            if (stopFlag) break;
            const ev = sq[i];
            if (i > 0) {
              if (bi && !(ev & 1) && prevV === ev - 1) {
                curT += 70 + M.round(M.random() * 30);
              } else {
                const tg = s1 + (b > a ? ((ev - a) / (b - a)) * dt : 0);
                curT = M.max(curT + 60, M.round(tg + (M.random() * 2 - 1) * M.min(60, dt / 20)));
              }
            }
            prevV = ev;
            const tm = fromSec(curT);
            stopBtn.textContent = `⏹ PARAR — Envase ${ev} (${tm})`;
            await fillEnvasadoBlock(ev, tm, i, env, failedEnv);

            if (stopFlag || i === sq.length - 1) break;
            const pausa = M.max(1, +(cfg.envPause ?? 4) || 4);
            for (let sLeft = pausa; sLeft > 0 && !stopFlag; sLeft--) {
              stopBtn.textContent = `⏹ PARAR — Envase ${ev} hecho. Siguiente en ${sLeft} s`;
              await W(1000);
            }
            if (stopFlag) break;
            const addBtn = QA('button, a, div, span').reverse().find(x => x.offsetWidth && !inPanel(x) && x.children.length < 3 && /adir secc/i.test(T(x)));
            if (!addBtn) { alert('No se encontró el botón Añadir sección'); break; }
            const u0 = location.href;
            addBtn.scrollIntoView({ block: 'center' });
            await W(250);
            (addBtn.closest('button, a') || addBtn).click();
            for (let k = 0; k < 25 && location.href === u0 && !stopFlag; k++) await W(250);
            await W(900);
          }
        } catch (e) { alert('ERR envasado: ' + e.message); }
        await render();
        if (failedEnv.length) alert('⚠️ Revisa:\n- ' + [...new Set(failedEnv)].join('\n- '));
      }, 'flex:1');
      body.append(ROW(goBtn));
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 3: BANCO DE FOTOS ALEATORIAS (10+ POR CATEGORÍA)
    // ---------------------------------------------------------------------
    if (cfg.tab === 'pho') {
      body.append(E('div', 'Sube 10 o más fotos en cada grupo. Se comprimen solas para que no pesen y suban al instante.',
        'font-size:11.5px;color:#334155;background:#f1f5f9;padding:6px;border-radius:6px;margin-bottom:6px'));

      const list = E('div', '', 'display:flex;flex-direction:column;gap:7px;max-height:54vh;overflow:auto');

      for (const slot of PHOTO_SLOTS) {
        let pool = [];
        try { pool = await getPool(slot.id); } catch (e) {}
        const count = pool.length;
        const ok10 = count >= 10;

        const card = E('div', '', `padding:7px;border:1px solid ${ok10 ? '#86efac' : '#cbd5e1'};border-radius:7px;background:${ok10 ? '#f0fdf4' : '#f8fafc'}`);
        const topRow = E('div', '', 'display:flex;align-items:center;gap:6px');
        const info = E('div', '', 'flex:1;min-width:0');
        info.append(
          E('div', slot.label, 'font-weight:700;font-size:12px;color:#0f172a'),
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
            try { await addPhotosToPool(slot.id, fInp.files); }
            catch (e) { alert('No se pudieron guardar las fotos: ' + e.message); }
            expandedPhotoSlot = slot.id;
            render();
          }
        };

        const addBtn = BTN('+ Subir', '#0284c7', () => fInp.click(), 'padding:5px 8px;font-size:11.5px');
        const viewBtn = BTN(expandedPhotoSlot === slot.id ? 'Ocultar' : `Ver (${count})`, '#475569', () => {
          expandedPhotoSlot = expandedPhotoSlot === slot.id ? null : slot.id;
          render();
        }, 'padding:5px 7px;font-size:11.5px');

        topRow.append(info, fInp, addBtn);
        if (count > 0) topRow.append(viewBtn);
        card.append(topRow);

        if (expandedPhotoSlot === slot.id && count > 0) {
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
            delOne.onclick = async () => { await removePhotoFromPool(slot.id, item.uid); render(); };
            cell.append(delOne);
            grid.append(cell);
          });
          card.append(grid);
        }
        list.append(card);
      }
      body.append(list);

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
    // PESTAÑA 4: CIERRE Y CONTROL FINAL (Secciones 29 a 33)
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

      const boxEnd = E('div', '', 'border:1.5px solid #0284c7;border-radius:8px;padding:7px;margin-bottom:6px;background:#f0f9ff');
      boxEnd.append(
        E('div', '29. Control Final (suma turnos, OKs, mermas=0 y fotos filtros)', 'font-weight:800;font-size:12px;color:#0369a1;margin-bottom:4px'),
        ROW(E('span', 'Turnos 1/2/3:', LB), t1I, t2I, t3I),
        ROW(E('span', 'Total / Hora fin:', LB), totI, hFinI),
        ROW(E('span', 'Mermas 1/2/3:', LB), m1I, m2I, m3I),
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
        const warn = res.failedAll.length ? `\n\n⚠️ Revisa:\n- ${res.failedAll.join('\n- ')}` : '';
        if (!stopFlag) alert(`✅ Completado (${res.n} sección/es).` + warn);
      };

      body.append(
        ROW(BTN('🏁 Rellenar 29. Control Final', '#16a34a', () => runEndUI('final', 'Control Final'), 'flex:1')),
        ROW(
          BTN('🚫 30. Sin incidencias (N/A)', '#0369a1', () => runEndUI('na', 'Incidencias N/A'), 'flex:1;font-size:12px'),
          BTN('🧹 Rellenar Limpiezas (31–32)', '#0f766e', () => runEndUI('limp', 'Limpiezas'), 'flex:1;font-size:12px')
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
            : '💡 Consejo: abre una Limpieza de línea ya hecha y pulsa el botón rojo para memorizarla.',
          'font-size:11px;color:#475569;margin-top:4px'));
      }
    }

    // ---------------------------------------------------------------------
    // PESTAÑA 5: SINCRONIZACIÓN PLUG & PLAY CON GITHUB
    // ---------------------------------------------------------------------
    if (cfg.tab === 'gh') {
      const LB = 'font-size:12px;font-weight:700;width:84px;color:#0f172a';
      const repoI = INP('text', ghCfg.repo || '', 'usuario/repositorio (ej: miuser/solved-003n)');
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
        E('div', 'Repo público: pon solo usuario/repo para descargar en cualquier tablet sin token. El Token PAT solo hace falta si quieres subir cambios desde la tablet (o si el repo es privado).',
          'font-size:11px;color:#475569;background:#f8fafc;padding:6px;border-radius:6px;margin-top:4px')
      );
    }
  };

  D.body.append(box);
  await render();
})();
