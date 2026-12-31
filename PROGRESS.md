# Progreso

Qué anda, cómo se comprobó y qué falta probar. Se actualiza al cerrar cada tarea. Lo que dice "no probado" no está probado, aunque los tests pasen.

Qué tiene que hacer la app: [docs/PLAN.md](docs/PLAN.md). Detalle de la iteración 1: [la spec](docs/superpowers/specs/2026-10-30-iteracion-1-design.md). Detalle de la iteración 2: [la spec](docs/superpowers/specs/2026-11-04-vocabulario-escucha-design.md).

## Dónde estamos

- **Iteración 0:** cerrada y probada en el iPhone el 2026-10-30.
- **Iteración 1:** en `main` desde el 2026-11-03 (PR #4), con arreglos y mejoras en los PR #5, #7, #8 y #9. Publicada en Pages. Ya se usó: un backup del 3/11 trae 65 respuestas y 8 fallos, y los PR #7 a #9 salen de auditarlo. **La lista de pruebas en el iPhone sigue sin hacerse** (ver "No probado").
- **Iteración 2** (vocabulario + escucha): en `main` (PR #25). Trae SRS con `ts-fsrs`, escalera de 3 niveles por palabra, tarjetas en los grupos, dictado con TTS, situaciones en modo escucha, botón "Ahora no puedo escuchar", 🔊 al acertar e imágenes OpenMoji. **Falta probarla en el iPhone.**
- **Iteración 3** (test de nivel y A1 u. 2–4): las unidades 2, 3 y 4 están completas y en `main` (PR #27). **El test de nivel no está empezado.**
- **Iteración 4** (A1 completo): las unidades 5 y 6 están completas y en `main` (PR #27). De las unidades 7 a 12 el plan no define los temas, y con la 6 ya está cubierta la gramática que lista para A1: se decidió pasar a A2.
- **Iteración 5** (A2, 1.ª mitad): empezada; las unidades 1 a 5 están en `main` y la 6, completa, sin publicar. El currículo define A2 en 7 unidades de 2 temas; **las unidades 1 a 6 están completas**, y la 7 figura en el mapa como próxima. De la iteración no están empezados picture-story, describe ni el examen de salida de A1.

## Anda

Iteraciones 1 y 2, comprobadas el 2026-11-08 sobre `spec/vocabulario-escucha`; iteración 3, el 2026-12-25 sobre `feat/a1-unidades-2-4`.

**Iteración 0** (probado en el iPhone el 2026-10-30)
- La app se instala desde el ícono y el almacenamiento es persistente.
- Funciona en modo avión.
- La voz alemana suena con la voz predeterminada del sistema. Si se fuerza otra voz de la lista, iOS puede dar `synthesis-failed`. En modo silencio no suena y no da error.
- LanguageTool responde desde el teléfono. Sin red da "Load failed", y eso es lo esperado.

**Iteración 1** (comprobado con tests y CI, no en el iPhone)
- Contenido: temas 1 a 3 de A1 u. 1 (*sein* y W-Fragen, Artikel und Genus, Akkusativ), con la escalera de 5 escalones. `tools/validate.py` da ok y `data/` está al día con `content-src/`.
- Motor: chequeo de ítems cerrados, feedback que nombra la regla sin mostrar la forma, mastery y scheduler.
- Arreglos y mejoras del uso real (PR #7 a #9; probados en la app local a 375×812, no en el iPhone):
  - Las respuestas aceptan la ü compuesta y la descompuesta. El registro guarda el texto de las respuestas escritas falladas.
  - Si el error está en otra palabra, el feedback no culpa al tema: dice que lo que practica el ejercicio está bien y subraya lo que difiere, en todas las frases escritas.
  - En el buscador de errores, tocar una palabra correcta muestra la regla del ítem.
  - El reloj de cada ejercicio se pausa con la app en segundo plano, y el cierre del grupo registra además `activeMs` (tiempo neto sin segundo plano).
  - Voz pregrabada (Piper, voz mediana de Thorsten) en 🔊 y dictado: 3703 audios (62 MB) para A1 u1–6, A2 u1–6 y todo el léxico. Al abrir un grupo se bajan los de su unidad y los del léxico (12 a 23 MB la primera vez) y quedan para usar sin conexión. Una frase sin audio usa la voz del sistema. Se generan en la Mac con `tools/build_audio.py`, después de cambiar frases o palabras. Con A1 u1 anda en el iPhone (2026-12-31); el resto, probado en Chrome con y sin conexión.
  - 🔊 en el ejemplo del feedback, el glosario y el modelo de la escritura, con la voz predeterminada.
  - Generador de *sein* × persona: 24 huecos en los escalones 3 y 4 del tema 1, con un diagnóstico que nombra la persona de lo escrito.
- Escritura: corregida con LanguageTool y `lt-map`. Sin red, queda pendiente.
  - Palabras aceptadas (`accepted_words` en `content-src/lt-map.yaml`, unas 150 entre nombres, ciudades y marcas): si LanguageTool las marca como mal escritas, no cuentan. Probado con LanguageTool local el 2026-11-07: *Matías* ya no da error, *Hauss* sí. Sale del backup del 7/11, donde la ortografía de nombres trabó la escritura del tema 1.
- Corrector de gramática con LLM (`proxy/`, Claude Haiku 5.5):
  - El Worker está publicado (`ALLOWED_ORIGINS` incluye GitHub Pages y `http://localhost:8000`). Un GET sin origen recibe 403, como corresponde.
  - El bench dio 0 falsos positivos en 22 textos correctos y detectó 21 de 21 errores, con 3,3 s de latencia máxima (según el PR #4; no se volvió a correr).
- UI: inicio, mapa, tema, grupo, ficha, glosario, escritura y ajustes, con la identidad A1 "cuaderno sereno". Se revisó con web-design-guidelines.

**Iteración 2** (comprobado con tests, LanguageTool local y humo E2E en Chromium a 375×812; no en el iPhone)
- SRS de vocabulario (`ts-fsrs` vendorizado, esquema de backup v2 y carga inicial `seedSrs` del campo `hostel`).
- Escalera de 3 niveles por palabra (reconocer, producir con artículo/infinitivo, usar en contexto con diagnóstico de persona en verbos y caso/género en sustantivos).
- Tarjetas intercaladas en los grupos (hasta 3 vencidas en escalones 1–4, respetando la regla 1 y excluyendo las del glosario del mismo grupo).
- Escucha: dictado con TTS (reconociendo sustantivos, plurales y formas verbales conjugadas del léxico), situaciones ya vistas en modo escucha, botón "Ahora no puedo escuchar" y 🔊 de la frase al acertar un ítem cerrado.
- Imágenes OpenMoji (56 SVG con crédito CC BY-SA 4.0 en `data/credits.json` y en Ajustes; copiadas a `_site/` en la CI y cacheadas en `sw.js`).
- Tests: 290 de JS, 31 de Python, humo E2E headless (`node tools/e2e_smoke.mjs`, 146 archivos en caché del SW, 0 errores y 0 404) y `tools/check.sh` en verde.
- Tests: 226 de JS y 27 de Python pasan en local (2026-11-07). La CI de `main` (con LanguageTool sobre los 827 textos en alemán del contenido) dio verde el 2026-11-04.

**Iteración 3, unidades 2 a 4** (comprobado con tests, LanguageTool local y la app a 375×812; no en el iPhone)
- Contenido: 6 temas con los 5 escalones. Unidad 2: presente regular y V2, presente irregular. Unidad 3: pregunta sí/no con *nicht* y *kein*, posesivos. Unidad 4: modales, verbos separables. Suma 6 campos de léxico y 12 plantillas de verbos (72 huecos generados).
- Recorrido automático en el navegador: los 24 escalones cerrados respondidos bien dan 100 %; 5 respondidos mal marcan los errores. El escalón 5 (escritura) solo se abrió: no se mandó ningún texto a corregir.
- Las 715 respuestas aceptadas y errores anotados de las unidades 2 a 4 se corrigen como corresponde.
- Motor:
  - al terminar una unidad, el inicio y el fin de grupo sugieren la siguiente;
  - generador de verbos en presente × persona, y verbos separables en `morph.js` (`prefix`);
  - posesivos, negación, prefijos y orden de palabras cuentan como error del tema (`classify.js`);
  - en irregulares, modales y separables (`umlaut: true` en el currículo), la diéresis del verbo se exige: *fahrt* por *fährt* ya no pasa. Se siguen aceptando *faehrt* y *Tur* por *Tür*.
- Tests: 343 de JS y 33 de Python. LanguageTool sin avisos en 1945 textos.
- Humo E2E: `tools/e2e_smoke.mjs` sin cambios falla de forma intermitente en la Mac ("Inspected target navigated or closed"): la app se recarga sola cuando el Service Worker toma el control por primera vez, y a veces eso corta la prueba. Una copia que espera 4 s antes de evaluar da ok (281 archivos en caché, 0 errores, 0 404). Con Node 20 hace falta `CHROME_BIN` y `node --experimental-websocket`.

**Iteración 4, unidades 5 y 6** (comprobado con tests, LanguageTool local y la app a 375×812 el 2026-12-25; no en el iPhone)
- Contenido: 4 temas con los 5 escalones. Unidad 5: imperativo, preposiciones de tiempo y lugar. Unidad 6: *und/aber/oder/denn*, Perfekt de verbos frecuentes. Suma 4 campos de léxico (anweisungen, stadt, wetter, urlaub) y 12 plantillas (54 huecos generados).
- Recorrido automático en el navegador: los 16 escalones cerrados respondidos bien dan 100 % y respondidos mal marcan los errores. El escalón 5 solo se abrió.
- Las 1157 respuestas aceptadas y errores anotados de las unidades 2 a 6 se corrigen como corresponde.
- Motor:
  - generador de imperativo × destinatario (*du*, *ihr*, *Sie*), con un diagnóstico que dice a quién le habla la forma escrita (`generators/imperativ.js`, `imperative` en `morph.js`);
  - participios en el léxico (`partizip`);
  - una coma de más o de menos se acepta con aviso, en todas las unidades (`normalize.js`);
  - preposiciones, conectores y orden del Perfekt cuentan como error del tema (`classify.js`).
- Tests: 348 de JS y 33 de Python. LanguageTool sin avisos en 2546 textos.

**Iteración 5, A2 unidades 1 y 2** (comprobado con tests, LanguageTool local y la app a 375×812 el 2026-12-25; no en el iPhone)
- Contenido: 4 temas con los 5 escalones. Unidad 1: Perfekt completo (separables, sin *ge-*, cambios de estado con *sein*), Präteritum de *sein*, *haben* y modales. Unidad 2: Dativ de artículos y posesivos con preposiciones, pronombres y verbos con Dativ. Suma 4 campos de léxico (fest, kindheit, umzug, geschenke) y 10 plantillas (89 huecos generados).
- Recorrido automático en el navegador: los 16 escalones cerrados respondidos bien dan 100 % y respondidos mal marcan los errores. El escalón 5 solo se abrió.
- Las 1558 respuestas aceptadas y errores anotados de A1 u. 2 a 6 y A2 u. 1 y 2 se corrigen como corresponde.
- Motor:
  - Dativ en los artículos y Präteritum en `morph.js`; generadores de participios y de Präteritum × persona;
  - el diagnóstico nombra el Dativ y avisa si se escribió el presente en lugar del pasado;
  - *konnte* y *könnte* no se confunden: la diéresis se exige;
  - el mapa agrupa los temas por nivel.
- Tests: 354 de JS y 33 de Python. LanguageTool sin avisos en 3143 textos. Humo E2E (copia que espera 4 s): 288 archivos en caché, 0 errores, 0 404.

**Iteración 5, A2 unidad 3** (comprobado con tests, LanguageTool local y la app a 375×812 el 2026-12-25; no en el iPhone)
- Contenido: 2 temas con los 5 escalones: Wechselpräpositionen (dónde y adónde) y *stellen/stehen*, *legen/liegen*, *setzen/sitzen*, *hängen*. Suma 2 campos de léxico (moebel, ordnung) y 4 plantillas (40 huecos generados).
- Recorrido automático: los 8 escalones cerrados respondidos bien dan 100 % y respondidos mal marcan los errores. El escalón 5 solo se abrió.
- Las 1759 respuestas aceptadas y errores anotados de A1 u. 2 a 6 y A2 u. 1 a 3 se corrigen como corresponde.
- Motor: en estas preposiciones el diagnóstico nombra la pregunta (*Wo?* / *Wohin?*), no la preposición; una plantilla puede fijar su `tag`.
- Tests: 356 de JS y 33 de Python. LanguageTool sin avisos en 3413 textos.

**Iteración 5, A2 unidad 4** (comprobado con tests, LanguageTool local y la app a 375×812 el 2026-12-26; no en el iPhone)
- Contenido: 2 temas con los 5 escalones: subordinadas con *weil*, *dass* y *wenn*, y preguntas indirectas con *deshalb* y *trotzdem*. Suma 2 campos de léxico (arbeit, fundbuero) y 5 plantillas (24 huecos generados).
- Recorrido automático: los 8 escalones cerrados respondidos bien dan 100 % y respondidos mal marcan los errores. El escalón 5 solo se abrió.
- Las 1980 respuestas aceptadas y errores anotados de A1 u. 2 a 6 y A2 u. 1 a 4 se corrigen como corresponde.
- Motor: generador `nebensatz`, que muestra la oración suelta y pide la subordinada; el orden de la oración suelta se corrige con su propia regla.
- Tests: 359 de JS y 33 de Python. LanguageTool sin avisos en 3696 textos. Humo E2E (copia que espera 4 s): 291 archivos en caché, 0 errores, 0 404.

**Iteración 5, A2 unidad 5** (comprobado con tests, LanguageTool local y la app a 375×812 el 2026-12-26; no en el iPhone)
- Contenido: 2 temas con los 5 escalones: reflexivos, y verbos con preposición (cuál va, con qué caso y *worauf* / *auf wen*). Suma 2 campos de léxico (routine, liebe) y 9 plantillas.
- Recorrido automático: los 8 escalones cerrados respondidos bien dan 100 % y respondidos mal marcan los errores. El escalón 5 solo se abrió.
- Las 2161 respuestas aceptadas y errores anotados de A1 u. 2 a 6 y A2 u. 1 a 5 se corrigen como corresponde.
- Motor: generador `reflexiv`, un pronombre por persona; cada pronombre equivocado dice de quién es, o que es del otro caso.
- Feedback: tras un error se ve siempre lo que respondiste (la frase ordenada, la opción elegida, el hueco dentro de su frase, la palabra tocada y tu corrección), sin la solución.
- Tests: 368 de JS y 33 de Python. LanguageTool sin avisos en 3976 textos. Humo E2E (copia que espera 4 s): 293 archivos en caché, 0 errores, 0 404.

**Iteración 5, A2 unidad 6** (comprobado con tests, LanguageTool local y la app a 375×812 el 2026-12-31; no en el iPhone)

- Contenido: 2 temas con los 5 escalones: comparativo, *als* / *so … wie* y superlativo con *am*; adjetivo tras *der*, tras *ein* y en Dativ y plural con artículo. Suma 2 campos de léxico (vergleich, flohmarkt) y 7 plantillas (50 huecos generados). Los adjetivos entran al léxico como tipo nuevo, con comparativo y superlativo.
- Recorrido automático: los 8 escalones cerrados respondidos bien dan 100 % y respondidos mal marcan los errores. El escalón 5 solo se abrió.
- Las 2358 respuestas aceptadas y errores anotados de A1 u. 2 a 6 y A2 u. 1 a 6 se corrigen como corresponde.
- Motor: generadores `steigerung` y `adjektiv`; cada error dice si falló la vocal, el grado, el caso o el género, sin dar la forma. *großer* por *größer* y *den rote* por *den roten* cuentan como error del tema, no de tipeo.
- Voz: 238 audios nuevos; ninguna frase ni palabra que la app pueda leer queda sin audio. La pronunciación no se escuchó.
- Tests: 371 de JS y 33 de Python. LanguageTool sin avisos en 4258 textos. Humo E2E (copia que espera 4 s): 297 archivos en caché, 0 errores, 0 404.

## No probado

- **Las unidades 2 a 6 de A1 y las 1 a 6 de A2 en el iPhone, y su escritura con red.** El corrector con LLM no tiene categorías para posesivos, negación, modales, separables, imperativo, preposiciones, conectores, Perfekt, Präteritum, Dativ, Wechselpräpositionen, verbos de posición, subordinadas, preguntas indirectas, reflexivos, verbos con preposición, comparativo, superlativo ni adjetivos tras artículo: hasta agregarlas en `proxy/`, esos errores pueden pasar y la checklist pide revisarlos a mano.
- **Las palabras nuevas de esas unidades no tienen imagen.**

- **Las pruebas de las iteraciones 1 y 2 en el iPhone:**
  - recorrer un grupo entero, respondiendo bien y mal;
  - que el progreso sobreviva a cerrar la app y a un export/import (v1 → v2);
  - la escritura con red (la corrección tiene que llegar en menos de 5 s);
  - la escritura en modo avión (tiene que quedar pendiente y corregirse al volver la red);
  - que suenen las tarjetas de escucha, los dictados, las situaciones en modo escucha y el 🔊 al acertar;
  - que "Ahora no puedo escuchar" apague el audio del resto del grupo sin bajar el puntaje;
  - que las imágenes OpenMoji carguen en modo avión.
  - que suene el 🔊 nuevo y que aparezcan los huecos generados de *sein* al rehacer un escalón;
  - que la escritura del tema 1 (escalón 5) pase con nombres propios. Si falta una palabra, el próximo backup la muestra en el texto de la escritura fallada.
- **El corrector con Gemini:** se puede activar con `PROVIDER`, pero nunca se probó contra la API real.
- **Límites conocidos:**
  - `ms` del grupo sigue guardando el tiempo total de pared (`end - start`), pero ahora `activeMs` guarda aparte la suma neta sin segundo plano.
  - W-Fragen evalúa el orden, no una palabra, así que su feedback siempre muestra su regla, aunque el error esté en otra palabra.
  - El generador de *sein* y el de verbos de nivel 3 no usan *sie*/*Sie* sueltos como sujeto, porque al comienzo de la frase son ambiguos (la tercera del plural usa *Tom und Lea*).
  - LanguageTool no marca errores de artículo en Akkusativ (*Ich habe ein Hund.*). Los cubre el corrector con LLM; si el Worker no responde, ese error pasa.

## Cómo comprobarlo

```bash
docker run -d --rm -p 8010:8010 erikvl87/languagetool
tools/check.sh
node tools/e2e_smoke.mjs
```

`check.sh` es lo mismo que corre la CI: arma `data/`, valida el contenido, corre los tests de Python y de JS, y pasa el alemán por LanguageTool. `e2e_smoke.mjs` abre la PWA en Chromium headless a 375×812 y comprueba el Service Worker y las rutas principales.

Sin Docker, solo los tests:

```bash
node --test tests/
python3 -m unittest discover -s tests -p '*_test.py'
```

En el navegador: `python3 -m http.server 8000` y abrir `http://localhost:8000` con ancho de iPhone (375×812). El panel de navegador de Claude no registra el service worker, así que el modo avión solo se prueba en el teléfono.

## Siguiente

1. Publicar A2 u. 6 y probar en el iPhone todo lo nuevo desde A1 u. 2, con la lista de "No probado".
2. Agregar al Worker las categorías que faltan de A1 u. 2 a 6 y A2 u. 1 a 6 (ver "No probado"), con casos nuevos en el bench, y redesplegarlo (`cd proxy && npm run deploy`).
3. Test de nivel, lo que falta de la iteración 3.
4. A2 u. 7 (los temas ya están en `content-src/curriculum.yaml`) y pictogramas para las palabras nuevas. Queda para después un repaso de vocabulario de A1.
