from ciclo import *
with sync_playwright() as p:
    br=navegador(p)
    for fo in range(5):
        for nom,parte in (('ABIERTO',P.abierto(True)),('PET',P.pet(True))):
            DB['partes']={'A':parte}; t=Tablet(br,s); t.ctx.add_init_script(f'window.__forma={fo}'); t.siembra(cfg={'presets':{'x':{}},'esquema':8,'tab':'log'}); t.abre('A'); t.corre(); t.pin(); t.boton('Escanear'); t.pg.wait_for_timeout(200)
            n=int(re.search(r'(\d+) secciones en lista',t.panel()).group(1)); r=len(parte['secs']); ok(f'forma {fo} {nom}: {n} de {r}', n==r); t.ctx.close()
    br.close()
