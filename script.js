// ============================================================================
// AUTO SOLVED — GRABAR UN PARTE Y DUPLICARLO + ENVASADO SEMIAUTOMÁTICO (v8.3)
// Repositorio: akramjabbari95-afk/solved (rama main) — Ruta: script.js
// ============================================================================
(async () => {
  const D = document, L = localStorage, J = JSON, M = Math;
  const VERSION = '8.3';
  const UI_ID = 'sv003_panel', PILL_ID = 'sv003_pill';
  const old = D.getElementById(UI_ID);
  const oldPill = D.getElementById(PILL_ID);
  if (old || oldPill) {
    // Minimizado: volver a pulsar el marcador lo abre otra vez. Abierto: lo cierra.
    const abrir = oldPill && oldPill.style.display !== 'none' ? oldPill.querySelector('[data-abrir]') : null;
    if (abrir) { abrir.click(); return; }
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
      try { localStorage.setItem(LOG_KEY, JSON.stringify(diagLogs.slice(-300))); } catch (e) {}
    }, 1200);
  };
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
    if (isNaN(g) || g <= 0) return '→ siempre ' + c + ' (sin margen)';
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
  // COPIAS DE SEGURIDAD (en la tablet)
  // =========================================================================
  const dbLee = async (clave) => {
    const db = await openDB();
    return new Promise((res, rej) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(clave);
      req.onsuccess = () => res(req.result === undefined ? null : req.result);
      req.onerror = () => rej(req.error);
    });
  };
  const dbPon = async (clave, valor) => {
    const db = await openDB();
    return new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(valor, clave);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  };

  // Antes de grabar encima, importar, traer de GitHub o borrar, se guarda cómo estaba todo
  const COPIAS_KEY = '__copias__', COPIAS_MAX = 12;
  const leeCopias = async () => { try { const c = await dbLee(COPIAS_KEY); return Array.isArray(c) ? c : []; } catch (e) { return []; } };
  const haceCopia = async (motivo) => {
    try {
      const l = await leeCopias();
      l.push({ ts: Date.now(), motivo, txt: J.stringify(cfg) });
      await dbPon(COPIAS_KEY, l.slice(-COPIAS_MAX));
      return true;
    } catch (e) { addLog('warn', '⚠️ No se pudo guardar la copia de seguridad: ' + e.message); return false; }
  };

  // =========================================================================
  // CONFIGURACIÓN Y PRESETS (guardados en la tablet)
  // =========================================================================
  const CFG_KEY = 'sv003_cfg_v4';
  const ESQUEMA = 8;
  let OLD_CFG = null;
  try { OLD_CFG = J.parse(L['sv003_cfg_v3'] || 'null'); } catch (e) {}
  const DEFAULT_CFG = () => ({
    tab: 'gen',
    date: TODAY(),
    loteSeq: '01',
    operario: (OLD_CFG && OLD_CFG.operario) || '286',
    activePreset: (OLD_CFG && OLD_CFG.activePreset) || 'Bidones Bicabezal',
    presets: (OLD_CFG && OLD_CFG.presets) || { 'Bidones Bicabezal': {}, 'Cajas BIB': {} },
    includeCierreInBatch: false,
    includeInicioInBatch: true,
    cierre: { limpiezaMem: {} }
  });

  const normalizeCfg = (target) => {
    const c = target && typeof target === 'object' ? target : DEFAULT_CFG();
    c.date = TODAY();
    if (!c.loteSeq) c.loteSeq = '01';
    if (!c.presets || !Object.keys(c.presets).length) c.presets = { 'Bidones Bicabezal': {}, 'Cajas BIB': {} };
    if (!c.presets[c.activePreset]) c.activePreset = Object.keys(c.presets)[0];
    for (const k of ['presetEnv', 'presetMeta', 'fotosSeccion', 'borrados', 'abiertos']) if (!c[k] || typeof c[k] !== 'object') c[k] = {};
    if (!c.cierre || typeof c.cierre !== 'object') c.cierre = {};
    if (!c.cierre.limpiezaMem) c.cierre.limpiezaMem = {};
    if (typeof c.includeCierreInBatch !== 'boolean') c.includeCierreInBatch = false;
    if (typeof c.includeInicioInBatch !== 'boolean') c.includeInicioInBatch = true;
    c.envJumpMin = M.max(1, Number(c.envJumpMin) || 15);
    if (typeof c.envAutoNow !== 'boolean') c.envAutoNow = true;
    return c;
  };

  // Arregla una configuración hecha con la v7.16 o anterior. Devuelve lo que ha tocado, para el log
  const migraCfg = (c) => {
    if (!c || (c.esquema || 0) >= ESQUEMA) return '';
    const hecho = { fantasma: 0, fotos: 0, filtros: 0, env: 0 };
    const esFantasma = s => /^CONTROLES?$/.test(U(s));
    for (const n of Object.keys(c.presets || {})) {
      const p = c.presets[n] || {};
      for (const k of Object.keys(p)) {
        if (k.includes(' :: ') && esFantasma(k.split(' :: ')[0])) { delete p[k]; hecho.fantasma++; continue; }
        p[k] = limpiaValor({ cLbl: k.split(' :: ').pop() }, p[k]);     // "1.512" son 1512
      }
    }
    delete c.presetPos;
    const reg = c.fotosSeccion = c.fotosSeccion || {};
    for (const k of Object.keys(reg)) {
      const [preset, clave = ''] = k.split('|'), [sec, lbl = ''] = clave.split(' :: ');
      if (esFantasma(sec)) { delete reg[k]; hecho.fotos++; continue; }
      if (claseFoto({ sec, label: lbl, cLbl: lbl }) !== 'preset') { delete reg[k]; hecho.filtros++; continue; }
      if (!(c.presets || {})[preset] && !Object.keys(reg).some(x => x.endsWith('|' + clave) && (c.presets || {})[x.split('|')[0]])) {
        // preset renombrado: su foto se quedó con el nombre viejo. Si solo hay un preset con esa sección, es de ese
        const cand = Object.keys(c.presets || {}).filter(n => presetHasSectionData(c.presets[n], sec));
        if (cand.length === 1) { reg[cand[0] + '|' + clave] = reg[k]; delete reg[k]; hecho.fotos++; }
      }
    }
    for (const [n, e] of Object.entries(c.presetEnv || {})) {
      if (!e || e.tanda) continue;
      const usado = Object.keys((c.presets || {})[n] || {}).length > 0 || Object.values(e.f || {}).some(Boolean);
      const conDatos = usado || e.peso || Object.entries(e.p || {}).some(([k, v]) => v && !['pesoVer', 'cabezal'].includes(k));
      if (!conDatos) { delete c.presetEnv[n]; continue; }             // nunca se tocó: que se cree limpio
      const m = String(e.m || '').toLowerCase(), s = adivinaSecuencia(n);
      // el "bi" de fábrica no quiere decir nada en un preset sin usar ni en un formato que no es bicabezal
      if (m === 'bi') { if (s) ponSecuencia(e, s.tanda, s.salto); else if (usado && !/PET|ALOE/.test(U(n))) ponSecuencia(e, 2, 10); }
      else if (+m > 0) ponSecuencia(e, 1, +m);
      const f = {};
      for (const [k, v] of Object.entries(e.f || {})) if (v !== '' && v != null) f[cleanLabelName(k)] = v;
      e.f = f;
      if (Object.keys(f).some(k => /LLENADORA PET|INVERSOR DE BOTELLAS/.test(k))) { e.sinNum = true; e.cada = 60; }   // el PET no numera envases
      hecho.env++;
    }
    delete c.envSession; delete c.capturaUlt;
    if (c.codProd && !c.codProdDe) delete c.codProd;                 // mandaba sobre el producto de todos los presets
    c.esquema = ESQUEMA;
    return `${hecho.fantasma} datos repetidos fuera, ${hecho.fotos} fotos recolocadas, ${hecho.filtros} fotos de filtro o etiqueta que ya no se copian, ${hecho.env} secuencias`;
  };

  let cfg = null;
  try { cfg = J.parse(L[CFG_KEY] || 'null'); } catch (e) {}
  cfg = normalizeCfg(cfg);

  const saveCfg = () => { try { L[CFG_KEY] = J.stringify(cfg); } catch (e) { alert('No se pudo guardar la configuración: ' + e.message); } };
  const getLote = () => (cfg.loteManual && cfg.loteManualDate === cfg.date) ? cfg.loteManual : makeDailyLote(cfg.date, cfg.loteSeq || '01');
  const getActivePresetData = () => cfg.presets[cfg.activePreset] || (cfg.presets[cfg.activePreset] = {});

  // Todo lo que cuelga del nombre de un preset, para renombrarlo o borrarlo entero
  const renombraPreset = (viejo, nuevo) => {
    for (const m of ['presets', 'presetEnv', 'presetMeta']) if (cfg[m] && cfg[m][viejo] !== undefined) { cfg[m][nuevo] = cfg[m][viejo]; delete cfg[m][viejo]; }
    for (const m of ['fotosSeccion', 'lotesFoto']) for (const k of Object.keys(cfg[m] || {})) {
      if (k.startsWith(nuevo + '|')) delete cfg[m][k];
    }
    for (const m of ['fotosSeccion', 'lotesFoto']) for (const k of Object.keys(cfg[m] || {})) {
      if (k.startsWith(viejo + '|')) { cfg[m][nuevo + k.slice(viejo.length)] = cfg[m][k]; delete cfg[m][k]; }
    }
    if (cfg.envLast && cfg.envLast.preset === viejo) cfg.envLast.preset = nuevo;
    cfg.borrados[viejo] = Date.now();
    delete cfg.borrados[nuevo];
    if (cfg.activePreset === viejo) cfg.activePreset = nuevo;
  };
  const borraPreset = (n) => {
    for (const m of ['presets', 'presetEnv', 'presetMeta']) if (cfg[m]) delete cfg[m][n];
    for (const m of ['fotosSeccion', 'lotesFoto']) for (const k of Object.keys(cfg[m] || {})) if (k.startsWith(n + '|')) delete cfg[m][k];
    cfg.borrados[n] = Date.now();
    if (cfg.activePreset === n) cfg.activePreset = Object.keys(cfg.presets)[0];
  };

  // =========================================================================
  // DETECCIÓN DE SECCIONES Y CONTROLES EN SOLVED (CUALQUIER FORMATO)
  // =========================================================================
  const ENV_SEC_RE = /CONTROL\s+DE\s+ENVASADO/i;

  // Qué es cada sección, por su título. De esto depende qué se rellena al empezar, qué va con los
  // botones de envasado y qué solo se toca cuando se pide el cierre.
  const tipoSec = (title) => {
    const u = U(title);
    if (/CONTROL\s+DE\s+ENVASADO/.test(u)) return 'env';
    if (/CONTROL\s+FINAL/.test(u)) return 'final';
    if (/INCIDENCIA/.test(u)) return 'incid';
    if (/LIMPIEZAS?\s+DE\b/.test(u)) return 'limp';
    if (/RESPONSABLE/.test(u)) return 'resp';
    return 'inicio';
  };
  const TIPOS_CIERRE = ['final', 'incid', 'limp', 'resp'];

  const cleanSectionName = (s) => U(s)
    .replace(/^\d{1,3}\s+/, '')
    .replace(/\s*(KEYBOARD_ARROW_DOWN|KEYBOARD_ARROW_UP|EXPAND_MORE|EXPAND_LESS|CHEVRON_RIGHT)\b.*$/i, '')
    .replace(/\s*\d+\/\d+.*$/, '')
    .replace(/\s+ALERGENO.*$/, '')
    .replace(/\s+N[º°O.]?\s*\d+$/i, '')
    .trim();

  const cleanLabelName = (s) => U(String(s || '').split('\n')[0]).replace(/^\d{1,3}(?:\.\d{1,3})?\s+/, '').replace(/\s*\*$/, '').trim();
  // Etiqueta sin códigos ni signos: "TEMPERATURA LLENADORA LÍQUIDOS (ºC) (PCC1)" → "TEMPERATURA LLENADORA LIQUIDOS"
  const normLbl = (s) => U(s).replace(/\([^)]*\)/g, ' ').replace(/[^A-Z0-9]+/g, ' ').trim();
  // Nombre corto para avisos y listas
  const rotulo = (c) => String((c && (c.label || c.cLbl)) || '').split('\n')[0].replace(/\s*\*\s*$/, '').trim();

  let forcedSec = '';

  const getSectionHeader = () => {
    if (forcedSec) return cleanSectionName(forcedSec);
    // Cualquier título visible arriba en la vista de controles (vale para cualquier formato nuevo)
    const todos = QA('h1, h2').filter(e => !inPanel(e) && vis(e))
      .map(e => ({ el: e, txt: cleanText(e), r: e.getBoundingClientRect() }))
      .filter(x => x.txt.length >= 3 && x.txt.length <= 100 && !/^(solved|secciones|menu)$/i.test(x.txt));
    const h1s = todos.filter(x => x.r.top >= 0 && x.r.top < 240).sort((a, b) => a.r.top - b.r.top || a.txt.length - b.txt.length);
    if (h1s.length) return cleanSectionName(h1s[0].txt);
    // con la página bajada el título queda fuera de la pantalla: vale el último que haya antes de la primera tarjeta
    const carta = QA(CARD_SEL).find(c => !inPanel(c));
    const antes = carta ? todos.filter(x => x.el.compareDocumentPosition(carta) & Node.DOCUMENT_POSITION_FOLLOWING) : [];
    return antes.length ? cleanSectionName(antes[antes.length - 1].txt) : '';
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

  // Una tarjeta de foto se reconoce por su etiqueta, porque enseña la imagen subida o porque su valor
  // es el nombre de un archivo (las de "escanear código" plegadas solo enseñan eso)
  const RE_FOTO_LBL = /ADJUNTAR|\bFOTO\b|\bFOTOGRAF/;
  const pareceFotoTexto = (t) => RE_FOTO_LBL.test(U(t || ''));
  const esValorFoto = (v) => /\.(jpe?g|png|heic|webp)\b/i.test(v || '') || /^\d{10,}_[0-9a-f]{6,}-/i.test(String(v || '').trim());
  const pareceFotoCardEl = (el) => {
    const h = Q('h3', el);
    return pareceFotoTexto(h ? h.textContent : '') || esValorFoto(collapsedValue(el));
  };
  const imgHttpDe = (card) => card
    ? [...card.querySelectorAll('img')].find(im => /^https?:/.test(String(im.currentSrc || im.src || ''))) || null
    : null;
  const esFoto = (c) => c.kind === 'file' || !!imgHttpDe(c.card) || (c.kind === 'done' && (pareceFotoTexto(c.label) || esValorFoto(c.value)));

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
    const repes = {};
    return nodes.map(card => {
      const h3 = Q('h3', card);
      const label = (h3 ? cleanText(h3) : '').replace(/\s+/g, ' ').trim();
      const cSec = cleanSectionName(sec);
      const cLbl = cleanLabelName(label);
      // si una etiqueta se repite dentro de la sección, la segunda lleva " #2" para no pisarse
      const base = (cSec ? cSec + ' :: ' : '') + cLbl;
      repes[base] = (repes[base] || 0) + 1;
      const key = base + (repes[base] > 1 ? ' #' + repes[base] : '');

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
      const fileInput = Q('input[type="file"]', card) || (card.parentElement && QA(CARD_SEL, card.parentElement).length <= 1 && Q('input[type="file"]', card.parentElement)) || null;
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

      return { card, sec: cSec, label, cLbl, key, kind, value: '', autoInput, chips, toggleBtns, fileInput, matSel, nativeSel, radios, checkEl, textInputs };
    });
  };

  // Solved cambia el elemento de la tarjeta al desplegarla o contestarla: hay que volver a buscarla por su clave
  const buscaCard = (key) => getCards().find(x => x.key === key) || null;
  const abreCard = async (c) => {
    if (!c || c.kind !== 'done') return c;
    try { (Q('button', c.card) || c.card).click(); } catch (e) {}
    for (let t = 0; t < 8; t++) { await W(120); const n = buscaCard(c.key); if (n && n.kind !== 'done') return n; }
    return buscaCard(c.key);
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
  const txtChip = b => cleanText(b) || T(b);
  // Todas las opciones marcadas: en "Zonas" de las limpiezas puede haber varias a la vez
  const chipsMarcados = (chips) => {
    if (!chips || !chips.length) return [];
    const cls = b => String(b.className || '');
    if (chips.some(b => /(^|\s)bg-transparent(\s|$)/.test(cls(b)))) {
      const on = chips.filter(b => /(^|\s)bg-(?!transparent\b)[a-z]+-\d{2,3}(\s|$)/.test(cls(b)));
      if (on.length > 1) return on.map(txtChip);
    }
    const uno = getSelectedChipText(chips);
    return uno ? [uno] : [];
  };

  const readAutoValue = (c) => {
    const iv = (c.autoInput.value || '').trim();
    if (iv) return iv;
    const bad = t => !t || t.length < 2 || t.length > 90 || ICON_WORDS.test(t) || /^\d{1,3}$/.test(t) ||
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
    if (c.kind === 'chip') return chipsMarcados(c.chips).join(' | ');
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
  // LISTA DE SECCIONES DEL PARTE
  // =========================================================================
  const textoPlano = (el) => T(el).replace(/(keyboard_arrow_\w+|expand_(?:more|less)|chevron_(?:right|left)|arrow_\w+)/gi, ' ').replace(/\s+/g, ' ').trim();

  // "8 Controles" es la cuenta que lleva cada sección, no una sección más. Hasta la v7.16 se colaba en la
  // lista: el programa veía el doble de secciones, grababa y rellenaba dos veces y tocaba el cierre al empezar.
  // Ojo: "2 CONTROL DE PRESIONES" también empieza por número y "Control", y esa sí es una sección.
  const esSoloCuenta = (t) => /^\d{1,3}\s+Control(?:es)?\W*(?:\d+\/\d+.*)?$/i.test(t) || (t.length < 40 && /^\d{1,3}\s+Controles\b/i.test(t));
  const esCuenta = (el) => {
    let tc = el.textContent || '';
    if (tc.length > 400) return false;
    tc = tc.replace(/\s+/g, ' ');
    if (tc.length > 80 || !/\d\s*Control/i.test(tc)) return false;
    return esSoloCuenta(textoPlano(el)) || esSoloCuenta(cleanText(el));
  };

  const extractSectionTitleFromCard = (box, fallbackIdx) => {
    const bTxt = T(box);
    const m = bTxt.match(/^(\d{1,3})\s+([^\n]+)/);
    let num = fallbackIdx;
    let rawTitle = '';
    if (m) {
      num = +m[1];
      rawTitle = m[2];
    } else {
      const firstLine = bTxt.split('\n').map(x => x.trim()).find(x => x && !ICON_WORDS.test(x) && !esSoloCuenta(x) && !/^\d+\/\d+$/.test(x));
      rawTitle = firstLine || '';
    }
    rawTitle = rawTitle
      .replace(/\s*(keyboard_arrow_down|keyboard_arrow_up|expand_more|expand_less|chevron_right).*$/i, '')
      .replace(/\s*\d+\/\d+.*$/i, '')
      .replace(/\s*\d+\s+Controles.*$/i, '')
      .trim();
    return { num, rawTitle };
  };

  // Todas las secciones del parte abierto, una sola vez cada una
  const listaSecciones = () => {
    const cuentas = QA('a, button, span, div').filter(el => esCuenta(el) && el.offsetWidth && !inPanel(el) && !el.closest('[data-testid="add-section-btn"]'));
    const hojas = cuentas.filter(el => !cuentas.some(o => o !== el && el.contains(o)));
    const items = [], vistas = new Set();
    hojas.forEach((h, i) => {
      let box = h.parentElement, picked = null;
      for (let up = 0; up < 14 && box && box !== D.body; up++, box = box.parentElement) {
        if (box.tagName.toLowerCase() === 'solved-checklist-preview-tidy') break;
        if (hojas.some(o => o !== h && box.contains(o))) break;   // aquí ya entra la sección de al lado
        const t = textoPlano(box);
        if (t.length > 450) break;
        if (esSoloCuenta(t)) continue;                            // todavía es solo la cuenta
        picked = box;
        if (/^\d{1,3}\s+\S/.test(t)) break;                       // "5 ENVASE PRIMARIO…": esta es la tarjeta
      }
      if (!picked || vistas.has(picked)) return;
      vistas.add(picked);
      const { num, rawTitle } = extractSectionTitleFromCard(picked, i + 1);
      if (!rawTitle || /^controles?\b/i.test(rawTitle) && rawTitle.length < 12) return;
      items.push({ num, title: rawTitle, card: picked, link: h.closest('button, a, [role="button"]') || h });
    });
    return items;
  };

  // La búsqueda de la 7.16, quitando los "Controles" repetidos. Solo entra si la de arriba no encuentra nada
  const listaSecciones716 = () => {
    const links = QA('a, button, span, div').filter(el => {
      if (!el.offsetWidth || inPanel(el) || el.closest('[data-testid="add-section-btn"]')) return false;
      const txt = T(el);
      return txt.length > 0 && txt.length < 40 && /^\d+\s+Controles\b/i.test(txt);
    });
    const items = [], vistas = new Set();
    links.forEach((link, i) => {
      let box = link.parentElement, picked = null;
      for (let up = 0; up < 9 && box && box !== D.body; up++, box = box.parentElement) {
        if (box.tagName.toLowerCase() === 'solved-checklist-preview-tidy') break;
        const t = T(box);
        if (QA('a, button, span, div', box).filter(x => x.offsetWidth && !x.children.length && /^\d+\s+Controles\b/i.test(T(x))).length > 1) break;
        if (t.length < 450 && /\b\d+\s+Controles\b/i.test(t)) { picked = box; if (/^\d{1,3}\s+/.test(t)) break; }
      }
      if (!picked || vistas.has(picked)) return;
      vistas.add(picked);
      const { num, rawTitle } = extractSectionTitleFromCard(picked, i + 1);
      if (rawTitle && !/^controles?$/i.test(rawTitle)) items.push({ num, title: rawTitle, card: picked, link: link.closest('button, a, [role="button"]') || link });
    });
    return items;
  };

  // tipos = null → todas
  const findSectionListItems = (tipos = null) => {
    let l = listaSecciones();
    if (!l.length) l = listaSecciones716();
    return l.map(x => ({ ...x, cleanSec: cleanSectionName(x.title), tipo: tipoSec(x.title) }))
      .filter(x => !tipos || tipos.includes(x.tipo)).sort((a, b) => a.num - b.num);
  };

  const onIndexPage = () => !anyCards() && QA('a, button, span, div').some(el => esCuenta(el) && el.offsetWidth && !inPanel(el));

  // =========================================================================
  // QUÉ SE HACE CON CADA FOTO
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

  const isPegatinaInicio = c => /INICIO/.test(U(c.sec)) && /ETIQUET|PEGATINA|BIDON/.test(U(c.label)) && !/MALLA|METAL|FILTRO/.test(U(c.label));

  // 'filtro' → como siempre, del banco de la pestaña 3. No se copia del parte grabado
  // 'dia'    → etiquetas y pegatinas de hoy: control inicial, control final, caja y palé
  // 'preset' → etiqueta del proveedor de envases: se copia de la grabación
  const claseFoto = (c) => {
    const l = U(c.cLbl || c.label), s = U(c.sec);
    if (/FILTRO|MALLA|METALIC/.test(l)) return 'filtro';
    if (isPegatinaInicio(c) || /TERMINAD|BIDON|PEGATINA|ETIQUETADO/.test(l)) return 'dia';
    if (/^ETIQUETA DE (CAJA|PALE)/.test(s) || /CONTROL FINAL|INCIDENCIA|LIMPIEZA|CONTROL DE ENVASADO/.test(s)) return 'dia';
    return 'preset';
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
  // FOTOS DE LAS ETIQUETAS DE PROVEEDOR, POR PRESET Y SECCIÓN
  // =========================================================================
  const slugCorto = (x, n) => U(x).replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase().slice(0, n);
  const secSlotId = (preset, key) => 'sec__' + slugCorto(preset, 26) + '__' + slugCorto(key, 46);
  const fotoSecRegistro = () => (cfg.fotosSeccion = cfg.fotosSeccion || {});

  // La foto grabada para esta tarjeta en este preset (misma sección, aunque cambie el código entre paréntesis)
  const fotoSecDe = (c, preset = cfg.activePreset) => {
    const reg = fotoSecRegistro();
    if (reg[preset + '|' + c.key]) return reg[preset + '|' + c.key];
    const mias = Object.keys(reg).filter(k => k.startsWith(preset + '|')).map(k => k.slice(preset.length + 1));
    const sec = secParecida([...new Set(mias.map(k => k.split(' :: ')[0]))], c.sec);
    if (!sec) return null;
    const iguales = mias.filter(k => k.split(' :: ')[0] === sec && normLbl(k.split(' :: ')[1] || '') === normLbl(c.cLbl));
    return iguales.length === 1 ? reg[preset + '|' + iguales[0]] : null;
  };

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

  // Baja la imagen que ya está subida en la tarjeta y la deja reducida. No guarda nada todavía.
  const bajaFoto = async (c0) => {
    let c = c0;
    const habia = c.kind === 'done' ? !!c.value : !!imgHttpDe(c.card);
    if (c.kind === 'done') c = await abreCard(c) || c;
    let img = imgHttpDe(c.card);
    for (let t = 0; t < (habia ? 14 : 3) && !img && !stopFlag; t++) {
      await W(220);
      c = buscaCard(c0.key) || c;
      img = imgHttpDe(c.card);
    }
    if (!img) return { ok: false, vacia: !habia, motivo: habia ? 'no se ve la imagen en la tarjeta' : 'no tenía foto' };
    const url = String(img.currentSrc || img.src);
    let motivo = '';
    for (let intento = 0; intento < 3 && !stopFlag; intento++) {
      if (intento) await W(900 * intento);
      try {
        const r = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (!r.ok) { motivo = 'el servidor respondió ' + r.status; if (r.status < 500) break; continue; }
        const blob = await r.blob();
        if (!blob || !blob.size) { motivo = 'la descarga vino vacía'; continue; }
        const small = await comprimirBlob(blob, 1280, 0.82);
        const nombre = (decodeURIComponent(url.split('?')[0]).split('/').pop() || 'foto.jpg').slice(-60);
        return { ok: true, buf: await small.arrayBuffer(), nombre, kb: M.round(small.size / 1024) };
      } catch (e) { motivo = 'no se pudo bajar del servidor'; }
    }
    return { ok: false, vacia: false, motivo };
  };

  const guardaFotoPreset = async (preset, f) => {
    const sid = secSlotId(preset, f.key);
    await savePool(sid, [{
      uid: 'sec-' + Date.now().toString(36) + '-' + M.random().toString(36).slice(2, 7),
      name: f.nombre, type: 'image/jpeg', buf: f.buf, ts: Date.now()
    }]);
    fotoSecRegistro()[preset + '|' + f.key] = {
      slotId: sid, sec: f.sec, label: f.cLbl, nombre: f.nombre, ts: new Date().toISOString(), kb: f.kb
    };
  };

  // =========================================================================
  // LOTES DE ENVASE: la foto de la etiqueta debe ser del lote que se usa
  // =========================================================================
  const LOTE_SLOTS = ['primario', 'secundario', 'terciario'];

  const envLoteKeys = (pData) => Object.keys(pData || {})
    .filter(k => k.includes('::') && /LOTE/.test(U(k.split('::')[1] || '')) && /ENVASE|DADOS/.test(U(k.split('::')[0] || '')))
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

  // =========================================================================
  // QUÉ SE GRABA, QUÉ ES DE CADA DÍA Y QUÉ VALOR LLEVA CADA CASILLA
  // =========================================================================
  const isLoteDG = c => (/DATOS GENERALES/.test(c.sec) || /^1\./.test(U(c.label))) && /^LOTE\b/.test(c.cLbl);
  const isTempOrigen = c => /^T\W{0,2}\s*(DE\s+)?DEP|^T\W{0,2}\s*ORIGEN|TEMP\w*\s+.*(DEP|ORIGEN)/.test(c.cLbl);
  const isProductoDG = c => /^PRODUCTO\b/.test(c.cLbl) && (!c.sec || /DATOS GENERALES/.test(c.sec));

  // Lo único que no se copia del parte grabado. Todo lo demás va tal cual y luego él cambia lo que toque
  const esDelDia = (c) => {
    const l = c.cLbl, s = c.sec || '';
    if (/^FECHA\b/.test(l)) return 'fecha';                          // la de hoy
    if (/OPERARIO/.test(l)) return 'operario';                       // el que lleva la tablet
    if (isLoteDG(c)) return 'lote';                                  // el de hoy
    // lo que firma otra persona: responsable de turno y análisis del laboratorio
    if (/RESPONSABLE/.test(s) || /RESPONSABLE|FIRMA|ANALISTA|^ANALISIS/.test(l)) return 'firma';
    return '';
  };
  const esHoraCard = (c) => /\bHORA\b/.test(c.cLbl || '');

  // Datos que se copian tal cual pero que cada día suelen ser otros: al terminar se enseñan para repasarlos
  const convieneMirar = (lbl, v) => !/^[.\s0-]*$/.test(String(v || '')) && !/^N\/?A$|^OK$/i.test(String(v)) &&
    /PRESION|TEMPERATURA|^T[ªº]|CAUDAL|CONDUCTIVIDAD|BRIX|CANTIDAD|CONSUMID|INCOMPLET|MERMA|TURNO|DESCRIPCION|OBSERVACION|\bHORA\b/.test(U(lbl));

  const par = s => ((U(s).match(/\(([^)]*)\)/) || [])[1] || '').trim();
  const baseSec = s => U(s).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const cifras = s => (U(s).match(/\d+/g) || []).join('.');
  // Misma sección aunque el nombre cambie un poco. Nunca mezcla Paster 2 con Paster 5, ni tapón con botella.
  const sinInst = s => String(s || '').replace(/ \[\d+\]$/, '');       // "LIMPIEZAS DE LINEA [2]" es la segunda del parte
  const secParecida = (secs, sec) => {
    if (!sec) return '';
    if (secs.includes(sec)) return sec;
    if (sinInst(sec) !== sec) return secParecida(secs, sinInst(sec));
    const c = secs.filter(s => s && baseSec(s) === baseSec(sec) && cifras(s) === cifras(sec) && (!par(s) || !par(sec) || par(s) === par(sec)));
    if (c.length === 1) return c[0];
    const d = secs.filter(s => s && !par(s) !== !par(sec) && baseSec(s) === baseSec(sec));
    return d.length === 1 ? d[0] : '';
  };
  const secsDe = (pData) => [...new Set(Object.keys(pData || {}).filter(k => k.includes(' :: ') && pData[k] !== '').map(k => k.split(' :: ')[0]))];
  const presetHasSectionData = (pData, cleanSec) => !!secParecida(secsDe(pData), cleanSec);

  const buscaEnPreset = (pData, c) => {
    const val = k => (k in pData && pData[k] !== '' && pData[k] != null) ? String(pData[k]) : '';
    if (val(c.key)) return val(c.key);
    const sec = secParecida(secsDe(pData), c.sec);
    if (sec) {
      const mias = Object.keys(pData).filter(k => k.startsWith(sec + ' :: ') && pData[k] !== '');
      const exacta = mias.find(k => k.slice(sec.length + 4) === c.cLbl);
      if (exacta) return val(exacta);
      const n = normLbl(c.cLbl);
      const iguales = mias.filter(k => normLbl(k.slice(sec.length + 4)) === n);
      if (n && iguales.length === 1) return val(iguales[0]);
      return '';
    }
    return val(c.cLbl) || val(c.label);        // presets muy antiguos, sin sección en la clave
  };

  const metaDe = (name = cfg.activePreset) => (cfg.presetMeta || {})[name] || {};
  const opVal = () => { const o = String(cfg.operario || '286').trim(); const m = o.match(/^\d+/); return m ? m[0] : o; };
  const fixCod = v => String(v || '').trim().toUpperCase().replace(/^([A-Z]{3})([0-9O]+)$/, (m, a, b) => a + b.replace(/O/g, '0'));
  // El código de producto escrito a mano vale para ese día y ese preset; si no, manda el grabado
  const codProdHoy = () => (cfg.codProd && cfg.codProdDe === cfg.date + '|' + cfg.activePreset) ? fixCod(cfg.codProd) : '';

  // Valor que lleva una casilla al rellenar. Si no hay, "por" dice el motivo.
  const valorPara = (c) => {
    const pData = getActivePresetData(), meta = metaDe();
    if (/^FECHA\b/.test(c.cLbl)) return { v: cfg.date || TODAY() };
    if (isLoteDG(c)) return { v: getLote() };
    if (/OPERARIO/.test(c.cLbl)) return { v: opVal() };
    const g = buscaEnPreset(pData, c);
    if (esHoraCard(c)) return /^\d{1,2}:\d{2}$/.test(g) ? { hora: g } : { v: '', por: 'hora' };
    if (isProductoDG(c) && codProdHoy()) return { v: codProdHoy() };
    if (esDelDia(c)) return { v: '', por: (meta.firmas || []).includes(c.key) || !meta.ts ? 'dia' : 'vacio' };
    if (g) return { v: g };
    if ((meta.vacios || []).includes(c.key)) return { v: '', por: 'vacio' };
    if (isTempOrigen(c)) return { v: '6.1-7.9', auto: true };          // presets sin esa temperatura grabada: como siempre
    return { v: '', por: 'sin' };
  };

  // =========================================================================
  // PONER VALORES EN LAS TARJETAS
  // =========================================================================
  // Opciones que hay que marcar para un valor grabado: "DEP 2 SM2, PASTER 2" son dos; "286" es "286 NOMBRE…"
  const opcionesDeChip = (chips, val) => {
    const v = U(val), t = b => U(txtChip(b));
    const igual = chips.find(b => t(b) === v);
    if (igual) return [igual];
    const cod = (v.match(/^\d{2,}\b/) || [])[0];
    if (cod) { const m = chips.find(b => t(b).split(/\s+/)[0] === cod); if (m) return [m]; }
    let resto = v;
    const out = [];
    for (const b of [...chips].sort((x, y) => t(y).length - t(x).length)) {
      const o = t(b), p = o ? resto.indexOf(o) : -1;
      if (p < 0) continue;
      out.push(b);
      resto = resto.slice(0, p) + ' ' + resto.slice(p + o.length);
    }
    return out.length && !/[A-Z0-9]/.test(resto) ? chips.filter(b => out.includes(b)) : [];
  };

  // Marca las opciones una a una (tras cada toque Solved puede repintar la tarjeta)
  const ponChips = async (c, val) => {
    const quiero = opcionesDeChip(c.chips, val).map(txtChip);
    if (!quiero.length) return false;
    for (const txt of quiero) {
      const cc = buscaCard(c.key) || c;
      if (cc.kind !== 'chip') return true;
      if (chipsMarcados(cc.chips).some(x => U(x) === U(txt))) continue;
      const b = cc.chips.find(x => U(txtChip(x)) === U(txt));
      if (!b) return false;
      b.click();
      await W(140);
    }
    return true;
  };

  const overlayOpts = () => QA('.cdk-overlay-container mat-option, .cdk-overlay-container .mat-mdc-option, .cdk-overlay-container [role="option"], .cdk-overlay-pane button, .cdk-overlay-pane li, [role="listbox"] [role="option"]')
    .filter(o => vis(o) && !inPanel(o));

  // "ENV0006 BIDON…" → ENV0006 · "71170701087060L-BEBIDAS…" → 71170701087060L · "286 NOMBRE" → 286
  const codigoDe = (v) => {
    const p = U(v).split(/[\s\-–:|()]+/)[0] || '';
    return /\d/.test(p) && p.length >= 3 ? p : '';
  };
  // Elige la opción que corresponde de verdad. Si ninguna encaja, no elige nada: mejor avisar que poner otra cosa
  const pickOption = (opts, val, strict) => {
    const v = U(val), txt = o => U(cleanText(o));
    if (!v) return null;
    const ex = opts.find(o => txt(o) === v);
    if (ex) return ex;
    const cod = codigoDe(v);
    if (cod) {
      const con = opts.filter(o => txt(o).split(/[\s\-–:|()]+/).includes(cod));
      if (con.length) return con.find(o => codigoDe(txt(o)) === cod) || con[0];
      if (!strict) return null;
    }
    const emp = opts.find(o => txt(o).startsWith(v)) || opts.find(o => txt(o).includes(v));
    if (emp || strict) return emp || null;
    const alreves = opts.filter(o => txt(o).length >= 6 && v.includes(txt(o)));
    return alreves.length === 1 ? alreves[0] : null;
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

  // En Solved, escribir no basta: la casilla se da por puesta y el buscador arranca al pulsar Intro
  const pulsaEnter = (el) => {
    for (const tipo of ['keydown', 'keypress', 'keyup']) {
      try {
        el.dispatchEvent(new KeyboardEvent(tipo, {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true
        }));
      } catch (e) {}
    }
  };
  // Escribe y confirma como a mano: valor e Intro. Si la tarjeta sigue abierta, sale de la casilla y repite el Intro
  const escribe = async (inp, v) => {
    setVal(inp, v, true);
    pulsaEnter(inp);
    await W(120);
    if (!inp.isConnected) return;
    setVal(inp, v);
    pulsaEnter(inp);
    await W(80);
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

  const ventanas = () => QA('[role="dialog"], mat-dialog-container').filter(e => vis(e) && !inPanel(e));

  // Algunos buscadores no usan el desplegable de siempre: sacan la lista dentro de la propia tarjeta o en una ventana
  const opcionesAmplias = (card) => {
    const fuera = overlayOpts();
    if (fuera.length) return fuera;
    const out = [];
    for (const z of [...ventanas(), card].filter(Boolean)) {
      for (const e of QA('[role="option"], mat-option, .mat-mdc-option, button.chip, li, tr, .result, .item, .option', z)) {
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
    for (let t = 0; t < veces && !stopFlag; t++) { await W(200); opts = card ? opcionesAmplias(card) : overlayOpts(); if (opts.length) break; }
    return opts;
  };

  // Último recurso: el valor está escrito en la ventana, el desplegable o la propia tarjeta aunque no parezca una lista
  const clicaValorSuelto = (card, val) => {
    const v = U(val), cod = codigoDe(v);
    if (v.length < 3) return null;
    const vale = t => t === v || t.startsWith(v + ' ') || (cod && codigoDe(t) === cod);
    const zonas = [Q('.cdk-overlay-container'), ...ventanas(), card].filter(Boolean);
    for (const z of zonas) {
      const cands = QA('[role="option"], mat-option, li, tr, td, button, a, span, div', z)
        .filter(e => vis(e) && !inPanel(e) && !e.closest('h3') && cleanText(e).length <= 120 && vale(U(cleanText(e))));
      const hoja = cands.find(e => !cands.some(o => o !== e && e.contains(o)));
      if (hoja) { (hoja.closest('[role="option"], mat-option, li, tr, button, a') || hoja).click(); return hoja; }
    }
    return null;
  };

  // Si una búsqueda fallida deja una ventana abierta, cerrarla para poder seguir con lo demás
  const cierraVentana = async () => {
    for (let t = 0; t < 2 && ventanas().length; t++) {
      const v = ventanas()[0];
      const b = QA('button', v).find(x => vis(x) && (/^(cancelar|cerrar|volver)$/i.test(cleanText(x)) || /(^|\s)(close|cancel)(\s|$)/.test(iconText(x)) || /cerrar|close/.test(attrText(x))));
      if (b) b.click();
      else D.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await W(350);
    }
  };

  // Para saber dónde saca Solved la lista cuando no la encontramos
  const radiografiaBuscador = (c) => {
    const n = sel => QA(sel).filter(e => vis(e) && !inPanel(e)).length;
    const dentro = QA('li, [role="option"], tr, .result, .item', c.card)
      .filter(e => vis(e)).slice(0, 4).map(e => cleanText(e).slice(0, 28));
    return `overlay=${Q('.cdk-overlay-container') ? 'sí' : 'no'} opciones=${n('[role="option"], mat-option, .mat-mdc-option')} ` +
      `listbox=${n('[role="listbox"]')} ventana=${ventanas().length} ` +
      `enTarjeta=${QA('li, tr', c.card).filter(vis).length}[${dentro.join(' | ')}]`;
  };

  const selectAutocomplete = async (c, val) => {
    const input = c.autoInput;
    if (!input || !val) return true;
    const cur = readAutoValue(c);
    if (cur && !input.value && (U(cur) === U(val) || (codigoDe(val) && codigoDe(cur) === codigoDe(val)))) return true;
    // primero por el código, que es corto y no falla; luego el texto entero y la primera palabra
    const cod = codigoDe(val), first = String(val).split(/\s+-\s+|\s+/)[0];
    const tries = [...new Set([cod, String(val), first].filter(x => x && x.length >= 2))];
    let vistas = [];
    let salioAlgo = false;
    for (const q of tries) {
      if (stopFlag) return false;
      for (const modo of ['rapido', 'lento']) {
        input.click();
        if (modo === 'rapido') setVal(input, q, true); else await tecleaLento(input, q);
        let opts = await esperaOpciones(modo === 'rapido' ? 3 : 5, c.card);
        if (!opts.length || !pickOption(opts, val)) {
          // no ha buscado solo: se le da a Intro, que es como se hace a mano
          pulsaEnter(input);
          const antes = opts.length;
          opts = await esperaOpciones(18, c.card);
          if (antes && opts.length && !pickOption(opts, val)) { await W(700); opts = opcionesAmplias(c.card); }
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
    }
    // último recurso: puede que el resultado esté escrito en la ventana aunque no lo veamos como lista
    const suelto = clicaValorSuelto(c.card, val);
    if (suelto) {
      await W(400);
      addLog('ok', `🔎 ${c.cLbl}: "${val}" no salía como lista, lo encontré escrito y lo pulsé`);
      await cierraBuscador(input);
      return true;
    }
    addLog('warn', salioAlgo
      ? `🔎 ${c.cLbl}: busqué "${val}" y salieron opciones que no encajan → ${vistas.join(' | ')}`
      : `🔎 ${c.cLbl}: busqué "${val}" y no salió ninguna lista · ${radiografiaBuscador(c)}`);
    setVal(input, '', true);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    input.blur();
    await cierraVentana();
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
    const opts = await esperaOpciones(12);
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

  // "8.500" son 8500 (Solved pone punto de miles) y "0,5" es 0.5
  const normNum = v => {
    let t = String(v || '').trim();
    if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
    return t;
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
  // Pone fecha y hora en una tarjeta de HORA, tenga una casilla o dos
  const ponHora = (c, iso, hhmm) => {
    const ins = c.textInputs || [];
    let ok = ins.length > 0;
    ins.forEach((p, i) => {
      if (p.type === 'date') setVal(p, iso);
      else if (p.type === 'datetime-local') setVal(p, iso + 'T' + hhmm);
      else if (p.type === 'time') setVal(p, hhmm);
      else if (ins.length === 1) { setDateTime(p, iso, hhmm, c.label); }
      else setVal(p, i > 0 || !/FECHA/.test(U(c.label)) ? hhmm : iso.split('-').reverse().join('/'));
      if (!p.value) ok = false;
    });
    return ok;
  };

  // Escribe un valor en una tarjeta de cualquier tipo. Lo que no se pueda poner lo apunta en "failed"
  const applyValueToCard = async (c, val, failed) => {
    if (val === '' || val == null) return;
    const nom = rotulo(c);
    if (c.kind === 'datetime') {
      c.textInputs.forEach(inp => {
        if (inp.type === 'date') setVal(inp, val);
        else if (inp.type === 'time') setVal(inp, val);
        else if (inp.type === 'datetime-local') setVal(inp, val.includes('T') ? val : cfg.date + 'T' + val);
        else setVal(inp, /^\d{4}-\d{2}-\d{2}$/.test(val) ? val.split('-').reverse().join('/') : val);
      });
    } else if (c.kind === 'chip') {
      if (!(await ponChips(c, val))) failed.push(nom + ' (no hay ninguna opción "' + val + '")');
    } else if (c.kind === 'togglegroup') {
      const btn = c.toggleBtns.find(b => U(cleanText(b)) === U(val));
      if (btn) (Q('button', btn) || btn).click();
      else failed.push(nom + ' (no hay ninguna opción "' + val + '")');
    } else if (c.kind === 'checkbox') {
      const want = /^(true|1|si|sí|yes|ok)$/i.test(String(val));
      const cur = readCheckState(c.checkEl);
      if (cur !== want) {
        const clickEl = Q('button, input, label', c.checkEl) || c.checkEl;
        clickEl.click();
      }
    } else if (c.kind === 'auto') {
      if (!(await selectAutocomplete(c, val))) failed.push(nom + ' (busqué "' + val + '" y no salió)');
    } else if (c.kind === 'nsel') {
      if (!selectNative(c.nativeSel, val)) failed.push(nom + ' (la opción "' + val + '" no está en la lista)');
    } else if (c.kind === 'radio') {
      if (!clickByText(c.card, val)) failed.push(nom + ' (opción "' + val + '" no encontrada)');
    } else if (c.kind === 'select') {
      if (!(await selectMatOption(c.matSel, val)) && !clickByText(c.card, val)) failed.push(nom + ' (no pude elegir "' + val + '")');
    } else if (c.textInputs[0]) {
      const inp = c.textInputs[0];
      let out = resolveRange(val, false, labelMin(c.label));
      if (/^-?\d+,\d+$/.test(out)) out = out.replace(',', '.');
      const isNum = /^-?\d+([.,]\d+)?$/.test(out);
      if (inp.type === 'number' && !isNum) {
        failed.push(nom + ' (la casilla es numérica y el valor es "' + val + '")');
      } else if (!isNum && out.length > 2) {
        // un texto puede tener lista de sugerencias: si sale la misma, se elige; si no, Intro
        inp.click();
        setVal(inp, out, true);
        await W(450);
        const m = pickOption(overlayOpts(), out, true);
        if (m) { m.click(); await W(300); } else await escribe(inp, out);
      } else {
        // números y el "." de las casillas que van vacías
        await escribe(inp, out);
      }
    } else if (!clickByText(c.card, val)) {
      failed.push(nom + ' (no encontré dónde poner "' + val + '")');
    }
  };

  // --- ¿Se ha quedado puesto? ---
  const limites = (v) => {
    const pm = String(v).match(PM_RE), rg = String(v).match(RANGE_ANY);
    if (pm) { const c = parseFloat(normNum(pm[1])), g = parseFloat(normNum(pm[2])); return [c - g, c + g]; }
    if (rg) return [parseFloat(normNum(rg[1])), parseFloat(normNum(rg[2]))];
    const n = normNum(v);
    return /^-?\d+(\.\d+)?$/.test(n) ? [+n, +n] : null;
  };
  const quedo = (c, v) => {
    const a = String(readCardCurrentValue(c) || '').trim();
    if (!a) return c.kind === 'done' && isDoneCollapsed(c.card);
    const lim = limites(v), na = normNum(a);
    if (lim && /^-?\d+(\.\d+)?$/.test(na)) return +na >= lim[0] - 1e-6 && +na <= lim[1] + 1e-6;
    const ua = U(a), uv = U(v);
    if (ua === uv || ua.startsWith(uv + ' ') || (uv.length >= 3 && ua.includes(uv)) || (ua.length >= 3 && uv.includes(ua))) return true;
    if (codigoDe(uv) && codigoDe(ua) === codigoDe(uv)) return true;
    const trozos = uv.split(/\s*[|,;]\s*/).filter(Boolean);
    return trozos.length > 1 && trozos.every(t => ua.includes(t));
  };
  // Vuelve a mirar lo que se acaba de poner. Lo que no se quedó se intenta otra vez y, si sigue mal, se avisa
  const comprueba = async (puestos, fallos) => {
    if (!puestos.length) return;
    await W(250);
    for (const p of puestos) {
      if (stopFlag) return;
      let c = buscaCard(p.key);
      if (!c || quedo(c, p.v)) continue;
      await W(350);                                                   // puede que Solved aún esté pintándolo
      c = buscaCard(p.key);
      if (!c || quedo(c, p.v)) continue;
      // un botón que parece sin marcar no se vuelve a pulsar: si estaba marcado, se quitaría
      if (c.kind !== 'chip' || readCardCurrentValue(c)) {
        if (c.kind === 'done') c = await abreCard(c) || c;
        await applyValueToCard(c, p.v, []);
        await W(350);
      }
      c = buscaCard(p.key);
      if (c && !quedo(c, p.v)) {
        const hay = readCardCurrentValue(c) || 'vacío';
        fallos.push(`${p.lbl}: tenía que quedar "${p.v}" y se ve "${hay}"`);
        addLog('warn', `⚠️ [${c.sec}] ${c.cLbl}: tenía que quedar "${p.v}" y se ve "${hay}"`);
      }
    }
  };

  let stopFlag = false;

  // =========================================================================
  // ENTRAR EN UNA SECCIÓN, GUARDARLA Y VOLVER A LA LISTA
  // =========================================================================
  const esperaTarjetas = async () => {
    let antes = -1, igual = 0;
    for (let t = 0; t < 40 && !stopFlag; t++) {
      const n = cardCount();
      igual = n && n === antes ? igual + 1 : 0;
      antes = n;
      if (igual >= 4) break;
      await W(150);
    }
  };

  // Vuelve a la lista de secciones. Tras guardar, Solved suele volver solo: se le deja un momento antes de dar atrás
  const volverALista = async (trasGuardar = false) => {
    const parte = parteId();
    for (let t = 0; t < (trasGuardar ? 14 : 1) && !stopFlag && !onIndexPage(); t++) await W(200);
    for (let intento = 0; intento < 3 && !stopFlag && !onIndexPage(); intento++) {
      const atras = findBackBtn();
      if (parteId() !== parte) history.forward();                     // se ha salido del parte: volver a él
      else if (atras) atras.click();
      else history.back();
      for (let t = 0; t < 30 && !stopFlag && !onIndexPage(); t++) await W(200);
    }
    await W(300);
    return onIndexPage();
  };

  // Entra en una sección de la lista. Devuelve '' si todo va bien o el motivo si no
  const abreSeccion = async (t, statusFn) => {
    let it = null;
    for (let k = 0; k < 35 && !stopFlag; k++) {
      const l = findSectionListItems();
      it = l.find(x => x.num === t.num && x.title === t.title) || l.find(x => x.title === t.title);
      if (it) break;
      await W(200);
    }
    if (stopFlag) return 'parado';
    if (!it) return 'no la encontré en la lista';
    it.card.scrollIntoView({ block: 'center' });
    await W(200);
    it.link.click();
    let ok = false;
    for (let k = 0; k < 70 && !stopFlag; k++) {
      await W(200);
      if (anyCards()) { ok = true; break; }
      if (statusFn && k && !(k % 5)) statusFn(`abriendo (${(k / 5) | 0} s)`);
    }
    if (!ok) return stopFlag ? 'parado' : 'no se abrió';
    await esperaTarjetas();
    // por si Solved abre otra: el título de dentro tiene que ser el de la que se pidió
    const dentro = getSectionHeader();
    if (dentro && dentro !== sinInst(t.cleanSec) && ultimaLista.some(x => x.cleanSec === dentro)) return `se abrió «${dentro}» en su lugar`;
    return '';
  };
  let ultimaLista = [];

  // Lo que hace falta de cada sección para volver a encontrarla. Si hay dos limpiezas o dos incidencias
  // en el parte, cada una lleva su número ("LIMPIEZAS DE LINEA [2]") y se graba y rellena por separado
  const paraPlan = (lista) => {
    const n = {};
    return lista.map(x => {
      n[x.cleanSec] = (n[x.cleanSec] || 0) + 1;
      const varias = ['limp', 'incid'].includes(x.tipo) && n[x.cleanSec] > 1;
      return { num: x.num, title: x.title, cleanSec: x.cleanSec + (varias ? ` [${n[x.cleanSec]}]` : ''), tipo: x.tipo };
    });
  };

  // =========================================================================
  // GRABAR UN PARTE ENTERO
  // =========================================================================
  // Cuántos controles de envasado se abren al grabar: con los 4 primeros sale la secuencia; el último dice hasta dónde llega
  const ENV_MUESTRAS = 4;

  const limpiaValor = (c, v) => {
    v = String(v || '').trim();
    // un lote o un código de artículo puede llevar puntos ("403.324") y no es un número
    if (/^-?[\d.,]+$/.test(v) && /\d/.test(v) && !/^LOTE|^ARTICULO|^PRODUCTO|CODIGO|^COD\b/.test(c.cLbl)) return normNum(v);
    return v;
  };

  // Lee la sección abierta y devuelve lo que hay, sin guardar nada
  const leeSeccion = async () => {
    await expandAllCardsIfNeeded(true);
    const r = { datos: {}, vacios: [], noOk: [], firmas: [], fotos: [], fotosKo: [] };
    for (const c0 of getCards()) {
      if (stopFlag) break;
      const c = buscaCard(c0.key) || c0;
      if (!c.cLbl) continue;
      if (esFoto(c) || esFoto(c0)) {
        if (claseFoto(c) !== 'preset') continue;
        const f = await bajaFoto(c);
        if (f.ok) {
          r.fotos.push({ key: c.key, sec: c.sec, cLbl: c.cLbl, lbl: rotulo(c), buf: f.buf, nombre: f.nombre, kb: f.kb });
          addLog('ok', `📸 Foto leída: [${c.sec}] ${c.cLbl} (${f.kb} KB)`);
        } else if (f.vacia) r.vacios.push(c.key);
        else {
          r.fotosKo.push({ key: c.key, lbl: `${c.sec} · ${rotulo(c)}`, motivo: f.motivo });
          addLog('warn', `⚠️ No se pudo leer la foto de [${c.sec}] ${c.cLbl}: ${f.motivo}`);
        }
        continue;
      }
      const suyo = esDelDia(c);
      if (suyo) { if (suyo === 'firma' && readCardCurrentValue(c)) r.firmas.push(c.key); continue; }
      const v = esHoraCard(c) ? (c.kind === 'done' && !c.value ? '' : await horaDeTarjeta(c)) : limpiaValor(c, readCardCurrentValue(c));
      if (!v) { r.vacios.push(c.key); continue; }
      if (/^NO OK$/i.test(v)) r.noOk.push(c.key);
      r.datos[c.key] = v;
      addLog('ok', `⏺️ [${c.sec}] ${c.cLbl} = "${v}"`);
    }
    return r;
  };

  // Dos secciones iguales en el parte (nº1, nº2…): manda la última, y lo que esa no tenga se queda de la anterior
  const juntaLecturas = (a, b) => {
    if (!a) return b;
    const datos = { ...a.datos, ...b.datos };
    const porClave = (x, y) => [...new Map([...x, ...y].map(e => [e.key, e])).values()];
    const fotos = porClave(a.fotos, b.fotos);
    return {
      datos, fotos,
      fotosKo: b.fotosKo, noOk: b.noOk, firmas: [...new Set([...a.firmas, ...b.firmas])],
      vacios: [...new Set([...a.vacios, ...b.vacios])].filter(k => !(k in datos) && !fotos.some(f => f.key === k))
    };
  };

  const loteDeSec = (pData, sec) => Object.keys(pData).filter(k => k.startsWith(sec + ' :: ') && /LOTE/.test(k.slice(sec.length))).sort().map(k => pData[k]).join('|');

  // Pasa lo leído al preset: cada sección leída sustituye entera a la que hubiera
  const vuelcaLecturas = async (preset, leidas, conservar) => {
    const viejo = cfg.presets[preset] || {}, nuevo = {};
    const metaV = metaDe(preset);
    for (const k of Object.keys(viejo)) if (conservar(k.split(' :: ')[0]) && !(k.split(' :: ')[0] in leidas)) nuevo[k] = viejo[k];
    const meta = { ts: Date.now(), v: VERSION, parte: parteId(), secs: [], vacios: [], firmas: [] };
    for (const campo of ['secs', 'vacios', 'firmas']) {
      meta[campo] = (metaV[campo] || []).filter(x => { const s = x.split(' :: ')[0]; return conservar(s) && !(s in leidas); });
    }
    const info = { datos: 0, fotos: [], fotosKo: [], noOk: [] };
    const reg = fotoSecRegistro();
    for (const [sec, r] of Object.entries(leidas)) {
      Object.assign(nuevo, r.datos);
      info.datos += Object.keys(r.datos).length;
      meta.secs.push(sec);
      meta.vacios.push(...r.vacios);
      meta.firmas.push(...r.firmas);
      info.noOk.push(...r.noOk);
      // foto que no se pudo bajar: la que había solo sirve si el lote sigue siendo el mismo
      const mismoLote = loteDeSec(viejo, sec) === loteDeSec(r.datos, sec);
      for (const k of Object.keys(reg)) {
        if (!k.startsWith(preset + '|' + sec + ' :: ')) continue;
        const clave = k.slice(preset.length + 1);
        if (r.fotosKo.some(f => f.key === clave) && mismoLote) continue;
        delete reg[k];
      }
      for (const f of r.fotos) {
        try { await guardaFotoPreset(preset, f); info.fotos.push(`${f.sec} · ${f.lbl}`); }
        catch (e) { info.fotosKo.push({ key: f.key, lbl: `${f.sec} · ${f.lbl}`, motivo: 'no se pudo guardar en la tablet: ' + e.message }); }
      }
      info.fotosKo.push(...r.fotosKo);
    }
    cfg.presets[preset] = nuevo;
    cfg.presetMeta = cfg.presetMeta || {};
    cfg.presetMeta[preset] = meta;
    if (cfg.borrados) delete cfg.borrados[preset];
    if (cfg.presetPos) delete cfg.presetPos[preset];
    saveCfg();
    return info;
  };

  const planGrabar = () => {
    const l = findSectionListItems();
    const env = l.filter(x => x.tipo === 'env');
    const mirar = env.slice(0, ENV_MUESTRAS), ult = env.length > ENV_MUESTRAS ? env[env.length - 1] : null;
    // todo menos la firma del responsable de turno; de envasado, los primeros y el último
    const plan = paraPlan(l);
    return plan.map((t, i) => ({ ...t, ultimo: l[i] === ult })).filter((t, i) => t.tipo !== 'resp' && (t.tipo !== 'env' || mirar.includes(l[i]) || t.ultimo));
  };

  // Recorre el parte, lo lee todo y SOLO al final lo guarda. Si se para a medias, el preset no cambia
  const grabaParte = async (preset, statusFn) => {
    ultimaLista = findSectionListItems();
    const plan = planGrabar();
    const res = { preset, total: plan.length, secs: 0, datos: 0, fotos: [], fotosKo: [], noOk: [], fallos: [], env: null, parado: false };
    const leidas = {}, envs = [], malas = new Set();
    addLog('info', `=== GRABAR TODO en "${preset}" (${plan.length} secciones) ===`);
    for (let i = 0; i < plan.length && !stopFlag; i++) {
      const t = plan[i], tag = `[${i + 1}/${plan.length}] ${t.num}. ${t.title}`;
      statusFn(`Grabando ${tag}`);
      const mal = await abreSeccion(t, x => statusFn(`${tag}: ${x}`));
      if (mal) {
        if (stopFlag) break;
        res.fallos.push(`${t.num}. ${t.title} (${mal})`);
        malas.add(t.cleanSec);
        addLog('err', `❌ ${tag}: ${mal}`);
        await volverALista();
        continue;
      }
      forcedSec = t.cleanSec;
      try {
        if (t.tipo === 'env') {
          const e = await leeEnvasado();
          e.titulo = t.title; e.ultimo = t.ultimo;
          envs.push(e);
          addLog('info', `🧪 ${tag}: ${e.tieneNum ? `envase nº ${e.num == null ? '(vacío)' : e.num} (casilla "${e.etiqueta}")` : 'sin número de envase'}${e.hhmm ? ' a las ' + e.hhmm : ''}, ${e.campos.filter(f => f.v).length} datos`);
        } else {
          const r = await leeSeccion();
          leidas[t.cleanSec] = juntaLecturas(leidas[t.cleanSec], r);
          addLog('ok', `✅ ${tag}: ${Object.keys(r.datos).length} datos, ${r.fotos.length} fotos`);
        }
        res.secs++;
      } finally { forcedSec = ''; }
      await volverALista();
    }
    if (stopFlag) {
      res.parado = true;
      addLog('warn', '⏹️ Grabación parada a medias: el preset se queda como estaba');
      return res;
    }
    if (!Object.keys(leidas).length && !envs.length) return res;
    statusFn('Guardando el preset…');
    await haceCopia(`Antes de grabar «${preset}»`);
    Object.assign(res, await vuelcaLecturas(preset, leidas, s => malas.has(s)));
    if (envs.length) res.env = aplicaEnvasado(preset, envs);
    saveCfg();
    addLog(res.fallos.length ? 'warn' : 'ok', `=== FIN GRABAR: ${res.secs}/${plan.length} secciones, ${res.datos} datos, ${res.fotos.length} fotos, ${res.fallos.length} fallos ===`);
    return res;
  };

  // =========================================================================
  // RELLENAR
  // =========================================================================
  // Pone la foto que toque en una tarjeta. Si no hay ninguna que valga para hoy, lo apunta en "tuyo"
  const ponFoto = async (c, statusFn, fallos, tuyo) => {
    if (c.kind === 'done' || !c.fileInput) return false;
    if (imgHttpDe(c.card)) { addLog('info', `📷 [${c.sec}] ${c.cLbl}: ya tiene foto, no la toco`); return false; }
    const clase = claseFoto(c), antes = snapCard(c.card);
    let puesta = false, cual = '';
    if (clase === 'preset') {
      const reg = fotoSecDe(c), banco = matchPhotoSlot(c);
      if (reg) { puesta = !!(await attachRandomPhotoToInput(c.fileInput, reg.slotId)); cual = 'la del preset'; }
      if (!puesta && banco) { puesta = !!(await attachRandomPhotoToInput(c.fileInput, banco)); cual = 'la del banco'; }
    } else if (clase === 'filtro') {
      const banco = matchPhotoSlot(c);
      if (banco) { puesta = !!(await attachRandomPhotoToInput(c.fileInput, await resolveSlotForFill(banco))); cual = 'la del banco'; }
    } else if (isPegatinaInicio(c)) {
      puesta = await attachPegatina(c.fileInput); cual = 'la pegatina de hoy';
    }
    if (!puesta) { tuyo.push(`📷 ${rotulo(c)}`); return false; }
    if (statusFn) statusFn(`📷 ${rotulo(c)}: subiendo ${cual}…`);
    if (await waitUpload(c.card, antes)) addLog('ok', `📷 [${c.sec}] ${c.cLbl}: subida ${cual}`);
    else fallos.push(`${rotulo(c)}: no pude confirmar que la foto se subiera`);
    return true;
  };

  const yaPuesto = (c) => {
    if (c.kind === 'datetime') return false;
    if (c.kind === 'auto' && c.autoInput && c.autoInput.value) return false;      // texto escrito en el buscador sin elegir nada
    const v = readCardCurrentValue(c);
    return !!v && !(c.kind === 'checkbox' && v === 'FALSE');
  };

  // Rellena la sección abierta con lo grabado. Lo que ya esté contestado no se toca
  const rellenaSeccion = async (statusFn, valorDe = valorPara) => {
    await expandAllCardsIfNeeded(false);
    const fallos = [], tuyo = [], puestos = [], mirar = [];
    let cambios = 0;                                         // si no se toca nada, no hace falta guardar
    const cartas = getCards();
    // Solved pone sola la fecha y la hora de ahora. Si la sección está sin tocar, esas horas también se cambian
    const sinTocar = !cartas.some(c => c.kind === 'done' && !esHoraCard(c));
    for (const c0 of cartas) {
      if (stopFlag) break;
      let c = buscaCard(c0.key) || c0;
      if (!c.cLbl || (c.kind === 'done' && !(sinTocar && esHoraCard(c)))) continue;
      if (statusFn) statusFn(rotulo(c));
      if (esFoto(c)) { if (await ponFoto(c, statusFn, fallos, tuyo)) cambios++; continue; }
      if (esHoraCard(c)) {
        const h = valorDe(c).hora;
        if (!h) { if (c.kind !== 'done') tuyo.push(rotulo(c)); continue; }
        if (c.kind === 'done') c = await abreCard(c) || c;
        cambios++;
        if (ponHora(c, cfg.date, h)) { mirar.push(`${rotulo(c)}: ${h}`); addLog('ok', `✅ [${c.sec}] ${c.cLbl} = ${cfg.date} ${h}`); }
        else fallos.push(`${rotulo(c)}: no se pudo poner la hora ${h}`);
        await W(150);
        continue;
      }
      if (yaPuesto(c)) {                                    // lo has puesto tú: solo se confirma
        if (c.kind === 'text' && c.textInputs[0]) { await escribe(c.textInputs[0], c.textInputs[0].value); cambios++; }
        continue;
      }
      const x = valorDe(c);
      if (!x.v) {
        if (x.por === 'dia') tuyo.push(rotulo(c));
        else if (x.por === 'sin') { tuyo.push(rotulo(c) + ' (no estaba en lo grabado)'); addLog('warn', `⚠️ Sin dato para [${c.sec}] ${c.cLbl} (${c.kind})`); }
        continue;
      }
      const antes = fallos.length;
      cambios++;
      await applyValueToCard(c, x.v, fallos);
      if (fallos.length === antes) {
        puestos.push({ key: c.key, v: x.v, lbl: rotulo(c), auto: x.auto });
        addLog('ok', `✅ [${c.sec}] ${c.cLbl} = "${x.v}"`);
      } else addLog('err', `❌ [${c.sec}] ${fallos[fallos.length - 1]}`);
      await W(80);
    }
    await comprueba(puestos, fallos);
    for (const p of puestos) {
      if (/^NO OK$/i.test(p.v)) mirar.push(`${p.lbl}: NO OK (así estaba en el parte grabado)`);
      else if (convieneMirar(p.lbl, p.v)) { const c = buscaCard(p.key); mirar.push(`${p.lbl}: ${(c && readCardCurrentValue(c)) || p.v}${p.auto ? ' (automática, no estaba grabada: pon la de hoy)' : ''}`); }
    }
    return { fallos, tuyo, mirar, puestos: puestos.length, cambios };
  };

  // La firma del responsable solo se abre si está escrita en la pestaña 4
  const conFirma = (x) => x.tipo !== 'resp' || !!cfg.cierre.responsable;
  const planRellenar = () => paraPlan(findSectionListItems())
    .filter(x => conFirma(x) && ((x.tipo === 'inicio' && cfg.includeInicioInBatch) || (TIPOS_CIERRE.includes(x.tipo) && cfg.includeCierreInBatch)));

  // En el parte grabado había dos limpiezas y en este solo hay una: avisar, porque añadirla es cosa suya
  const faltanRepetidas = (plan) => secsDe(getActivePresetData())
    .filter(s => sinInst(s) !== s && plan.some(t => t.cleanSec === sinInst(s)) && !plan.some(t => t.cleanSec === s))
    .map(s => `En el parte grabado había otra «${sinInst(s)}»: añade la sección y vuelve a rellenar`);

  // Recorre las secciones que se le pasen, rellena, guarda y vuelve
  const recorreYRellena = async (plan, statusFn, nombre, modo = '') => {
    const res = { total: plan.length, secs: 0, puestos: 0, fallos: [], tuyo: faltanRepetidas(plan), mirar: [], parado: false };
    ultimaLista = findSectionListItems();
    addLog('info', `=== ${nombre} con "${cfg.activePreset}" (${plan.length} secciones) ===`);
    for (let i = 0; i < plan.length && !stopFlag; i++) {
      const t = plan[i], tag = `[${i + 1}/${plan.length}] ${t.num}. ${t.title}`;
      statusFn(`Rellenando ${tag}`);
      const mal = await abreSeccion(t, x => statusFn(`${tag}: ${x}`));
      if (mal) {
        if (stopFlag) break;
        res.fallos.push(`${t.title}: ${mal}`);
        addLog('err', `❌ ${tag}: ${mal}`);
        await volverALista();
        continue;
      }
      forcedSec = t.cleanSec;
      let guardada = false;
      try {
        const r = await rellenaSeccion(x => statusFn(`${tag} → ${x}`), TIPOS_CIERRE.includes(t.tipo) ? c => valorCierre(t.tipo, c, modo) : valorPara);
        res.puestos += r.puestos;
        for (const k of ['fallos', 'tuyo', 'mirar']) r[k].forEach(x => res[k].push(`${t.title} → ${x}`));
        if (stopFlag) break;
        if (!r.cambios) { res.secs++; addLog('info', `= ${tag}: no había nada que poner`); }
        else {
          statusFn(`${tag}: guardando…`);
          await W(500);
          await waitIdle();
          if (await saveSection()) { res.secs++; addLog('ok', `💾 Guardada ${tag} (${r.puestos} puestos)`); }
          else { res.fallos.push(`${t.title}: no encontré el botón de guardar`); addLog('warn', `⚠️ ${tag}: sin botón de guardar`); }
        }
        guardada = !!r.cambios;
      } finally { forcedSec = ''; }
      await volverALista(guardada);
    }
    res.parado = stopFlag;
    addLog(res.fallos.length ? 'warn' : 'ok', `=== FIN ${nombre}: ${res.secs}/${plan.length} secciones, ${res.puestos} datos, ${res.fallos.length} fallos, ${res.tuyo.length} pendientes tuyos ===`);
    return res;
  };

  // =========================================================================
  // CORREGIR UN DATO EN TODOS LOS CONTROLES DE ENVASADO
  // =========================================================================
  const corrigeDatoEnEnvasados = async (que, valorTxt, statusFn) => {
    const res = { hechas: 0, cambiados: 0, iguales: 0, total: 0, fallos: [], aviso: '' };
    if (!onIndexPage()) { statusFn('Saliendo a la lista de secciones…'); await volverALista(); }
    ultimaLista = findSectionListItems();
    const plan = paraPlan(ultimaLista.filter(x => x.tipo === 'env'));
    res.total = plan.length;
    if (!plan.length) {
      res.aviso = ultimaLista.length ? 'En este parte no hay ningún CONTROL DE ENVASADO.'
        : 'No consigo ver la lista de secciones. Sal con la flecha ← hasta verla y vuelve a darle.';
      return res;
    }
    addLog('info', `=== CORRIGIENDO "${que.nombre}" → ${valorTxt} EN ${plan.length} CONTROLES DE ENVASADO ===`);
    for (let i = 0; i < plan.length && !stopFlag; i++) {
      const t = plan[i], tag = `[${i + 1}/${plan.length}] ${t.title}`;
      statusFn(`Corrigiendo ${tag}`);
      const mal = await abreSeccion(t, x => statusFn(`${tag}: ${x}`));
      if (mal) { if (stopFlag) break; res.fallos.push(`${t.title}: ${mal}`); await volverALista(); continue; }
      forcedSec = t.cleanSec;
      let guardar = false;
      try {
        let c = getCards().find(que.test);
        const antes = c ? String(readCardCurrentValue(c) || '') : '';
        if (!c) res.fallos.push(`${t.title}: no tiene la casilla de ${que.nombre}`);
        else if (antes && quedo(c, valorTxt)) { res.iguales++; addLog('info', `= ${tag}: ya estaba en ${antes}`); }
        else {
          c = await abreCard(c) || c;
          if (!c.textInputs[0]) res.fallos.push(`${t.title}: no pude abrir la casilla de ${que.nombre}`);
          else {
            await escribe(c.textInputs[0], normNum(resolveRange(valorTxt, true, labelMin(c.label))));
            await W(250);
            const n = getCards().find(que.test);
            if (n && quedo(n, valorTxt)) { res.cambiados++; guardar = true; addLog('ok', `🔧 ${tag}: ${que.nombre} ${antes || '(vacío)'} → ${readCardCurrentValue(n)}`); }
            else res.fallos.push(`${t.title}: no cambió (sigue en "${n ? readCardCurrentValue(n) : '?'}")`);
          }
        }
        if (guardar) {
          await waitIdle();
          if (await saveSection()) res.hechas++;
          else res.fallos.push(`${t.title}: no encontré el botón de guardar`);
        }
      } finally { forcedSec = ''; }
      await volverALista(guardar);
    }
    addLog(res.fallos.length ? 'warn' : 'ok', `=== FIN CORRECCIÓN: ${res.cambiados} cambiados, ${res.iguales} ya estaban bien, ${res.fallos.length} fallos ===`);
    return res;
  };

  // =========================================================================
  // CONTROLES DE ENVASADO: PARÁMETROS, SECUENCIA, LECTURA Y RELLENADO
  // =========================================================================
  const ENV_BASES = { bidones: 'Bidones', bib10: 'Cajas BIB 10 kg', bib20: 'Cajas BIB 20 kg', pet: 'PET (un control cada hora)' };
  const ENV_PARAMS = [
    { id: 'pesoVer', name: 'Peso verificado', re: /VERIFICAD/, chip: ['OK', 'NO OK'] },
    { id: 'caudal', name: 'Caudal Paster 2 (FT-01)', re: /FT-01|CAUDAL/, ph: '8500' },
    { id: 'tt02', name: 'Tª pasteurización (TT-02)', re: /TT-02|PASTEURIZACI/, ph: '92.4' },
    { id: 'tt06', name: 'Tª enfriamiento (TT-06)', re: /TT-06|ENFRIAMIENTO/, ph: '17.0' },
    { id: 'tcab', name: 'Tª cabezal (TT-A01/B01)', re: /TT-A01|TT-B01|^T\W{0,2}\s*CABEZAL|TEMP\w*\s+CABEZAL|^T\W{0,2}\s*CAMARA/, ph: '100.2' },
    { id: 'pt0101', name: 'Presión tanque (PT0101)', re: /PT-?0101|PRESION TANQUE/, ph: '0.28', bib: true },
    { id: 'pulsos', name: 'Pulsos', re: /PULSOS/, ph: '9700', bib: true },
    { id: 'cabezal', name: 'Cabezal', re: /^CABEZAL\b/, chip: ['ALT', 'CABEZAL A', 'CABEZAL B'], bidones: true }
  ];
  const paramFor = c => ENV_PARAMS.find(p => p.re.test(c.cLbl));
  const envBaseDefaults = base => base === 'pet'
    ? { pesoVer: '', caudal: '', tt02: '', tt06: '', tcab: '', pt0101: '', pulsos: '', cabezal: '' }
    : base === 'bidones' ? { pesoVer: 'OK', caudal: '', tt02: '', tt06: '', tcab: '', pt0101: '', pulsos: '', cabezal: 'ALT' }
    : { pesoVer: 'OK', caudal: '3500', tt02: '89.1-91.9', tt06: '15.1-17.7', tcab: '94.5-96.9', pt0101: '0.20-0.35', pulsos: base === 'bib20' ? '19600' : '9700', cabezal: '' };
  const pesoBase = (env) => env.base === 'bib20' ? '20.0-20.6' : env.base === 'bib10' ? '10.0-10.4' : '';

  const isPesoLabel = u => /PESO/.test(u) && !/VERIFICAD/.test(u);

  // ¿Esta casilla es el número de envase? (NÚMERO DE ENVASE, Nº DE BIDÓN, CAJA Nº…)
  const esNumEnvase = (c) => {
    const u = c.cLbl;
    if (paramFor(c) || isPesoLabel(u) || c.kind === 'chip' || c.kind === 'file' || /HORA|FECHA/.test(u)) return false;
    if (/ARTICULO|LOTE|PROV|COMPLET|TIPO|MATERIAL|CIERRE|TEMPERATURA|VELOCIDAD|PRESION|ESTADO|LIMPIEZA/.test(u)) return false;
    return /ENVASE|BIDON|\bBIB\b/.test(u) || /\bN(UMERO|UM|RO|[º°])?\.?\s*(DE\s+)?(CAJA|BOTELLA|BOLSA|UNIDAD|GARRAFA|SACO|PALET)\b/.test(u);
  };

  // --- PET: por horas. Los demás formatos: por número de envase ---
  // En el PET (todas las variedades) se hace un control cada 60 minutos contando desde el primero.
  // Lo que no es PET no va nunca por horas, aunque no se encuentre la casilla del número.
  const HORA_PET = 3600;
  const RE_PET = /\bR?PET\b|LLENADORA (DE )?(LIQUIDOS|SOLIDOS)|LAVADORA (DE )?BOTELLAS|INVERSOR (DE )?BOTELLAS/;
  const RE_NO_PET = /BIDON|\bBIB\b|\bVIP\b|ABIERTO|BICABEZAL|ASEPT|\d\s*(KG|KILOS)\b/;
  // Lo que pide un control de envasado de PET, en el orden de Solved
  const PARAMS_PET = ['TEMPERATURA DEP. ORIGEN', 'caudal', 'tt02', 'TEMPERATURA SALIDA PASTER (ºC) TT-0109', 'TEMPERATURA LLENADORA LIQUIDOS (ºC) (PCC1)',
    'TEMPERATURA LLENADORA SOLIDOS (ºC)', 'VELOCIDAD LLENADORA PET (B/H)', 'REGULACION LLENADO SOLIDOS', 'PRESION DE AGUA LAVADORA BOTELLAS (BAR) (PCC9)', 'VELOCIDAD INVERSOR DE BOTELLAS (PCC1)'];
  const NOMBRES_PET = { caudal: 'Caudal Paster PET (FT-0101)', tt02: 'Tª pasteurización (TT-0104)' };

  // De qué es un preset: 'pet', 'num' (por número de envase) o '' si aún no se sabe (sin grabar y con un nombre que no lo dice)
  const tipoPreset = (name = cfg.activePreset) => {
    const p = (cfg.presets || {})[name] || {}, e = (cfg.presetEnv || {})[name] || {}, u = U(name), k = Object.keys(p);
    if (e.baseMano) return e.base === 'pet' ? 'pet' : 'num';
    const dice = RE_PET.test(U([...k, ...k.filter(x => /(^| :: )PRODUCTO$/.test(x)).map(x => p[x])].join(' | ')));
    if (k.length >= 10) return dice ? 'pet' : 'num';                 // grabado: manda lo que hay en el parte
    if (dice || /\bR?PET\b/.test(u)) return 'pet';
    if (RE_NO_PET.test(u)) return 'num';
    if (/\bALOE\b/.test(u) || RE_PET.test(U(Object.keys(e.f || {}).join(' | ')))) return 'pet';
    return k.length ? 'num' : '';
  };
  // De qué es el control de envasado que está abierto
  const tipoPagina = () => {
    const l = getCards();
    if (l.some(c => RE_PET.test(c.cLbl))) return 'pet';
    return l.some(esNumEnvase) ? 'num' : '';
  };
  // Y el parte, por su lista de secciones ("…PASTER PET", "…LÍNEA PET", "(botella PET)")
  const tipoLista = (l) => l.length < 4 ? '' : l.some(x => RE_PET.test(U(x.title))) ? 'pet' : 'num';
  // El parte abierto es de PET y el preset activo no, o al revés. No se arregla solo: podría estar mal elegido el preset
  const otroTipo = (pag) => !!pag && (pag === 'pet') !== (tipoPreset() === 'pet');
  const textoOtroTipo = (pag) => {
    const c = Object.keys(cfg.presets).filter(n => tipoPreset(n) === pag && Object.keys(cfg.presets[n]).length);
    return (pag === 'pet' ? `Este parte es de PET y el preset «${cfg.activePreset}» no.` : `Este parte va por número de envase y el preset «${cfg.activePreset}» es de PET.`) +
      ` Elige arriba ${c.length === 1 ? `«${c[0]}»` : 'el que toca'}` + (pag === 'pet' && !tipoPreset() ? ' o, si este es uno nuevo de PET, cambia el «Tipo» en la pestaña 2' : '') + '.';
  };

  // --- Secuencia: cuántos envases seguidos por tanda y cada cuántos empieza la siguiente ---
  const SECUENCIAS = [
    { id: '1x10', tanda: 1, salto: 10, n: 'De 10 en 10: 1, 11, 21, 31… (abierto)' },
    { id: '2x10', tanda: 2, salto: 10, n: 'De 2 en 2: 1, 2, 11, 12… (bicabezal)' },
    { id: '1x30', tanda: 1, salto: 30, n: 'De 30 en 30: 1, 31, 61… (cajas BIB)' },
    { id: '1x1', tanda: 1, salto: 1, n: 'Seguidos: 1, 2, 3, 4…' }
  ];
  const ponSecuencia = (env, tanda, salto) => {
    env.tanda = M.max(1, M.round(tanda) || 1);
    env.salto = M.max(env.tanda, M.round(salto) || 1);
    env.m = env.tanda === 2 ? 'bi' : String(env.salto);          // para que una versión anterior también lo entienda
  };
  const hayS = (env) => !!(env.tanda && env.salto);
  // Números que tocan entre Desde y Total. La cuenta sale de "Desde": 1, 11, 21… o 41, 51, 61…
  const secuenciaEnv = (env) => {
    const a = M.max(1, parseInt(env.e1, 10) || 1), b = M.max(a, parseInt(env.e2, 10) || a);
    const tanda = M.max(1, +env.tanda || 1), salto = M.max(tanda, +env.salto || 1);
    const ini = tanda === 2 && !(a & 1) ? a - 1 : a;               // si se arranca por el segundo de una pareja
    const sq = [];
    for (let g = ini; g <= b; g += salto) for (let k = 0; k < tanda; k++) if (g + k >= a && g + k <= b) sq.push(g + k);
    return sq;
  };
  const resumeLista = (l) => l.length <= 7 ? l.join(', ') : l.slice(0, 5).join(', ') + ' … ' + l[l.length - 1];

  // De los números leídos en los primeros controles seguidos saca cómo va la tirada
  const deduceSecuencia = (nums) => {
    const n = (nums || []).filter(x => Number.isFinite(x) && x > 0);
    if (n.length < 2) return null;
    const d = n.slice(1).map((x, i) => x - n[i]);
    if (d.some(x => x <= 0)) return null;
    const casa = (tanda, salto, desde) => {
      const s = [];
      for (let g = desde; s.length < n.length + tanda && g < n[n.length - 1] + salto; g += salto) for (let k = 0; k < tanda; k++) if (g + k >= n[0]) s.push(g + k);
      return n.every((x, i) => s[i] === x);
    };
    if (d.every(x => x === 1)) return { tanda: 1, salto: 1 };
    const seguidos = d.findIndex(x => x !== 1) + 1;                 // 1, 2, 11 → 2 seguidos
    if (n.length > seguidos && casa(seguidos, n[seguidos] - n[0], n[0])) return { tanda: seguidos, salto: n[seguidos] - n[0] };
    for (const s of SECUENCIAS) if (casa(s.tanda, s.salto, 1)) return { tanda: s.tanda, salto: s.salto };   // se empezó por el segundo de la pareja
    const min = M.min(...d);
    if (min > 1 && d.every(x => x % min === 0)) return { tanda: 1, salto: min };                            // falta algún control en medio
    return null;
  };

  // Por el nombre del preset se puede proponer una secuencia, pero siempre se enseña para confirmarla
  const adivinaSecuencia = (name) => {
    const u = U(name);
    if (/BICABEZAL|ASEPT/.test(u)) return SECUENCIAS[1];
    if (/ABIERTO/.test(u)) return SECUENCIAS[0];
    if (/\bBIB\b|\bVIP\b/.test(u)) return SECUENCIAS[2];
    return null;
  };

  const getPresetEnv = (name = cfg.activePreset) => {
    cfg.presetEnv = cfg.presetEnv || {};
    let e = cfg.presetEnv[name];
    const pet = tipoPreset(name) === 'pet';
    if (!e) {
      const base = pet ? 'pet' : /\bBIB\b|\bVIP\b/.test(U(name)) ? (/20/.test(name) ? 'bib20' : 'bib10') : 'bidones';
      e = { base, t1: '08:00', t2: base === 'bidones' ? '09:30' : '12:00', e1: '1', e2: base === 'bidones' ? '98' : '120', peso: '', p: envBaseDefaults(base), f: {} };
      const s = adivinaSecuencia(name);
      if (s) ponSecuencia(e, s.tanda, s.salto);
      cfg.presetEnv[name] = e;
    }
    // por horas o por envases lo dice siempre el formato: ya viene con el preset
    if (pet) { e.base = 'pet'; e.sinNum = true; e.cada = 60; }
    else {
      if (!ENV_BASES[e.base] || e.base === 'pet') e.base = 'bidones';
      if (e.sinNum) { delete e.sinNum; delete e.cada; }
    }
    if (!e.p) e.p = envBaseDefaults(e.base);
    if (!e.f) e.f = {};
    return e;
  };

  // --- Leer un control de envasado ---
  const horaDeTarjeta = async (c) => {
    const m = T(c.card).match(/(?:^|[^\d:])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/);
    if (m) return Z(+m[1]) + ':' + m[2];
    const a = await abreCard(c);                                     // plegada solo enseña la fecha
    const t = a && a.textInputs.find(i => i.type === 'time' || i.type === 'datetime-local' || /\d{1,2}:\d{2}/.test(i.value || ''));
    const h = t && String(t.value || '').match(/(\d{1,2}):(\d{2})/);
    return h ? Z(+h[1]) + ':' + h[2] : '';
  };

  const leeEnvasado = async (conHora = true) => {
    await expandAllCardsIfNeeded(true);
    const r = { tieneNum: false, num: null, etiqueta: '', hhmm: '', campos: [] };
    for (const c of getCards()) {
      if (stopFlag) break;
      const u = c.cLbl;
      if (!u || esFoto(c) || /OPERARIO/.test(u)) continue;
      const v = limpiaValor(c, readCardCurrentValue(c));
      if (/\bHORA\b|^FECHA\b/.test(u)) { if (conHora && !r.hhmm) r.hhmm = await horaDeTarjeta(c); continue; }
      if (esNumEnvase(c)) {
        const m = v.match(/\d+/);
        if (!r.tieneNum || (r.num == null && m)) { r.etiqueta = rotulo(c); r.num = m ? +m[0] : null; }
        r.tieneNum = true;
        continue;
      }
      const pr = paramFor(c);
      const id = pr ? pr.id : isPesoLabel(u) ? 'peso' : u;
      const k = c.kind === 'chip' || (pr && pr.chip) || /^(NO )?OK$|^SI$|^NO$/i.test(v) ? 'chip' : /^-?\d+([.,]\d+)?$/.test(v) || !v ? 'num' : 'txt';
      r.campos.push({ id, lbl: rotulo(c), cLbl: u, k, o: c.kind === 'chip' ? c.chips.map(txtChip) : [], v });
    }
    return r;
  };

  // De varios valores del mismo parámetro saca el recorrido real: "92.0-92.6"
  const rangoDe = (vals) => {
    const limpios = (vals || []).map(v => String(v == null ? '' : v).trim()).filter(Boolean);
    if (!limpios.length) return '';
    const ns = limpios.map(v => parseFloat(v.replace(',', '.'))).filter(n => Number.isFinite(n));
    if (ns.length !== limpios.length) return limpios[limpios.length - 1];
    const mn = M.min(...ns), mx = M.max(...ns);
    const dec = M.max(...limpios.map(v => (v.split(/[.,]/)[1] || '').length));
    if (mn === mx) return mn.toFixed(dec);
    return mn.toFixed(dec) + '-' + mx.toFixed(dec);
  };

  // Pasa al preset lo leído en los controles de envasado: secuencia, parámetros y su recorrido
  const aplicaEnvasado = (preset, envs) => {
    const llenos = envs.filter(e => e.campos.some(f => f.v));
    const info = { leidos: envs.length, llenos: llenos.length, nums: [], etiqueta: '', ultimo: null, seq: null, duda: '', params: 0, noOk: [], sinNum: false, cada: 0 };
    // lo recién grabado dice si es PET; lo que se eligiera a mano antes ya no hace falta
    if (cfg.presetEnv && cfg.presetEnv[preset]) delete cfg.presetEnv[preset].baseMano;
    if (envs.some(x => x.campos.some(f => RE_PET.test(f.cLbl))) && tipoPreset(preset) !== 'pet') { const x = getPresetEnv(preset); x.base = 'pet'; x.baseMano = true; }
    const e = getPresetEnv(preset);
    info.sinNum = !!e.sinNum;
    if (!llenos.length) return info;

    const seguidos = envs.filter(x => !x.ultimo);
    if (info.sinNum) info.cada = e.cada;
    else {
      info.nums = seguidos.map(x => x.num).filter(x => x != null);
      info.etiqueta = (envs.find(x => x.etiqueta) || {}).etiqueta || '';
      const u = envs.find(x => x.ultimo && x.num != null);
      if (u) info.ultimo = u.num;
      const s = deduceSecuencia(info.nums);
      if (s) {
        info.seq = s;
        ponSecuencia(e, s.tanda, s.salto);
        // 1, 2, 3, 4 puede ser verdad o puede que el parte solo numere los controles: que lo diga él
        if (s.tanda === 1 && s.salto === 1) info.duda = 'seguidos';
      } else { info.duda = 'no-clara'; delete e.tanda; delete e.salto; }
      if (!info.seq && !info.nums.length) info.duda = 'sin-numeros';
      if (info.nums.length) { e.e1 = String(info.nums[0]); e.e2 = String(M.max(info.ultimo || 0, ...info.nums)); }
    }

    const acum = new Map();
    for (const l of llenos) for (const f of l.campos) {
      const a = acum.get(f.id) || { ...f, vals: [] };
      if (f.v) a.vals.push(f.v);
      if (f.k === 'chip') a.k = 'chip';
      if (f.o.length) a.o = f.o;
      acum.set(f.id, a);
    }
    e.p = {}; e.f = {}; e.peso = ''; e.orden = []; e.campos = {};
    for (const [id, a] of acum) {
      let v;
      if (a.k === 'chip') {
        if (a.vals.some(x => /^NO OK$/i.test(x))) info.noOk.push(a.lbl);
        const buenos = a.vals.filter(x => !/^NO OK$/i.test(x)), distintos = [...new Set(buenos.map(U))];
        if (id === 'cabezal') v = distintos.length > 1 || (e.tanda === 2 && buenos.length) ? 'ALT' : (buenos[0] || '');
        else v = buenos.sort((x, y) => buenos.filter(z => z === y).length - buenos.filter(z => z === x).length)[0] || '';
      } else v = rangoDe(a.vals);
      if (id === 'peso') e.peso = v;
      else if (ENV_PARAMS.some(p => p.id === id)) e.p[id] = v;
      else e.f[a.cLbl] = v;
      e.orden.push(id);
      e.campos[id] = { lbl: a.lbl, k: a.k, o: a.o };
      if (v) info.params++;
    }
    addLog('ok', `🧪 Envasado grabado de ${llenos.length} controles: ${e.orden.map(id => `${e.campos[id].lbl}: ${valorId(e, id) || '(vacío)'}`).join(' · ')}`.slice(0, 900));
    addLog(info.duda ? 'warn' : 'ok', info.sinNum ? '⏱️ PET: un control cada 60 min desde el primero'
      : `🔢 Números leídos en "${info.etiqueta}": ${info.nums.join(', ') || '(ninguno)'}${info.ultimo ? ` … ${info.ultimo}` : ''} → ${info.seq ? `${info.seq.tanda} por tanda, cada ${info.seq.salto}` : 'no sale una secuencia clara'}${info.duda ? ' (por confirmar)' : ''}`);
    return info;
  };

  const valorId = (env, id) => {
    if (id === 'peso') return String(env.peso || (env.orden ? '' : pesoBase(env)) || '');
    if (ENV_PARAMS.some(p => p.id === id)) return String((env.p || {})[id] ?? '').trim();
    const f = env.f || {};
    if (f[id] != null) return String(f[id]).trim();
    const n = normLbl(id), k = Object.keys(f).find(x => normLbl(cleanLabelName(x)) === n);
    return k ? String(f[k]).trim() : '';
  };
  const ponValorId = (env, id, v) => {
    if (id === 'peso') env.peso = v;
    else if (ENV_PARAMS.some(p => p.id === id)) env.p[id] = v;
    else env.f[id] = v;
  };
  const idDe = (c) => { const pr = paramFor(c); return pr ? pr.id : isPesoLabel(c.cLbl) ? 'peso' : c.cLbl; };
  const nombreId = (env, id) => ((env.campos || {})[id] || {}).lbl || (env.base === 'pet' && NOMBRES_PET[id]) || (ENV_PARAMS.find(p => p.id === id) || {}).name || (id === 'peso' ? 'Peso' : id);

  // Lista de parámetros de este preset, en el orden de Solved si se ha grabado
  const idsEnv = (env) => {
    if (env.orden && env.orden.length) return env.orden;
    if (env.base === 'pet') {                                        // sin grabar: lo que pide el PET y, detrás, lo que hubiera de más
      const ya = new Set(PARAMS_PET.map(normLbl));
      return [...PARAMS_PET, ...Object.keys(env.f || {}).filter(k => !ya.has(normLbl(k)) && ya.add(normLbl(k)))];
    }
    const fijos = ENV_PARAMS.filter(pr => !(pr.bib && env.base === 'bidones') && !(pr.bidones && env.base !== 'bidones')).map(p => p.id);
    return ['peso', ...fijos, ...Object.keys(env.f || {})];
  };

  // Un solo control abierto → al preset. Respeta el margen que ya tuviera cada parámetro
  const grabaUnEnvase = async () => {
    const pag = tipoPagina(), pre = tipoPreset();
    if (pre && otroTipo(pag) && !confirm(textoOtroTipo(pag) + '\n\n¿Lo grabo en este de todas formas?')) return null;
    const l = await leeEnvasado(false);
    let env = getPresetEnv();
    if (pag && pag !== pre) { env.base = pag === 'pet' ? 'pet' : 'bidones'; env.baseMano = true; env = getPresetEnv(); }
    let n = 0;
    const orden = [], campos = {};
    for (const f of l.campos) {
      orden.push(f.id);
      campos[f.id] = { lbl: f.lbl, k: f.k, o: f.o };
      if (!f.v || /^NO OK$/i.test(f.v)) continue;
      if (f.id === 'cabezal' && valorId(env, 'cabezal') === 'ALT') continue;
      const mg = splitPM(valorId(env, f.id))[1];
      ponValorId(env, f.id, f.k === 'num' && mg ? `${f.v}±${mg}` : f.v);
      n++;
    }
    env.orden = orden; env.campos = campos;
    saveCfg();
    return n;
  };

  // =========================================================================
  // AVISO DE PRESET EQUIVOCADO (compara lo que hay en pantalla con cada preset)
  // =========================================================================
  const presetFitScore = (name) => {
    const pData = cfg.presets[name] || {};
    if (!anyCards()) {
      const l = findSectionListItems(['inicio']);
      return { hits: l.filter(it => presetHasSectionData(pData, it.cleanSec)).length, total: l.length };
    }
    const enEnv = ENV_SEC_RE.test(getSectionHeader() || ''), env = (cfg.presetEnv || {})[name];
    let hits = 0, total = 0;
    for (const c of getCards()) {
      if (!c.cLbl || esFoto(c) || esDelDia(c) || (enEnv && esNumEnvase(c)) || /PESO VERIFICAD|^CABEZAL\b/.test(c.cLbl)) continue;
      total++;
      if (enEnv ? env && valorId(env, idDe(c)) : buscaEnPreset(pData, c)) hits++;
    }
    return { hits, total };
  };

  // Avisa si otro preset encaja claramente mejor que el activo.
  // Devuelve true si se puede continuar; false si se ha cambiado de preset.
  const confirmPresetFit = async () => {
    try {
      const names = Object.keys(cfg.presets || {});
      if (names.length < 2) return true;
      const act = presetFitScore(cfg.activePreset);
      if (!act.total || !act.hits) return true;       // vacío no es equivocado: es que aún no se ha grabado
      let best = cfg.activePreset, bestHits = act.hits;
      for (const n of names) {
        if (n === cfg.activePreset) continue;
        const sc = presetFitScore(n);
        if (sc.hits > bestHits) { best = n; bestHits = sc.hits; }
      }
      if (best === cfg.activePreset || bestHits < act.hits + 3) return true;
      const que = anyCards() ? 'casillas' : 'secciones';
      if (confirm(`El preset activo no parece el de este parte.\n\n` +
        `Activo: "${cfg.activePreset}" → ${act.hits} de ${act.total} ${que}\n` +
        `Encaja mejor: "${best}" → ${bestHits} de ${act.total} ${que}\n\n` +
        `ACEPTAR = cambiar a "${best}" y volver a pulsar el botón\n\nCANCELAR = seguir con el tuyo, "${cfg.activePreset}"`)) {
        cfg.activePreset = best;
        saveCfg();
        addLog('warn', `🔁 Preset cambiado a "${best}": encajaba mejor`);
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

  // =========================================================================
  // RELLENAR UN CONTROL DE ENVASADO
  // =========================================================================
  // ev = número de envase (null en los formatos que no lo llevan)
  const fillEnvasadoBlock = async (ev, hhmm, idx, env, fallos) => {
    const puestos = [];
    for (const c0 of getCards()) {
      if (stopFlag) return;
      let c = buscaCard(c0.key) || c0;
      const u = c.cLbl;
      const esHora = /\bHORA\b|^FECHA\b/.test(u) && !paramFor(c);
      const esNum = ev != null && esNumEnvase(c);
      // Solved puede poner sola la hora de ahora o un número: esas dos se abren aunque ya estén contestadas
      if (c.kind === 'done' && (esHora || (esNum && !quedo(c, String(ev))))) c = await abreCard(c) || c;
      if (c.kind === 'done' || esFoto(c)) continue;
      if (esHora) {
        if (!ponHora(c, cfg.date, hhmm)) fallos.push(rotulo(c) + ' (no se pudo poner la hora ' + hhmm + ')');
      } else if (esNum) {
        if (c.textInputs[0]) { await escribe(c.textInputs[0], String(ev)); puestos.push({ key: c.key, v: String(ev), lbl: rotulo(c), num: true }); }
      } else if (yaPuesto(c)) {                                          // lo has puesto tú: solo se confirma
        if (c.kind === 'text' && c.textInputs[0]) await escribe(c.textInputs[0], c.textInputs[0].value);
      } else if (/OPERARIO/.test(u)) {
        await applyValueToCard(c, opVal(), fallos);
      } else {
        const id = idDe(c), val = valorId(env, id);
        if (!val) {
          if (!env.orden || env.orden.includes(id)) { if (paramFor(c) || id === 'peso') fallos.push(rotulo(c) + ' (sin valor en la pestaña 2)'); }
          else fallos.push(rotulo(c) + ' (no estaba en lo grabado)');
        } else if (c.kind === 'chip') {
          let v = val;
          if (/^(ALT|ALTERNAR)$/i.test(val)) {
            const ops = c.chips.map(txtChip).sort((a, b) => a.localeCompare(b));
            v = ops[(ev != null && ops.length === 2 && env.tanda === 2 ? (ev & 1 ? 0 : 1) : idx) % ops.length];
          }
          if (await ponChips(c, v)) puestos.push({ key: c.key, v, lbl: rotulo(c) });
          else fallos.push(rotulo(c) + ' (no hay ninguna opción "' + v + '")');
        } else {
          const v = c.textInputs[0] && c.kind === 'text' ? normNum(resolveRange(val, true, labelMin(c.label))) : val;
          const antes = fallos.length;
          await applyValueToCard(c, v, fallos);
          if (fallos.length === antes) puestos.push({ key: c.key, v, lbl: rotulo(c) });
        }
      }
      await W(250);
    }
    await comprueba(puestos, fallos);
    // El número es lo que ordena toda la tirada: si no se ha quedado bien, no se sigue
    const pn = puestos.find(p => p.num), cn = pn && buscaCard(pn.key);
    if (cn && !quedo(cn, pn.v)) throw new Error(`la casilla "${pn.lbl}" se quedó en "${readCardCurrentValue(cn) || 'vacío'}" en vez de ${pn.v}`);
  };

  // =========================================================================
  // LA TIRADA DE ENVASADO: POR DÓNDE VA Y QUÉ TOCA
  // =========================================================================
  // Pasos de la tirada por número de envase. En el PET solo hay hora: ver horasPET
  const pasosEnv = (env) => secuenciaEnv(env).map(ev => ({ ev, seg: null }));
  const marcaEnv = () => (cfg.envLast && cfg.envLast.parte === parteId()) ? cfg.envLast : null;
  const nombrePaso = (p) => p.ev != null ? 'envase ' + p.ev : 'control de las ' + fromSec(p.seg);

  // --- Horas ---
  // Horas, Desde y Total valen para el parte en el que él los escribe: ni los de otro día ni los del parte grabado
  const deEste = (env, cual) => env[cual + 'De'] === parteId();
  const ponDeEste = (env, cual, v) => { if (v) { env[cual] = v; env[cual + 'De'] = parteId(); } else delete env[cual + 'De']; saveCfg(); };
  const horaMarca = () => { const m = marcaEnv(); return m && m.date === cfg.date && m.sec != null ? +m.sec : null; };
  const esHoy = () => cfg.date === TODAY();
  // Solo se pasa de día si se empezó de noche (a partir de las 20:00) y se acaba de madrugada
  const trasMedianoche = (seg, desde) => seg < desde && desde >= 72000 && seg <= 28800 ? seg + 86400 : seg;

  // --- PET ---
  // Controles que tocan ya: una hora después del último (o la primera hora, si no hay ninguno) y desde ahí cada 60 minutos,
  // hasta la hora de fin o hasta ahora. Nunca uno de una hora que todavía no ha llegado.
  // Si se paró la línea, una primera hora posterior a ese siguiente control manda: se vuelve a contar desde ella
  const horasPET = (env, ult) => {
    const s1 = deEste(env, 't1') ? toSec(env.t1) : null;
    const ini = ult == null ? s1 : M.max(ult + HORA_PET, s1 || 0);
    const ahora = esHoy() ? toSec(NOW_HHMM()) : null;
    const fin = deEste(env, 't2') ? toSec(env.t2) : ahora;
    const l = [];
    if (ini != null && fin != null) for (let s = ini; s <= (ahora == null ? M.min(fin, 86399) : M.min(fin, ahora)); s += HORA_PET) l.push(s);
    return { ini, fin, ahora, l };
  };
  const cuantosPET = (l) => `${resumeLista(l.map(fromSec))} (${l.length} ${l.length === 1 ? 'control' : 'controles'})`;

  // --- Envases ---
  // Hasta qué hora se reparten: la que él haya puesto en este parte (con la casilla marcada, nunca antes de ahora) y, si no ha puesto ninguna, ahora.
  // Devuelve null si el parte es de otro día y no se sabe
  const syncHoraFin = (env, desde, minSeg = null) => {
    const ahora = esHoy() ? trasMedianoche(toSec(NOW_HHMM()), desde) : null;
    let t = deEste(env, 't2') ? trasMedianoche(toSec(env.t2), desde) : ahora;
    if (ahora != null && cfg.envAutoNow !== false) t = M.max(t, ahora);
    if (minSeg != null) t = M.max(t || 0, minSeg);
    if (t == null) return null;
    const h = fromSec(t);
    if (h !== env.t2) { env.t2 = h; saveCfg(); }
    return t;
  };

  // Qué hay en el control de envasado que está abierto
  const inspecciona = async (conHora = true) => {
    let n = 0, num = null, hc = null;
    for (const c of getCards()) {
      if (!c.cLbl || esFoto(c) || /OPERARIO/.test(c.cLbl)) continue;
      if (esHoraCard(c)) { hc = hc || c; continue; }
      const v = String(readCardCurrentValue(c) || '').trim();
      if (!v) continue;
      if (esNumEnvase(c)) { const m = normNum(v).match(/\d+/); if (m) num = +m[0]; } else n++;
    }
    // con 2 datos de proceso puestos ya no es un control vacío (Solved puede poner solo la hora o el número)
    const lleno = n >= 2;
    const h = conHora && lleno && hc ? await horaDeTarjeta(hc) : '';
    return { num, seg: h ? toSec(h) : null, lleno, algo: n > 0 || num != null };
  };

  const enEnvasado = () => anyCards() && ENV_SEC_RE.test(getSectionHeader() || '');

  // Deja abierto el control por el que hay que seguir y dice qué envase toca
  const preparaEnvasado = async (env, st) => {
    const m = marcaEnv(), pet = !!env.sinNum;
    // el que se quedó a medio rellenar al parar, si es de este parte
    const med = cfg.envMedias && cfg.envMedias.parte === parteId() ? cfg.envMedias : null;
    const esMed = (x) => !!med && (pet ? x.seg === med.seg : x.num === med.ev);
    let visto = enEnvasado() ? await inspecciona() : null, previo = null;
    // hay abierto un control con datos: puede ser uno que acaba de poner él o no ser el último. Se guarda y se mira en la lista
    if (visto && visto.algo && !esMed(visto)) {
      st('Guardando el control abierto…');
      for (const c of getCards()) if (c.kind === 'text' && c.textInputs[0] && c.textInputs[0].value) await escribe(c.textInputs[0], c.textInputs[0].value);   // lo escrito sin Intro
      await waitIdle(8000);
      await volverALista(await saveSection());
      if (stopFlag) return null;
      visto = null;
    }
    if (!visto || !visto.lleno) {
      if (!onIndexPage()) await volverALista();
      ultimaLista = findSectionListItems();
      const l = paraPlan(ultimaLista.filter(x => x.tipo === 'env'));
      if (!l.length) return { aviso: ultimaLista.length ? 'En este parte no veo ningún CONTROL DE ENVASADO.' : 'No veo la lista de secciones. Abre el parte y vuelve a pulsar.' };
      // manda lo que hay en el parte: se miran los últimos controles hasta dar con uno relleno
      for (let i = l.length - 1, v = 0; i >= 0 && v < 5 && !stopFlag; i--, v++) {
        st(`Mirando ${l[i].title}…`);
        const mal = await abreSeccion(l[i]);
        if (mal) return stopFlag ? null : { aviso: `${l[i].title}: ${mal}` };
        const x = await inspecciona();
        if (i === l.length - 1) visto = x;
        // el primero lo ha hecho él a mano: su hora es la primera hora
        if (!i && x.lleno && x.seg != null && !deEste(env, 't1')) ponDeEste(env, 't1', fromSec(x.seg));
        if (x.lleno) { previo = x; if (i === l.length - 1) break; await volverALista(); break; }
        if (i === 0 && l.length === 1) break;
        await volverALista();
      }
      if (stopFlag) return null;
      if (!enEnvasado()) { const mal = await abreSeccion(l[l.length - 1]); if (mal) return { aviso: `${l[l.length - 1].title}: ${mal}` }; }
    }
    if (stopFlag) return null;
    // Por horas solo el PET. Si el parte y el preset no son del mismo tipo, no se toca nada
    let pag = '';
    for (let t = 0; t < 12 && !stopFlag && !(pag = tipoPagina()); t++) await W(250);
    if (stopFlag) return null;
    if (otroTipo(pag)) return { aviso: textoOtroTipo(pag) + ' No he tocado nada.' };
    if (!pag && !env.sinNum) return { aviso: 'En este control no encuentro la casilla del número de envase, así que no he tocado nada. Sube el diagnóstico desde la pestaña Log y lo arreglo.' };
    if (!env.sinNum && !hayS(env)) return { aviso: 'Elige primero cómo van los envases (1, 11, 21… o 1, 2, 11, 12…) en esta pestaña.' };
    if (!(await confirmPresetFit())) return null;

    const leido = visto.lleno ? visto : previo && previo.lleno ? previo : null;
    const hecho = horaMarca();
    if (env.sinNum) {                                                 // PET: solo cuenta la hora del último control; las que tocan las saca ajustaPET
      if (visto.lleno && esMed(visto)) return { pet: true, medio: med.seg, ult: hecho, nuevo: false };
      const ult = leido && leido.seg != null ? leido.seg : hecho;
      if (leido && ult == null && !deEste(env, 't1')) return { aviso: 'El último control está hecho, pero no consigo leerle la hora. Pon en «Primer control» la hora del siguiente y vuelve a pulsar.' };
      return { pet: true, medio: null, ult, nuevo: visto.lleno };
    }
    let ev = m ? +m.ev || 0 : 0, seg = hecho;
    if (leido && (!ev || (leido.num || 0) > ev)) {
      ev = leido.num || 0;
      seg = leido.seg != null ? leido.seg : seg;
    }
    // hecho pero sin número: si se siguiera, se volvería a empezar por el 1
    if (leido && !ev && !deEste(env, 'e1')) return { aviso: 'El último control está hecho, pero no le veo el número de envase. Míralo en Solved. Si está bien, escribe en «Desde» el envase que toca ahora y vuelve a pulsar.' };
    const pasos = pasosEnv(env);
    // se paró con un control a medio rellenar y sigue abierto: se termina ese antes de pasar al siguiente
    if (esMed(visto)) {
      const k = pasos.findIndex(p => p.ev === med.ev);
      if (k >= 0) return { pasos, i: k, nuevo: false, antes: { ev: m ? +m.ev || 0 : 0, seg: hecho } };
    }
    const i = pasos.findIndex(p => p.ev > ev);
    if (i < 0) return { aviso: `Ya está hecha toda la tirada: el último es el ${ev} y el Total es ${env.e2}. Si hay más envases, sube el Total.` };
    return { pasos, i, nuevo: visto.lleno, antes: { ev, seg } };
  };

  const abreNuevoEnvase = async (st, cual) => {
    // Tras guardar, Solved suele volver a la lista: se entra en el último control para añadir el siguiente
    if (!anyCards()) {
      for (let t = 0; t < 10 && !onIndexPage(); t++) await W(200);
      const l = findSectionListItems(['env']);
      if (!l.length) throw new Error('no encuentro ningún CONTROL DE ENVASADO en la lista');
      const u = paraPlan(l).pop();
      const mal = await abreSeccion(u);
      if (mal) { if (stopFlag) return false; throw new Error(`${u.title}: ${mal}`); }
    }
    const addBtn = QA('button, a, div, span').reverse().find(x => x.offsetWidth && !inPanel(x) && x.children.length < 3 && /adir secc/i.test(T(x)));
    if (!addBtn) throw new Error('no encuentro el botón "Añadir sección"');
    st(`Abriendo ${cual}…`);
    const u0 = location.href, carta0 = Q(CARD_SEL);
    addBtn.scrollIntoView({ block: 'center' });
    await W(250);
    (addBtn.closest('button, a') || addBtn).click();
    let cambia = false;
    for (let k = 0; k < 40 && !stopFlag && !cambia; k++) { await W(250); cambia = location.href !== u0 || (carta0 && !carta0.isConnected); }
    if (stopFlag) return false;
    if (!cambia) throw new Error(`Solved no ha abierto el ${cual}`);
    // la dirección cambia antes que las tarjetas: esperar a que se vayan las del control anterior
    for (let k = 0; k < 24 && !stopFlag && carta0 && carta0.isConnected; k++) await W(250);
    for (let k = 0; k < 40 && !stopFlag && !anyCards(); k++) await W(250);
    await waitIdle(8000);
    await esperaTarjetas();
    for (let k = 0; k < 16 && !stopFlag && (await inspecciona(false)).lleno; k++) await W(300);
    if (stopFlag) return false;
    if (!anyCards()) throw new Error(`el ${cual} no ha cargado`);
    if ((await inspecciona(false)).lleno) throw new Error(`al añadir la sección se ha abierto un control que ya estaba relleno`);
    return true;
  };

  // Rellena desde donde toca. semi = solo la siguiente tanda; si no, hasta el Total
  const correEnvasado = async (env, prep, semi, st) => {
    const { pasos, i: ini } = prep;
    const s1 = toSec(env.t1), s2 = prep.hasta, salto = M.max(1, Number(cfg.envJumpMin || 15)) * 60;
    const tanda = +env.tanda || 1, b = env.sinNum ? 0 : pasos[pasos.length - 1].ev;
    const gemelo = (ev, ant) => tanda > 1 && ant && ev - ant === 1;      // el segundo de la pareja, un minuto después
    const seguido = () => 70 + M.round(M.random() * 30);
    let fin = pasos.length;
    if (semi) { fin = ini + 1; while (!env.sinNum && fin < pasos.length && gemelo(pasos[fin].ev, pasos[fin - 1].ev)) fin++; }

    let antEv = prep.antes.ev, t = prep.antes.seg, t0 = null, ev0 = null;
    const r = { hechos: [], fallos: [], parado: false, completo: false };
    addLog('info', `=== ENVASADO con "${cfg.activePreset}": ${env.sinNum ? pasos.slice(ini, fin).map(p => fromSec(p.seg)).join(', ') : resumeLista(pasos.slice(ini, fin).map(p => p.ev))} ===`);
    try {
      for (let i = ini; i < fin && !stopFlag; i++) {
        const p = pasos[i];
        if (env.sinNum) t = p.seg;
        else if (gemelo(p.ev, antEv) && t != null) t += seguido();
        else if (t == null) t = s1;
        else if (semi) t += salto;
        else if (t0 == null) {                                            // sigue una tirada empezada: reparte lo que queda
          const queda = s2 - t;
          t = queda > 60 && b > antEv ? M.max(t + 60, M.round(t + (p.ev - antEv) / (b - antEv) * queda)) : t + salto;
        } else if (s2 - t0 > 60 && b > ev0) {
          const d = s2 - t0;
          t = M.max(t + 60, M.round(t0 + (p.ev - ev0) / (b - ev0) * d + (M.random() * 2 - 1) * M.min(60, d / 20)));
        } else t += salto;
        if (t0 == null && !env.sinNum) { t0 = t; ev0 = p.ev; }

        const cual = nombrePaso(p), hhmm = fromSec(t);
        if (i > ini || prep.nuevo) { if (!(await abreNuevoEnvase(st, cual))) break; }
        st(`${cual[0].toUpperCase() + cual.slice(1)}${env.sinNum ? '' : ' (' + hhmm + ')'} · ${i - ini + 1} de ${fin - ini}`);
        await expandAllCardsIfNeeded(false);
        const mal = [];
        cfg.envMedias = { parte: parteId(), ev: p.ev, seg: toSec(hhmm) };
        saveCfg();
        await fillEnvasadoBlock(p.ev, hhmm, i, env, mal);
        if (stopFlag) break;
        await waitIdle(10000);
        const guardado = await saveSection();
        if (!guardado && !(anyCards() && (await inspecciona(false)).lleno)) throw new Error(`no encontré el botón de guardar en el ${cual}`);
        await waitIdle(8000);
        mal.forEach(x => r.fallos.push(`${cual}: ${x}`));
        addLog('ok', `💾 Guardado ${cual} (${hhmm})`);
        r.hechos.push(p.ev != null ? p.ev : hhmm);
        antEv = p.ev || 0;
        cfg.envMedias = null;
        cfg.envLast = { date: cfg.date, preset: cfg.activePreset, parte: parteId(), ev: p.ev || 0, sec: ((t % 86400) + 86400) % 86400, hhmm, n: ((marcaEnv() || {}).n || 0) + 1 };
        saveCfg();
        if (i === pasos.length - 1) r.completo = true;
        if (i < fin - 1) {
          const pausa = M.max(1, +(cfg.envPause ?? 4) || 4);
          for (let s = pausa; s > 0 && !stopFlag; s--) { st(`Guardado ${cual}. Siguiente en ${s} s`); await W(1000); }
        }
      }
    } catch (e) {
      r.error = e.message;
      addLog('err', '❌ Envasado parado: ' + e.message);
    }
    r.parado = stopFlag;
    if (r.hechos.length) {
      if (!env.sinNum) syncHoraFin(env, prep.desde, t);
      else if (!deEste(env, 't2')) { env.t2 = fromSec(esHoy() ? M.max(t, toSec(NOW_HHMM())) : t); saveCfg(); }   // para la hora fin del cierre
    }
    return r;
  };

  // =========================================================================
  // CIERRE: CONTROL FINAL, INCIDENCIAS, LIMPIEZAS Y RESPONSABLE
  // =========================================================================
  // Lo escrito en la pestaña 4 vale para el parte en el que se escribió. En otro parte manda lo grabado
  const cierreHoy = () => { const c = cfg.cierre || {}; return c.de && c.de === parteId() ? c : {}; };
  const envasadoAqui = () => !!(cfg.envLast && cfg.envLast.parte === parteId());

  const calcTotalFabricado = () => {
    const c = cierreHoy();
    const sum = (+c.t1 || 0) + (+c.t2 || 0) + (+c.t3 || 0);
    if (sum > 0) return String(sum);
    if (c.cantTotal) return String(c.cantTotal);
    const env = getPresetEnv();
    if (env.sinNum || !envasadoAqui()) return '';
    const e1 = +env.e1 || 1, e2 = +env.e2 || 0;
    return e2 >= e1 ? String(e2 - e1 + 1) : '';
  };
  const horaFinHoy = () => cierreHoy().horaFin || (envasadoAqui() ? getPresetEnv().t2 : '') || '';

  // Valor de cada casilla del cierre: lo que hayas puesto hoy en la pestaña 4 y, si no, lo grabado tal cual
  const valorCierre = (tipo, c, modo = '') => {
    const l = c.cLbl, hoy = cierreHoy();
    const grabado = buscaEnPreset(getActivePresetData(), c);

    if (tipo === 'incid') {
      if (/OPERARIO/.test(l) || /^FECHA\b/.test(l) || esHoraCard(c)) return valorPara(c);
      if (modo !== 'na' && grabado) return { v: grabado };
      if (c.kind === 'chip') {
        const na = c.chips.find(b => /^(N\/A|NA|NO|SIN INCIDENCIAS)$/.test(U(txtChip(b))));
        return na ? { v: txtChip(na) } : { v: '', por: 'dia' };
      }
      return { v: '.' };                                             // como lo marcas tú cuando no ha pasado nada
    }
    if (tipo === 'resp') {
      if (/OPERARIO/.test(l)) return { v: opVal() };
      return cfg.cierre.responsable ? { v: cfg.cierre.responsable } : { v: '', por: 'dia' };
    }
    if (tipo === 'limp') {
      const x = valorPara(c);
      if (x.v || x.hora || x.por !== 'sin') return x;
      const mem = cfg.cierre.limpiezaMem || {}, v = mem[c.key] || mem[c.cLbl] || '';
      return v ? { v } : x;
    }

    // Control final
    const turno = l.match(/TURNO\s*([123])\b/);
    if (turno && (+hoy.t1 || +hoy.t2 || +hoy.t3)) {
      // El turno con cantidad lleva nombre + cantidad; los otros dos quedan a 0
      const cant = String(hoy['t' + turno[1]] || '').trim(), nom = String(cfg.cierre.nombreTurno || '').trim();
      return { v: +cant ? (nom ? nom + ' ' + cant : cant) : '0' };
    }
    if (/HORA\s*(DE\s*)?FIN/.test(l) && horaFinHoy()) return { hora: horaFinHoy() };
    if (/CANTIDAD.*ENVASAD|TOTAL.*ENVASAD/.test(l) && calcTotalFabricado()) return { v: calcTotalFabricado() };
    if (/MERMA/.test(l)) {
      const n = (/PRIMARIO/.test(l) || /\b1\b/.test(l)) ? 1 : (/SECUNDARIO/.test(l) || /\b2\b/.test(l)) ? 2 : (/TERCIARIO/.test(l) || /\b3\b/.test(l)) ? 3 : 0;
      const m = String(hoy['merma' + n] || '').trim();
      if (m) return { v: m };
    }
    const x = valorPara(c);
    if (x.por === 'sin') {                                           // preset grabado sin el cierre: como hasta ahora
      if (/MERMA/.test(l)) return { v: '0' };
      if (c.kind === 'chip' && !presetHasSectionData(getActivePresetData(), c.sec) && c.chips.some(b => U(txtChip(b)) === 'OK')) return { v: 'OK' };
    }
    return x;
  };

  const recordLimpiezaSection = async () => {
    const r = await leeSeccion();
    let n = 0;
    for (const [k, v] of Object.entries(r.datos)) if (!/\bHORA\b/.test(k)) { cfg.cierre.limpiezaMem[k] = v; n++; }
    saveCfg();
    return n;
  };

  const runCierreSections = async (mode, statusFn) => {
    const tipos = { final: ['final'], na: ['incid'], limp: ['limp'], all: TIPOS_CIERRE }[mode] || TIPOS_CIERRE;
    if (anyCards()) {
      const t = tipoSec(getSectionHeader());
      if (tipos.includes(t) && mode !== 'all') {                     // ya está dentro de la sección que toca
        const r = await rellenaSeccion(statusFn, c => valorCierre(t, c, mode));
        await waitIdle();
        const ok = !stopFlag && await saveSection();
        if (!ok && !stopFlag) r.fallos.push('no encontré el botón de guardar');
        return { total: 1, secs: ok ? 1 : 0, puestos: r.puestos, fallos: r.fallos, tuyo: r.tuyo, mirar: r.mirar, parado: stopFlag };
      }
      statusFn('Saliendo a la lista de secciones…');
      await volverALista();
    }
    const plan = paraPlan(findSectionListItems(tipos)).filter(conFirma);
    if (!plan.length) {
      alert('No veo esas secciones de cierre. Ve a la lista principal del parte y vuelve a pulsar.');
      return null;
    }
    return recorreYRellena(plan, statusFn, 'CIERRE', mode);
  };

  // =========================================================================
  // DIAGNÓSTICO (logs/diagnostico_ultimo.json)
  // =========================================================================
  // El repositorio es público: de las personas solo sale el número de operario
  const conPersona = (lbl, sec = '') => /OPERARIO|RESPONSABLE|ANALISTA|TECNICO|FIRMA|TURNO \d/.test(lbl) || /RESPONSABLE/.test(sec);
  const soloCifras = (v) => String(v || '').replace(/[^\d.,\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  const sinNombres = (c, v) => conPersona(c.cLbl, c.sec) ? (soloCifras(v) || (v ? '(nombre)' : '')) : v;
  const htmlDe = (el, max) => {
    try { return el ? el.outerHTML.replace(/\s_ng\w+-[\w-]+(="[^"]*")?/g, '').replace(/\s+/g, ' ').slice(0, max) : ''; } catch (e) { return ''; }
  };

  const buildDiagnosticSnapshot = () => {
    const lista = findSectionListItems();
    const sectionsIndex = lista.map(it => ({ num: it.num, title: it.title, cleanSec: it.cleanSec, tipo: it.tipo }));
    const tarjetas = getCards();
    const cards = tarjetas.map((c, idx) => ({
      idx,
      tag: c.card.tagName.toLowerCase(),
      sec: c.sec,
      label: c.label,
      cLbl: c.cLbl,
      key: c.key,
      kind: c.kind,
      esFoto: esFoto(c) ? claseFoto(c) : '',
      esNumEnvase: esNumEnvase(c),
      currentValue: sinNombres(c, readCardCurrentValue(c)),
      chips: (c.chips || []).map(b => sinNombres(c, txtChip(b))),
      toggles: (c.toggleBtns || []).map(b => cleanText(b)),
      radios: (c.radios || []).map(r => cleanText(r)),
      hasFileInput: !!c.fileInput,
      photoSlotGuess: c.kind === 'file' ? matchPhotoSlot(c) : null,
      imgs: (() => {
        try {
          return [...c.card.querySelectorAll('img')].slice(0, 4).map(im => ({
            src: String(im.currentSrc || im.src || '').split('?')[0].slice(0, 200),
            w: im.naturalWidth || 0,
            h: im.naturalHeight || 0
          }));
        } catch (e) { return []; }
      })(),
      textInputs: (c.textInputs || []).map(i => ({
        tag: i.tagName.toLowerCase(),
        type: i.type || '',
        placeholder: sinNombres(c, i.getAttribute('placeholder') || ''),
        value: sinNombres(c, i.value || '')
      })),
      hasAuto: !!c.autoInput,
      hasMatSel: !!c.matSel,
      hasNativeSel: !!c.nativeSel
    }));

    lastDiagSnapshot = {
      generatedAt: new Date().toISOString(),
      version: VERSION,
      url: location.href,
      title: D.title,
      viewport: { w: innerWidth, h: innerHeight },
      activePreset: cfg.activePreset,
      sectionHeader: getSectionHeader(),
      onIndexPage: onIndexPage(),
      hasSaveBtn: !!findSaveBtn(),
      hasBackBtn: !!findBackBtn(),
      sectionsIndex,
      seccionesModo716: listaSecciones716().length,
      // una muestra de cómo está hecha la página, para no tener que adivinarlo
      muestra: {
        seccion: lista[0] ? htmlDe(lista[0].card, 1800) : '',
        envase: htmlDe((tarjetas.find(esNumEnvase) || {}).card, 1500),
        hora: htmlDe((tarjetas.find(esHoraCard) || {}).card, 1500)
      },
      cardsCount: cards.length,
      cards,
      presets: (() => {
        try {
          const all = {};
          for (const nm of Object.keys(cfg.presets || {})) all[nm] = Object.keys(cfg.presets[nm] || {}).length;
          const act = getActivePresetData(), meta = metaDe();
          const sample = {};
          for (const k of Object.keys(act).slice(0, 90)) sample[k] = sinNombres({ cLbl: k }, act[k]);
          return { active: cfg.activePreset, counts: all, activeKeys: Object.keys(act).length, activeSample: sample,
            grabado: meta.ts ? new Date(meta.ts).toISOString() : null, secs: meta.secs || [] };
        } catch (x) { return null; }
      })(),
      envLast: cfg.envLast || null,
      envConfig: (() => { try { return { tipo: tipoPreset(), pagina: tarjetas.length ? tipoPagina() : tipoLista(lista), ...getPresetEnv() }; } catch (x) { return null; } })(),
      envJumpMin: cfg.envJumpMin,
      envAutoNow: cfg.envAutoNow,
      cierre: { ...cfg.cierre, nombreTurno: cfg.cierre.nombreTurno ? '(nombre)' : '', responsable: cfg.cierre.responsable ? '(nombre)' : '', limpiezaMem: Object.keys(cfg.cierre.limpiezaMem || {}).length },
      lastRun: lastRunInfo,
      fotosSeccionKeys: Object.keys(cfg.fotosSeccion || {}),
      repo: { name: ghCfg.repo || '', branch: ghCfg.branch || '' },
      recentLogs: diagLogs.slice(-250).map(e => /TURNO \d/.test(e.msg) ? { ...e, msg: e.msg.replace(/"[^"]*"/g, m => `"${soloCifras(m)}"`) } : e)
    };
    addLog('ok', `📸 Diagnóstico generado: ${sectionsIndex.length} secciones en lista, ${cards.length} tarjetas visibles.`);
    return lastDiagSnapshot;
  };

  // =========================================================================
  // GITHUB: ACTUALIZAR EL PROGRAMA, TRAER Y SUBIR PRESETS Y FOTOS
  // =========================================================================
  const GH_KEY = 'sv003_gh_v1';
  let ghCfg = (() => {
    try { return J.parse(L[GH_KEY] || 'null'); } catch (e) { return null; }
  })() || { repo: 'akramjabbari95-afk/solved', branch: 'main', token: '' };
  if (!ghCfg.repo) ghCfg.repo = 'akramjabbari95-afk/solved';
  // El token nunca se escribe tal cual en la tablet: va cifrado con el PIN
  const saveGh = () => {
    try { L[GH_KEY] = J.stringify({ repo: ghCfg.repo, branch: ghCfg.branch, token: '' }); } catch (e) {}
    cierraCaja();
  };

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
  const registrarParte = (extra = {}) => {
    try {
      const hoy = cierreHoy();
      let env = {};
      try { env = getPresetEnv(); } catch (e) { env = {}; }
      const k = cfg.date + '|' + cfg.activePreset + '|' + (parteId().split('/').pop() || '');
      cfg.historico = Array.isArray(cfg.historico) ? cfg.historico : [];
      const prev = cfg.historico.find(x => x && x.k === k) || null;
      const ent = prev || { k };
      ent.fecha = cfg.date;
      ent.preset = cfg.activePreset;
      try { ent.lote = getLote(); } catch (e) {}
      ent.unidades = Number(calcTotalFabricado() || 0);
      ent.turnos = { t1: Number(hoy.t1 || 0), t2: Number(hoy.t2 || 0), t3: Number(hoy.t3 || 0) };
      ent.nombreTurno = cfg.cierre.nombreTurno || '';
      ent.mermas = { p: Number(hoy.merma1 || 0), s: Number(hoy.merma2 || 0), t: Number(hoy.merma3 || 0) };
      ent.horaInicio = deEste(env, 't1') ? env.t1 : '';
      ent.horaFin = horaFinHoy();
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

  // =========================================================================
  // SINCRONIZACIÓN: SOLO SUMA, NUNCA BORRA
  // =========================================================================
  // Hasta la v7.16, traer de GitHub machacaba todos los presets de la tablet con los de la nube.
  // Ahora de cada preset se queda la grabación más reciente y lo que solo está en un lado se conserva.
  const fusionaCfg = (loc, rem) => {
    const info = { nuevos: [], cambiados: [], partes: 0, fotos: new Set() };
    const ts = (c, n) => Number(((c.presetMeta || {})[n] || {}).ts) || 0;
    const copia = (n) => {
      for (const m of ['presets', 'presetEnv', 'presetMeta']) {
        loc[m] = loc[m] || {};
        if (rem[m] && rem[m][n] !== undefined) loc[m][n] = J.parse(J.stringify(rem[m][n]));
      }
      for (const m of ['fotosSeccion', 'lotesFoto']) {
        loc[m] = loc[m] || {};
        for (const k of Object.keys(loc[m])) if (k.startsWith(n + '|')) delete loc[m][k];
        for (const k of Object.keys(rem[m] || {})) if (k.startsWith(n + '|')) {
          loc[m][k] = J.parse(J.stringify(rem[m][k]));
          if (m === 'fotosSeccion' && loc[m][k].slotId) info.fotos.add(loc[m][k].slotId);
        }
      }
    };
    const borr = loc.borrados || {};
    for (const n of Object.keys(rem.presets || {})) {
      const r = Object.keys(rem.presets[n] || {}).length, l = loc.presets[n] ? Object.keys(loc.presets[n]).length : -1;
      if (l < 0) {
        if (!r || (borr[n] && borr[n] >= ts(rem, n))) continue;       // vacío, o lo borraste tú en esta tablet
        copia(n); info.nuevos.push(n);
      } else if (r && (!l || ts(rem, n) > ts(loc, n))) { copia(n); info.cambiados.push(n); }
    }
    const clave = x => x.k || `${x.fecha}|${x.preset}|${x.lote || ''}`;
    const mapa = new Map((loc.historico || []).filter(Boolean).map(x => [clave(x), x]));
    for (const x of (rem.historico || []).filter(Boolean)) {
      const y = mapa.get(clave(x));
      if (!y) { mapa.set(clave(x), x); info.partes++; } else if (String(x.ts || '') > String(y.ts || '')) mapa.set(clave(x), x);
    }
    loc.historico = [...mapa.values()].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))).slice(-800);
    loc.variantes = [...new Set([...(loc.variantes || []), ...(rem.variantes || [])])];
    if (rem.cierre && rem.cierre.limpiezaMem) loc.cierre.limpiezaMem = { ...rem.cierre.limpiezaMem, ...loc.cierre.limpiezaMem };
    return info;
  };

  const leePresetsRemotos = async () => {
    const f = await ghGetFile('presets.json');
    if (!f) return null;
    const p = J.parse(f.text());
    if (!p || !p.presets) return null;
    migraCfg(p);
    if (!p.cierre) p.cierre = { limpiezaMem: {} };
    return p;
  };

  const syncPushToGitHub = async (statusFn) => {
    await ghTest(true);
    statusFn('Mirando lo que hay en GitHub…');
    const salida = J.parse(J.stringify(cfg));
    // lo que esté en GitHub y no en esta tablet se respeta
    try { const rem = await leePresetsRemotos(); if (rem) fusionaCfg(salida, rem); } catch (e) { addLog('warn', '⚠️ No se pudo leer presets.json: ' + e.message); }
    for (const k of ['loteManual', 'loteManualDate', 'envLast', 'envOk', 'envMedias', 'codProd', 'codProdDe']) delete salida[k];
    // el repositorio es público: los nombres de los turnos no salen de la tablet
    for (const p of Object.values(salida.presets)) for (const k of Object.keys(p)) if (conPersona(k)) p[k] = soloCifras(p[k]);
    statusFn('Subiendo presets.json…');
    await ghPutFile('presets.json', strToB64(J.stringify(salida, null, 2)), 'Sync presets desde tablet');

    statusFn('Subiendo historico.json…');
    const histOut = {
      version: 1,
      actualizado: new Date().toISOString(),
      partes: (salida.historico || []).map(x => { const y = Object.assign({}, x); delete y.k; return y; })
    };
    await ghPutFile('historico.json', strToB64(J.stringify(histOut, null, 2)), 'Actualizar histórico de partes');

    statusFn('Comprobando fotos en GitHub…');
    let remoto = {}, idxSha = null;
    const idxFile = await ghGetFile('fotos/index.json');
    if (idxFile) {
      idxSha = idxFile.sha;
      try { remoto = J.parse(idxFile.text()) || {}; } catch (e) { remoto = {}; }
    }
    const nuevo = { ...remoto }, borradas = new Set(cfg.fotosBorradas || []);
    let uploadedPhotos = 0;
    for (const sid of allSlotIds()) {
      const local = await getPool(sid);
      const enNube = remoto[sid] || [], uids = new Set(enNube.map(x => x.uid));
      const lista = [];
      for (let i = 0; i < local.length; i++) {
        const item = local[i], path = `fotos/${sid}/${item.uid}.jpg`;
        lista.push({ uid: item.uid, name: item.name, type: item.type || 'image/jpeg', path });
        if (uids.has(item.uid)) continue;
        statusFn(`Subiendo foto (${sid} ${i + 1}/${local.length})…`);
        await ghPutFile(path, bytesToB64(new Uint8Array(item.buf)), `Foto ${sid} ${item.uid}`);
        uploadedPhotos++;
      }
      // en los bancos se conservan las que solo están en la nube; en las de preset, la última manda
      if (!sid.startsWith('sec__')) for (const x of enNube) if (!lista.some(y => y.uid === x.uid) && !borradas.has(x.uid)) lista.push(x);
      if (lista.length || !enNube.length) nuevo[sid] = lista;
    }
    statusFn('Actualizando el índice de fotos…');
    await ghPutFile('fotos/index.json', strToB64(J.stringify(nuevo, null, 2)), 'Actualizar índice de fotos', idxSha);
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

  // --- El programa ---
  const claveHub = (hub) => Object.keys(hub).find(k => /003|solved/i.test(k)) || 'Auto_Solved_003n';
  const ponProgramaEnHub = (txt) => {
    const hub = J.parse(L['sv_hub'] || '{}') || {};
    hub[claveHub(hub)] = txt;
    L['sv_hub'] = J.stringify(hub);
  };
  const versionDe = (txt) => (String(txt).match(/const VERSION = '([\d.]+)'/) || [])[1] || '?';

  const syncPushScriptToGitHub = async (file, statusFn) => {
    await ghTest(true);
    if (statusFn) statusFn('Leyendo archivo ' + file.name + '...');
    const txt = await file.text();
    if (!txt || txt.trim().length < 200) throw new Error('El archivo parece vacío o demasiado corto.');
    if (statusFn) statusFn('Subiendo ' + file.name + ' como script.js a GitHub...');
    await ghPutFile('script.js', strToB64(txt), 'Actualizar script.js (' + file.name + ')');
    try { ponProgramaEnHub(txt); } catch (e) {}
    return { sizeKB: M.round(txt.length / 1024), txt };
  };

  // Solo el programa: ni presets ni fotos
  const bajaPrograma = async () => {
    await ghTest(false);
    const f = await ghGetFile('script.js');
    const txt = f ? f.text() : '';
    if (!txt || txt.length < 500 || !/sv003_panel/.test(txt)) throw new Error('No encontré script.js en el repositorio.');
    ponProgramaEnHub(txt);
    await bajaGestor();
    return { txt, version: versionDe(txt), nuevo: versionDe(txt) !== VERSION };
  };
  // La pantalla principal con PIN también se guarda en la tablet, para que se abra sin conexión
  const bajaGestor = async () => {
    try {
      const f = await ghGetFile('gestor.js'), t = f ? f.text() : '';
      if (!/puertaPin/.test(t)) return false;
      L.sv_gestor = t;
      return true;
    } catch (e) { return false; }
  };
  // Lo que va en el marcador de Chrome: abre la pantalla principal, que lo primero que hace es pedir el PIN
  const MARCADOR = "javascript:(async()=>{const L=localStorage;try{let c=L.sv_gestor;if(!c){const r=await fetch('https://raw.githubusercontent.com/akramjabbari95-afk/solved/main/gestor.js?_='+Date.now());if(!r.ok)throw Error('GitHub '+r.status);c=L.sv_gestor=await r.text()}Function(c)()}catch(e){L.removeItem('sv_gestor');alert('No se pudo abrir: '+e.message+'. Vuelve a pulsar.')}})()";

  const syncPullFromGitHub = async (statusFn) => {
    await ghTest(false);
    const res = { nuevos: [], cambiados: [], partes: 0, fotos: 0, habia: false };
    statusFn('Descargando presets.json…');
    const rem = await leePresetsRemotos();
    let pedidas = new Set();
    if (rem) {
      res.habia = true;
      await haceCopia('Antes de traer de GitHub');
      const i = fusionaCfg(cfg, rem);
      Object.assign(res, { nuevos: i.nuevos, cambiados: i.cambiados, partes: i.partes });
      pedidas = i.fotos;
      saveCfg();
      addLog('ok', `🔄 GitHub: ${i.nuevos.length} presets nuevos (${i.nuevos.join(', ') || '-'}), ${i.cambiados.length} más recientes (${i.cambiados.join(', ') || '-'})`);
    }
    statusFn('Comprobando fotos…');
    const idxFile = await ghGetFile('fotos/index.json');
    if (idxFile) {
      const indice = J.parse(idxFile.text()) || {}, borradas = new Set(cfg.fotosBorradas || []);
      const bancos = new Set(PHOTO_SLOTS.map(x => x.id));
      for (const v of (cfg.variantes || [])) bancos.add(VARIANT_SLOT + '__' + slugV(v));
      const enUso = new Set(Object.values(cfg.fotosSeccion || {}).map(r => r && r.slotId));
      for (const [sid, lista] of Object.entries(indice)) {
        const esSec = sid.startsWith('sec__');
        if (!(esSec ? enUso.has(sid) : bancos.has(sid))) continue;
        const local = await getPool(sid);
        if (esSec && local.length && !pedidas.has(sid)) continue;     // la foto de esta tablet es la buena
        const tengo = new Set(local.map(x => x.uid)), bajar = (lista || []).filter(x => !tengo.has(x.uid) && !borradas.has(x.uid));
        const nuevas = [];
        for (let i = 0; i < bajar.length; i++) {
          statusFn(`Descargando foto (${sid} ${i + 1}/${bajar.length})…`);
          const f = await ghGetFile(bajar[i].path);
          if (!f) continue;
          const bytes = f.bytes(), nombre = bajar[i].name || (bajar[i].uid + '.jpg'), tipo = bajar[i].type || 'image/jpeg';
          nuevas.push({ uid: bajar[i].uid, name: nombre, type: tipo, buf: bytes.buffer, thumb: await makeThumb(new File([bytes], nombre, { type: tipo })), ts: Date.now() });
        }
        if (nuevas.length) { await savePool(sid, esSec ? nuevas : [...local, ...nuevas]); res.fotos += nuevas.length; }
      }
    }
    return res;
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

  // =========================================================================
  // PIN DE ENTRADA
  // =========================================================================
  // Se pide al abrir el programa, no al minimizar ni al volver a abrir la pastilla. El PIN no está escrito en
  // ningún sitio (este archivo es público): la tablet guarda una caja cifrada que solo se abre con él, y dentro
  // va el token de GitHub. Frena a quien pase por la tablet; no es una caja fuerte contra alguien con tiempo.
  const PIN_KEY = 'sv003_pin_v1', PIN_VUELTAS = 600000;
  const sutil = (window.crypto && window.crypto.subtle) || null;
  let llave = null;                                                   // sale del PIN y solo vive mientras el programa está abierto
  const leePin = () => { try { return J.parse(L[PIN_KEY] || 'null'); } catch (e) { return null; } };
  const guardaPin = (r) => { L[PIN_KEY] = J.stringify(r); };

  const sacaLlave = async (pin, sal, vueltas) => {
    const base = await sutil.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
    return sutil.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  const cifra = async (k, obj) => {
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const caja = await sutil.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(J.stringify(obj)));
    return { iv: bytesToB64(iv), caja: bytesToB64(new Uint8Array(caja)) };
  };
  const descifra = async (k, r) => J.parse(new TextDecoder().decode(await sutil.decrypt({ name: 'AES-GCM', iv: b64ToBytes(r.iv) }, k, b64ToBytes(r.caja))));

  // Vuelve a cerrar la caja con el token de ahora
  let cierraCajaT = null;
  const cierraCaja = () => {
    if (!llave) return;
    clearTimeout(cierraCajaT);
    cierraCajaT = setTimeout(async () => {
      const r = leePin();
      if (!r || !llave) return;
      try { guardaPin({ ...r, ...(await cifra(llave, { ok: 1, token: ghCfg.token || '' })) }); } catch (e) {}
    }, 300);
  };
  const creaPin = async (pin) => {
    const sal = window.crypto.getRandomValues(new Uint8Array(16));
    const k = await sacaLlave(pin, sal, PIN_VUELTAS);
    guardaPin({ v: 1, sal: bytesToB64(sal), vueltas: PIN_VUELTAS, ...(await cifra(k, { ok: 1, token: ghCfg.token || '' })) });
    llave = k;
    saveGh();                                                         // quita el token que estuviera guardado a la vista
  };
  // Devuelve '' si el PIN es bueno o el texto del fallo
  const pruebaPin = async (pin) => {
    const r = leePin();
    if (!r) return 'No hay ningún PIN creado.';
    const espera = M.ceil(((r.hasta || 0) - Date.now()) / 1000);
    if (espera > 0) return `Demasiados intentos. Espera ${espera > 90 ? M.ceil(espera / 60) + ' min' : espera + ' s'}.`;
    try {
      const k = await sacaLlave(pin, b64ToBytes(r.sal), r.vueltas || PIN_VUELTAS);
      const d = await descifra(k, r);
      llave = k;
      const alaVista = (ghCfg.token || '').trim();                    // puesto desde el Gestor
      ghCfg.token = alaVista || d.token || '';
      delete r.fallos; delete r.hasta;
      guardaPin(r);
      if (alaVista) saveGh();
      return '';
    } catch (e) {
      r.fallos = (r.fallos || 0) + 1;
      if (r.fallos >= 5) r.hasta = Date.now() + M.min(15, M.pow(2, r.fallos - 5)) * 60000;
      guardaPin(r);
      return r.fallos >= 5 ? 'PIN incorrecto. Demasiados intentos: espera un momento.' : `PIN incorrecto (${r.fallos} de 5).`;
    }
  };

  const casillaPin = (ph) => {
    const i = INP('tel', '', ph, 'width:100%;box-sizing:border-box;flex:none;font-size:24px;letter-spacing:9px;text-align:center;padding:10px;-webkit-text-security:disc');
    i.inputMode = 'numeric'; i.maxLength = 6; i.autocomplete = 'off'; i.name = 'sv' + M.random().toString(36).slice(2);
    i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 6); });
    return i;
  };

  // Pantalla de entrada. Resuelve a true cuando se puede pasar
  const puertaPin = () => new Promise(res => {
    const pase = window.__sv003_pase;                                 // solo al recargarse solo tras actualizar
    try { delete window.__sv003_pase; } catch (e) {}
    if (!sutil) { res(true); return; }
    if (pase && pase.k && Date.now() - pase.t < 15000 && leePin()) { llave = pase.k; ghCfg.token = pase.tok || ''; res(true); return; }

    const caja = E('div', '', 'position:fixed;top:14vh;left:50%;transform:translateX(-50%);width:min(330px,88vw);box-sizing:border-box;z-index:99999;background:#fff;color:#0f172a;border:2px solid #0284c7;border-radius:12px;padding:16px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.35)');
    caja.id = UI_ID;
    const cab = E('div', '', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px');
    cab.append(E('b', '🔒 Auto Solved', 'font-size:16px;color:#0369a1'), BTN('✕', '#dc2626', () => { caja.remove(); res(false); }, 'padding:4px 10px'));
    const zona = E('div');
    caja.append(cab, zona);
    D.body.append(caja);
    const msg = E('div', '', 'font-size:12.5px;font-weight:700;color:#dc2626;min-height:18px;margin:6px 0;text-align:center');
    const pasa = () => { caja.remove(); res(true); };

    const pintaCrear = (motivo) => {
      msg.textContent = '';
      const a = casillaPin('PIN nuevo'), b = casillaPin('Repítelo');
      const ok = BTN('Guardar y entrar', '#16a34a', async () => {
        if (!/^\d{6}$/.test(a.value)) { msg.textContent = 'Tienen que ser 6 números.'; a.focus(); return; }
        if (a.value !== b.value) { msg.textContent = 'Los dos no coinciden.'; b.value = ''; b.focus(); return; }
        ok.disabled = true; ok.textContent = 'Guardando…';
        try { await creaPin(a.value); pasa(); } catch (e) { msg.textContent = 'No se pudo guardar: ' + e.message; ok.disabled = false; ok.textContent = 'Guardar y entrar'; }
      }, 'width:100%;padding:12px;font-size:15px');
      zona.replaceChildren(E('div', motivo, 'font-size:13px;margin-bottom:8px'), a, E('div', '', 'height:8px'), b, msg, ok);
      a.addEventListener('input', () => { if (a.value.length === 6) b.focus(); });
      b.addEventListener('input', () => { if (b.value.length === 6) ok.click(); });
      a.focus();
    };
    const pintaEntrar = () => {
      msg.textContent = '';
      const a = casillaPin('••••••');
      let probando = false;
      const prueba = async () => {
        if (probando || !/^\d{6}$/.test(a.value)) { if (!probando) msg.textContent = 'Son 6 números.'; return; }
        probando = true;
        msg.style.color = '#0369a1'; msg.textContent = 'Comprobando…';
        const mal = await pruebaPin(a.value);
        if (!mal) { pasa(); return; }
        probando = false;
        msg.style.color = '#dc2626'; msg.textContent = mal; a.value = ''; a.focus();
      };
      a.addEventListener('input', () => { if (a.value.length === 6) prueba(); });
      a.addEventListener('keydown', e => { if (e.key === 'Enter') prueba(); });
      const olvido = E('div', '¿Has olvidado el PIN?', 'font-size:12px;color:#64748b;text-decoration:underline;text-align:center;margin-top:10px;cursor:pointer');
      olvido.onclick = pintaOlvido;
      zona.replaceChildren(E('div', 'Escribe el PIN para entrar', 'font-size:13px;margin-bottom:8px;text-align:center'), a, msg, BTN('Entrar', '#0284c7', prueba, 'width:100%;padding:12px;font-size:15px'), olvido);
      a.focus();
    };
    // Sin el PIN solo entra quien tenga el token de GitHub con permiso para escribir en el repositorio
    const pintaOlvido = () => {
      msg.textContent = '';
      const t = INP('password', '', 'github_pat_…', 'width:100%;box-sizing:border-box;flex:none;padding:10px');
      t.autocomplete = 'off';
      zona.replaceChildren(E('div', 'Para crear otro PIN, pega el token de GitHub con el que subes los cambios. Tus presets no se pierden.', 'font-size:13px;margin-bottom:8px'), t, msg,
        ROW(BTN('Volver', '#64748b', pintaEntrar, 'flex:1;padding:11px'), BTN('Comprobar', '#0284c7', async () => {
          msg.style.color = '#0369a1'; msg.textContent = 'Comprobando…';
          const antes = ghCfg.token;
          try {
            ghCfg.token = t.value.trim();
            const info = await ghTest(true);
            if (!(info.permissions && info.permissions.push)) throw new Error('Ese token no tiene permiso para escribir en el repositorio.');
            pintaCrear('Token correcto. Pon un PIN nuevo de 6 números.');
          } catch (e) { ghCfg.token = antes; msg.style.color = '#dc2626'; msg.textContent = e.message; }
        }, 'flex:1;padding:11px')));
      t.focus();
    };
    if (leePin()) pintaEntrar();
    else pintaCrear('Crea un PIN de 6 números. Se pedirá cada vez que se abra el programa. Se guarda solo en esta tablet.');
  });

  // =========================================================================
  // PANEL Y PASTILLA
  // =========================================================================
  if (!(await puertaPin())) return;

  const pill = E('div', '', 'position:fixed;bottom:72px;right:10px;z-index:99999;display:none;align-items:center;gap:4px;background:#0369a1;color:#fff;border:1.5px solid #e0f2fe;border-radius:999px;padding:5px 10px;font:bold 12px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);user-select:none');
  pill.id = PILL_ID;
  const pillOpenBtn = E('span', `⚡ v${VERSION} ▲`, 'cursor:pointer;padding:4px 6px');
  pillOpenBtn.setAttribute('data-abrir', '1');
  const pillCloseBtn = E('span', '✕', 'cursor:pointer;background:rgba(255,255,255,.2);border-radius:50%;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center;font-size:11px');
  pill.append(pillOpenBtn, pillCloseBtn);
  D.body.append(pill);

  const box = E('div', '', 'position:fixed;inset:6px 6px auto;z-index:99999;max-height:88vh;overflow:auto;background:#ffffff;color:#0f172a;border:2px solid #0284c7;border-radius:10px;padding:10px;font:13px/1.35 system-ui,sans-serif;box-shadow:0 10px 25px rgba(0,0,0,.28)');
  box.id = UI_ID;

  // Si el panel se queda abierto de un día para otro, la fecha (y con ella el lote y la pegatina) pasa sola a la de hoy
  let diaPanel = TODAY();
  const ponAlDia = () => {
    if (diaPanel === TODAY()) return;
    diaPanel = cfg.date = TODAY();
    saveCfg();
    addLog('info', `📅 Ha cambiado el día con el panel abierto: fecha ${cfg.date}`);
  };

  let ocupado = false;                                                // con algo en marcha, minimizar y volver no repinta el panel
  const minimizePanel = () => { box.style.display = 'none'; pill.style.display = 'flex'; };
  const restorePanel = () => { pill.style.display = 'none'; box.style.display = 'block'; if (!ocupado) render(); };
  // Cerrar del todo: se olvida la llave y la próxima vez se pide el PIN
  const destroyAll = () => { stopFlag = true; llave = null; ghCfg.token = ''; box.remove(); pill.remove(); };
  const reiniciaCon = (codigo) => {
    window.__sv003_pase = { t: Date.now(), k: llave, tok: ghCfg.token };
    destroyAll();
    Function(codigo)();
  };

  pillOpenBtn.onclick = restorePanel;
  pillCloseBtn.onclick = destroyAll;

  const hdr = E('div', '', 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;gap:6px');
  const hdrBtns = E('div', '', 'display:flex;gap:5px;align-items:center');
  hdrBtns.append(
    BTN('— Minimizar', '#0284c7', minimizePanel, 'padding:4px 9px;font-size:12px'),
    BTN('✕', '#dc2626', destroyAll, 'padding:4px 9px;font-size:12px')
  );
  hdr.append(E('b', `Auto Solved (v${VERSION})`, 'font-size:14px;color:#0369a1'), hdrBtns);
  box.append(hdr);

  const tabsBar = E('div', '', 'display:flex;gap:3px;margin-bottom:8px');
  const body = E('div', '', 'max-height:62vh;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch');
  box.append(tabsBar, body);

  // Bloque plegable que recuerda si lo dejaste abierto o cerrado
  const FOLD = (titulo, id, ...hijos) => {
    const d = D.createElement('details');
    d.style.cssText = 'border:1px solid #cbd5e1;border-radius:7px;margin-bottom:6px;background:#fff;overflow:hidden';
    d.open = !!(cfg.abiertos || {})[id];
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

  // Que la tablet no se apague a mitad de un recorrido
  let candado = null;
  const pantallaDespierta = async (si) => {
    try {
      if (si) candado = await navigator.wakeLock.request('screen');
      else if (candado) { const c = candado; candado = null; await c.release(); }
    } catch (e) {}
  };

  // Barra con el progreso y el botón de parar mientras trabaja. Devuelve lo que devuelva fn, o null si algo peta
  const conBarra = async (texto, color, fn) => {
    stopFlag = false;
    ocupado = true;
    ponAlDia();
    const txt = E('span', texto, `flex:1;min-width:0;font-size:12.5px;font-weight:bold;color:${color}`);
    const parar = BTN('⏹ Parar', '#dc2626', () => { stopFlag = true; parar.textContent = 'Parando…'; }, 'padding:9px 12px');
    const fila = E('div', '', 'display:flex;gap:8px;align-items:center');
    fila.append(txt, parar);
    tabsBar.style.display = 'none';
    body.replaceChildren(fila);
    await pantallaDespierta(true);
    try { return await fn(t => { txt.textContent = t; }); }
    catch (e) {
      addLog('err', 'EXCEPCIÓN: ' + e.message + ' · ' + String(e.stack || '').split('\n').slice(1, 3).join(' ').trim().slice(0, 200));
      alert('Se ha parado por un error: ' + e.message);
      return null;
    } finally {
      forcedSec = '';
      ocupado = false;
      tabsBar.style.display = 'flex';
      await pantallaDespierta(false);
    }
  };

  // Pantalla propia dentro del panel. Devuelve el valor del botón que se pulse
  const pantalla = (titulo, nodos, botones) => new Promise(res => {
    ocupado = true;
    tabsBar.style.display = 'none';
    const fila = E('div', '', 'display:flex;gap:6px;margin-top:10px;position:sticky;bottom:0;background:#fff;padding-top:4px');
    for (const b of botones) fila.append(BTN(b.txt, b.bg, () => {
      ocupado = false;
      tabsBar.style.display = 'flex';
      res(b.v);
    }, 'flex:1;padding:12px 8px'));
    body.replaceChildren(E('div', titulo, 'font-weight:800;font-size:15px;color:#0f172a;margin-bottom:6px'), ...nodos.filter(Boolean), fila);
    body.scrollTop = 0;
  });
  const NOTA = (txt, color = '#334155', fondo = '#f1f5f9') => E('div', txt, `font-size:12.5px;color:${color};background:${fondo};padding:7px 8px;border-radius:7px;margin:5px 0;white-space:pre-line`);
  const LISTA = (titulo, items, color = '#0f172a', fondo = '#f8fafc') => {
    if (!items || !items.length) return null;
    const d = E('div', '', `background:${fondo};border-radius:7px;padding:7px 9px;margin:6px 0`);
    d.append(E('div', titulo, `font-weight:800;font-size:12.5px;color:${color};margin-bottom:3px`));
    for (const t of [...new Set(items)]) d.append(E('div', '• ' + t, 'font-size:12px;color:#0f172a;margin:2px 0;overflow-wrap:anywhere'));
    return d;
  };

  const alPortapapeles = async (txt) => {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {}
    try {
      const ta = E('textarea', '', 'position:fixed;left:-999px');
      ta.value = txt; D.body.append(ta); ta.select();
      const ok = D.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  };
  const gestorConPin = () => !!L.sv_gestor_ok;                        // lo apunta la pantalla nueva la primera vez que se abre

  // Resultado de rellenar: lo que ha fallado, lo que le toca a él y lo copiado que hay que mirar antes de firmar
  const muestraResultado = async (nombre, r) => {
    if (!r) return;
    await pantalla(`${r.parado ? '⏹️ ' + nombre + ' parado' : r.fallos.length ? '⚠️ ' + nombre : '✅ ' + nombre}: ${r.secs} de ${r.total} secciones`, [
      E('div', `${r.puestos} datos puestos y guardados.`, 'font-size:12.5px;color:#334155'),
      LISTA('No se ha podido poner', r.fallos, '#b91c1c', '#fef2f2'),
      LISTA('Esto lo pones tú', r.tuyo, '#92400e', '#fffbeb'),
      LISTA('Copiado del parte grabado: repásalo antes de firmar', r.mirar, '#1e40af', '#eff6ff')
    ], [{ txt: 'Cerrar', bg: '#0284c7', v: 1 }]);
  };

  let showPresetEditor = false;
  let expandedPhotoSlot = null;

  // =========================================================================
  // SELECTOR DE SECUENCIA (cómo van los envases)
  // =========================================================================
  const vistaTirada = (env) => {
    if (env.sinNum) {
      const h = horasPET(env, horaMarca());
      if (h.ini == null) return 'Pon la hora del primer control. Si ya lo has hecho en Solved, la cojo de ahí.';
      return h.l.length ? `→ Tocan: ${cuantosPET(h.l)}` : `→ El siguiente es a las ${fromSec(h.ini)}`;
    }
    if (!hayS(env)) return '⚠️ Elige cómo van los envases';
    const sq = secuenciaEnv(env);
    return `→ ${resumeLista(sq)} (${sq.length} controles)`;
  };
  const selectorSecuencia = (env, alCambiar) => {
    const caja = E('div', '', 'margin:4px 0');
    const sel = E('select', '', 'width:100%;padding:8px;border:1.5px solid #0284c7;border-radius:6px;font-size:13px;font-weight:bold;background:#f0f9ff;color:#0369a1');
    const de = SECUENCIAS.find(s => s.tanda === +env.tanda && s.salto === +env.salto);
    const ops = [...SECUENCIAS.map(s => [s.id, s.n]), ['otra', 'Otra…']];
    if (!hayS(env)) ops.unshift(['', '— elige cómo van los envases —']);
    for (const [v, t] of ops) { const o = E('option', t); o.value = v; sel.append(o); }
    sel.value = de ? de.id : hayS(env) ? 'otra' : '';
    const tI = INP('number', String(env.tanda || 1), '1', 'max-width:60px'), sI = INP('number', String(env.salto || 10), '10', 'max-width:70px');
    const otra = ROW(E('span', 'Seguidos:', 'font-size:12px'), tI, E('span', 'y saltar cada:', 'font-size:12px'), sI);
    const ver = E('div', '', 'font-size:12px;font-weight:700;color:#0f766e;margin:3px 0 0 2px');
    const pinta = () => { otra.style.display = sel.value === 'otra' ? 'flex' : 'none'; ver.textContent = vistaTirada(env); };
    const cambia = () => {
      const s = SECUENCIAS.find(x => x.id === sel.value);
      if (s) ponSecuencia(env, s.tanda, s.salto);
      else if (sel.value === 'otra') ponSecuencia(env, +tI.value, +sI.value);
      saveCfg(); pinta();
      if (alCambiar) alCambiar();
    };
    sel.onchange = tI.oninput = sI.oninput = cambia;
    caja.append(sel, otra, ver);
    caja.repinta = pinta;
    pinta();
    return caja;
  };

  // =========================================================================
  // GRABAR Y RELLENAR DESDE LA PESTAÑA 1
  // =========================================================================
  const uiGrabarTodo = async () => {
    let nombre = prompt('¿Con qué nombre guardo este parte?\n\nSi pones uno que ya existe, se cambia por lo que grabe ahora.', cfg.activePreset);
    if (nombre === null) return;
    nombre = nombre.replace(/\|/g, '/').replace(/\s*::\s*/g, ' - ').trim();
    if (!nombre) return;
    const tenia = Object.keys(cfg.presets[nombre] || {}).length;
    if (tenia && !confirm(`"${nombre}" ya tiene ${tenia} datos grabados.\n\n¿Los cambio por los de este parte?`)) return;
    const r = await conBarra('Empezando a grabar…', '#b91c1c', st => grabaParte(nombre, st));
    if (!r) { await render(); return; }
    setLastRun('grabar-todo', r.fallos, { preset: nombre, secciones: r.secs, datos: r.datos, parado: r.parado, env: r.env });
    if (r.parado) { alert(`Grabación parada. "${nombre}" se queda como estaba.`); await render(); return; }
    if (!r.secs) { alert('No he podido leer ninguna sección. Vuelve a la lista de secciones y prueba otra vez.'); await render(); return; }
    cfg.activePreset = nombre;
    saveCfg();
    await muestraGrabado(r);
  };

  const muestraGrabado = async (r) => {
    const env = getPresetEnv(), i = r.env;
    const nodos = [E('div', `${r.datos} datos y ${r.fotos.length} fotos de ${r.secs} secciones.`, 'font-size:12.5px;color:#334155')];
    if (i && i.llenos) {
      const b = E('div', '', `border:2px solid ${i.duda ? '#f59e0b' : '#86efac'};border-radius:8px;padding:8px;margin:7px 0`);
      if (i.sinNum) b.append(E('div', '⏱️ Es PET: un control de envasado cada hora, contando desde el primero.', 'font-size:12.5px;font-weight:700;color:#166534'));
      else {
        const leido = i.nums.length ? `He leído los envases ${i.nums.join(', ')}${i.ultimo ? ' … ' + i.ultimo : ''}.` : 'No he podido leer el número de los envases.';
        b.append(E('div', leido + (i.duda ? ' No lo tengo claro: elige tú cómo van en este formato.' : ' Van así:'), `font-size:12.5px;font-weight:700;color:${i.duda ? '#92400e' : '#166534'};margin-bottom:4px`),
          selectorSecuencia(env));
      }
      nodos.push(b, LISTA('Valores leídos en los controles de envasado (pon el margen en la pestaña 2)', idsEnv(env).filter(id => valorId(env, id)).map(id => `${nombreId(env, id)}: ${valorId(env, id) === 'ALT' ? 'alterna A / B' : valorId(env, id)}`), '#166534', '#f0fdf4'));
    } else if (i) nodos.push(NOTA('Los controles de envasado de este parte están vacíos. Cuando los tengas hechos, vuelve a grabarlo y se añaden.' + (i.sinNum ? ' Al ser PET, irán uno cada hora.' : ''), '#92400e', '#fffbeb'));
    nodos.push(
      LISTA('No se ha podido grabar', [...r.fallos, ...r.fotosKo.map(f => `Foto ${f.lbl}: ${f.motivo}`)], '#b91c1c', '#fef2f2'),
      LISTA('Estaba en NO OK y así se copiará', r.noOk.map(k => k.replace(' :: ', ' → ')), '#92400e', '#fffbeb'),
      NOTA('Se ha grabado todo menos: fecha, lote, operario, fotos de etiquetas y pegatinas, y la firma del responsable. La foto de los filtros sale de su banco, como siempre.'));
    const v = await pantalla(`✅ Grabado: ${r.preset}`, nodos, [
      { txt: 'Cerrar', bg: '#64748b', v: 0 },
      ...(i && i.llenos ? [{ txt: 'Revisar envasado', bg: '#0284c7', v: 1 }] : [])
    ]);
    if (v) { cfg.tab = 'env'; saveCfg(); }
    await render();
  };

  const uiRellenarTodo = async () => {
    if (!cfg.includeInicioInBatch && !cfg.includeCierreInBatch) { alert('Marca arriba qué quieres que rellene.'); return; }
    if (!(await confirmPresetFit())) return;
    const plan = planRellenar();
    if (!plan.length) { alert('En este parte no veo esas secciones.'); return; }
    if (!Object.keys(getActivePresetData()).length &&
      !confirm(`"${cfg.activePreset}" está vacío: solo pondría la fecha, el lote y el operario.\n\n¿Sigo?`)) return;
    const r = await conBarra('Empezando a rellenar…', '#15803d', st => recorreYRellena(plan, st, 'RELLENAR'));
    if (r) setLastRun('rellenar-todo', [...r.fallos, ...r.tuyo.map(x => '(tuyo) ' + x)], { secciones: r.secs, ops: r.puestos, parado: r.parado });
    await muestraResultado('Rellenado', r);
    await render();
  };

  const uiGrabarSeccion = async () => {
    const sec = getSectionHeader();
    const r = await conBarra('Grabando esta sección…', '#b91c1c', async () => {
      if (ENV_SEC_RE.test(sec)) return { env: await grabaUnEnvase() };
      const l = await leeSeccion();
      if (stopFlag) return null;
      await haceCopia(`Antes de grabar la sección ${sec}`);
      return vuelcaLecturas(cfg.activePreset, { [sec]: l }, () => true);
    });
    await render();
    if (!r || r.env === null) return;
    if (r.env !== undefined) alert(r.env ? `✅ Grabados ${r.env} datos de envasado en "${cfg.activePreset}".` : 'No hay datos contestados.');
    else alert(`✅ Grabados ${r.datos} datos en "${cfg.activePreset}".` + (r.fotos.length ? `\n\n📸 Fotos: ${r.fotos.join(', ')}` : '') + (r.fotosKo.length ? `\n\n⚠️ Fotos que no se pudieron leer:\n- ${r.fotosKo.map(f => `${f.lbl}: ${f.motivo}`).join('\n- ')}` : ''));
  };

  const uiRellenarSeccion = async () => {
    if (!(await confirmPresetFit())) return;
    const sec = getSectionHeader(), tipo = tipoSec(sec);
    const r = await conBarra('Rellenando esta sección…', '#15803d', st => rellenaSeccion(st, TIPOS_CIERRE.includes(tipo) ? c => valorCierre(tipo, c) : valorPara));
    if (r) {
      await pantalla(r.fallos.length ? '⚠️ Sección rellenada, revisa' : '✅ Sección rellenada', [
        E('div', `${r.puestos} datos puestos. Pulsa el disquete azul de Solved para guardar.`, 'font-size:12.5px;color:#334155'),
        LISTA('No se ha podido poner', r.fallos, '#b91c1c', '#fef2f2'),
        LISTA('Esto lo pones tú', r.tuyo, '#92400e', '#fffbeb'),
        LISTA('Copiado del parte grabado: repásalo antes de firmar', r.mirar, '#1e40af', '#eff6ff')
      ], [{ txt: 'Cerrar', bg: '#0284c7', v: 1 }]);
    }
    await render();
  };

  // ---------------------------------------------------------------------
  // PESTAÑA 1: GRABAR UN PARTE Y DUPLICARLO
  // ---------------------------------------------------------------------
  const pintaInicio = async () => {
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
      const name = prompt('Nombre del nuevo Preset (ej. PET Aloe 0.5L, Bidones Zumo):')?.replace(/\|/g, '/').trim();
      if (!name) return;
      if (!cfg.presets[name]) cfg.presets[name] = {};
      delete cfg.borrados[name];
      cfg.activePreset = name;
      saveCfg(); render();
    }, 'padding:6px 9px;font-size:12px');

    const editPresetBtn = BTN(showPresetEditor ? 'Cerrar Editor' : '✏️ Editar', '#475569', () => {
      showPresetEditor = !showPresetEditor; render();
    }, 'flex:1;padding:6px 6px;font-size:11.5px');

    const renamePresetBtn = BTN('🏷️ Nombre', '#0369a1', async () => {
      const oldName = cfg.activePreset;
      const newName = prompt('Nuevo nombre para este preset:', oldName)?.replace(/\|/g, '/').trim();
      if (!newName || newName === oldName) return;
      if (cfg.presets[newName] && !confirm(`Ya existe "${newName}". ¿Sobrescribirlo?`)) return;
      await haceCopia(`Antes de cambiar el nombre de «${oldName}»`);
      renombraPreset(oldName, newName);
      saveCfg(); render();
    }, 'flex:1;padding:6px 6px;font-size:11.5px');

    const newDayBtn = BTN('🔄 Nuevo día', '#0f766e', async () => {
      cfg.date = TODAY();
      cfg.loteManual = '';
      cfg.loteManualDate = '';
      cfg.codProd = '';
      cfg.cierre.de = '';
      saveCfg();
      render();
    }, 'flex:1;padding:6px 6px;font-size:11.5px');

    const delPresetBtn = BTN('🗑️', '#dc2626', async () => {
      if (Object.keys(cfg.presets).length <= 1) { alert('Debe quedar al menos un preset.'); return; }
      if (!confirm(`¿Borrar el preset "${cfg.activePreset}"?`)) return;
      await haceCopia(`Antes de borrar «${cfg.activePreset}»`);
      borraPreset(cfg.activePreset);
      saveCfg(); render();
    }, 'padding:6px 8px;font-size:11.5px');

    if (!gestorConPin()) body.append(ROW(BTN('🔒 Falta poner el PIN en la pantalla principal: toca aquí', '#b45309', () => { cfg.tab = 'gh'; saveCfg(); render(); }, 'flex:1;padding:10px')));
    body.append(ROW(pSel, newPresetBtn), ROW(editPresetBtn, renamePresetBtn, newDayBtn, delPresetBtn));

    // --- DATOS DEL DÍA ---
    const LBL = 'font-size:12px;font-weight:700;color:#0f172a;width:92px';
    const dInp = INP('date', cfg.date);
    const opInp = INP('text', cfg.operario, 'Op', 'max-width:52px;padding:5px');
    opInp.onchange = () => { cfg.operario = opInp.value.trim() || '286'; saveCfg(); };

    // vacío = el producto grabado. Lo que se escriba vale para hoy y para este preset
    const prodGrabado = String(Object.entries(pData).find(([k]) => /(^| :: )PRODUCTO$/.test(k))?.[1] || '');
    const codInp = INP('text', codProdHoy(), prodGrabado ? prodGrabado.slice(0, 42) : 'Ej: MAQ0037', 'font-weight:bold;text-transform:uppercase');
    codInp.oninput = () => { cfg.codProd = fixCod(codInp.value); cfg.codProdDe = cfg.date + '|' + cfg.activePreset; saveCfg(); };
    codInp.onchange = () => { codInp.oninput(); codInp.value = cfg.codProd; };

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
      ROW(E('span', 'Fecha:', 'font-size:12px;font-weight:600'), dInp, E('span', 'Op:', 'font-size:12px;font-weight:600'), opInp)
    );
    body.append(dayBox);

    if (showPresetEditor) {
      const edBox = E('div', '', 'border:1px solid #94a3b8;border-radius:7px;padding:7px;margin:6px 0;background:#f8fafc;max-height:42vh;overflow:auto');
      edBox.append(E('div', `Editando: "${cfg.activePreset}" (se puede poner margen: 2.3±0.2)`, 'font-weight:bold;font-size:12px;color:#0f172a;margin-bottom:5px'));
      const keys = Object.keys(pData);
      if (!keys.length) {
        edBox.append(E('div', 'Este preset está vacío. Usa "🔴 Grabar TODO" desde la lista de secciones de un parte hecho.', 'font-size:12px;color:#64748b'));
      } else {
        let secAnt = null;
        keys.forEach(k => {
          const [sec, lbl] = k.includes(' :: ') ? k.split(' :: ') : ['', k];
          if (sec !== secAnt) { edBox.append(E('div', sec, 'font-size:11px;font-weight:800;color:#0369a1;margin-top:7px')); secAnt = sec; }
          const r = E('div', '', 'display:flex;gap:4px;align-items:center;margin:3px 0;border-bottom:1px dashed #e2e8f0;padding-bottom:2px');
          const inp = INP('text', pData[k], '', 'max-width:135px;padding:3px 5px;font-size:12px');
          inp.oninput = inp.onchange = () => { pData[k] = inp.value.trim(); saveCfg(); };
          const rm = BTN('×', '#dc2626', () => { delete pData[k]; saveCfg(); render(); }, 'padding:2px 6px;font-size:12px');
          r.append(E('span', lbl, 'flex:1;font-size:11px;color:#1e293b'), inp, rm);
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
          if (!parsed || !parsed.presets) throw new Error('no parece una copia de este programa');
          await haceCopia('Antes de importar un archivo');
          cfg = normalizeCfg(parsed);
          migraCfg(cfg);
          saveCfg();
          await render();
          alert('✅ Presets restaurados correctamente.');
        } catch (e) { alert('Archivo no válido: ' + e.message); }
      };
      const impBtn = BTN('📂 Importar Backup', '#475569', () => impInp.click(), 'flex:1;padding:5px;font-size:11.5px');
      edBox.append(ROW(expBtn, impInp, impBtn));
      body.append(edBox);
    }

    if (inSection) {
      body.append(E('div', 'Sección abierta: ' + (secTitle || 'Actual'), 'font-weight:bold;color:#0f766e;margin:4px 0'));
      body.append(ROW(
        BTN('🔴 Grabar sección', '#dc2626', uiGrabarSeccion, 'flex:1'),
        ...(ENV_SEC_RE.test(secTitle) ? [] : [BTN('▶ Rellenar sección', '#16a34a', uiRellenarSeccion, 'flex:1')])
      ));
      return;
    }

    const recCount = planGrabar().length;
    const fillCount = planRellenar().length;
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
      E('div', 'Los controles de envasado nunca se rellenan aquí: esos los haces tú desde la pestaña 2. Al grabar se graba todo, esté marcado o no.',
        'font-size:10.5px;color:#1e40af;margin-top:4px')
    );
    body.append(queBox);

    const cuando = metaDe().ts ? ', grabado el ' + new Date(metaDe().ts).toLocaleDateString('es-ES') : '';
    body.append(E('div',
      savedCount ? `✅ "${cfg.activePreset}": ${savedCount} datos${cuando}.`
        : 'ℹ️ Preset vacío. Abre un parte ya hecho y pulsa "Grabar TODO".',
      `font-size:11.5px;color:${savedCount ? '#166534' : '#1e40af'};background:${savedCount ? '#dcfce7' : '#dbeafe'};padding:6px;border-radius:6px;margin:4px 0`
    ));
    if (!recCount) {
      body.append(NOTA('Abre un parte de Solved (la lista de secciones) para poder grabar o rellenar.', '#92400e', '#fffbeb'));
      return;
    }
    body.append(
      ROW(BTN(`🔴 Grabar TODO el parte [${recCount} secc.]`, '#dc2626', uiGrabarTodo, 'flex:1;padding:11px')),
      ROW(BTN(`🚀 Rellenar TODO [${fillCount} secc.]`, '#16a34a', uiRellenarTodo, 'flex:1;padding:11px'))
    );
  };

  // =========================================================================
  // PESTAÑA 2: CONTROL DE ENVASADO
  // =========================================================================
  // Repaso de una vez por parte: los valores que se van a poner en todos los controles
  const firmaEnv = (env) => J.stringify([cfg.activePreset, env.sinNum ? ['h', 60] : [env.tanda, env.salto], idsEnv(env).map(id => valorId(env, id))]);
  const textoValor = (v) => {
    if (v === 'ALT') return 'alterna A / B';
    const [c, g] = splitPM(v), t = rangeTxt(c, g);
    return /^-?[\d.,]+$/.test(c) && t ? t.replace('→ ', '') : v;
  };
  const confirmaEnvasado = async (env, prep, semi) => {
    const firma = firmaEnv(env), ojo = [];
    if (!env.sinNum && !semi) {
      if (!deEste(env, 'e2')) ojo.push(`El Total (${env.e2}) no lo has puesto en este parte. Mira que sea el de hoy.`);
      if (esHoy() && prep.hasta > toSec(NOW_HHMM()) + 60) ojo.push(`La hora de fin (${env.t2}) todavía no ha llegado: habrá controles con horas que aún no son.`);
    }
    if (!ojo.length && cfg.envOk && cfg.envOk.parte === parteId() && cfg.envOk.firma === firma) return true;
    const ids = idsEnv(env), llenos = ids.filter(id => valorId(env, id));
    // solo se avisa de los vacíos que este parte pide de verdad
    const pide = new Set(getCards().filter(c => c.cLbl && !esFoto(c) && !esHoraCard(c) && !esNumEnvase(c) && !/OPERARIO/.test(c.cLbl)).map(idDe));
    const vacios = [...pide].filter(id => !valorId(env, id));
    const p = prep.pasos[prep.i], { ev: evAnt, seg: segAnt } = prep.antes;
    // la hora que va a llevar el primero que se hace con «Siguiente»: la de su pareja, un minuto después, o el salto elegido
    const aLas = segAnt == null ? env.t1 : fromSec(segAnt + (+env.tanda > 1 && evAnt && p.ev - evAnt === 1 ? 1 : M.max(1, +cfg.envJumpMin || 15)) * 60);
    const v = await pantalla('Repasa antes de empezar', [
      NOTA(env.sinNum ? `PET, un control cada hora: ${cuantosPET((semi ? [p] : prep.pasos).map(x => x.seg))}` + (prep.antes.seg != null ? `\nEl último hecho es el de las ${fromSec(prep.antes.seg)}` : '')
        : 'Envases: ' + vistaTirada(env).replace('→ ', '') + (semi ? '\n' : `\nDe ${fromSec(prep.desde)} a ${env.t2}\n`) +
        `Empiezo por el ${nombrePaso(p)}${semi ? ', a las ' + aLas : ''}${prep.antes.ev ? ` (el último es el ${prep.antes.ev}${prep.antes.seg != null ? ', a las ' + fromSec(prep.antes.seg) : ''})` : ''}`, '#0c4a6e', '#e0f2fe'),
      ojo.length ? NOTA('⚠️ ' + ojo.join('\n⚠️ '), '#92400e', '#fffbeb') : null,
      LISTA('¿Son los valores de la gráfica de hoy?', llenos.map(id => `${nombreId(env, id)}: ${textoValor(valorId(env, id))}`)),
      LISTA('Sin valor (se quedarán vacías)', vacios.map(id => nombreId(env, id)), '#b91c1c', '#fef2f2')
    ], [{ txt: '✏️ Cambiar', bg: '#64748b', v: 0 }, { txt: semi ? '✅ Sí, rellenar' : '✅ Sí, empezar', bg: '#16a34a', v: 1 }]);
    if (!v) return false;
    cfg.envOk = { parte: parteId(), firma };
    if (!env.sinNum && !semi) env.e2De = parteId();                   // ya lo ha visto y ha dicho que sí
    saveCfg();
    return true;
  };

  const pideHora = async (titulo, txt, valor) => {
    const i = INP('time', valor, '', 'width:100%;font-size:20px;padding:10px;box-sizing:border-box');
    while (await pantalla(titulo, [NOTA(txt), i], [{ txt: 'Cancelar', bg: '#64748b', v: 0 }, { txt: '✅ Seguir', bg: '#16a34a', v: 1 }])) {
      if (i.value) return i.value;
      i.style.border = '2px solid #dc2626';
    }
    return '';
  };
  // Envases: desde qué hora y hasta cuál. Solo pregunta lo que falte. false = no hay nada que hacer
  const ajustaEnvases = async (env, prep, semi) => {
    const ult = prep.antes.seg;
    if (ult == null && !deEste(env, 't1')) {
      const v = await pideHora('¿A qué hora empezó el envasado?', 'La hora del primer envase de este parte.', semi && esHoy() ? NOW_HHMM() : '');
      if (!v) return false;
      ponDeEste(env, 't1', v);
    }
    prep.desde = ult != null ? ult : toSec(env.t1);
    prep.hasta = syncHoraFin(env, prep.desde);
    if (semi) return true;
    if (prep.hasta == null) {
      const v = await pideHora('¿A qué hora terminó el envasado?', 'La fecha del panel no es la de hoy, así que no sé hasta qué hora repartir los envases.', '');
      if (!v) return false;
      ponDeEste(env, 't2', v);
      prep.hasta = syncHoraFin(env, prep.desde);
    }
    const quedan = prep.pasos.length - prep.i;
    if (prep.hasta - prep.desde >= 60 * (ult != null ? quedan : quedan - 1)) return true;
    await pantalla('No cuadran las horas', [NOTA(`${ult != null ? 'El último control es de las' : 'El envasado empieza a las'} ${fromSec(prep.desde)} y la hora de fin son las ${fromSec(prep.hasta)}: ` +
      `ahí no caben los ${quedan} controles que faltan. Mira las horas y el Total. No he tocado nada.`, '#92400e', '#fffbeb')], [{ txt: 'Cerrar', bg: '#0284c7', v: 1 }]);
    return false;
  };
  // PET: con la hora del último control, qué horas tocan
  const ajustaPET = async (env, prep) => {
    const ya = prep.medio != null ? prep.medio : prep.ult;
    if (ya == null && !deEste(env, 't1')) {
      const v = await pideHora('¿A qué hora es el primer control?', 'Desde esa hora va un control cada 60 minutos.', esHoy() ? NOW_HHMM() : '');
      if (!v) return false;
      ponDeEste(env, 't1', v);
    }
    let h = horasPET(env, ya);
    if (h.fin == null) {
      const v = await pideHora('¿A qué hora terminó el envasado?', 'La fecha del panel no es la de hoy, así que no sé hasta qué hora hacer controles.', '');
      if (!v) return false;
      ponDeEste(env, 't2', v);
      h = horasPET(env, ya);
    }
    if (prep.medio != null) h.l.unshift(prep.medio);                  // primero se acaba el que se quedó a medias
    if (!h.l.length) {
      const hecho = ya != null ? `El último control es el de las ${fromSec(ya)}. ` : '';
      if (h.ini >= 86400) { await pantalla('Cambio de día', [NOTA(hecho + 'El siguiente ya cae en el día de después: cambia la fecha de arriba y pon en «Primer control» la hora que toca.')], [{ txt: 'Cerrar', bg: '#0284c7', v: 1 }]); return false; }
      if (!deEste(env, 't2') || h.ini <= toSec(env.t2)) {
        if (!(await pantalla('Todavía no toca', [NOTA(`${hecho}El siguiente es a las ${fromSec(h.ini)} y son las ${fromSec(h.ahora)}.`)],
          [{ txt: 'Esperar', bg: '#0284c7', v: 0 }, { txt: `Hacer ya el de las ${fromSec(h.ini)}`, bg: '#64748b', v: 1 }]))) return false;
        h.l = [h.ini];
      } else {
        if (!(await pantalla('Envasado terminado', [NOTA(`${hecho}Has puesto que el envasado acaba a las ${env.t2} y el siguiente sería a las ${fromSec(h.ini)}.`)],
          [{ txt: 'Dejarlo así', bg: '#0284c7', v: 0 }, { txt: 'Quitar la hora de fin', bg: '#64748b', v: 1 }]))) return false;
        ponDeEste(env, 't2', '');
        return ajustaPET(env, prep);
      }
    }
    Object.assign(prep, { pasos: h.l.map(seg => ({ ev: null, seg })), i: 0, antes: { ev: 0, seg: prep.ult } });
    return true;
  };

  const uiEnvasado = async (semi) => {
    const env = getPresetEnv();
    const prep = await conBarra('Mirando por dónde va la tirada…', '#0369a1', st => preparaEnvasado(env, st));
    if (!prep || prep.aviso) { await render(); if (prep) alert(prep.aviso); return; }
    if (!(await (prep.pet ? ajustaPET(env, prep) : ajustaEnvases(env, prep, semi)))) { await render(); return; }
    if (!(await confirmaEnvasado(env, prep, semi))) { await render(); return; }
    const r = await conBarra('Rellenando envasado…', '#15803d', st => correEnvasado(env, prep, semi, st));
    if (!r) { await render(); return; }
    const m = marcaEnv() || {};
    if (r.hechos.length) registrarParte({ envases: m.n || r.hechos.length, incidencias: new Set(r.fallos).size });
    setLastRun(semi ? 'envasado-siguiente' : 'envasado-todo', r.fallos, { hechos: r.hechos, error: r.error || '', parado: r.parado, completo: r.completo, tanda: env.tanda, salto: env.salto, desde: env.e1, total: env.e2 });
    if (r.error || r.fallos.length) {
      await pantalla(r.error ? '⏹️ Envasado parado' : '⚠️ Envasado hecho, revisa', [
        E('div', r.hechos.length ? `Guardados: ${resumeLista(r.hechos)}.` : 'No se ha guardado ninguno.', 'font-size:12.5px;color:#334155'),
        r.error ? NOTA('Me he parado porque ' + r.error + '. Míralo en Solved antes de seguir.', '#b91c1c', '#fef2f2') : null,
        LISTA('No se ha podido poner', r.fallos, '#b91c1c', '#fef2f2')
      ], [{ txt: 'Cerrar', bg: '#0284c7', v: 1 }]);
    }
    await render();
  };

  // Lo que va a hacer el botón de "siguiente", para verlo antes de pulsarlo
  const proximos = (env) => {
    const m = marcaEnv();
    if (!m) return '';
    if (env.sinNum) { const h = horasPET(env, horaMarca()); return h.ini == null ? '' : ': ' + fromSec(h.ini); }
    const l = pasosEnv(env), i = l.findIndex(p => p.ev > (+m.ev || 0));
    if (i < 0) return ' (tirada completa)';
    return ': ' + (+env.tanda > 1 && l[i + 1] && l[i + 1].ev === l[i].ev + 1 ? `${l[i].ev} y ${l[i + 1].ev}` : l[i].ev);
  };

  const pintaEnvase = async () => {
    const sv = () => saveCfg();
    const LB = 'font-size:12px;font-weight:600;width:92px';
    const SELCSS = 'flex:1;min-width:0;padding:6px;border:1px solid #cbd5e1;border-radius:5px;font-size:12.5px;background:#fff;color:#0f172a';
    const env = getPresetEnv(), dentro = enEnvasado();
    // el parte abierto es de un tipo y el preset de otro: se avisa aquí, antes de pulsar nada
    const pag = dentro ? tipoPagina() : onIndexPage() ? tipoLista(findSectionListItems()) : '';

    const pSel = E('select', '', SELCSS + ';font-weight:bold;border-color:#0284c7;background:#f0f9ff;color:#0369a1');
    Object.keys(cfg.presets).forEach(name => { const o = E('option', name); o.value = name; o.selected = name === cfg.activePreset; pSel.append(o); });
    pSel.onchange = () => { cfg.activePreset = pSel.value; saveCfg(); render(); };
    body.append(ROW(E('span', 'Preset:', LB), pSel));
    if (otroTipo(pag)) body.append(NOTA('⚠️ ' + textoOtroTipo(pag), '#92400e', '#fffbeb'));

    if (!env.orden) {                                                 // sin grabar: el tipo decide qué parámetros se enseñan
      const bSel = E('select', '', SELCSS + ';font-weight:bold');
      for (const k in ENV_BASES) { const o = E('option', ENV_BASES[k]); o.value = k; o.selected = env.base === k; bSel.append(o); }
      bSel.onchange = () => {
        const oldDef = envBaseDefaults(env.base), nb = bSel.value, def = envBaseDefaults(nb);
        env.base = nb;
        env.baseMano = true;
        for (const k in def) if (!env.p[k] || env.p[k] === oldDef[k]) env.p[k] = def[k];
        if (/^bib/.test(nb) && !(env.tanda === 1 && env.salto > 1)) ponSecuencia(env, 1, 30);
        saveCfg(); render();
      };
      body.append(ROW(E('span', 'Tipo:', LB), bSel));
    }

    const dI = INP('date', cfg.date); dI.onchange = () => { cfg.date = dI.value || TODAY(); sv(); };
    // las horas son de cada parte: si no las ha puesto en este, salen vacías
    const t1I = INP('time', deEste(env, 't1') ? env.t1 : ''), t2I = INP('time', deEste(env, 't2') ? env.t2 : '');
    let selSec = null, vista = null;
    const repinta = () => { if (selSec) selSec.repinta(); if (vista) vista.textContent = vistaTirada(env); botones(); };
    t1I.oninput = t1I.onchange = () => { ponDeEste(env, 't1', t1I.value.trim()); repinta(); };
    t2I.oninput = t2I.onchange = () => { ponDeEste(env, 't2', t2I.value.trim()); repinta(); };
    if (env.sinNum) {
      dI.addEventListener('change', () => repinta());
      vista = E('div', vistaTirada(env), 'font-size:12.5px;font-weight:700;color:#0f766e;margin:2px 0 6px 2px');
      body.append(NOTA('⏱️ PET: un control cada hora, contando desde el primero.', '#115e59', '#ccfbf1'),
        ROW(E('span', 'Fecha:', LB), dI),
        ROW(E('span', 'Primer control:', LB), t1I, E('span', 'Fin:', 'font-size:12px;font-weight:600'), t2I),
        E('div', 'Fin vacío = hasta la hora de ahora.', 'font-size:11px;color:#475569;margin:0 0 2px 2px'), vista);
    } else {
      body.append(ROW(E('span', 'Fecha/Horas:', LB), dI, t1I, t2I),
        E('div', 'Horas de inicio y fin de este parte. Fin vacío = hasta la hora de ahora.', 'font-size:11px;color:#475569;margin:0 0 2px 2px'));
      const e1I = INP('number', env.e1, 'Desde'), e2I = INP('number', env.e2, 'Total');
      e1I.oninput = e1I.onchange = () => { env.e1 = e1I.value.trim(); env.e1De = parteId(); sv(); repinta(); };
      e2I.oninput = e2I.onchange = () => { env.e2 = e2I.value.trim(); env.e2De = parteId(); sv(); repinta(); };
      selSec = selectorSecuencia(env, () => botones());
      body.append(ROW(E('span', 'Desde / Total:', LB), e1I, e2I), selSec);
    }

    const autoNowChk = E('input');
    autoNowChk.type = 'checkbox';
    autoNowChk.checked = cfg.envAutoNow !== false;
    autoNowChk.onchange = () => { cfg.envAutoNow = autoNowChk.checked; sv(); };
    const autoNowLbl = E('label', '', 'display:flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:#0f766e;cursor:pointer');
    autoNowLbl.append(autoNowChk, E('span', 'Hora fin = actual si es más tarde'));
    const pI = INP('number', String(cfg.envPause ?? 4), '4', 'max-width:60px');
    pI.oninput = pI.onchange = () => { cfg.envPause = M.max(1, +pI.value || 4); saveCfg(); };
    if (!env.sinNum) {
      const jSel = E('select', '', SELCSS + ';max-width:96px;font-weight:bold');
      [5, 10, 15, 20, 30, 45, 60].forEach(mins => {
        const o = E('option', `+${mins} min`);
        o.value = String(mins);
        o.selected = Number(cfg.envJumpMin || 15) === mins;
        jSel.append(o);
      });
      jSel.onchange = () => { cfg.envJumpMin = Number(jSel.value) || 15; sv(); };
      body.append(ROW(E('span', 'Salto semiauto:', LB), jSel, autoNowLbl));
    }
    body.append(ROW(E('span', env.sinNum ? 'Pausa (s):' : 'Pausa envases (s):', LB), pI));

    // --- Parámetros: valor ± margen, con los nombres y el orden de Solved si el preset está grabado ---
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
    const pBox = E('div', '', '');
    for (const id of idsEnv(env)) {
      const pr = ENV_PARAMS.find(p => p.id === id), campo = (env.campos || {})[id] || {};
      const nom = id === 'peso' ? 'Peso hoy (kg)' : nombreId(env, id), val = valorId(env, id);
      const css = `font-size:12px;width:150px${id === 'peso' ? ';font-weight:700;color:#0369a1' : ''}`;
      if (campo.k === 'chip' || (pr && pr.chip)) {
        const el = E('select', '', SELCSS);
        const ops = [...new Set([...(pr && pr.chip ? pr.chip : []), ...(campo.o || []), ...(val ? [val] : [])])];
        for (const [v, t] of [['', '— no tocar —'], ...ops.map(x => [x, x === 'ALT' ? 'Alternar A / B' : x])]) { const o = E('option', t); o.value = v; o.selected = val === v; el.append(o); }
        el.onchange = () => { ponValorId(env, id, el.value); sv(); };
        pBox.append(ROW(E('span', nom + ':', css), el));
      } else if (campo.k === 'txt' || (val && !/^[\d.,\s±+\/-]+$/.test(val))) {
        const el = INP('text', val);
        el.oninput = () => { ponValorId(env, id, el.value.trim()); sv(); };
        pBox.append(ROW(E('span', nom + ':', css), el));
      } else pBox.append(pmRow(nom + ':', () => valorId(env, id), v => ponValorId(env, id, v), (!env.sinNum && pr && pr.ph) || (id === 'peso' ? '250.1' : ''), css));
    }
    if (cfg.abiertos.env_params === undefined) cfg.abiertos.env_params = true;
    body.append(FOLD('⚙️ Parámetros de envasado (valor ± margen)', 'env_params', pBox));

    // Corregir un dato ya rellenado en todos los controles de envasado
    const corrBox = E('div');
    corrBox.append(E('div', 'Cambia UN dato en todos los controles de envasado que ya estén rellenados. No toca nada más.',
      'font-size:11px;color:#475569;margin-bottom:6px'));
    const corrSel = E('select', '', 'width:100%;padding:7px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:5px');
    const opciones = [...(env.sinNum ? [] : ['peso']), ...idsEnv(env).filter(id => id !== 'peso')].filter(id => {
      const pr = ENV_PARAMS.find(p => p.id === id);
      return !(pr && pr.chip) && ((env.campos || {})[id] || {}).k !== 'chip';
    }).map(id => ({ id, nombre: id === 'peso' ? 'Peso del envase' : nombreId(env, id) }));
    for (const o of opciones) { const op = E('option', o.nombre); op.value = o.id; corrSel.append(op); }
    const corrVal = INP('text', '', 'Valor nuevo: 200 · 200±0.2 · 199.8-200.2');
    corrVal.style.cssText += ';margin-bottom:5px';
    corrBox.append(corrSel, corrVal);
    corrBox.append(BTN('🔧 Corregir ese dato en todos los envasados', '#b45309', async () => {
      const el = opciones.find(o => o.id === corrSel.value);
      const txt = String(corrVal.value || '').trim();
      if (!txt) { alert('Escribe primero el valor nuevo.'); return; }
      if (!limites(txt)) { alert('Escribe un número, un margen (200±0.2) o un recorrido (199.8-200.2).'); return; }
      const que = { nombre: el.nombre, test: c => c.kind !== 'file' && !esHoraCard(c) && !esNumEnvase(c) && !/OPERARIO/.test(c.cLbl) && idDe(c) === el.id };
      const ej = resolveRange(txt, true, null);
      if (!confirm(`Voy a cambiar "${que.nombre}" en TODOS los controles de envasado de este parte.\n\n` +
        `Valor nuevo: ${txt}` + (String(ej) !== txt ? ` (por ejemplo ${ej})` : '') + `\n\n` +
        `No se toca ningún otro dato.\n\nAceptar = corregir\nCancelar = dejarlo como está`)) return;
      const r = await conBarra('Corrigiendo…', '#b45309', st => corrigeDatoEnEnvasados(que, txt, st));
      if (r && r.aviso) { await render(); alert('⚠️ ' + r.aviso); return; }
      if (r) {
        setLastRun('corregir-dato', r.fallos, { que: que.nombre, valor: txt, cambiados: r.cambiados, iguales: r.iguales, total: r.total });
        await pantalla(`🔧 ${que.nombre}: ${r.cambiados} de ${r.total} corregidos`, [
          r.iguales ? E('div', `${r.iguales} ya estaban bien.`, 'font-size:12.5px;color:#334155') : null,
          LISTA('No he podido', r.fallos, '#b91c1c', '#fef2f2')
        ], [{ txt: 'Cerrar', bg: '#0284c7', v: 1 }]);
      }
      await render();
    }, 'width:100%;padding:9px;font-size:12px'));
    body.append(FOLD('🔧 Corregir un dato ya puesto', 'env_corregir', corrBox));

    if (dentro) body.append(ROW(BTN(env.sinNum ? '🔴 Grabar este control al preset' : '🔴 Grabar este envase al preset', '#dc2626', uiGrabarSeccion, 'flex:1')));

    const m = marcaEnv();
    if (m) {
      const sessBox = E('div', '', 'display:flex;align-items:center;gap:6px;background:#e0f2fe;padding:5px 7px;border-radius:6px;margin:4px 0');
      sessBox.append(E('span', `⏯ En este parte, último: ${m.ev ? '#' + m.ev + ' ' : ''}(${m.hhmm})`, 'flex:1;font-size:11.5px;font-weight:600;color:#0369a1'),
        BTN('↺ Reiniciar', '#64748b', () => { if (confirm('¿Olvidar por dónde iba la tirada de este parte?')) { cfg.envLast = null; sv(); render(); } }, 'padding:4px 7px;font-size:11px'));
      body.append(sessBox);
    }
    const filaBot = ROW();
    filaBot.style.cssText += ';position:sticky;bottom:0;background:#fff;padding:4px 0;margin:0';
    const sigB = BTN(' ', '#0284c7', () => uiEnvasado(true), 'flex:1;padding:11px 6px');
    filaBot.append(sigB, BTN('▶ Todo automático', '#16a34a', () => uiEnvasado(false), 'flex:1;padding:11px 6px'));
    // solo cambia el texto: si se cambiara el botón justo al pulsarlo tras escribir un número, se perdería el toque
    const botones = () => { sigB.textContent = (!env.sinNum && +env.tanda > 1 ? '▶▶ Siguientes dos' : '▶ Siguiente') + proximos(env); };
    botones();
    body.append(filaBot);
  };

  // =========================================================================
  // PESTAÑA 3: BANCO DE FOTOS
  // =========================================================================
  const pintaFotos = async () => {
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
      fotoBox.append(E('div', 'Ninguna todavía. Se guardan solas al grabar un parte que las tenga.',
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
      fotoBox.append(E('div', 'Cada grabación reemplaza la foto anterior de esa sección. Los filtros siguen con su banco de abajo.',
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
          delOne.onclick = async () => {
            await removePhotoFromPool(sid, item.uid);
            cfg.fotosBorradas = [...(cfg.fotosBorradas || []), item.uid].slice(-500);   // para que GitHub no la devuelva
            saveCfg();
            render();
          };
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
  };

  // =========================================================================
  // PESTAÑA 4: CIERRE Y CONTROL FINAL
  // =========================================================================
  const pintaCierre = async () => {
    const c = cfg.cierre, hoy = cierreHoy();
    const LB = 'font-size:12px;font-weight:700;width:96px;color:#0f172a';
    const pData = getActivePresetData();
    // lo grabado sale en gris: si la casilla se queda vacía, es lo que se pone
    const grab = (re, re2 = /./) => { const k = Object.keys(pData).find(x => /^CONTROL FINAL/.test(x) && re.test(x) && re2.test(x)); return k ? String(pData[k]) : ''; };
    const anota = (k, v) => {
      if (c.de !== parteId()) { for (const x of ['t1', 't2', 't3', 'cantTotal', 'horaFin', 'merma1', 'merma2', 'merma3']) c[x] = ''; c.de = parteId(); }
      c[k] = v;
      saveCfg();
    };
    const casilla = (tipo, k, ph) => {
      const i = INP(tipo, hoy[k] || '', ph);
      i.oninput = i.onchange = () => anota(k, i.value.trim());
      return i;
    };
    const t1I = casilla('number', 't1', grab(/TURNO 1/) || 'T1'), t2I = casilla('number', 't2', grab(/TURNO 2/) || 'T2'), t3I = casilla('number', 't3', grab(/TURNO 3/) || 'T3');
    const totI = casilla('number', 'cantTotal', calcTotalFabricado() || grab(/CANTIDAD/) || 'Total');
    const suma = () => { const n = (+t1I.value || 0) + (+t2I.value || 0) + (+t3I.value || 0); if (n > 0) { totI.value = String(n); anota('cantTotal', String(n)); } };
    for (const i of [t1I, t2I, t3I]) i.addEventListener('input', suma);
    const hFinI = INP('time', horaFinHoy() || (/^\d\d:\d\d$/.test(grab(/HORA/)) ? grab(/HORA/) : ''));
    hFinI.oninput = hFinI.onchange = () => anota('horaFin', hFinI.value.trim());
    const m1I = casilla('number', 'merma1', grab(/MERMA/, /PRIMARIO/) || '0'), m2I = casilla('number', 'merma2', grab(/MERMA/, /SECUNDARIO/) || '0'), m3I = casilla('number', 'merma3', grab(/MERMA/, /TERCIARIO/) || '0');
    const respI = INP('text', c.responsable || '', 'Opcional (vacío = no tocar)');
    respI.oninput = respI.onchange = () => { c.responsable = respI.value.trim(); saveCfg(); };
    const nomI = INP('text', c.nombreTurno || '', 'Ej: AKRAM', 'text-transform:uppercase;font-weight:bold');
    nomI.oninput = nomI.onchange = () => { c.nombreTurno = nomI.value.trim().toUpperCase(); saveCfg(); };

    const boxEnd = E('div', '', 'border:1.5px solid #0284c7;border-radius:8px;padding:7px;margin-bottom:6px;background:#f0f9ff');
    boxEnd.append(
      E('div', 'Control Final', 'font-weight:800;font-size:12px;color:#0369a1;margin-bottom:4px'),
      ROW(E('span', 'Nombre turno:', LB), nomI),
      ROW(E('span', 'Cant. turno 1/2/3:', LB), t1I, t2I, t3I),
      ROW(E('span', 'Total / Hora fin:', LB), totI, hFinI),
      ROW(E('span', 'Mermas P/S/T:', LB), m1I, m2I, m3I),
      ROW(E('span', 'Resp. turno:', LB), respI),
      E('div', 'Lo que dejes vacío se copia del parte grabado (es lo que sale en gris). El turno que escribas sale como "NOMBRE cantidad" y los otros dos a 0.', 'font-size:11px;color:#475569;margin:3px 0 0 0')
    );
    body.append(boxEnd);

    const runEndUI = async (mode, nombre) => {
      const r = await conBarra(`Rellenando ${nombre}…`, '#15803d', st => runCierreSections(mode, st));
      if (r) {
        setLastRun('cierre-' + mode, r.fallos, { secciones: r.secs, puestos: r.puestos, tuyo: r.tuyo, parado: r.parado });
        if ((mode === 'final' || mode === 'all') && !r.parado) registrarParte({ incidencias: r.fallos.length });
        await muestraResultado(nombre, r);
      }
      await render();
    };

    body.append(
      ROW(BTN('🏁 Rellenar TODO el cierre como el grabado', '#16a34a', () => runEndUI('all', 'Cierre'), 'flex:1;padding:11px')),
      ROW(BTN('🏁 Solo Control Final', '#15803d', () => runEndUI('final', 'Control Final'), 'flex:1;font-size:12px'),
        BTN('🧹 Solo Limpiezas', '#0f766e', () => runEndUI('limp', 'Limpiezas'), 'flex:1;font-size:12px')),
      ROW(BTN('🚫 Sin incidencias (pone un punto)', '#0369a1', () => runEndUI('na', 'Sin incidencias'), 'flex:1;font-size:12px'))
    );

    if (anyCards() && /LIMPIEZA/i.test(getSectionHeader())) {
      body.append(ROW(BTN('🔴 Guardar esta limpieza para todos los presets', '#dc2626', async () => {
        const n = await conBarra('Leyendo la limpieza…', '#b91c1c', () => recordLimpiezaSection());
        await render();
        if (n != null) alert(`✅ Guardados ${n} datos de limpieza. Se usan en los presets que no tengan la suya.`);
      }, 'flex:1')));
    }
    const conCierre = secsDe(pData).filter(s => TIPOS_CIERRE.includes(tipoSec(s)));
    body.append(E('div', conCierre.length ? `✅ "${cfg.activePreset}" tiene grabado: ${conCierre.map(s => s.toLowerCase()).join(', ')}.`
      : `⚠️ "${cfg.activePreset}" no tiene grabado el cierre. Vuelve a grabar un parte terminado con "Grabar TODO".`,
    `font-size:11px;color:${conCierre.length ? '#166534' : '#92400e'};margin-top:4px`));
  };

  // =========================================================================
  // PESTAÑA 5: GITHUB, COPIAS Y PIN
  // =========================================================================
  const pintaGit = async () => {
    const LB = 'font-size:12px;font-weight:700;width:84px;color:#0f172a';
    const statusGh = E('div', '', 'font-size:12px;font-weight:600;color:#0369a1;margin:5px 0;white-space:pre-line');
    const di = (msg, color = '#0369a1') => { statusGh.style.color = color; statusGh.textContent = msg; };
    const boton = (txt, bg, fn, extra = 'flex:1') => {
      const b = BTN(txt, bg, async () => {
        if (b.disabled) return;
        b.disabled = true;
        try { await fn(); } catch (e) { di('❌ ' + e.message, '#dc2626'); addLog('err', 'GitHub: ' + e.message); }
        b.disabled = false;
      }, extra);
      return b;
    };

    const marca = E('div', '', `border:2px solid ${gestorConPin() ? '#86efac' : '#f59e0b'};border-radius:8px;padding:8px;margin-bottom:7px;background:${gestorConPin() ? '#f0fdf4' : '#fffbeb'}`);
    const copiado = E('div', '', 'font-size:12px;font-weight:700;color:#15803d;margin-top:4px');
    marca.append(
      E('div', gestorConPin() ? '🔒 La pantalla principal ya pide el PIN' : '🔒 Poner el PIN en la pantalla principal', 'font-weight:800;font-size:13px;margin-bottom:4px'),
      ...(gestorConPin() ? [] : [E('div', 'Solo se hace una vez. Esa pantalla vive en el marcador de Chrome y hay que cambiarlo a mano:\n1. Toca el botón de abajo para copiar el marcador nuevo.\n2. En Chrome: ⋮ (arriba a la derecha) → Marcadores.\n3. En tu marcador de Solved: ⋮ → Editar.\n4. En «URL» borra todo, mantén pulsado y Pegar.\n5. Flecha ← para guardar.', 'font-size:12.5px;white-space:pre-line;margin-bottom:6px')]),
      BTN('📋 Copiar el marcador nuevo', gestorConPin() ? '#64748b' : '#b45309', async () => {
        const ok = await alPortapapeles(MARCADOR);
        copiado.textContent = ok ? '✅ Copiado. Ahora los pasos 2 a 5.' : '';
        if (!ok) prompt('Copia este texto entero:', MARCADOR);
        bajaGestor();
      }, 'width:100%;padding:11px'), copiado);
    body.append(marca);

    body.append(
      ROW(boton('⬇️ Actualizar el programa', '#16a34a', async () => {
        di('Mirando si hay versión nueva…');
        const r = await bajaPrograma();
        if (!r.nuevo) { di(`✅ Ya tienes la última versión (v${VERSION}).`, '#15803d'); return; }
        di(`✅ Descargada la v${r.version}. Tus presets no se han tocado.`, '#15803d');
        if (confirm(`Descargada la v${r.version}. Tus presets y fotos no se han tocado.\n\n¿Abro ya la versión nueva?`)) reiniciaCon(r.txt);
      }, 'flex:1;padding:11px')),
      ROW(boton('☁️ Subir TODO A GitHub (Presets + Fotos)', '#0284c7', async () => {
        const r = await syncPushToGitHub(di);
        di(`✅ Subidos los presets y ${r.uploadedPhotos} foto(s) nueva(s).`, '#15803d');
      })),
      ROW(boton('🔄 Traer presets y fotos de GitHub', '#0f766e', async () => {
        const r = await syncPullFromGitHub(di);
        const txt = !r.habia ? 'En GitHub no hay presets.' : [
          r.nuevos.length ? `Presets nuevos: ${r.nuevos.join(', ')}` : '',
          r.cambiados.length ? `Más recientes que los tuyos: ${r.cambiados.join(', ')}` : '',
          !r.nuevos.length && !r.cambiados.length ? 'Los de esta tablet ya eran los más recientes.' : '',
          r.fotos ? `Fotos nuevas: ${r.fotos}` : ''].filter(Boolean).join('\n');
        const alerta = `✅ Hecho. Solo suma: no borra nada de esta tablet.\n${txt}`;
        await render();
        alert(alerta);
      })),
      statusGh);

    const repoI = INP('text', ghCfg.repo || '', 'akramjabbari95-afk/solved');
    repoI.onchange = () => { ghCfg.repo = repoI.value.trim(); saveGh(); };
    const brI = INP('text', ghCfg.branch || 'main', 'main', 'max-width:95px');
    brI.onchange = () => { ghCfg.branch = brI.value.trim() || 'main'; saveGh(); };
    const tokI = INP('password', ghCfg.token || '', 'Solo hace falta para subir');
    tokI.autocomplete = 'off';
    tokI.onchange = () => { ghCfg.token = tokI.value.trim(); saveGh(); };
    const eyeB = BTN('👁️', '#64748b', () => { tokI.type = tokI.type === 'password' ? 'text' : 'password'; }, 'padding:5px 8px;font-size:12px');
    const con = E('div');
    con.append(
      ROW(E('span', 'Repo:', LB), repoI),
      ROW(E('span', 'Rama:', LB), brI),
      ROW(E('span', 'Token PAT:', LB), tokI, eyeB),
      E('div', 'El token se guarda cifrado con tu PIN.', 'font-size:11px;color:#475569'),
      ROW(boton('🔌 Probar conexión', '#475569', async () => {
        di('Probando conexión con GitHub…');
        const info = await ghTest();
        di(`✅ Conectado a ${info.full_name} (${info.private ? 'privado' : 'público'})${ghCfg.token ? '' : ', sin token: se puede bajar pero no subir'}`, '#15803d');
      }, 'flex:1;font-size:12px')));
    body.append(FOLD('🔌 Conexión', 'gh_con', con));

    const cop = E('div');
    const copias = (await leeCopias()).slice().reverse();
    cop.append(E('div', copias.length ? 'Antes de grabar encima, importar, traer o borrar se guarda cómo estaba todo. Se quedan las 12 últimas.' : 'Todavía no hay ninguna.', 'font-size:11px;color:#475569;margin-bottom:4px'));
    for (const k of copias) {
      let n = 0;
      try { n = Object.keys(J.parse(k.txt).presets).length; } catch (e) {}
      const f = new Date(k.ts), cuando = `${f.toLocaleDateString('es-ES')} ${Z(f.getHours())}:${Z(f.getMinutes())}`;
      cop.append(ROW(E('div', `${cuando} · ${k.motivo} (${n} presets)`, 'flex:1;min-width:0;font-size:11.5px'),
        boton('Recuperar', '#b45309', async () => {
          if (!confirm(`¿Volver a dejar todos los presets como estaban el ${cuando}?\n\nLo de ahora también se guarda en una copia.`)) return;
          await haceCopia('Antes de recuperar una copia');
          cfg = normalizeCfg(J.parse(k.txt));
          migraCfg(cfg);
          cfg.tab = 'gh';
          saveCfg();
          await render();
          alert('✅ Recuperado.');
        }, 'padding:5px 9px;font-size:11.5px')));
    }
    body.append(FOLD(`♻️ Copias de seguridad (${copias.length})`, 'gh_copias', cop));

    const mas = E('div');
    const scInp = E('input', '', 'display:none');
    scInp.type = 'file';
    scInp.accept = '.js,.txt';
    scInp.onchange = async () => {
      const fl = scInp.files && scInp.files[0];
      if (!fl) return;
      di('Subiendo nueva versión a GitHub…');
      try {
        const res = await syncPushScriptToGitHub(fl, di);
        di(`✅ script.js actualizado en GitHub (${res.sizeKB} KB).`, '#15803d');
        if (confirm(`script.js actualizado en GitHub (${res.sizeKB} KB).\n\n¿Abro ya esa versión?`)) reiniciaCon(res.txt);
      } catch (e) { di('❌ ' + e.message, '#dc2626'); }
      scInp.value = '';
    };
    mas.append(
      ROW(BTN('🔒 Cambiar el PIN', '#475569', async () => {
        const a = casillaPin('PIN de ahora'), b = casillaPin('PIN nuevo'), c = casillaPin('Repítelo');
        for (;;) {
          a.value = b.value = c.value = '';
          const v = await pantalla('Cambiar el PIN', [a, E('div', '', 'height:8px'), b, E('div', '', 'height:8px'), c], [{ txt: 'Cancelar', bg: '#64748b', v: 0 }, { txt: 'Cambiar', bg: '#16a34a', v: 1 }]);
          if (!v) break;
          if (!/^\d{6}$/.test(b.value) || b.value !== c.value) { alert('El PIN nuevo tiene que tener 6 números y estar igual las dos veces.'); continue; }
          const nuevo = b.value, mal = await pruebaPin(a.value);
          if (mal) { alert(mal); continue; }
          await creaPin(nuevo);
          alert('✅ PIN cambiado.');
          break;
        }
        await render();
      }, 'flex:1;font-size:12px')),
      ROW(scInp, BTN('📤 Subir archivo como script.js a GitHub', '#7c3aed', () => scInp.click(), 'flex:1;font-size:12px')));
    body.append(FOLD('⚙️ Más', 'gh_mas', mas));
  };

  // =========================================================================
  // PESTAÑA 6: DIAGNÓSTICO Y LOG
  // =========================================================================
  const pintaLog = async () => {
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
  };

  // =========================================================================
  // ARRANQUE
  // =========================================================================
  const render = async () => {
    if (!box.isConnected) return;
    ponAlDia();
    tabsBar.replaceChildren();
    body.replaceChildren();
    logBoxEl = null;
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
    const pinta = { gen: pintaInicio, env: pintaEnvase, pho: pintaFotos, end: pintaCierre, gh: pintaGit, log: pintaLog }[cfg.tab] || pintaInicio;
    await pinta();
  };

  if ((cfg.esquema || 0) < ESQUEMA) {
    await haceCopia('Antes de pasar a la v8');
    const hecho = migraCfg(cfg);
    saveCfg();
    addLog('ok', '🧹 Presets pasados a la v8: ' + hecho);
  }
  D.body.append(box);
  addLog('ok', `Auto Solved v${VERSION} cargado en ${location.pathname}`);
  await render();
})();
