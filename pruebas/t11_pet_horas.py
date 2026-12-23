"""PET: un control de envasado cada 60 minutos desde el primero, solo en los PET y ya puesto en el preset."""
from ciclo import *
PET = 'PET aloe vera 0,5 l'
def suya(**k):                                    # la configuración real de la tablet, pasada por la migración
    v = json.load(open('presets_v716.json')); v.pop('esquema', None); v.update(activePreset=PET, envPause=1, tab='env', **k); return v
def parte(horas=(), vacio=False):                 # un parte de PET con los controles hechos a mano que se digan
    b = P.pet(False); i = [s['t'] for s in b['secs']].index('CONTROL DE ENVASADO')
    if horas: b['secs'][i:i + 1] = [s for s in P.pet(True, horas=horas)['secs'] if s['t'] == 'CONTROL DE ENVASADO'] + ([b['secs'][i]] if vacio else [])
    return b
def envs(t, pid='B'): return [{c['l']: c['v'] for c in s['c']} for s in t.parte(pid)['secs'] if s['t'] == 'CONTROL DE ENVASADO']
def horas(t, pid='B'): return [e['HORA'].split(' ')[-1] for e in envs(t, pid)]
def reloj(t, h, m): t.pg.evaluate('([h,m]) => window.__reloj(h,m)', [h, m]); t.boton('1.Inicio'); t.pg.wait_for_timeout(150); t.boton('2.Envase'); t.pg.wait_for_timeout(300)
def listo(t, n, pid='B', lim=150):                # espera a que haya n controles rellenos y el panel libre
    t0 = time.time()
    while time.time() - t0 < lim:
        if 'Todo automático' in t.panel() and sum(1 for e in envs(t, pid) if e['TEMPERATURA DEP. ORIGEN'] and e['OPERARIO']) >= n: t.pg.wait_for_timeout(300); return
        t.pg.wait_for_timeout(250)
    raise TimeoutError(f'no llega a {n} controles: {horas(t, pid)} | {t.panel()[-400:]} | {t.log()[-5:]}')
def nueva(p, cfg, h, m, partes, pid='B', extra=''):
    DB['partes'] = partes; br = navegador(p); t = Tablet(br, s); t.ctx.add_init_script(RELOJ % (h, m) + extra); t.siembra(cfg=cfg); t.abre(pid); t.corre(); t.pin(); t.pg.wait_for_timeout(400); return br, t
def visible(t): return t.pg.evaluate("[...document.querySelectorAll('#sv003_panel *')].filter(e => !e.children.length && e.offsetWidth && e.tagName !== 'OPTION').map(e => e.textContent).join(' | ')")
def empieza(t, b):                                # pulsa y acepta el repaso, que sale una vez por parte
    t.boton(b); x = t.esperaTxt('Repasa antes', 60); t.boton('Sí, '); return x
def tiempo(t, n): return t.pg.locator('#sv003_panel input[type=time]').nth(n)
FORM = [c['l'] for c in P.pet(True)['secs'][8]['c']]

def caso1(p):
    print('\n######## 1. El primero hecho a mano a las 08:10; son las 09:15')
    br, t = nueva(p, suya(), 9, 15, {'B': parte(['08:10'])}); x = visible(t); t.pg.screenshot(path='fx/pet_tab.png')
    ok('la pestaña dice que es PET y cada hora', 'un control cada hora' in x, x[:300]); ok('nada de bidones: ni peso ni cabezal ni envases', not re.search(r'Peso|Cabezal|Desde / Total|Salto semiauto|1, 11|TT-06|Pulsos', x), x)
    ok('las horas de otro día no salen', tiempo(t, 0).input_value() == '' and tiempo(t, 1).input_value() == '', (tiempo(t, 0).input_value(), tiempo(t, 1).input_value()))
    ok('pide lo mismo que Solved y una sola vez cada cosa', [w for w in ('DEP. ORIGEN', 'Caudal Paster PET', 'pasteurización', 'SALIDA PASTER', 'LLENADORA LIQUIDOS', 'LLENADORA SOLIDOS', 'VELOCIDAD LLENADORA', 'REGULACION', 'LAVADORA', 'INVERSOR') if x.count(w) != 1] == [], [(w, x.count(w)) for w in ('DEP. ORIGEN', 'LLENADORA LIQUIDOS', 'LAVADORA', 'INVERSOR')])
    t.boton('Siguiente'); x = t.esperaTxt('Repasa antes', 60); t.pg.screenshot(path='fx/pet_repaso.png'); print('  ', ' | '.join(x.split('\n')[4:20])); ok('repaso: el de las 09:10, después del de las 08:10', '09:10 (1 control)' in x and 'es el de las 08:10' in x)
    ok('los valores son los buenos (PCC1: 83, no el antiguo 84.6)', '83' in x and '84.6' not in x)
    t.boton('rellenar'); listo(t, 2); ok('segundo control a las 09:10, una hora justa', horas(t) == ['08:10', '09:10'], horas(t)); e = envs(t)[1]
    ok('con la fecha de hoy y todas sus casillas', e['HORA'].startswith(HOY) and all(e.values()), e); print('  ', e); ok('la primera hora se ha cogido del parte', tiempo(t, 0).input_value() == '08:10'); ok('el botón dice el siguiente', '▶ Siguiente: 10:10' in t.panel(), t.panel()[-160:])
    t.boton('Siguiente'); x = t.esperaTxt('Todavía no toca', 60); t.pg.screenshot(path='fx/pet_espera.png'); print('  ', ' | '.join(x.split('\n')[4:12])); ok('no adelanta el de las 10:10', 'a las 10:10 y son las 09:15' in x); t.boton('Esperar'); t.pg.wait_for_timeout(500); ok('y no ha creado nada', horas(t) == ['08:10', '09:10'])
    reloj(t, 12, 31); ok('a las 12:31 tocan tres', 'Tocan: 10:10, 11:10, 12:10 (3 controles)' in t.panel(), t.panel()[:900]); t.boton('Todo autom'); listo(t, 5)
    ok('todo automático: hasta ahora y ni uno más', horas(t) == ['08:10', '09:10', '10:10', '11:10', '12:10'], horas(t)); ok('ninguna casilla vacía', all(all(e.values()) for e in envs(t)[1:]))
    ok('guardado en el preset como PET', t.cfg()['presetEnv'][PET]['base'] == 'pet' and t.cfg()['presetEnv'][PET]['cada'] == 60)
    t.boton('4.Cierre'); t.pg.wait_for_timeout(300); ok('hora fin del cierre: la de hoy, no las 18:16', tiempo(t, 0).input_value() == '12:31', tiempo(t, 0).input_value()); ok('sin errores', not t.err, t.err); br.close()

def caso2(p):
    print('\n######## 2. Parte vacío: pregunta la primera hora; con hora de fin')
    br, t = nueva(p, suya(), 10, 2, {'B': parte()}); t.boton('Todo autom'); x = t.esperaTxt('A qué hora es el primer control', 60); t.pg.screenshot(path='fx/pet_primera.png'); ok('propone la hora de ahora', tiempo(t, 0).input_value() == '10:02'); t.boton('Cancelar'); t.pg.wait_for_timeout(400); ok('cancelar no toca nada', horas(t) and not envs(t)[0]['TEMPERATURA DEP. ORIGEN'])
    t.boton('Todo autom'); t.esperaTxt('A qué hora es el primer control', 60); tiempo(t, 0).fill('07:25'); t.boton('Seguir'); x = t.esperaTxt('Repasa antes', 30); ok('repaso con las tres horas', '07:25, 08:25, 09:25 (3 controles)' in x, x[:300]); t.boton('Cambiar'); t.pg.wait_for_timeout(400)
    ok('la primera hora se queda puesta', tiempo(t, 0).input_value() == '07:25'); tiempo(t, 1).fill('08:40'); t.pg.wait_for_timeout(200); ok('con fin a las 08:40 quedan dos', '07:25, 08:25 (2 controles)' in t.panel()); t.boton('Todo autom'); t.esperaTxt('Repasa antes', 60); t.boton('empezar'); listo(t, 2); ok('dos controles', horas(t) == ['07:25', '08:25'], horas(t))
    t.boton('Siguiente'); x = t.esperaTxt('Envasado terminado', 60); print('  ', ' | '.join(x.split('\n')[4:10])); t.boton('Dejarlo'); t.pg.wait_for_timeout(300); ok('no pasa de la hora de fin', horas(t) == ['07:25', '08:25'])
    t.boton('Siguiente'); t.esperaTxt('Envasado terminado', 60); t.boton('Quitar la hora'); listo(t, 3); ok('sin hora de fin sigue: 09:25', horas(t) == ['07:25', '08:25', '09:25'], horas(t)); ok('sin errores', not t.err, t.err); br.close()

def caso3(p):
    print('\n######## 3. Grabar un PET con horas irregulares y otro sin envasado')
    A = P.pet(True, horas=('07:05', '08:20', '09:20', '10:45')); V = P.pet(True); V['secs'] = [x if x['t'] != 'CONTROL DE ENVASADO' else None for x in V['secs']]; i = V['secs'].index(None); V['secs'] = [x for x in V['secs'] if x]; V['secs'].insert(i, parte()['secs'][[s['t'] for s in parte()['secs']].index('CONTROL DE ENVASADO')])
    c = suya(); c['tab'] = 'gen'; br, t = nueva(p, c, 16, 0, {'A': A, 'V': V, 'B': parte()}, 'A'); t.resp = [('qué nombre', 'Mango 1,5 litros')]
    t.boton('Grabar TODO'); x = t.esperaTxt('Grabado: Mango', 300); ok('lo reconoce como PET aunque el nombre no lo diga', 'Es PET' in x and 'elige' not in x.lower(), x[:500]); t.pg.screenshot(path='fx/pet_grabado.png'); e = t.cfg()['presetEnv']['Mango 1,5 litros']; ok('60 minutos justos aunque el grabado fuera irregular', e['cada'] == 60 and e['base'] == 'pet', e)
    t.boton('Revisar envasado'); t.pg.wait_for_timeout(300); t.va('B'); t.boton('1.Inicio'); t.boton('2.Envase'); t.pg.wait_for_timeout(300); ok('las horas grabadas no se cuelan en el parte nuevo', tiempo(t, 0).input_value() == ''); tiempo(t, 0).fill('13:40'); t.boton('Todo autom'); x = t.esperaTxt('Repasa antes', 60); t.boton('empezar'); listo(t, 3); ok('13:40, 14:40, 15:40', horas(t) == ['13:40', '14:40', '15:40'], horas(t))
    t.resp = [('qué nombre', 'Aloe sin envasar')]; t.va('V'); t.boton('1.Inicio'); t.pg.wait_for_timeout(300); t.boton('Grabar TODO'); x = t.esperaTxt('Grabado: Aloe sin', 300); print('  ', ' | '.join(x.split('\n')[4:9])); ok('envasado vacío: no pregunta la secuencia y ya es PET', 'irán uno cada hora' in x and t.cfg()['presetEnv']['Aloe sin envasar']['base'] == 'pet'); ok('sin errores', not t.err, t.err); br.close()

def caso4(p):
    print('\n######## 4. Presets nuevos: el nombre ya dice si es PET')
    c = suya(); c['tab'] = 'gen'; c['presetEnv']['mosto blanco'] = {'base': 'bidones', 't1': '08:00', 't2': '09:30', 'e1': '1', 'e2': '98', 'p': {}, 'f': {}, 'sinNum': True, 'cada': 60}   # se coló con la 8.1
    br, t = nueva(p, c, 9, 0, {'B': P.abierto(False)}); mal = []
    for n, esp in (('PET aloe vera 1,5 l', 1), ('Aloe vera mango 0,33', 1), ('ALOE ECO rPET 500', 1), ('pet sandía', 1), ('ABIERTO limón 250', 0), ('Aloe bidón 200 kg', 0), ('BIB aloe 10', 0), ('ASEPT BAGUSAT. 200KG', 0), ('Competencia', 0), ('Repetido mosto', 0)):
        t.boton('1.Inicio'); t.pg.wait_for_timeout(120); t.resp = [('Nombre del nuevo', n)]; t.boton('\\+ Nuevo'); t.pg.wait_for_timeout(200); t.boton('2.Envase'); t.pg.wait_for_timeout(250); x = visible(t); es = 'PET: un control cada hora' in x
        if es != bool(esp) or ('Desde / Total' in x) == bool(esp): mal.append((n, es))
    ok('PET y aloe por horas; todo lo demás por envases', not mal, mal)
    for n in ('mosto blanco', 'bicabezal mosto 280kg', 'ASEPT BAGUSAT. 220KG', 'Cajas BIB'):
        t.pg.locator('#sv003_panel select').first.select_option(n); t.pg.wait_for_timeout(200); x = visible(t); ok(f'{n}: por envases', 'Desde / Total' in x and 'cada hora' not in x, x[:200])
    ok('mosto blanco ya no va por horas', not t.cfg()['presetEnv']['mosto blanco'].get('sinNum'))
    t.pg.locator('#sv003_panel select').first.select_option('Competencia'); t.pg.wait_for_timeout(200); t.pg.locator('#sv003_panel select').nth(1).select_option('pet'); t.pg.wait_for_timeout(250); ok('y se puede poner a mano con «Tipo»', 'cada hora' in visible(t)); ok('sin errores', not t.err, t.err); br.close()

def caso5(p):
    print('\n######## 5. Preset de un tipo en un parte del otro')
    br, t = nueva(p, suya(), 9, 30, {'B': parte(['08:10']), 'N': P.abierto(False)}); antes = json.dumps(t.parte('B')) + json.dumps(t.parte('N'))
    for n in ('Cajas BIB', 'mosto blanco'):
        t.pg.locator('#sv003_panel select').first.select_option(n); t.pg.wait_for_timeout(300); x = visible(t); ok(f'{n} en un parte de PET: avisa', 'Este parte es de PET y el preset' in x and 'Elige arriba «PET aloe vera 0,5 l»' in x, x[:400]); t.pg.screenshot(path='fx/pet_otro.png')
        ok('si está sin grabar, dice cómo hacerlo de PET', ('cambia el «Tipo»' in x) == (n == 'mosto blanco'))
        k = len(t.dlg); t.boton('Todo autom'); t0 = time.time()
        while len(t.dlg) == k and time.time() - t0 < 60: t.pg.wait_for_timeout(200)
        print('  ', t.dlg[-1][1]); ok('no toca nada', 'No he tocado nada' in t.dlg[-1][1], t.dlg[-1]); ok('y no se convierte en PET', not t.cfg()['presetEnv'][n].get('sinNum'))
    t.pg.locator('#sv003_panel select').first.select_option(PET); t.va('N'); t.boton('1.Inicio'); t.boton('2.Envase'); t.pg.wait_for_timeout(300); x = visible(t); ok('preset PET en un parte de bidones: avisa', 'va por número de envase y el preset' in x, x[:300]); k = len(t.dlg); t.boton('Siguiente'); t0 = time.time()
    while len(t.dlg) == k and time.time() - t0 < 60: t.pg.wait_for_timeout(200)
    print('  ', t.dlg[-1][1]); ok('no toca nada', json.dumps(t.parte('B')) + json.dumps(t.parte('N')) == antes and 'No he tocado nada' in t.dlg[-1][1]); ok('el preset sigue siendo PET', t.cfg()['presetEnv'][PET]['base'] == 'pet'); ok('sin errores', not t.err, t.err); br.close()

def caso6(p):
    print('\n######## 6. Paradas, controles a mano por medio y otro día')
    br, t = nueva(p, suya(), 14, 5, {'B': parte(['08:10', '09:10', '10:10']), 'C': parte(['08:10', '09:10'], vacio=True), 'D': parte(['07:30']), 'E': parte(['08:10'])})
    tiempo(t, 0).fill('12:30'); t.pg.wait_for_timeout(200); t.boton('Todo autom'); x = t.esperaTxt('Repasa antes', 60); ok('tras una parada, contar desde las 12:30', '12:30, 13:30 (2 controles)' in x, x[:300]); t.boton('empezar'); listo(t, 5); ok('12:30 y 13:30', horas(t)[3:] == ['12:30', '13:30'], horas(t))
    t.va('C'); reloj(t, 10, 20); ok('las horas del otro parte no valen aquí', tiempo(t, 0).input_value() == ''); empieza(t, 'Siguiente'); listo(t, 3, 'C'); ok('hay uno vacío añadido a mano: se rellena ese, sin repetir hora', horas(t, 'C') == ['08:10', '09:10', '10:10'], horas(t, 'C'))
    t.va('C', 11); t.pg.wait_for_timeout(300)
    # él hace otro a mano después del último del programa
    t.pg.evaluate("() => { const p = window.__db.partes['C'].secs, i = p.map(s => s.t).lastIndexOf('CONTROL DE ENVASADO'); const n = JSON.parse(JSON.stringify(p[i])); n.c[0].v = n.c[0].v.replace('10:10', '11:15'); p.splice(i + 1, 0, n); }"); t.va('C'); reloj(t, 12, 40); t.boton('Todo autom'); listo(t, 5, 'C'); ok('cuenta desde el que hizo él a mano (11:15)', horas(t, 'C') == ['08:10', '09:10', '10:10', '11:15', '12:15'], horas(t, 'C'))
    t.va('D'); reloj(t, 9, 5); t.pg.locator('#sv003_panel input[type=date]').first.fill(AYER); t.pg.wait_for_timeout(300); t.boton('Todo autom'); x = t.esperaTxt('A qué hora terminó', 60); print('  ', ' | '.join(x.split('\n')[4:9])); tiempo(t, 0).fill('10:00'); t.boton('Seguir'); t.esperaTxt('Repasa antes', 30); t.boton('Sí, '); listo(t, 3, 'D'); ok('parte de ayer: pregunta el fin y pone la fecha de ayer', horas(t, 'D') == ['07:30', '08:30', '09:30'] and all(e['HORA'].startswith(AYER) for e in envs(t, 'D')[1:]), horas(t, 'D'))
    t.va('E', 8); t.pg.wait_for_timeout(300); reloj(t, 9, 11); t.pg.locator('#sv003_panel input[type=date]').first.fill(HOY); t.pg.wait_for_timeout(200); empieza(t, 'Siguiente'); listo(t, 2, 'E'); ok('desde dentro del control hecho a mano: 09:10', horas(t, 'E') == ['08:10', '09:10'], horas(t, 'E')); ok('sin errores', not t.err, t.err); br.close()

def caso7(p):
    print('\n######## 7. Parar a medias y seguir')
    br, t = nueva(p, suya(), 11, 30, {'B': parte(['08:10'])}, extra='window.__lento = true;' if 'lento' in sys.argv else ''); t.boton('Todo autom'); t.esperaTxt('Repasa antes', 60); t.boton('empezar'); t0 = time.time()
    while time.time() - t0 < 60 and not (len(envs(t)) == 3 and envs(t)[2]['TEMPERATURA PASTEURIZACIÓN (ºC) TT-0104']): t.pg.wait_for_timeout(40)
    t.boton('Parar'); t0 = time.time()
    while time.time() - t0 < 30 and 'Todo automático' not in t.panel(): t.pg.wait_for_timeout(200)
    print('  parado con', horas(t), sum(1 for v in envs(t)[-1].values() if v), 'casillas'); t.pg.wait_for_timeout(500); t.boton('Todo autom'); listo(t, 4); ok('acaba el que quedó a medias y sigue', horas(t) == ['08:10', '09:10', '10:10', '11:10'], horas(t)); ok('sin casillas vacías', all(all(e.values()) for e in envs(t)[1:]), envs(t)[2]); ok('sin errores', not t.err, t.err); br.close()

def caso8(p):
    print('\n######## 8. Margen de las temperaturas, como siempre')
    br, t = nueva(p, suya(), 14, 20, {'B': parte(['07:10'])})
    pon = {'Tª pasteurización': ('94.6', '0.4'), 'SALIDA PASTER': ('84', '1'), 'LLENADORA LIQUIDOS': ('83.5', '0.5'), 'DEP. ORIGEN': ('6.7', '0.3')}
    for k, (v, g) in pon.items():
        f = t.pg.locator('#sv003_panel details div', has=t.pg.locator('span', has_text=k)).last.locator('input'); f.nth(0).fill(v); f.nth(1).fill(g)
    t.pg.wait_for_timeout(200); x = visible(t); ok('la pestaña enseña el recorrido', 'entre 94.2 y 95.0' in x and 'entre 83.0 y 84.0' in x, x[:900]); t.pg.screenshot(path='fx/pet_margen.png')
    x = empieza(t, 'Todo autom'); ok('y el repaso también', 'entre 94.2 y 95.0' in x, x[:900]); listo(t, 8); e = envs(t)[1:]; ok('08:10 a 14:10', horas(t)[1:] == ['08:10', '09:10', '10:10', '11:10', '12:10', '13:10', '14:10'], horas(t))
    for l, lo, hi in (('TEMPERATURA PASTEURIZACIÓN (ºC) TT-0104', 94.2, 95.0), ('TEMPERATURA SALIDA PASTER (ºC) TT-0109', 83, 85), ('TEMPERATURA LLENADORA LÍQUIDOS (ºC) (PCC1)', 83, 84), ('TEMPERATURA DEP. ORIGEN', 6.4, 7.0)):
        v = [float(z[l].replace(',', '.')) for z in e]; print('  ', l[:44], v); ok('cada control con un valor distinto dentro del margen', all(lo - 1e-9 <= a <= hi + 1e-9 for a in v) and len(set(v)) > 1, v)
    ok('lo que no lleva margen se queda fijo', {z['VELOCIDAD LLENADORA PET (B/h)'] for z in e} == {'2500'}); ok('todos con la fecha de hoy', all(z['HORA'].startswith(HOY) for z in e)); ok('sin errores', not t.err, t.err); br.close()

CASOS = {k[4:]: v for k, v in list(globals().items()) if k.startswith('caso')}
with sync_playwright() as p:
    for k in ([x for x in sys.argv[1:] if x in CASOS] or CASOS):
        try: CASOS[k](p)
        except Exception as e: print('MAL  EXCEPCION caso', k, str(e)[:1200])
