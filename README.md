# 📦 Control de Stock — Fase 1

App móvil para hacer el control de stock, calcular qué pedir y generar
el Excel + mail para el jefe automáticamente.

## Estructura
```
proyecto/
├── app.py            ← la app (Streamlit)
├── productos.xlsx    ← archivo maestro: productos, mínimos, ideales, fotos
├── fotos/            ← imágenes de los productos (.jpg)
├── controles/        ← acá se guarda cada control realizado
└── requirements.txt
```

## Cómo ejecutarla (en VS Code)
1. Abrir la carpeta del proyecto en VS Code.
2. En la terminal:
   ```
   pip install -r requirements.txt
   streamlit run app.py
   ```
3. Se abre en el navegador en `http://localhost:8501`.

## Verla en el celular (misma WiFi)
Al ejecutar `streamlit run app.py`, la terminal muestra una **Network URL**
(ej: `http://192.168.1.34:8501`). Abrí esa dirección en el navegador del
celular y listo.

## Asignar fotos a productos
En `productos.xlsx`, columna **"Foto (nombre de archivo)"**, escribí el
nombre del archivo que está en la carpeta `fotos/` (ej: `IMG_2005.jpg`).
Si un producto no tiene foto, la app muestra un ícono 📦.

## Flujo de uso
1. Abrís la app → aparecen todos los productos con su foto.
2. Cargás cuántos hay de cada uno → la app te avisa al instante si está
   bajo mínimo (rojo) o si hay que pedir (amarillo).
3. Ponés tu nombre → **Finalizar control**.
4. La app genera:
   - El Excel del control (mismo formato que la planilla original) en `controles/`
   - El mail redactado en inglés listo para copiar y enviar.

## Próximas fases
- **Fase 2:** publicar online (Streamlit Cloud) + tag NFC.
- **Fase 3:** envío automático del mail y sincronización con el Excel del jefe.
