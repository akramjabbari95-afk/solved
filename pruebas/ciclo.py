import sys; sys.path.insert(0,'.')
from banco import *; import plantillas as P
for n in ('banco_malla_ini','banco_metal_ini','banco_malla_fin','banco_metal_fin','pegatina_hoy'): Image.new('RGB',(800,1000),(len(n)*9%255,80,150)).save(f'fx/{n}.jpg')   # fotos de prueba
servidor(); s=open(SCRIPT,encoding='utf-8').read()
def ok(n,c,x=''): print(('OK   ' if c else 'MAL  ')+n, x if not c else '', flush=True); return c
def vals(parte, tipo=None):
    r={}; cu={}
    for sec in parte['secs']:
        cu[sec['t']]=cu.get(sec['t'],0)+1
        for c in sec['c']: r[(sec['t'],cu[sec['t']],c['l'])]=c['v']
    return r
HOY=time.strftime('%Y-%m-%d'); AYER=time.strftime('%Y-%m-%d',time.localtime(time.time()-86400))
def compara(A,B,secs,excl):
    """B tiene que ser igual que A salvo lo que se dice en excl"""
    a,b=vals(A),vals(B); mal=[]
    for k,v in a.items():
        if k[0] not in secs or k[1]>1: continue
        vb=b.get(k); 
        if any(re.search(e,k[2],re.I) for e in excl): continue
        na=str(v).replace(',','.'); nb=str(vb).replace(',','.')
        if re.search(r'hora',k[2],re.I): na=na.split(' ')[-1]; ok_=nb==HOY+' '+na
        elif 'foto/' in na: ok_ = nb.endswith('subida_'+na.split('/')[-1]) or nb.split('subida_')[-1].split('.')[0]==na.split('/')[-1].split('.')[0]
        else: ok_ = na==nb or (na.split(' | ')!=[na] and False) or set(na.split(', '))==set(nb.split(', '))
        if not ok_: mal.append((k,v,vb))
    return mal
INI=['DATOS GENERALES','CONTROL DE PRESIONES Paster 2 (tubular)','CONTROL DE PRESIONES Paster 5 (pulpa)','CONTROL DE PRESIONES PASTER PET','CONTROL INTEGRIDAD PANELES','DADOS ALOE VERA','ENVASE PRIMARIO','ENVASE PRIMARIO (botella PET)','ENVASE PRIMARIO (tapón)','ENVASE SECUNDARIO','ENVASE TERCIARIO','ACCESORIOS','CONTROL DE INICIO','ETIQUETA DE CAJA','ETIQUETA DE PALET']
CIE=['CONTROL FINAL','INCIDENCIAS','LIMPIEZAS DE LINEA','LIMPIEZAS DE ÁREA']
# Reloj que se puede mover: la tablet cree que es la hora que se le diga
RELOJ = """(() => { const R = Date; window.__reloj = (h, m, dias = 0) => { const d = new R(); window.__off = new R(d.getFullYear(), d.getMonth(), d.getDate() + dias, h, m, 20).getTime() - R.now(); };
 class F extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + (window.__off || 0)); } static now() { return R.now() + (window.__off || 0); } } window.Date = F; window.__reloj(%d, %d); })();"""
