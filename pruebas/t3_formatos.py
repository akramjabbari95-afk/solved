from ciclo import *
import sys
CASOS={
 'ABIERTO': dict(a=P.abierto(True), b=P.abierto(False), e2='61', esp=[1,11,21,31,41,51,61]),
 'BICABEZAL': dict(a=P.asept(True), b=P.asept(False), e2='32', esp=[1,2,11,12,21,22,31,32]),
 'BIB': dict(a=P.bib(True), b=P.bib(False), e2='121', esp=[1,31,61,91,121]),
 'PET': dict(a=P.pet(True), b=P.pet(False), t=('08:00','12:00'), esp=['08:00','09:00','10:00','11:00','12:00']),
 'RARO': dict(a=P.abierto(True,raro=True), b=P.abierto(False,raro=True), e2='41', esp=[1,11,21,31,41]),
 'NUM1234': dict(a=P.abierto(True,nums=(1,2,3,4,5,6)), b=P.abierto(False), e2='31', esp=[1,11,21,31], elige='1x10'),
}
def corre(nombre):
    k=CASOS[nombre]; DB['partes']={'A':k['a'],'B':k['b']}; A0=json.loads(json.dumps(k['a']))
    with sync_playwright() as p:
        br=navegador(p); t=Tablet(br,s); t.resp=[('qué nombre','P '+nombre)]; t.siembra(cfg={'presets':{'x':{}},'envPause':1,'envAutoNow':False,'esquema':8})
        if LENTO: t.ctx.add_init_script('window.__lento = true')
        if nombre=='PET': t.ctx.add_init_script(RELOJ%(12,30))      # el PET no hace controles de horas que no han llegado
        t.abre('A'); t.corre(); t.pin(); t.boton('Grabar TODO'); x=t.esperaTxt('Grabado: P ',300)
        print(f'\n######## {nombre}\n', '\n '.join(x.split('\n')[4:22]))
        if k.get('elige'):
            ok('si lee 1, 2, 3, 4 pregunta','No lo tengo claro' in x); t.pg.locator('#sv003_panel select').first.select_option(k['elige'])
        t.boton('Revisar envasado'); t.pg.wait_for_timeout(400)
        t.va('B'); t.boton('2.Envase'); t.pg.wait_for_timeout(300)
        horas=t.pg.locator('#sv003_panel input[type=time]'); t1,t2=k.get('t',('08:00','11:00')); horas.nth(0).fill(t1); horas.nth(1).fill(t2)
        if 'e2' in k:
            n=t.pg.locator('#sv003_panel input[type=number]'); n.nth(0).fill('1'); n.nth(1).fill(k['e2'])
        t.pg.wait_for_timeout(200); print('  botones:',re.findall(r'▶+ [^\n]+',t.panel()))
        t.boton('Siguiente'); x=t.esperaTxt('Repasa antes de empezar',60); print('  REPASO:', ' | '.join(x.split('\n')[4:24]))
        t.pg.screenshot(path=f'fx/s_rep_{nombre}.png'); t.boton('rellenar'); t.esperaTxt('último:',120); print('  tras 1 pulsación:',re.findall(r'▶+ [^\n]+|último:[^\n]+',t.panel()))
        t.boton('Siguiente'); t0=time.time()
        while time.time()-t0<100 and len([x for x in t.log() if 'Guardado' in x])<(4 if nombre=='BICABEZAL' else 2): t.pg.wait_for_timeout(300)
        t.esperaTxt('Todo autom',60); ok('la segunda vez no vuelve a preguntar', not any('Repasa' in x for x in [t.panel()]))
        t.boton('Todo autom'); t0=time.time()
        while time.time()-t0<200 and sum('Guardado' in x for x in t.log())<len(k['esp']): t.pg.wait_for_timeout(400)
        t.pg.wait_for_timeout(2500); x=t.panel(); print('  final:',re.findall(r'▶+ [^\n]+|último:[^\n]+|⏹[^\n]+|⚠️[^\n]+',x))
        B=t.parte('B'); env=[z for z in B['secs'] if z['t']=='CONTROL DE ENVASADO']; nums=[]; hs=[]
        rng={}
        for z in [z for z in A0['secs'] if z['t']=='CONTROL DE ENVASADO']:
            for c in z['c']:
                if c['k']=='num' and c['v']: rng.setdefault(c['l'],[]).append(float(c['v']))
        fuera=[]
        for z in env:
            d={c['l']:c['v'] for c in z['c']}; n=[v for l,v in d.items() if re.search('NÚMERO DE ENVASE|BIDÓN',l)]; nums.append(int(n[0]) if n and n[0] else None); hs.append(d['HORA'].split(' ')[1])
            for l,v in d.items():
                if l in rng and not re.search('NÚMERO|BIDÓN',l):
                    if v=='' or not (min(rng[l])-1e-6<=float(v)<=max(rng[l])+1e-6): fuera.append((n,l,v,rng[l][:5]))
                if v=='' and l!='x': fuera.append((n,l,'VACÍO'))
        print('  numeros',nums,'horas',hs, 'cabezal',[next((c['v'] for c in z['c'] if c['l']=='CABEZAL'),'') for z in env][:8])
        ok('secuencia igual que la grabada', (nums if nombre!='PET' else hs)==k['esp'], (nums,hs)); ok('horas en orden', hs==sorted(hs), hs); ok('valores dentro de lo leído y nada vacío', not fuera, fuera[:6])
        if nombre=='BICABEZAL': ok('alterna A/B', [next(c['v'] for c in z['c'] if c['l']=='CABEZAL') for z in env]==['CABEZAL A','CABEZAL B']*4)
        ok('sin errores', not t.err, t.err); print('  dialogos',[d[1][:100] for d in t.dlg][1:]); br.close()
LENTO='lento' in sys.argv
for n in ([x for x in sys.argv[1:] if x!='lento'] or CASOS): 
    try: corre(n)
    except Exception as e: print('MAL  EXCEPCION',n,str(e)[:900])
