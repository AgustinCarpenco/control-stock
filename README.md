# 📦 Control de Stock — NOMA Projects

App para hacer el control de stock de productos de limpieza desde el celular.
Se cargan las cantidades, la app calcula qué hay que pedir y genera el Excel
con el mismo formato que la checklist oficial, más el texto del mail.

Se instala en el celular como una app más y **funciona sin conexión**: lo que
vas contando se guarda en el teléfono, así que si se cae la señal o se cierra
la app, no se pierde nada.

## Qué hay en cada carpeta

```
inventario_noma/
│
├── docs/                    ← LA APP (esta carpeta es la que se publica)
│   ├── index.html           la pantalla
│   ├── estilos.css          los colores y el diseño
│   ├── calculos.js          las cuentas: qué falta, qué pedir, el mail
│   ├── app.js               dibuja la pantalla y arma el Excel
│   ├── sw.js                hace que la app ande sin conexión
│   ├── manifest.json        hace que se instale como app
│   ├── exceljs.min.js       librería que arma el Excel
│   ├── productos.json       los 20 productos (se genera, no se edita a mano)
│   ├── config.js            ← adónde manda el mail (ver "Mandar el mail solo")
│   ├── icono-*.png          el ícono que queda en el celular
│   └── fotos/               copia de fotos/
│
├── productos.xlsx           ← ESTE SÍ SE EDITA: productos, mínimos, ideales
├── fotos/                   la foto de cada producto
├── fotos_originales/        las fotos como salen del celular (.HEIC)
├── fotos_web/               las fotos convertidas, todavía sin asignar
│
├── enviar_mail.gs           el que manda el mail, va pegado en Google
│
├── construir_maestro.py     rehace productos.xlsx desde cero
├── convertir_fotos.py       pasa las fotos del celular a .jpg chicos
├── generar_datos.py         pasa el Excel y las fotos a docs/
├── generar_iconos.py        dibuja el ícono de la app (el logo de NOMA)
│
├── probar.js                comprueba que las cuentas den bien
└── probar_sw.mjs            comprueba que aguante quedarse sin señal
```

## Para verla

```bash
python3 -m http.server 8777 --directory docs
```

Y entrar a http://localhost:8777

Para verla en el celular, con los dos en la misma WiFi: buscá la IP de la
computadora con `ipconfig getifaddr en0` y entrá desde el celular a
`http://ESA-IP:8777`.

## Para comprobar que todo sigue bien

```bash
node probar.js      # las cuentas y los datos (31 comprobaciones)
node probar_sw.mjs  # que la app aguante quedarse sin señal (12 comprobaciones)
```

Si alguna sale con ✗, algo se rompió. No hace falta instalar nada.

El segundo es importante: comprueba que si algo falla al guardar la app en
el celular (se corta la señal, una foto no baja, vence la sesión del login)
la app siga abriendo con lo que ya tenía guardado, en vez de quedar rota.

## Cambiar productos, mínimos o ideales

1. Abrir `productos.xlsx` (hoja **Productos**) y editar.
2. `python3 generar_datos.py`
3. `node probar.js` para confirmar que quedó bien.

## Agregar la foto de un producto

1. Copiar las fotos del celular a `fotos_originales/`.
2. `python3 convertir_fotos.py` → quedan en `fotos_web/`.
3. Mirar cuál es cuál y copiarla a `fotos/` con el nombre que figura en la
   columna **Foto** del Excel. Por ejemplo:
   ```bash
   cp fotos_web/IMG_2050.jpg fotos/rinse-aid.jpg
   ```
4. `python3 generar_datos.py`

Si un producto todavía no tiene foto, la app muestra un 📦 y anda igual.

Ojo con dos nombres que no coinciden con la etiqueta del envase:

- **Ultraclean ECO** → el bidón dice *PrimeSource · Maskinopvask u/klor Alu*.
  Además la checklist lo anota como 20L y el envase es de 10 L.
- **Red / Blue pill Rational** → las etiquetas dicen *Cleaner tab P-free*
  (la roja) y *Care tabs* (la azul).

## De dónde salen los datos

De la checklist oficial **NOMA PROJECTS · Edition 1 · Validation 14-07-2026**
(la foto está en `fotos_originales/IMG_2016.HEIC`). Son 20 productos.

El Excel que genera la app copia ese formato: mismo encabezado, mismas
columnas, y las filas que están por debajo del mínimo salen en rojo.

## El logo

La casita de NOMA aparece en dos lados: el ícono que queda en la pantalla del
celular y el encabezado de la app.

El logo original (`fotos_originales/logo_noma.jpg`) mide 200x200 px, muy chico
para el ícono de 512. Así que en vez de agrandarlo —que se vería borroso— está
vuelto a dibujar con sus mismas medidas, en dos lados:

- `generar_iconos.py`, para las cuatro imágenes del ícono. Correr
  `python3 generar_iconos.py` si alguna vez cambia el diseño.
- `docs/index.html`, dentro del `<svg class="logo">` del encabezado. Va escrito
  ahí adentro a propósito: es un archivo menos que bajar, que es un problema
  menos cuando no hay señal.

Si el logo llega a cambiar, hay que tocar los dos.

## Mandar el mail solo

Al terminar el control, la app puede mandarle el mail al jefe con el Excel
adjunto, sin abrir la app de Mail ni copiar nada.

Hace falta configurarlo una vez. **Mientras no esté configurado la app anda
igual**: en vez del casillero para enviar muestra el texto para copiar y
pegar, como siempre.

Un teléfono no puede mandar un mail solo. Por eso el envío lo hace un script
que vive en Google (`enviar_mail.gs`) y manda desde tu propia cuenta.

### Los pasos

1. Abrir [script.google.com](https://script.google.com) → **Nuevo proyecto**.
2. Borrar lo que venga y pegar todo el contenido de `enviar_mail.gs`.
3. En la línea de `CLAVE`, cambiar el texto por una clave larga inventada.
   No es una contraseña seria: sirve para que si alguien averigua la
   dirección del script, igual no pueda usarla para mandar mails.
4. **Implementar → Nueva implementación** → tipo **Aplicación web**.
   - *Ejecutar como*: **Yo**
   - *Quién tiene acceso*: **Cualquier usuario**
5. Google pide permiso para mandar mails en tu nombre. Hay que dárselo.
6. Copiar la dirección que queda, la que termina en `/exec`.
7. Pegarla en el navegador. Tiene que contestar
   `{"ok":true,"mensaje":"El enviador de mails está andando."}`.
   Si contesta otra cosa, algo del paso 4 quedó mal.
8. Llenar `docs/config.js` con esa dirección, la misma clave del paso 3, y el
   mail del jefe.
9. `git push`. Listo.

Lo de *Cualquier usuario* del paso 4 suena peor de lo que es: sin la clave el
script no manda nada, y la clave sólo está adentro de la app, que está detrás
de Cloudflare Access.

### Si algo falla

La app avisa en la misma pantalla y **nunca pierde el conteo**: se puede
reintentar, o descargar el Excel y mandarlo a mano.

| Lo que dice | Qué pasó |
|---|---|
| Sin señal | Estás sin conexión. El envío necesita internet. |
| No se pudo hablar con Google | La señal, o la dirección de `config.js` mal escrita. |
| La clave no coincide | La de `config.js` y la de `enviar_mail.gs` son distintas. |

Ojo con una: si algún día editás el script en Google, hay que hacer **Nueva
implementación** otra vez. Si sólo guardás, la dirección `/exec` sigue
sirviendo la versión vieja.

Gmail deja mandar 100 mails por día, así que no es un problema acá.

## Dónde está publicada

En https://control-stock.agustin-carpenco.workers.dev, en Cloudflare.
Se publica sola con cada `git push`: `wrangler.jsonc` le dice que la app
está en `docs/`.

## Lo que falta

- [ ] Recortarles el fondo a todas las fotos para que quede sólo el
      envase. Además de quedar más prolijo, evita que se vea el depósito
      de fondo en la página publicada.
- [ ] Configurar el Apps Script para que el mail salga solo (los pasos están
      en "Mandar el mail solo"). El código ya está hecho y probado; falta
      publicarlo en tu cuenta de Google y llenar `docs/config.js`.

Ya hechos: el login, la publicación, el tag NFC y las fotos de los 20
productos.

## Sobre la privacidad

El repositorio es **privado**: el código, el Excel y las fotos no se ven
desde afuera.

La app publicada está detrás de **Cloudflare Access**: entra sólo quien
figure en la lista de mails autorizados, con un código de un solo uso.
Además lleva `noindex` y `robots.txt`, así que no aparece en buscadores.

`fotos_originales/` no se sube nunca: ahí está la foto de la checklist
original, que se queda sólo en la computadora.

## Sobre el iPhone

Dos cosas de iOS que conviene tener presentes:

**El tag NFC abre el navegador, no la app instalada.** iOS no sabe mandar
un link a una app de la pantalla de inicio. Y como las dos guardan los
datos por separado, conviene usar siempre la misma puerta de entrada: o
el tag, o el ícono, pero no las dos.

**Tiene que ser Safari.** Chrome en iPhone no soporta el mecanismo que
hace funcionar la app sin conexión — Apple sólo lo habilita en Safari y
en las apps instaladas. Si el navegador por defecto es Chrome, la app
anda pero no abre sin señal. En Android no pasa nada de esto.
