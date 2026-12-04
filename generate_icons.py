"""
Generates the app icons (the little square that sits on the phone's screen).

It is the NOMA logo: the white house on the blue square. Instead of blowing up
the logo photo —which is small and would look blurry— it is redrawn here using
the original's measurements, so it comes out sharp at any size.

Run only if the icon design changes:  python3 generate_icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

DOCS = Path(__file__).parent / "docs"
BLUE = (13, 47, 144)      # the logo's blue, sampled from original_photos/logo_noma.jpg
WHITE = (255, 255, 255)

# The original logo is 200x200 px. These are the corners of the house's outline
# on that grid, in the order they are walked. It is drawn in a single pass: the
# door is a notch in the same outline, not a separate shape.
ORIGINAL_SIDE = 200
HOUSE = [
    ( 91,  58),  # roof: the tip is cut flat, this is the left-hand side
    (109,  58),  # roof: the right-hand side of that tip
    (137,  92),  # right eave
    (137, 137),  # bottom right corner
    (108, 137),  # door: right jamb, bottom
    (108, 108),  # door: right jamb, top
    ( 92, 108),  # door: left jamb, top
    ( 92, 137),  # door: left jamb, bottom
    ( 63, 137),  # bottom left corner
    ( 63,  92),  # left eave, and from here back to the roof tip
]


def icon(side: int, margin: float = 0.0) -> Image.Image:
    """Blue square with the white house on it.

    margin>0 shrinks the house to leave some air: Android crops 'maskable'
    icons into a circle and would eat the corners.

    It is drawn 4 times bigger and then scaled down, because Pillow traces
    polygons with a jagged edge. Scaling down leaves the roof diagonals
    smooth."""
    scale = 4
    big = side * scale
    img = Image.new("RGB", (big, big), BLUE)

    step = big / ORIGINAL_SIDE * (1 - margin)
    centre = big / 2
    points = [
        (centre + (x - ORIGINAL_SIDE / 2) * step,
         centre + (y - ORIGINAL_SIDE / 2) * step)
        for x, y in HOUSE
    ]
    ImageDraw.Draw(img).polygon(points, fill=WHITE)

    return img.resize((side, side), Image.LANCZOS)


def main() -> None:
    DOCS.mkdir(exist_ok=True)
    for side, name, margin in [
        (180, "icon-180.png", 0.0),
        (192, "icon-192.png", 0.0),
        (512, "icon-512.png", 0.0),
        (512, "icon-512-maskable.png", 0.22),
    ]:
        icon(side, margin).save(DOCS / name, "PNG", optimize=True)
        print(f"✓ docs/{name}")


if __name__ == "__main__":
    main()
