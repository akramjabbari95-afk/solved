from ciclo import *
with sync_playwright() as p:
    br=navegador(p); DB['partes']={'A':P.asept(True),'B':P.asept(False)}; t=Tablet(br,s); t.resp=[('qué nombre','ASEPT')]; t.siembra(cfg={'presets':{'x':{}},'envPause':1,'envAutoNow':False,'esquema':8})
    t.ctx.add_init_script(RELOJ%(12,0)); t.abre('A'); t.corre(); t.pin(); t.boton('Grabar TODO'); t.esperaTxt('Grabado: ASEPT',300); t.boton('Revisar envasado'); t.va('B'); t.boton('2.Envase'); t.pg.wait_for_timeout(300)
    n=t.pg.locator('#sv003_panel input[type=number]'); n.nth(1).fill('22'); t.pg.locator('#sv003_panel input[type=time]').nth(0).fill('08:00'); t.pg.locator('#sv003_panel input[type=time]').nth(1).fill('11:00'); t.pg.wait_for_timeout(200)
    t.boton('Todo autom'); t.esperaTxt('Repasa antes',60); t.boton('empezar')
    # se para con el envase 11 a medio rellenar
    t.esperaTxt('Envase 11 ',90); t.pg.wait_for_timeout(1900); t.boton('Parar'); t.esperaTxt('Todo autom',60); t.pg.wait_for_timeout(300)
    b=t.parte('B'); e=[z for z in b['secs'] if z['t']=='CONTROL DE ENVASADO'][-1]; med={c['l'][:26]:c['v'] for c in e['c']}; print('a medias:',med, re.findall(r'▶+ [^\n]+|último:[^\n]+',t.panel()))
    ok('de verdad está a medias', bool(med['NÚMERO DE ENVASE']) and not all(med.values()), med)
    t.boton('Todo autom'); t0=time.time()
    while time.time()-t0<200 and sum('Guardado envase' in x for x in t.log())<6: t.pg.wait_for_timeout(400)
    t.pg.wait_for_timeout(2500); env=[{c['l']:c['v'] for c in z['c']} for z in t.parte('B')['secs'] if z['t']=='CONTROL DE ENVASADO']; print([e['NÚMERO DE ENVASE'] for e in env],[e['HORA'][-5:] for e in env])
    ok('termina el que estaba a medias y sigue', [e['NÚMERO DE ENVASE'] for e in env]==['1','2','11','12','21','22']); ok('ninguno se queda con huecos', all(all(e.values()) for e in env), [ [k for k,v in e.items() if not v] for e in env])
    # controles hechos a mano sin que el programa lo sepa: sigue por donde van
    t.pg.evaluate("(()=>{const c=JSON.parse(localStorage.sv003_cfg_v4);c.envLast=null;localStorage.sv003_cfg_v4=JSON.stringify(c)})()"); t.boton('✕'); t.va('B'); t.corre(); t.pin(crea=False); t.boton('2.Envase'); t.pg.wait_for_timeout(300); t.pg.locator('#sv003_panel input[type=number]').nth(1).fill('32'); t.boton('Siguientes dos'); t0=time.time()
    while time.time()-t0<100 and sum('Guardado envase' in x for x in t.log())<8: t.pg.wait_for_timeout(400)
    t.pg.wait_for_timeout(2500); env=[{c['l']:c['v'] for c in z['c']} for z in t.parte('B')['secs'] if z['t']=='CONTROL DE ENVASADO']; ok('sin marca, lee el último y sigue (31 y 32)', [e['NÚMERO DE ENVASE'] for e in env][-2:]==['31','32'], [e['NÚMERO DE ENVASE'] for e in env]); print([e['HORA'][-5:] for e in env]); print('errores',t.err,[d[1][:100] for d in t.dlg][1:]); br.close()
