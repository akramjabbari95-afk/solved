// ============================================================================
// GESTOR DE SOLVED HUB: pide el PIN y después enseña la pantalla principal (v8.1)
// Repositorio: akramjabbari95-afk/solved (rama main) — Ruta: gestor.js
// Lo abre el marcador de Chrome. El PIN no está aquí: solo existe, cifrado, en la tablet.
// ============================================================================
(async () => {
  const D = document, L = localStorage, J = JSON, M = Math;
  const UI_ID = 'sv_hub';
  const viejo = D.getElementById(UI_ID);
  if (viejo) { viejo.remove(); return; }
  try { L.sv_gestor_ok = '1'; } catch (e) {}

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
  // PANTALLA PRINCIPAL
  // =========================================================================
  // Con el programa ya abierto o minimizado no se vuelve a pedir: el PIN ya se ha puesto
  const programaAbierto = !!D.getElementById('sv003_pill');
  if (!programaAbierto && !(await puertaPin())) return;

  const leeHub = () => { try { return J.parse(L.sv_hub || '{}') || {}; } catch (e) { return {}; } };
  const guardaHub = (h) => { L.sv_hub = J.stringify(h); };

  const caja = E('div', '', 'position:fixed;inset:8px 8px auto;z-index:99999;max-height:82vh;overflow:auto;background:white;color:black;border:2px solid #0284c7;border-radius:8px;padding:10px;font:13px sans-serif');
  caja.id = UI_ID;
  const cab = E('div', '', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px');
  cab.append(E('b', 'Gestor Scripts Solved (GitHub)'), BTN('✕', '#dc2626', () => { llave = null; caja.remove(); }, 'padding:5px 10px'));
  const lista = E('div', '', 'display:flex;flex-direction:column;gap:6px;margin-bottom:10px');
  const estado = E('div', '', 'font-size:12.5px;font-weight:700;color:#0369a1;margin:4px 0 6px 0;white-space:pre-line');
  const di = (t, color = '#0369a1') => { estado.textContent = t; estado.style.color = color; };

  const lanza = async (codigo) => {
    const c = String(codigo).trim().replace(/^javascript:/i, '');
    // el programa recibe la llave ya abierta para no pedir el PIN dos veces
    if (llave) { window.__sv003_pase = { t: Date.now(), k: llave, tok: ghCfg.token }; setTimeout(() => { try { delete window.__sv003_pase; } catch (e) {} }, 8000); }
    caja.remove();
    try { Function(c)(); } catch (e) {
      try {
        const u = URL.createObjectURL(new Blob([c], { type: 'text/javascript' }));
        await import(u);
        URL.revokeObjectURL(u);
      } catch (e2) { alert('El programa no arranca: ' + e.message + '\n\nAbre el Gestor y dale a «Descargar / Actualizar desde GitHub».'); }
    }
  };

  const pinta = () => {
    const hub = leeHub(), ks = Object.keys(hub);
    lista.replaceChildren();
    if (!ks.length) lista.append(E('div', 'No hay programa todavía. Dale a «Descargar / Actualizar desde GitHub».', 'color:gray'));
    for (const n of ks) {
      const f = E('div', '', 'display:flex;gap:6px'), v = (hub[n].match(/const VERSION = '([\d.]+)'/) || [])[1];
      f.append(BTN(`▶ ${n}${v ? ' · v' + v : ''} (${M.round(hub[n].length / 1024)} KB)`, '#16a34a', () => lanza(hub[n]), 'flex:1;padding:11px 9px;text-align:left'),
        BTN('Borrar', '#dc2626', () => { if (confirm('¿Borrar ' + n + '?')) { const h = leeHub(); delete h[n]; guardaHub(h); pinta(); } }, 'padding:9px'));
      lista.append(f);
    }
  };

  const bajar = BTN('☁️ Descargar / Actualizar desde GitHub', '#0369a1', async () => {
    if (bajar.disabled) return;
    bajar.disabled = true;
    di('Descargando…');
    try {
      const f = await ghGetFile('script.js'), txt = f ? f.text() : '';
      if (!/sv003_panel/.test(txt)) throw new Error('no encontré script.js en el repositorio');
      const hub = leeHub(), k = Object.keys(hub).find(x => /003|solved/i.test(x)) || 'Auto_Solved_003n', igual = hub[k] === txt;
      hub[k] = txt;
      guardaHub(hub);
      try { const g = await ghGetFile('gestor.js'), t = g ? g.text() : ''; if (/puertaPin/.test(t)) L.sv_gestor = t; } catch (e) {}
      pinta();
      const v = (txt.match(/const VERSION = '([\d.]+)'/) || [])[1] || '?';
      di(igual ? `✅ Ya tenías la última versión (v${v}).` : `✅ Actualizado a la v${v}. Tus presets no se han tocado.${D.getElementById('sv003_pill') ? '\nCierra el programa y ábrelo otra vez para usarla.' : ''}`, '#15803d');
    } catch (e) { di('❌ No se pudo descargar: ' + e.message, '#dc2626'); }
    bajar.disabled = false;
  }, 'width:100%;padding:11px;margin-bottom:6px');

  const fich = E('input', '', 'display:none');
  fich.type = 'file'; fich.accept = '.js,.txt';
  fich.onchange = async () => {
    const fl = fich.files[0];
    if (!fl) return;
    const txt = await fl.text(), hub = leeHub();
    const n = prompt('Nombre del script:', Object.keys(hub).find(x => /003|solved/i.test(x)) || fl.name.replace(/\.(js|txt)$/i, ''));
    if (n && n.trim()) { hub[n.trim()] = txt; guardaHub(hub); pinta(); di('✅ Cargado.', '#15803d'); }
    fich.value = '';
  };

  caja.append(cab, lista, estado, bajar, fich, BTN('+ Cargar archivo local (.js / .txt)', '#475569', () => fich.click(), 'width:100%;padding:11px'));
  pinta();
  D.body.append(caja);
})();
