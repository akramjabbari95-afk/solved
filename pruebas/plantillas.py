"""Partes de prueba con las mismas secciones y etiquetas que se ven en los diagnosticos reales."""
import copy, os, time
HOY = time.strftime('%Y-%m-%d')
PORT = os.environ.get('PORT', '8099')
OP = ['286 OPERARIO UNO', '250 OPERARIO DOS', '128 OPERARIO TRES']
OKNO = ['NO OK', 'OK']
def num(l, v='', req=True, miles=False): return dict(l=l, k='num', v=v, req=req, miles=miles)
def txt(l, v='', req=False, largo=False): return dict(l=l, k='txt', v=v, req=req, largo=largo)
def chip(l, o, v='', req=True, multi=False): return dict(l=l, k='chip', o=o, v=v, req=req, multi=multi)
def bus(l, o, v='', req=True): return dict(l=l, k='busca', o=o, v=v, req=req)
def hora(l, v='', auto=False): return dict(l=l, k='hora', v=v, req=True, auto=auto)
def foto(l, v='', req=True): return dict(l=l, k='foto', v=v, req=req)
def oper(v=''): return bus('OPERARIO', OP, v)
F = lambda n: 'http://127.0.0.1:' + PORT + '/foto/' + n + '.jpg'
O = OP[0]

ART1 = ['BOL0002 BOLSA ASEPTICA 55 Gg', 'BOL0004 BOLSA VERDE 200 Gg 97x175', 'BOL0005 BOLSA AZUL ABIERTO 200 L']
ART3 = ['ENV0006 BIDON TRONCOCONICO ASEPTICO VERDE 220 LT PERFORADO', 'ENV0011 BIDON METALICO ABIERTO 200 LT']
PRODS = ['01301002404704B ZUMO LIMON ECOLOGICO <2% PULPA ASEPT. BD CONICO NT 220KG 4 UDS MR 114X114X14',
         '02201001100250A CONCENTRADO LIMON ABIERTO BD 250KG', '02201001100250B CONCENTRADO NARANJA ABIERTO BD 250KG',
         '71170701087060L-BEBIDAS ALOE VERA CONV. ELOA MAX 3% ORIGINAL BT rPET 0,5 LT 1512 UDS']

def presiones2(v): return [num('Presión entrada producto (212904-PT-01)', v[0]), num('Presión agua caliente (212905)', v[1]),
    num('Presión salida producto pasteurizado (212902)', v[2]), num('Presión agua de enfriamiento (212908)', v[3]), num('Presión agua glicolada (212903)', v[4]), oper(O if v[0] else '')]

def cierre(d, unfiltro=False):
    filt = ([chip('Estado final del filtro', OKNO, d and 'OK'), foto('Estado final del filtro (adjuntar foto)', d and F('filtro_final_A'))] if unfiltro else
            [chip('Estado final del filtro malla', OKNO, d and 'OK'), foto('Estado final del filtro malla (adjuntar foto)', d and F('malla_final_A')),
             chip('Estado final del filtro metálico', OKNO, d and 'OK'), foto('Estado final del filtro metálico (adjuntar foto)', d and F('metal_final_A'))])
    H = lambda l, v: hora(l, d and v or HOY + ' 06:00', auto=True)
    return [
      dict(t='CONTROL FINAL', c=[txt('FABRICACIÓN TURNO 1', d and 'PEPE 40', largo=True), txt('FABRICACIÓN TURNO 2', d and '0', largo=True), txt('FABRICACIÓN TURNO 3', d and '0', largo=True),
        H('Hora fin', '2026-12-10 13:40')] + filt + [chip('Control de etiquetado final', OKNO, d and 'OK'), foto('Control de etiquetado final (adjuntar imagen)', d and F('etq_final_A')),
        num('Cantidad producto envasado (unidades)', d and '1540', miles=True), num('Mermas material auxiliar - Envase primario (unidades)', d and '2'),
        num('Mermas material auxiliar - Envase secundario (unidades)', d and '1'), num('Mermas material auxiliar - Envase terciario (unidades)', d and '0'), txt('OBSERVACIONES', d and 'CAMBIO DE BOLSA A LAS 10', largo=True), oper(d and O)]),
      dict(t='INCIDENCIAS', c=[oper(d and OP[1]), H('HORA INICIO', '2026-12-10 09:00'), txt('DESCRIPCIÓN', d and '.', largo=True), H('HORA FINAL', '2026-12-10 09:10')]),
      dict(t='LIMPIEZAS DE LINEA', c=[oper(d and O), H('Hora inicio', '2026-12-10 13:50'), chip('Zonas', ['DEP 2 SM2', 'DEP 3 SM2', 'PASTER 2', 'LLENADORA'], d and 'PASTER 2, LLENADORA', multi=True),
        chip('Tipo', ['LIMPIEZA SOSA', 'ENJUAGUE'], d and 'LIMPIEZA SOSA'), num('TEMPERATURA SOSA (ºC)', d and '80'), chip('pH AGUA ENJUAGUE', OKNO, d and 'OK'), chip('Post alérgeno', ['NO', 'SI'], d and 'NO'),
        num('ANÁLISIS SO2 (AGUA ENJUAGUE)', d and '3', False), chip('TÉCNICO ANALISTA', ['JUDITH', 'REME'], d and 'REME', False), H('Hora fin', '2026-12-10 14:30')]),
      dict(t='LIMPIEZAS DE ÁREA', c=[H('Hora de inicio', '2026-12-10 14:30'), chip('Zona', ['Exterior de maquinaria', 'Puertas', 'Suelos', 'Paredes'], d and 'Suelos', multi=True), chip('Tipo', ['Enjuague', 'Detergente'], d and 'Enjuague'),
        H('Hora fin', '2026-12-10 14:45'), dict(bus('Operario', OP, d and O), enTarjeta=True)]),
      dict(t='NOMBRE RESPONSABLE DE TURNO', c=[txt('TURNO 1', d and 'MARIA'), txt('TURNO 2', d and ''), txt('TURNO 3', d and '')]),
    ]

def abierto(d=True, nums=(1, 11, 21, 31, 41, 51), pesos=('250.1', '250.3', '249.9', '250.2', '250.0', '250.4'), raro=False):
    d = d or ''
    inicio = [
      dict(t='DATOS GENERALES', c=[bus('PRODUCTO', PRODS, d and PRODS[1]), num('LOTE', d and '26121001'), chip('Nº DEP. ORIGEN', ['DEP 2 SM2', 'DEP 3 SM2', 'OTROS'], d and 'OTROS'),
        num('TEMPERATURA DEP. ORIGEN (ºC)', d and '6.4'), num('PESO NETO', d and '250'), num('PESO BRUTO (incluye tara de envase)', d and '268'), chip('ALÉRGENO', ['No', 'Si'], d and 'Si'), oper(d and O)]),
      dict(t='CONTROL DE PRESIONES Paster 2 (tubular)', c=presiones2(['1.6', '2.5', '1.7', '3.8', '2.8'] if d else [''] * 5)),
      dict(t='CONTROL DE PRESIONES Paster 5 (pulpa)', c=[num('Presión entrada producto', d and '.'), num('Presión agua caliente', d and '.'), num('Presión salida producto', '', req=False), oper(d and O)]),
      dict(t='CONTROL INTEGRIDAD PANELES', c=[chip('MIRILLAS (5)', OKNO, d and 'OK'), chip('MANÓMETROS (9)', OKNO, d and 'OK'), chip('TABLET (1)', OKNO, d and 'NO OK'), oper(d and O)]),
      dict(t='ENVASE PRIMARIO', c=[bus('ARTÍCULO ENVASE PRIMARIO', ART1, d and ART1[2]), txt('LOTE RVB', d and '26111901', True), foto('LOTE PROV. (adjuntar imagen)', d and F('lote_primario_A'))]),
      dict(t='ENVASE SECUNDARIO', c=[bus('ARTÍCULO ENVASE SECUNDARIO', ART1, d and ART1[1]), txt('LOTE RVB', d and '26101901', True), foto('LOTE PROV (adjuntar imagen)', d and F('lote_secundario_A'))]),
      dict(t='ENVASE TERCIARIO', c=[bus('ARTÍCULO ENVASE TERCIARIO', ART3, d and ART3[1]), txt('LOTE RVB', d and '26111604', True), foto('LOTE PROVEEDOR (adjuntar imagen)', d and F('lote_terciario_A'))]),
      dict(t='ACCESORIOS', c=[chip('TAPA', ['METÁLICA', 'PLÁSTICO'], d and 'METÁLICA'), chip('ARO', ['SI', 'NO'], d and 'SI'), chip('PRECINTO', ['NUMERADO', 'ANÓNIMO'], d and 'ANÓNIMO')]),
      dict(t='CONTROL DE INICIO', c=[chip('Estado inicial del filtro', OKNO, d and 'OK'), foto('Estado inicial del filtro (adjuntar foto)', d and F('filtro_inicio_A')), chip('Control de material de envasado', OKNO, d and 'OK'),
        chip('Limpieza de equipos/utensilios', OKNO, d and 'OK'), chip('Control de etiquetado inicial', OKNO, d and 'OK'), foto('Control de etiquetado (adjuntar imagen)', d and F('pegatina_A')),
        chip('Ausencia de etiquetado/material de envasado de producciones previas (etiquetas, bolsas,...)', OKNO, d and 'OK'), oper(d and O)]),
    ]
    def ctrl(n=None, p=''):
        if raro:
            return dict(t='CONTROL DE ENVASADO', c=[num('Nº DE BIDÓN', str(n) if n else ''), hora('HORA', ('2026-12-10 %02d:%02d' % (8 + (n or 1) // 60, (n or 1) % 60)) if n else HOY + ' 06:00', auto=True),
                num('TEMPERATURA PRODUCTO (ºC)', '4.' + str((n // 10) % 5) if n else ''), num('COMPROBACIÓN DE PESO (KG)', p), chip('PESO VERIFICADO', OKNO, 'OK' if n else ''),
                chip('CIERRE DE BOLSA', OKNO, 'OK' if n else ''), num('VELOCIDAD BOMBA (Hz)', '35' if n else ''), oper(O if n else '')])
        return dict(t='CONTROL DE ENVASADO', c=[num('NÚMERO DE ENVASE', str(n) if n else ''), hora('HORA', ('2026-12-10 %02d:%02d' % (8 + (n or 1) // 60, (n or 1) % 60)) if n else HOY + ' 06:00', auto=True),
            num('CAUDAL PASTER 2 (L/h) (FT-01)', '0' if n else '', miles=True), num('TEMPERATURA PASTEURIZACIÓN (ºC) (PCC) TT-02', '0' if n else ''), num('TEMPERATURA ENFRIAMIENTO (ºC) TT-06', '0' if n else ''),
            num('COMPROBACIÓN DE PESO (KG)', p), chip('PESO VERIFICADO', OKNO, 'OK' if n else ''), oper(O if n else '')])
    env = [ctrl(n, pesos[i % len(pesos)]) for i, n in enumerate(nums)] if d else [ctrl()]
    return dict(secs=inicio + env + cierre(d, unfiltro=True))

def asept(d=True, nums=(1, 2, 11, 12, 21, 22, 31, 32)):
    d = d or ''
    r = abierto(bool(d), nums=(1,))
    secs = [s for s in r['secs'] if s['t'] not in ('CONTROL DE ENVASADO', 'CONTROL DE PRESIONES Paster 5 (pulpa)')]
    i = [s['t'] for s in secs].index('CONTROL FINAL')
    def ctrl(n=None, k=0):
        t2 = ['90.2', '90.6', '89.4', '90.7', '89.9', '90.1', '90.3', '89.6'][k % 8]
        return dict(t='CONTROL DE ENVASADO', c=[num('NÚMERO DE ENVASE', str(n) if n else '', False), hora('HORA', '2026-12-10 09:%02d' % (k * 5) if n else HOY + ' 06:00', auto=True),
            num('CAUDAL PASTER 2 (L/h) (FT-01)', ['8500', '8600', '8450', '8550'][k % 4] if n else '', False, miles=True), num('TEMPERATURA PASTEURIZACIÓN (ºC) (PCC) TT-02', t2 if n else '', False),
            num('TEMPERATURA ENFRIAMIENTO (ºC) TT-06', ['17.0', '17.4', '16.6'][k % 3] if n else '', False), num('Tª CABEZAL (ºC) PCC (TT-A01/TT-B01) (>90ºC)', ['100.6', '100.2'][k % 2] if n else '', False),
            chip('CABEZAL', ['CABEZAL B', 'CABEZAL A'], ('CABEZAL A' if n % 2 else 'CABEZAL B') if n else '', False), num('COMPROBACIÓN DE PESO (KG)', ['220.2', '220.1', '220.3'][k % 3] if n else '', False),
            chip('PESO VERIFICADO', OKNO, 'OK' if n else '', False), oper(O if n else '')])
    env = [ctrl(n, k) for k, n in enumerate(nums)] if d else [ctrl()]
    return dict(secs=secs[:i] + env + secs[i:])

def bib(d=True, nums=(1, 31, 61, 91)):
    r = asept(bool(d))
    secs = [s for s in r['secs'] if s['t'] != 'CONTROL DE ENVASADO']
    i = [s['t'] for s in secs].index('CONTROL FINAL')
    def ctrl(n=None, k=0):
        return dict(t='CONTROL DE ENVASADO', c=[num('NÚMERO DE ENVASE', str(n) if n else ''), hora('HORA', '2026-12-10 09:%02d' % (k * 9) if n else HOY + ' 06:00', auto=True),
            num('CAUDAL PASTER 2 (L/h) (FT-01)', '3500' if n else '', miles=True), num('TEMPERATURA PASTEURIZACIÓN (ºC) (PCC) TT-02', ['90.2', '91.0', '89.7'][k % 3] if n else ''),
            num('PRESIÓN TANQUE (PT0101)', ['0.21', '0.30'][k % 2] if n else ''), num('PULSOS', '9700' if n else '', miles=True), num('PESO CAJA (KG)', ['10.2', '10.1', '10.4'][k % 3] if n else ''), chip('PESO VERIFICADO', OKNO, 'OK' if n else ''), oper(O if n else '')])
    env = [ctrl(n, k) for k, n in enumerate(nums)] if d else [ctrl()]
    return dict(secs=secs[:i] + env + secs[i:])

def pet(d=True, horas=('08:00', '09:00', '10:00', '11:00', '12:00')):
    d = d or ''
    A = ['Env0047 BOTELLA rPET 0,5 L GREEN', 'Env0049 TAPON PET 28MM NEGRO', 'Emb0042 CAJA CARTON 12X0,5', 'Emb0047 ETIQUETA ELOA ORIGINAL', 'Cte00010 DADOS ALOE VERA 5MM']
    ini = [
      dict(t='DATOS GENERALES', c=[bus('PRODUCTO', PRODS, d and PRODS[3]), num('LOTE', d and '26121001'), chip('Nº DEP. ORIGEN', ['DEP 2 SM2', 'DEP 3 SM2'], d and 'DEP 2 SM2'), num('CONTENIDO NETO (ml)', d and '500'), num('LÍMITE DE PESO (g)', d and '510'), chip('ALÉRGENO', ['No', 'Si'], d and 'No'), oper(d and O), txt('OBSERVACIONES', d and 'PRODUCTO CON DADOS')]),
      dict(t='CONTROL DE PRESIONES PASTER PET', c=[num('Presión entrada producto (214701 PT-0102)', d and '0.8'), num('Presión agua caliente (214702)', d and '3'), num('Presión salida producto pasteurizado (214703 PT-0103)', d and '1.6'), num('Presión agua de enfriamiento (214704)', d and '1'), oper(d and O)]),
      dict(t='DADOS ALOE VERA', c=[bus('ARTÍCULO DADOS ALOE VERA', A, d and A[4]), txt('LOTE RVB', d and '26051801', True), foto('LOTE PROV. (adjuntar imagen)', d and F('lote_dados_A')), chip('CANTIDAD (CAJAS)', ['SI', 'NO'], d and 'SI')]),
      dict(t='ENVASE PRIMARIO (botella PET)', c=[bus('ARTÍCULO ENVASE PRIMARIO (botella PET)', A, d and A[0]), txt('LOTE RVB', d and '26052502', True), foto('LOTE PROV. (adjuntar imagen)', d and F('lote_botella_A')), chip('¿PALET COMPLETO?', ['SI', 'NO'], d and 'SI'), num('CANTIDAD BOTELLAS CONSUMIDAS', '', False)]),
      dict(t='ENVASE PRIMARIO (tapón)', c=[bus('ARTÍCULO ENVASE PRIMARIO (tapones PET)', A, d and A[1]), txt('LOTE RVB', d and '26052901', True), foto('LOTE PROV. (escanear código)', d and 'http://127.0.0.1:' + PORT + '/foto/1797571200154_89d050d1-ac47-4729-b02a-360eed295e16.photo-17'), chip('¿CAJA COMPLETA?', ['SI', 'NO'], d and 'SI'), num('PESO CAJA INCOMPLETA (g)', '', False)]),
      dict(t='ETIQUETA DE CAJA', c=[foto('ETIQUETA RIVERBEND CAJA TERMINADA (adjuntar imagen)', d and F('caja_terminada_A'))]),
      dict(t='ETIQUETA DE PALET', c=[foto('ETIQUETA RIVERBEND PALET TERMINADO (adjuntar imagen)', d and F('palet_terminado_A'))]),
      dict(t='CONTROL DE INICIO', c=[num('TAMAÑO DEL FILTRO MALLA PRE-PASTER (micras)', d and '200'), chip('ESTADO INICIAL DEL FILTRO MALLA PRE-PASTER', OKNO, d and 'OK'), foto('ESTADO INICIAL DEL FILTRO MALLA PRE-PASTER (adjuntar foto)', d and F('malla_inicio_A')),
        num('TAMAÑO DEL FILTRO METÁLICO LLENADORA (mm)', d and '0.5'), chip('ESTADO INICIAL DEL FILTRO METÁLICO LLENADORA (PCC)', OKNO, d and 'OK'), foto('ESTADO INICIAL DEL FILTRO METÁLICO LLENADORA (adjuntar foto)', d and F('metal_inicio_A')),
        num('TEMPERATURA DE RECIRCULACIÓN PASTER PET', d and '85'), chip('CONTROL DE ETIQUETADO INICIAL', OKNO, d and 'OK'), foto('CONTROL DE ETIQUETADO (adjuntar imagen)', d and F('pegatina_A')), chip('CONTROL DE PRESIÓN AGUA DE LAVADO DE BOTELLAS (PCC9)', OKNO, d and 'OK')]),
    ]
    def ctrl(h=None, k=0):
        return dict(t='CONTROL DE ENVASADO', c=[hora('HORA', '2026-12-10 ' + h if h else HOY + ' 06:00', auto=True), num('TEMPERATURA DEP. ORIGEN', ['6', '6.3'][k % 2] if h else ''), num('CAUDAL PASTER PET (L/h) (FT-0101)', '3000' if h else ''),
            num('TEMPERATURA PASTEURIZACIÓN (ºC) TT-0104', ['94.6', '94.9', '94.4'][k % 3] if h else ''), num('TEMPERATURA SALIDA PASTER (ºC) TT-0109', ['84', '85'][k % 2] if h else ''), num('TEMPERATURA LLENADORA LÍQUIDOS (ºC) (PCC1)', ['83', '84', '83.5'][k % 3] if h else ''),
            num('TEMPERATURA LLENADORA SÓLIDOS (ºC)', '15.6' if h else ''), num('VELOCIDAD LLENADORA PET (B/h)', '2500' if h else ''), num('REGULACIÓN LLENADO SÓLIDOS', '400' if h else ''),
            num('PRESIÓN DE AGUA LAVADORA BOTELLAS (bar) (PCC9)', '2.00' if h else ''), num('VELOCIDAD INVERSOR DE BOTELLAS (PCC1)', '4000' if h else ''), oper(OP[1] if h else '')])
    env = [ctrl(h, k) for k, h in enumerate(horas)] if d else [ctrl()]
    return dict(secs=ini + env + cierre(d))
