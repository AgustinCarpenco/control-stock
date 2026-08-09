"""
Genera los íconos de la app (el cuadradito que queda en la pantalla del celular).

Es el logo de NOMA: la casita blanca sobre el cuadrado azul. En vez de agrandar
la foto del logo —que es chica y se vería borrosa— se vuelve a dibujar acá con
las medidas del original, así sale nítido en cualquier tamaño.

Ejecutar sólo si cambia el diseño del ícono:  python3 generar_iconos.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

DOCS = Path(__file__).parent / "docs"
AZUL = (13, 47, 144)      # el azul del logo, medido sobre fotos_originales/logo_noma.jpg
BLANCO = (255, 255, 255)

# El logo original mide 200x200 px. Estos son los vértices del contorno de la
# casita sobre esa cuadrícula, en el orden en que se recorren. Se dibuja de una
# sola pasada: la puerta es un hueco del mismo contorno, no una figura aparte.
LADO_ORIGINAL = 200
CASA = [
    ( 91,  58),  # techo: la punta va cortada plana, este es el lado izquierdo
    (109,  58),  # techo: el lado derecho de esa punta
    (137,  92),  # alero derecho
    (137, 137),  # esquina de abajo a la derecha
    (108, 137),  # puerta: jamba derecha, abajo
    (108, 108),  # puerta: jamba derecha, arriba
    ( 92, 108),  # puerta: jamba izquierda, arriba
    ( 92, 137),  # puerta: jamba izquierda, abajo
    ( 63, 137),  # esquina de abajo a la izquierda
    ( 63,  92),  # alero izquierdo, y de acá vuelve a la punta del techo
]


def icono(lado: int, margen: float = 0.0) -> Image.Image:
    """Cuadrado azul con la casita blanca.

    margen>0 achica la casita para dejar aire: Android recorta los íconos
    'maskable' en redondo y se comería las puntas.

    Se dibuja 4 veces más grande y después se achica, porque Pillow traza los
    polígonos con el borde escalonado. Al achicar, los diagonales del techo
    quedan suaves."""
    escala = 4
    grande = lado * escala
    img = Image.new("RGB", (grande, grande), AZUL)

    paso = grande / LADO_ORIGINAL * (1 - margen)
    centro = grande / 2
    puntos = [
        (centro + (x - LADO_ORIGINAL / 2) * paso,
         centro + (y - LADO_ORIGINAL / 2) * paso)
        for x, y in CASA
    ]
    ImageDraw.Draw(img).polygon(puntos, fill=BLANCO)

    return img.resize((lado, lado), Image.LANCZOS)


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
