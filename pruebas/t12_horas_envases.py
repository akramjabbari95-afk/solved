"""Formatos por número de envase: horas de hoy, nunca las de otro día ni las del parte grabado. Y otros tropiezos del mismo recorrido."""
from ciclo import *
N = 'ASEPT BAGUSAT. 220KG'                        # el preset real se quedó con 15:05 a 16:10 y Total 32
def suya(**k):
    v = json.load(open('presets_v716.json')); v.pop('esquema', None); v.update(activePreset=N, envPause=1, envAutoNow=True, tab='env', **k); return v
def parte(hechos=(), horas=None, sin=()):         # bicabezal con los controles a mano que se digan
    b = P.asept(False); i = [s['t'] for s in b['secs']].index('CONTROL DE ENVASADO')
    if hechos:
        e = [s for s in P.asept(True, nums=hechos)['secs'] if s['t'] == 'CONTROL DE ENVASADO']
        for k, s_ in enumerate(e):
            if horas: s_['c'][1]['v'] = HOY + ' ' + horas[k]
            if k in sin: s_['c'][0]['v'] = ''
        b['secs'][i:i + 1] = e
    return b
def envs(t, pid='B'): return [{c['l']: c['v'] for c in s['c']} for s in t.parte(pid)['secs'] if s['t'] == 'CONTROL DE ENVASADO']
def nums(t, pid='B'): return [int(e['NÚMERO DE ENVASE'] or 0) for e in envs(t, pid)]
def horas(t, pid='B'): return [e['HORA'].split(' ')[-1] for e in envs(t, pid)]
def nueva(p, cfg, h, m, partes, pid='B', sec=None):
    DB['partes'] = partes; br = navegador(p); t = Tablet(br, s); t.ctx.add_init_script(RELOJ % (h, m)); t.siembra(cfg=cfg); t.abre(pid, sec); t.corre(); t.pin(); t.pg.wait_for_timeout(400); return br, t
def tiempo(t, n): return t.pg.locator('#sv003_panel input[type=time]').nth(n)
def numero(t, n): return t.pg.locator('#sv003_panel input[type=number]').nth(n)
def listo(t, n, pid='B', lim=200):
    t0 = time.time()
    while time.time() - t0 < lim:
        if 'Todo automático' in t.panel() and sum(1 for e in envs(t, pid) if e['COMPROBACIÓN DE PESO (KG)'] and e['OPERARIO']) >= n: t.pg.wait_for_timeout(300); return
        t.pg.wait_for_timeout(250)
    raise TimeoutError(f'no llega a {n}: {nums(t, pid)} {horas(t, pid)} | {t.panel()[-500:]} | {t.log()[-5:]} | {[d[1][:200] for d in t.dlg[-2:]]}')
def aviso(t, b):
    k = len(t.dlg); t.boton(b); t0 = time.time()
    while len(t.dlg) == k and time.time() - t0 < 60: t.pg.wait_for_timeout(200)
    return t.dlg[-1][1]
TODOS = [1, 2, 11, 12, 21, 22, 31, 32]

def caso1(p):
    print('\n######## 1. Parte vacío, sin tocar las horas de otro día (son las 10:30)')
    br, t = nueva(p, suya(), 10, 30, {'B': parte()}); ok('en el panel no salen las 15:05 ni las 16:10', (tiempo(t, 0).input_value(), tiempo(t, 1).input_value()) == ('', '')); t.pg.screenshot(path='fx/num_tab.png')
    t.boton('Todo autom'); t.esperaTxt('A qué hora empezó', 60); t.boton('Seguir'); t.pg.wait_for_timeout(300); ok('sin hora no sigue', 'A qué hora empezó' in t.panel()); tiempo(t, 0).fill('08:20'); t.boton('Seguir'); x = t.esperaTxt('Repasa antes', 30); t.pg.screenshot(path='fx/num_repaso.png'); print('  ', ' | '.join(x.split('\n')[4:9]))
    ok('repaso: de 08:20 a ahora', 'De 08:20 a 10:30' in x, x[:400]); ok('avisa de que el Total es de otro parte', 'El Total (32) no lo has puesto en este parte' in x); t.boton('Sí, '); listo(t, 8)
    h = horas(t); print('  ', list(zip(nums(t), h))); ok('secuencia', nums(t) == TODOS, nums(t)); ok('todas de hoy, en orden y entre 08:20 y 10:30', h == sorted(h) and h[0] == '08:20' and '10:20' <= h[-1] <= '10:30' and all(e['HORA'].startswith(HOY) for e in envs(t)), h); ok('nada vacío', all(all(e.values()) for e in envs(t)))
    x = t.cfg()['historico'][-1]; ok('la estadística guarda la hora buena', x['horaInicio'] == '08:20', x); ok('sin errores', not t.err, t.err); br.close()

def caso2(p):
    print('\n######## 2. El primero hecho a mano a las 09:00')
    br, t = nueva(p, suya(), 10, 30, {'B': parte((1,), ['09:00'])}); numero(t, 1).fill('32'); t.boton('Todo autom'); x = t.esperaTxt('Repasa antes', 60); print('  ', ' | '.join(x.split('\n')[4:8])); ok('no pregunta la hora: la coge del parte', 'De 09:00 a 10:30' in x and 'el último es el 1, a las 09:00' in x, x[:400]); ok('Total puesto hoy: sin aviso', 'no lo has puesto' not in x); t.boton('Sí, '); listo(t, 8); h = horas(t); print('  ', list(zip(nums(t), h))); ok('de 09:00 a 10:30', nums(t) == TODOS and h == sorted(h) and '10:20' <= h[-1] <= '10:30', h); ok('sin errores', not t.err, t.err); br.close()

def caso3(p):
    print('\n######## 3. Horas que no cuadran')
    br, t = nueva(p, suya(), 10, 30, {'B': parte()}); a = json.dumps(t.parte('B')); tiempo(t, 0).fill('10:35'); t.boton('Todo autom'); x = t.esperaTxt('No cuadran las horas', 60); print('  ', ' | '.join(x.split('\n')[4:8])); t.pg.screenshot(path='fx/num_nocuadra.png'); ok('empieza después de ahora: no hace nada', json.dumps(t.parte('B')) == a); t.boton('Cerrar'); t.pg.wait_for_timeout(300)
    tiempo(t, 0).fill('10:27'); t.boton('Todo autom'); x = t.esperaTxt('No cuadran las horas', 60); ok('8 controles en 3 minutos no caben', 'no caben los 8 controles' in x and json.dumps(t.parte('B')) == a, x[:300]); t.boton('Cerrar'); t.pg.wait_for_timeout(300)
    tiempo(t, 0).fill('09:00'); tiempo(t, 1).fill('11:00'); numero(t, 1).fill('32'); t.boton('Todo autom'); x = t.esperaTxt('Repasa antes', 60); ok('fin que aún no ha llegado: se puede, pero avisa', 'todavía no ha llegado' in x, x[:500]); t.boton('Cambiar'); ok('sin errores', not t.err, t.err); br.close()

def caso4(p):
    print('\n######## 4. Dentro de un control que no es el último')
    br, t = nueva(p, suya(), 10, 30, {'B': parte((1, 2, 11, 12), ['08:00', '08:01', '08:20', '08:21']), 'P': P.pet(False)}, sec=8); numero(t, 1).fill('32'); ok('está dentro del nº1', 'NÚMERO DE ENVASE' in t.pg.inner_text('#app')); t.boton('Siguientes dos'); x = t.esperaTxt('Repasa antes', 60); print('  ', ' | '.join(x.split('\n')[4:7])); ok('sigue por el 21', 'Empiezo por el envase 21, a las 08:36 (el último es el 12, a las 08:21)' in x, x[:300]); t.boton('Sí, '); listo(t, 6); ok('21 y 22, sin repetir ninguno', nums(t) == [1, 2, 11, 12, 21, 22], nums(t)); print('  ', horas(t)); ok('sin errores', not t.err, t.err); br.close()

def caso5(p):
    print('\n######## 5. El último control hecho sin número')
    br, t = nueva(p, suya(), 10, 30, {'B': parte((1, 2), ['08:00', '08:01'], sin=(0, 1))}); numero(t, 1).fill('32'); a = json.dumps(t.parte('B')); x = aviso(t, 'Siguientes dos'); print('  ', x); ok('no vuelve a empezar por el 1', 'no le veo el número' in x and json.dumps(t.parte('B')) == a); t.pg.wait_for_timeout(400); numero(t, 0).fill('11'); t.boton('Siguientes dos'); t.esperaTxt('Repasa antes', 60); t.boton('Sí, '); listo(t, 4); ok('con Desde 11 sigue por ahí', nums(t) == [0, 0, 11, 12], nums(t)); ok('sin errores', not t.err, t.err); br.close()

def caso6(p):
    print('\n######## 6. El panel abierto de un día para otro')
    MAN = time.strftime('%Y-%m-%d', time.localtime(time.time() + 86400)); br, t = nueva(p, suya(), 21, 50, {'B': parte()}); ok('hoy', t.pg.locator('#sv003_panel input[type=date]').first.input_value() == HOY); t.boton('Minimizar'); t.pg.evaluate('window.__reloj(7, 10, 1)'); t.pg.locator('#sv003_pill [data-abrir]').click(); t.pg.wait_for_timeout(400); ok('al abrirlo al día siguiente ya está la fecha nueva', t.pg.locator('#sv003_panel input[type=date]').first.input_value() == MAN, t.pg.locator('#sv003_panel input[type=date]').first.input_value())
    t.boton('1.Inicio'); t.pg.wait_for_timeout(300); ok('y el lote', MAN[2:].replace('-', '') + '01' in t.pg.evaluate("[...document.querySelectorAll('#sv003_panel input')].map(i => i.value).join(' ')")); t.boton('2.Envase'); t.pg.wait_for_timeout(300); t.boton('Siguientes dos'); t.esperaTxt('A qué hora empezó', 60); ok('propone la hora de ahora', tiempo(t, 0).input_value() == '07:10'); t.boton('Seguir'); t.esperaTxt('Repasa antes', 30); t.boton('Sí, '); listo(t, 2); e = envs(t); ok('controles con la fecha nueva', [x['HORA'] for x in e] == [MAN + ' 07:10', MAN + ' 07:11'] or [x['HORA'][:-1] for x in e] == [MAN + ' 07:1'] * 2, [x['HORA'] for x in e]); ok('sin errores', not t.err, t.err); br.close()

def caso7(p):
    print('\n######## 7. Parte de ayer')
    br, t = nueva(p, suya(), 9, 0, {'B': parte()}); t.pg.locator('#sv003_panel input[type=date]').first.fill(AYER); tiempo(t, 0).fill('15:00'); numero(t, 1).fill('12'); t.pg.wait_for_timeout(200); t.boton('Todo autom'); x = t.esperaTxt('A qué hora terminó', 60); tiempo(t, 0).fill('16:00'); t.boton('Seguir'); t.esperaTxt('Repasa antes', 30); t.boton('Sí, '); listo(t, 4); h = horas(t); print('  ', list(zip(nums(t), h))); ok('con la fecha de ayer y entre 15:00 y 16:00', all(e['HORA'].startswith(AYER) for e in envs(t)) and h[0] == '15:00' and h[-1] <= '16:01' and h == sorted(h), h); ok('sin errores', not t.err, t.err); br.close()

def caso8(p):
    print('\n######## 8. Control puesto a mano, sin Intro y sin guardar')
    br, t = nueva(p, suya(), 10, 30, {'B': parte()}, sec=8); numero(t, 1).fill('32'); t.boton('Minimizar')
    def casilla(l): return t.pg.locator('solved-control-card-expanded', has=t.pg.locator('h3', has_text=l)).locator('input').first
    casilla('NÚMERO DE ENVASE').fill('1'); casilla('NÚMERO DE ENVASE').press('Enter'); casilla('CAUDAL').fill('8400'); casilla('TT-02').fill('90.3'); t.pg.locator('#sv003_pill [data-abrir]').click(); t.pg.wait_for_timeout(300)
    t.boton('Siguientes dos'); x = t.esperaTxt('Repasa antes', 60); print('  ', ' | '.join(x.split('\n')[4:7])); ok('cuenta el que acaba de poner él', 'Empiezo por el envase 2' in x and 'el último es el 1' in x, x[:300]); t.boton('Sí, '); t0 = time.time()
    while time.time() - t0 < 60 and not (len(envs(t)) == 2 and envs(t)[1]['OPERARIO'] and 'Todo autom' in t.panel()): t.pg.wait_for_timeout(300)
    e = envs(t); ok('no se pierde nada de lo que escribió', e[0]['CAUDAL PASTER 2 (L/h) (FT-01)'] == '8400' and e[0]['TEMPERATURA PASTEURIZACIÓN (ºC) (PCC) TT-02'] == '90.3', e[0]); ok('y sigue con el 2', nums(t) == [1, 2], nums(t)); ok('sin errores', not t.err, t.err); br.close()

CASOS = {k[4:]: v for k, v in list(globals().items()) if k.startswith('caso')}
with sync_playwright() as p:
    for k in ([x for x in sys.argv[1:] if x in CASOS] or CASOS):
        try: CASOS[k](p)
        except Exception as e: print('MAL  EXCEPCION caso', k, str(e)[:1300])
