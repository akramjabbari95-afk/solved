# Pruebas de Solved Hub

Una copia simulada de Solved (misma forma de lista, tarjetas, buscadores, guardado y "Añadir sección") y un Chrome que la maneja como en la tablet.
No toca Solved de verdad ni GitHub.

    pip install playwright pillow && playwright install chromium
    python3 t2_abierto.py            # grabar un parte de abierto y duplicarlo
    python3 t2_abierto.py lento      # lo mismo con la página lenta
    python3 t3_formatos.py           # secuencias: abierto, bicabezal, BIB, PET, casillas raras, 1-2-3-4
    python3 t1_pin.py                # PIN
    python3 t4_pet.py                # PET: banco de filtros, pegatina, cierre
    python3 t5_varios.py             # corregir un dato, parar, presets de la 7.16, GitHub
    python3 t6_para.py               # parar con un envase a medias y seguir
    python3 t7_formas.py             # la lista de secciones con distintas formas de página
    python3 t8_preset_viejo.py       # rellenar con presets grabados con la 7.16
    python3 t10_gestor_pin.py        # pantalla principal (gestor.js) con PIN y marcador nuevo
    python3 t11_pet_horas.py         # PET: un control cada 60 minutos desde el primero, y solo en los PET
    python3 t12_horas_envases.py     # bidones: horas de hoy, cambio de día, controles puestos a mano

Cada línea sale como OK o MAL. `SCRIPT=ruta` prueba otro archivo y `PORT=8102` permite lanzar varias a la vez.
