from ciclo import *
DB['partes']={'ABI_A':P.abierto(True),'ABI_B':P.abierto(False)}
A0=json.loads(json.dumps(DB['partes']['ABI_A']))
with sync_playwright() as p:
    br=navegador(p); t=Tablet(br,s); t.resp=[('qué nombre','ABIERTO LIMÓN')]
    if 'lento' in sys.argv: t.ctx.add_init_script('window.__lento = true')
    t.abre('ABI_A'); t.corre(); t.pin()
    print(re.findall(r'\[\d+ secc\.\]',t.panel()))
    t0=time.time(); t.boton('Grabar TODO'); x=t.esperaTxt('Grabado: ABIERTO',300); print('--- pantalla tras grabar (%.0f s)\n%s\n---'%(time.time()-t0,x))
    c=t.cfg(); pr=c['presets']['ABIERTO LIMÓN']; print(json.dumps(pr,ensure_ascii=False,indent=1)); print({k:v for k,v in c['presetEnv']['ABIERTO LIMÓN'].items()}); print(list(c['fotosSeccion'])); print(c['presetMeta'])
    ok('el parte grabado no cambia', t.parte('ABI_A')==A0); ok('nada guardado al grabar', t.reg()['guardados']==[])
    t.pg.screenshot(path='fx/s_grabado.png')
    t.boton('Revisar envasado'); t.pg.wait_for_timeout(500); t.pg.screenshot(path='fx/s_env.png'); print(t.panel()[:1500])
    t.va('ABI_B'); t.boton('1.Inicio'); t.pg.wait_for_timeout(300); print('GUARDADOS ANTES',t.reg())
    t0=time.time(); t.boton('Rellenar TODO'); x=t.esperaTxt('Rellenado( parado)?: ',300); print('--- pantalla tras rellenar (%.0f s)\n%s\n---'%(time.time()-t0,x)); t.pg.screenshot(path='fx/s_relleno.png')
    B=t.parte('ABI_B'); m=compara(A0,B,INI,['^LOTE$','operario','filtro \\(adjuntar','etiquetado \\(adjuntar'])
    ok('inicio duplicado tal cual', not m, m); b=vals(B)
    ok('lote de hoy', b[('DATOS GENERALES',1,'LOTE')]==HOY[2:].replace('-','')+'01', b[('DATOS GENERALES',1,'LOTE')])
    ok('cierre y envasado sin tocar', not [k for k,v in b.items() if (k[0] in CIE+['CONTROL DE ENVASADO','NOMBRE RESPONSABLE DE TURNO']) and v and 'hora' not in k[2].lower()], [k for k,v in b.items() if (k[0] in CIE+['CONTROL DE ENVASADO']) and v])
    t.boton('Cerrar'); t.boton('4.Cierre'); t.pg.wait_for_timeout(300); t.pg.screenshot(path='fx/s_cierre.png')
    t.boton('Rellenar TODO el cierre'); x=t.esperaTxt('Cierre( parado)?: ',300); print('--- cierre\n%s\n---'%x)
    B=t.parte('ABI_B'); m=compara(A0,B,CIE,['operario','filtro.*\\(adjuntar','etiquetado final \\(adjuntar','analista','SO2']); ok('cierre duplicado tal cual', not m, m)
    print({k[0]+'/'+k[2][:40]:v for k,v in vals(B).items() if k[0] in CIE})
    t.boton('Cerrar'); print('\n'.join(t.log()[-60:])); print('errores',t.err); print('dialogos',[d[1][:160] for d in t.dlg]); br.close()
