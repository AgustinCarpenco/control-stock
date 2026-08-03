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
│   ├── icono-*.png          el ícono que queda en el celular
│   └── fotos/               copia de fotos/
│
├── productos.xlsx           ← ESTE SÍ SE EDITA: productos, mínimos, ideales
├── fotos/                   la foto de cada producto
├── fotos_originales/        las fotos como salen del celular (.HEIC)
├── fotos_web/               las fotos convertidas, todavía sin asignar
│
├── construir_maestro.py     rehace productos.xlsx desde cero
├── convertir_fotos.py       pasa las fotos del celular a .jpg chicos
├── generar_datos.py         pasa el Excel y las fotos a docs/
├── generar_iconos.py        dibuja el ícono de la app
│
└── probar.js                comprueba que las cuentas den bien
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

## De dónde salen los datos

De la checklist oficial **NOMA PROJECTS · Edition 1 · Validation 14-07-2026**
(la foto está en `fotos_originales/IMG_2016.HEIC`). Son 20 productos.

El Excel que genera la app copia ese formato: mismo encabezado, mismas
columnas, y las filas que están por debajo del mínimo salen en rojo.

## Lo que falta

- [ ] Sacar las fotos de: Rinse aid, P3-oxonia active S, Mip HP,
      Stabicip OXI, Horolith N2, Ultraclean ECO, Dishwash salt,
      Drain cleaner, Red pill Rational, Blue pill Rational
- [ ] Recortarles el fondo a todas las fotos para que quede sólo el
      envase. Además de quedar más prolijo, evita que se vea el depósito
      de fondo en una página que está publicada en internet.
- [ ] Poner un login adelante (Cloudflare Access) para que entre sólo
      quien queramos
- [ ] Que el mail salga solo (Google Apps Script)
- [ ] Grabar el tag NFC

## Sobre la privacidad

El repositorio es **privado**: el código, el Excel y las fotos no se ven
desde afuera. La app publicada sí es accesible para quien tenga la
dirección, pero lleva `noindex` y `robots.txt`, así que no aparece en
ningún buscador. El paso que falta para cerrarla del todo es el login.

`fotos_originales/` no se sube nunca: ahí está la foto de la checklist
original, que se queda sólo en la computadora.
