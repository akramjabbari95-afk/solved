from ciclo import *
VER='(v'+re.search(r"const VERSION = '([\d.]+)'",s).group(1)+')'
viejo=open('marcador_viejo.txt',encoding='utf-8').read()[11:]
s8=s; g=open('../gestor.js',encoding='utf-8').read(); v80=open('../versiones/script_v8.0.js',encoding='utf-8').read()
marca=re.search(r'const MARCADOR = "javascript:(.*)";',s8).group(1); gh=GitHubFalso(); gh.f['script.js']=s8.encode(); gh.f['gestor.js']=g.encode(); DB['partes']={'A':P.pet(True)}
def hub(t): return t.pg.locator('#sv_hub').inner_text() if t.pg.locator('#sv_hub').count() else ''
def pulsa(t,m): t.pg.evaluate('(c)=>{ (0,eval)(c) }',m); t.pg.wait_for_timeout(700)      # como al tocar el marcador
def b(t,x): t.pg.locator('#sv_hub button',has_text=re.compile(x)).first.click()
PIN=PIN_PRUEBA
with sync_playwright() as p:
    br=navegador(p); v=json.load(open('presets_v716.json')); v.pop('esquema',None); v['tab']='gen'; n0={k:len(x) for k,x in v['presets'].items()}
    t=Tablet(br,v80,gh=gh); t.ctx.grant_permissions(['clipboard-read','clipboard-write']); t.siembra(cfg=v, gh={'repo':'akramjabbari95-afk/solved','branch':'main','token':'github_pat_BUENO'}, hub={'Auto_Solved_003n':v80}); t.abre('A')
    # donde está él ahora: marcador viejo con la 8.0
    pulsa(t,viejo); ok('con el marcador viejo no hay PIN (lo que ha visto)','Descargar' in hub(t)); b(t,'Descargar'); t.hasta('actualizado desde GitHub',20); b(t,'▶'); t.pg.wait_for_timeout(600); t.pin(PIN); ok('entra en la 8.1',VER in t.panel())
    ok('avisa de que falta el PIN en la pantalla principal','Falta poner el PIN' in t.panel()); t.boton('Falta poner el PIN'); t.pg.wait_for_timeout(300); t.pg.screenshot(path='fx/s_marcador.png'); t.boton('Copiar el marcador'); t.pg.wait_for_timeout(900)
    clip=t.pg.evaluate('navigator.clipboard.readText()'); ok('copia el marcador entero', clip=='javascript:'+marca, clip[:80]); ok('dice que está copiado','✅ Copiado' in t.panel()); t.boton('✕'); t.pg.wait_for_timeout(200)
    # marcador nuevo
    m=clip[11:]; pulsa(t,m); h=hub(t); ok('MARCADOR NUEVO: lo primero es el PIN, sin enseñar nada','Escribe el PIN' in h and 'Descargar' not in h and '▶' not in h and 'Borrar' not in h, h); t.pg.screenshot(path='fx/s_gestor_pin.png')
    t.pg.locator('#sv_hub input').fill(PIN[::-1]); t.pg.wait_for_timeout(1800); ok('PIN malo: no pasa','incorrecto' in hub(t) and 'Descargar' not in hub(t), hub(t)); t.pg.locator('#sv_hub input').fill(PIN); t.pg.locator('#sv_hub button',has_text='Descargar').wait_for(timeout=15000); h=hub(t); ok('PIN bueno: sale la pantalla de siempre', all(x in h for x in ('Gestor Scripts Solved','▶ Auto_Solved_003n','Borrar','Cargar archivo local')), h); t.pg.screenshot(path='fx/s_gestor.png')
    nd=len(t.dlg); b(t,'Descargar'); t.pg.locator('#sv_hub',has_text='última versión').wait_for(timeout=15000); ok('descargar ya no pregunta repo ni token', len(t.dlg)==nd, t.dlg[nd:])
    b(t,'▶'); t.pg.wait_for_timeout(900); ok('▶ entra directo, sin pedirlo dos veces',VER in t.panel() and '1.Inicio' in t.panel(), t.panel()[:200]); ok('el aviso desaparece','Falta poner el PIN' not in t.panel()); ok('presets intactos', {k:len(x) for k,x in t.cfg()['presets'].items()}==n0)
    t.boton('GH'); t.pg.wait_for_timeout(300); t.pg.evaluate("[...document.querySelectorAll('#sv003_panel details')].forEach(d=>d.open=true)"); t.boton('Probar conexi'); ok('con el token dentro','sin token' not in t.esperaTxt('Conectado',15))
    t.boton('Minimizar'); pulsa(t,m); ok('minimizado: no lo pide','Descargar' in hub(t), hub(t)); b(t,'▶'); t.pg.wait_for_timeout(400); ok('y ▶ lo vuelve a abrir','1.Inicio' in t.panel() and t.pg.locator('#sv003_panel').is_visible())
    t.boton('✕'); pulsa(t,m); ok('cerrado con la cruz: lo pide otra vez','Escribe el PIN' in hub(t) and 'Descargar' not in hub(t)); pulsa(t,m); ok('pulsar otra vez lo quita', not hub(t))
    pulsa(t,m); t.pg.locator('#sv_hub input').fill(PIN); t.pg.locator('#sv_hub button',has_text='▶').wait_for(timeout=15000); b(t,'▶'); t.pg.wait_for_timeout(700); t.boton('Minimizar'); t.pg.locator('#sv003_pill span').nth(1).click(); pulsa(t,m); ok('cerrado desde la pastilla: lo pide','Escribe el PIN' in hub(t)); b(t,'✕'); t.pg.wait_for_timeout(200)
    pulsa(t,m); t.pg.locator('#sv_hub input').fill(PIN); t.pg.locator('#sv_hub button',has_text='▶').wait_for(timeout=15000); b(t,'✕'); pulsa(t,m); ok('cerrar la pantalla sin abrir el programa: también lo pide','Escribe el PIN' in hub(t)); print('errores',t.err); t.ctx.close()
    # tablet nueva, sin nada guardado
    t=Tablet(br,s8,gh=gh); t.abre('A'); pulsa(t,marca); t.pg.wait_for_timeout(600); ok('tablet nueva: baja el gestor y pide crear el PIN','Crea un PIN' in hub(t), hub(t)); i=t.pg.locator('#sv_hub input'); i.nth(0).fill(PIN); i.nth(1).fill(PIN); t.pg.locator('#sv_hub button',has_text='Descargar').wait_for(timeout=15000); b(t,'Descargar'); t.pg.locator('#sv_hub button',has_text='▶').wait_for(timeout=15000); b(t,'▶'); t.pg.wait_for_timeout(900); ok('y arranca','1.Inicio' in t.panel()); print('errores',t.err); t.ctx.close()
    # gestor guardado estropeado: se recupera solo
    t=Tablet(br,s8,gh=gh); t.ctx.add_init_script("if(!localStorage.x1){localStorage.x1='1';localStorage.sv_gestor='esto no es codigo ((('}"); t.abre('A'); pulsa(t,marca); a=t.dlg[-1][1] if t.dlg else ''; pulsa(t,marca); t.pg.wait_for_timeout(500); ok('si lo guardado se estropea, a la segunda se arregla','Vuelve a pulsar' in a and 'Crea un PIN' in hub(t), (a,hub(t))); br.close()
