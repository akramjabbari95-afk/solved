from ciclo import *
v=json.load(open('presets_v716.json')); v.pop('esquema',None); v['activePreset']='ASEPT BAGUSAT. 220KG'; v['envPause']=1; v['envAutoNow']=False; v['tab']='gen'
DB['partes']={'B':P.asept(False),'AB':P.abierto(False)}
with sync_playwright() as p:
    br=navegador(p); t=Tablet(br,s); t.siembra(cfg=v); t.abre('B'); t.corre(); t.pin(); print(t.panel()[90:700])
    t.boton('Rellenar TODO'); x=t.esperaTxt('Rellenado( parado)?: ',300); print(x[60:]); b=vals(t.parte('B')); print({k[0][:22]+'/'+k[2][:34]:x for k,x in b.items() if x and k[0] in INI})
    ok('producto del preset, no el código suelto de otro día', b[('DATOS GENERALES',1,'PRODUCTO')].startswith('01301002404704B'), b[('DATOS GENERALES',1,'PRODUCTO')]); ok('presiones del preset viejo', b[('CONTROL DE PRESIONES Paster 2 (tubular)',1,'Presión entrada producto (212904-PT-01)')] in ('1.6','1,6'))
    t.boton('Cerrar'); t.boton('2.Envase'); t.pg.wait_for_timeout(300); t.pg.locator('#sv003_panel input[type=number]').nth(1).fill('12'); t.pg.locator('#sv003_panel input[type=time]').nth(0).fill('06:30'); t.boton('Siguientes dos'); x=t.esperaTxt('Repasa antes',60); print(' | '.join(x.split('\n')[4:20])); t.boton('rellenar'); t0=time.time()
    while time.time()-t0<60 and sum('Guardado envase' in x for x in t.log())<2: t.pg.wait_for_timeout(300)
    t.pg.wait_for_timeout(2000); env=[{c['l'][:22]:c['v'] for c in z['c']} for z in t.parte('B')['secs'] if z['t']=='CONTROL DE ENVASADO']; print(env); ok('dos envases con el preset viejo', len(env)==2 and all(all(e.values()) for e in env))
    print(t.panel()[-200:]); 
    # el mismo preset en un parte de otro formato: avisa y no mete datos de Paster 2 en Paster 5
    t.va('AB'); t.boton('1.Inicio'); t.pg.wait_for_timeout(300); t.boton('Rellenar TODO'); x=t.esperaTxt('Rellenado( parado)?: ',300); b=vals(t.parte('AB')); ok('Paster 5 se queda vacío (no hereda del 2)', not [v for k,v in b.items() if 'Paster 5' in k[0] and 'OPERARIO' not in k[2] and v], {k:v for k,v in b.items() if 'Paster 5' in k[0]}); print('errores',t.err,[d[1][:120] for d in t.dlg]); br.close()
