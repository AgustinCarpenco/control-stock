"""
Turns the photos from the phone (.HEIC) into small .jpg files for the web.

How to use it:
  1. Copy the new photos from the phone into  original_photos/
  2. python3 convert_photos.py
  3. Look in web_photos/, work out which is which and copy each one into
     photos/ with the name listed in the "Photo" column of products.xlsx.
     For example:   cp web_photos/IMG_2050.jpg photos/rinse-aid.jpg
  4. python3 generate_data.py
"""

import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).parent
ORIGINALS = BASE_DIR / "original_photos"
TARGET = BASE_DIR / "web_photos"

MAX_SIDE = 900   # px on the longest side
QUALITY = 60


def main() -> None:
    if not ORIGINALS.exists():
        print(f"{ORIGINALS.name}/ does not exist — copy the phone photos in there.")
        return

    TARGET.mkdir(exist_ok=True)
    sources = sorted(
        p for p in ORIGINALS.iterdir()
        if p.suffix.lower() in {".heic", ".jpg", ".jpeg", ".png"}
    )
    if not sources:
        print(f"There are no photos in {ORIGINALS.name}/")
        return

    new_ones = 0
    for src in sources:
        dst = TARGET / f"{src.stem}.jpg"
        if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
            continue
        subprocess.run(
            ["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(QUALITY),
             "-Z", str(MAX_SIDE), str(src), "--out", str(dst)],
            check=True, capture_output=True,
        )
        new_ones += 1
        print(f"  · {src.name} → web_photos/{dst.name}")

    total_kb = sum(p.stat().st_size for p in TARGET.glob("*.jpg")) / 1024
    print(f"\n✓ {len(sources)} photos ({new_ones} new) — web_photos/ weighs {total_kb:.0f} KB")

    assigned = {p.name for p in (BASE_DIR / "photos").glob("*.jpg")}
    print(f"  {len(assigned)} already assigned to products in photos/")


if __name__ == "__main__":
    main()
