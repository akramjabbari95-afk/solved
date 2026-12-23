"""Solved de mentira + tablet de mentira para probar script.js sin tocar la fábrica."""
import http.server, threading, json, io, os, random, re, time, base64, urllib.parse
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.environ.get('SCRIPT', '../script.js')
PIN_PRUEBA = ''.join(random.sample('0123456789', 6))   # nunca el de verdad
os.makedirs('fx', exist_ok=True)
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
PORT = os.environ.get('PORT', '8099')
HTML = open('solved_falso.html', encoding='utf-8').read().replace('8099', PORT)
DB = {'partes': {}}
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path.startswith('/foto/'):
            n = urllib.parse.unquote(self.path.split('/foto/')[1]); im = Image.new('RGB', (900, 1200), (sum(map(ord, n)) % 200, len(n) * 7 % 200, 120)); ImageDraw.Draw(im).text((40, 40), n)
            b = io.BytesIO(); im.save(b, 'JPEG', quality=80); d = b.getvalue()
            self.send_response(200); self.send_header('Content-Type', 'image/jpeg'); self.send_header('Access-Control-Allow-Origin', '*')
        else:
            d = HTML.replace('window.__db;', '(window.__db=' + json.dumps(DB, ensure_ascii=False).replace('</', '<\\/') + ');', 1).encode()
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(d))); self.end_headers(); self.wfile.write(d)
_srv = None
def servidor():
    global _srv
    if not _srv:
        _srv = http.server.ThreadingHTTPServer(('127.0.0.1', int(PORT)), H); threading.Thread(target=_srv.serve_forever, daemon=True).start()
class GitHubFalso:
    """GitHub de mentira en memoria: contents, blobs y raw."""
    def __init__(s, token='github_pat_BUENO'): s.f = {}; s.token = token; s.log = []
    def ruta(s, route):
        r = route.request; u = urllib.parse.urlparse(r.url); aut = (r.headers.get('authorization') or '').replace('Bearer ', '')
        cab = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}
        def j(c, o): route.fulfill(status=c, headers=cab, content_type='application/json', body=json.dumps(o))
        if r.method == 'OPTIONS': return route.fulfill(status=204, headers=cab)
        if 'raw.githubusercontent' in u.netloc:
            p = '/'.join(u.path.split('/')[4:]); s.log.append(('RAW', p))
            return route.fulfill(status=200, headers=cab, body=s.f[p]) if p in s.f else route.fulfill(status=404, headers=cab, body='')
        if aut and aut != s.token: return j(401, {'message': 'Bad credentials'})
        m = re.match(r'/repos/[^/]+/[^/]+/contents/(.+)', u.path)
        if m:
            p = urllib.parse.unquote(m.group(1))
            if r.method == 'PUT':
                if not aut: return j(401, {})
                b = json.loads(r.post_data); s.f[p] = base64.b64decode(b['content']); s.log.append(('PUT', p)); return j(200, {'content': {'sha': 'x'}})
            s.log.append(('GET', p))
            return j(200, {'sha': 'x', 'content': base64.b64encode(s.f[p]).decode()}) if p in s.f else j(404, {})
        if re.match(r'/repos/[^/]+/[^/]+$', u.path): return j(200, {'full_name': 'akramjabbari95-afk/solved', 'private': False, 'default_branch': 'main', 'permissions': {'push': bool(aut)}})
        return j(404, {})
class Tablet:
    def __init__(s, br, script, gh=None, clock=None):
        s.ctx = br.new_context(viewport={'width': 600, 'height': 900}); s.pg = s.ctx.new_page(); s.script = script; s.dlg = []; s.resp = []; s.err = []; s.gh = gh or GitHubFalso()
        s.ctx.route(re.compile(r'https://(api\.github\.com|raw\.githubusercontent\.com)/'), s.gh.ruta)
        s.pg.on('dialog', s._dlg); s.pg.on('pageerror', lambda e: s.err.append(str(e)))
    def _dlg(s, d):
        r = None
        for i, (pat, v) in enumerate(s.resp):
            if re.search(pat, d.message, re.S): r = v; break
        s.dlg.append((d.type, d.message, r))
        if d.type == 'prompt': d.accept(r if isinstance(r, str) else d.default_value) if r is not False else d.dismiss()
        elif r is False: d.dismiss()
        else: d.accept()
    def siembra(s, cfg=None, gh=None, hub=None):
        ini = {}
        if cfg is not None: ini['sv003_cfg_v4'] = json.dumps(cfg, ensure_ascii=False)
        if gh is not None: ini['sv003_gh_v1'] = json.dumps(gh)
        if hub is not None: ini['sv_hub'] = json.dumps(hub)
        s.ctx.add_init_script('(() => { if (localStorage.getItem("__sembrado")) return; const o = ' + json.dumps(ini) + '; for (const k in o) localStorage.setItem(k, o[k]); localStorage.setItem("__sembrado","1"); })();')
    def pin(s, p=None, crea=True):
        p = p or PIN_PRUEBA
        ins = s.pg.locator('#sv003_panel input'); ins.first.wait_for(timeout=8000)
        ins.nth(0).fill(p)
        if crea: ins.nth(1).fill(p)
        s.pg.locator('#sv003_panel b', has_text='Auto Solved (v').wait_for(timeout=20000)
    def panel(s): return s.pg.locator('#sv003_panel').inner_text()
    def esperaTxt(s, pat, t=400):
        t0 = time.time()
        while time.time() - t0 < t:
            try: x = s.panel()
            except Exception: x = ''
            if re.search(pat, x, re.S): return x
            s.pg.wait_for_timeout(250)
        raise TimeoutError(pat + ' | panel: ' + x[-500:] + ' | dialogos: ' + repr([d[1][:120] for d in s.dlg[-3:]]) + ' | log: ' + repr(s.log()[-6:]))
    def abre(s, pid, sec=None): s.pg.goto(f'http://127.0.0.1:{PORT}/checklist/preview/{pid}' + (f'/section/{sec}' if sec is not None else ''))
    def corre(s): s.pg.evaluate('(c) => { Function(c)(); }', s.script); s.pg.wait_for_timeout(500)
    def boton(s, txt, exacto=False, t=8000): s.pg.locator('#sv003_panel button', has_text=re.compile(txt)).first.click(timeout=t)
    def cfg(s): return json.loads(s.pg.evaluate("localStorage.getItem('sv003_cfg_v4')") or '{}')
    def log(s): s.pg.wait_for_timeout(1400); return [x['msg'] for x in json.loads(s.pg.evaluate("localStorage.getItem('sv003_log_v1')") or '[]')]
    def parte(s, pid): return s.pg.evaluate('(p) => window.__db.partes[p]', pid)
    def reg(s): return s.pg.evaluate('window.__reg')
    def hasta(s, pat, t=400):
        n0 = getattr(s, '_n', 0); t0 = time.time()
        while time.time() - t0 < t:
            for i in range(n0, len(s.dlg)):
                if re.search(pat, s.dlg[i][1], re.S): s._n = i + 1; s.pg.wait_for_timeout(250); return s.dlg[i][1]
            s.pg.wait_for_timeout(200)
        raise TimeoutError(pat + ' | dialogos: ' + repr([d[1][:80] for d in s.dlg[-4:]]) + ' | log: ' + repr(s.log()[-6:]))
    def va(s, pid, sec=None): s.pg.evaluate("(u) => { history.pushState({}, '', u); window.__pinta(); }", f'/checklist/preview/{pid}' + (f'/section/{sec}' if sec is not None else ''))
    def espera(s, js, t=240000): s.pg.wait_for_function(js, timeout=t, polling=250)
def navegador(p): return p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--disable-default-apps','--disable-features=AutofillServerCommunication,OptimizationHints,MediaRouter'])
