from ciclo import *
import os
from PIL import Image
os.makedirs('fx',exist_ok=True)
for n in ('banco_malla_ini','banco_metal_ini','banco_malla_fin','banco_metal_fin','pegatina_hoy'): Image.new('RGB',(800,1000),(len(n)*9%255,80,150)).save(f'fx/{n}.jpg')
DB['partes']={'A':P.pet(True),'B':P.pet(False)}; A0=json.loads(json.dumps(DB['partes']['A']))
with sync_playwright() as p:
    br=navegador(p); t=Tablet(br,s); t.resp=[('qué nombre','ALOE: ORIGINAL')]; t.siembra(cfg={'presets':{'x':{}},'esquema':8,'abiertos':{'pho_banco':True}})
    t.abre('A'); t.corre(); t.pin()
    # banco de filtros como lo tiene él en la pestaña 3, y pegatina de hoy en la 1
    t.boton('3.Fotos'); t.pg.wait_for_timeout(400)
    for et,f in (('Control Inicio — Filtro de malla','banco_malla_ini'),('Control Inicio — Filtro metálico','banco_metal_ini'),('Control Final — Filtro de malla','banco_malla_fin'),('Control Final — Filtro metálico','banco_metal_fin')):
        i=t.pg.evaluate_handle("(e)=>{const d=[...document.querySelectorAll('#sv003_panel div')].filter(x=>x.textContent.trim()===e).pop(); let b=d; while(b && !b.querySelector('input[type=file]')) b=b.parentElement; return b.querySelector('input[type=file]');}",et)
        i.as_element().set_input_files(f'fx/{f}.jpg'); t.pg.wait_for_timeout(700)
    t.pg.screenshot(path='fx/s_fotos.png')
    t.boton('1.Inicio'); t.pg.wait_for_timeout(300); t.pg.locator('#sv003_panel input[type=file]').first.set_input_files('fx/pegatina_hoy.jpg'); t.pg.wait_for_timeout(700)
    t.boton('Grabar TODO'); x=t.esperaTxt('Grabado: ALOE',300); print('\n'.join(x.split('\n')[3:9])); c=t.cfg(); print(list(c['fotosSeccion'])); print({k:v for k,v in c['presets']['ALOE: ORIGINAL'].items() if 'TAPON' in k or 'OBSERV' in k or 'DADOS' in k})
    t.boton('Cerrar'); t.va('B'); t.boton('4.Cierre'); t.boton('1.Inicio'); t.pg.wait_for_timeout(300)
    t.boton('Rellenar TODO'); x=t.esperaTxt('Rellenado( parado)?: ',300); print(x[60:])
    B=t.parte('B'); m=compara(A0,B,INI,['^LOTE$','operario','filtro .*\\(adjuntar','etiquetado \\(adjuntar','TERMINAD']); ok('inicio PET duplicado', not m, m)
    sub={x['l']:x['nom'] for x in t.reg()['subidas']}; print(json.dumps(sub,ensure_ascii=False,indent=1))
    ok('filtros: del banco, como siempre', sub.get('ESTADO INICIAL DEL FILTRO MALLA PRE-PASTER (adjuntar foto)','').startswith('banco_malla_ini') and sub.get('ESTADO INICIAL DEL FILTRO METÁLICO LLENADORA (adjuntar foto)','').startswith('banco_metal_ini'))
    ok('pegatina de hoy', sub.get('CONTROL DE ETIQUETADO (adjuntar imagen)','').startswith('pegatina_hoy')); ok('foto del tapón (escanear código) copiada','LOTE PROV. (escanear código)' in sub)
    ok('caja y palet no se copian', not [k for k in sub if 'TERMINAD' in k])
    t.boton('Cerrar'); t.boton('4.Cierre'); t.pg.wait_for_timeout(300)
    # hoy: nombre y cantidad del turno 1 escritos a mano
    t.pg.locator('#sv003_panel input').nth(0).fill('AKRAM'); t.pg.locator('#sv003_panel input').nth(1).fill('250'); t.pg.wait_for_timeout(200)
    t.boton('Solo Control Final'); x=t.esperaTxt('Control Final( parado)?: ',200); b=vals(t.parte('B'))
    ok('turno: AKRAM 250 y los demás a 0', [b[('CONTROL FINAL',1,f'FABRICACIÓN TURNO {i}')] for i in (1,2,3)]==['AKRAM 250','0','0'], [b[('CONTROL FINAL',1,f'FABRICACIÓN TURNO {i}')] for i in (1,2,3)])
    ok('cantidad del día', b[('CONTROL FINAL',1,'Cantidad producto envasado (unidades)')]=='250', b[('CONTROL FINAL',1,'Cantidad producto envasado (unidades)')]); sub={x['l']:x['nom'] for x in t.reg()['subidas']}
    ok('filtros finales: del banco', sub.get('Estado final del filtro malla (adjuntar foto)','').startswith('banco_malla_fin') and sub.get('Estado final del filtro metálico (adjuntar foto)','').startswith('banco_metal_fin')); ok('etiqueta final no se copia','Control de etiquetado final (adjuntar imagen)' not in sub)
    ok('solo control final', not b[('INCIDENCIAS',1,'DESCRIPCIÓN')] and not b[('LIMPIEZAS DE LINEA',1,'Tipo')])
    t.boton('Cerrar'); t.pg.wait_for_timeout(200); t.boton('Sin incidencias'); x=t.esperaTxt('Sin incidencias( parado)?: ',100); b=vals(t.parte('B')); ok('sin incidencias pone el punto y el operario', b[('INCIDENCIAS',1,'DESCRIPCIÓN')]=='.' and b[('INCIDENCIAS',1,'OPERARIO')].startswith('286'), {k:v for k,v in b.items() if k[0]=='INCIDENCIAS'})
    print('errores',t.err, 'dialogos',[d[1][:90] for d in t.dlg]); br.close()
