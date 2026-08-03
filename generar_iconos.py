"""
Genera los íconos de la app (el cuadradito que queda en la pantalla del celular).

Ejecutar sólo si cambia el diseño del ícono:  python3 generar_iconos.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

DOCS = Path(__file__).parent / "docs"
AZUL = (31, 78, 120)
BLANCO = (255, 255, 255)

FUENTES = [
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]


def fuente(tam: int) -> ImageFont.FreeTypeFont:
    for ruta in FUENTES:
        if Path(ruta).exists():
            try:
                return ImageFont.truetype(ruta, tam)
            except OSError:
                continue
    return ImageFont.load_default()


def icono(lado: int, margen: float = 0.0) -> Image.Image:
    """Cuadrado azul con una 'N' blanca. margen>0 deja aire para el recorte
    circular que hace Android (íconos 'maskable')."""
    img = Image.new("RGB", (lado, lado), AZUL)
    d = ImageDraw.Draw(img)

    escala = 1 - margen
    tam = int(lado * 0.50 * escala)
    f = fuente(tam)

    alto_barra = max(2, int(lado * 0.035 * escala))
    hueco = int(lado * 0.055 * escala)

    caja = d.textbbox((0, 0), "N", font=f)
    ancho_n = caja[2] - caja[0]
    alto_n = caja[3] - caja[1]

    # La letra y el subrayado se centran como un solo bloque.
    alto_bloque = alto_n + hueco + alto_barra
    top_bloque = (lado - alto_bloque) / 2

    d.text((( lado - ancho_n) / 2 - caja[0], top_bloque - caja[1]), "N", font=f, fill=BLANCO)

    ancho_barra = int(ancho_n * 0.92)
    izq = (lado - ancho_barra) // 2
    top = int(top_bloque + alto_n + hueco)
    d.rounded_rectangle(
        [izq, top, izq + ancho_barra, top + alto_barra],
        radius=alto_barra // 2,
        fill=BLANCO,
    )
    return img


def main() -> None:
    DOCS.mkdir(exist_ok=True)
    for lado, nombre, margen in [
        (180, "icono-180.png", 0.0),
        (192, "icono-192.png", 0.0),
        (512, "icono-512.png", 0.0),
        (512, "icono-512-maskable.png", 0.22),
    ]:
        icono(lado, margen).save(DOCS / nombre, "PNG", optimize=True)
        print(f"✓ docs/{nombre}")


if __name__ == "__main__":
    main()
