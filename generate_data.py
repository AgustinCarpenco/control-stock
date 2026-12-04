"""
Gets the app ready: turns products.xlsx into docs/products.json and copies the
photos into docs/photos/. The docs/ folder is what gets published.

Run after every edit to the Excel or after adding photos:
    python3 generate_data.py
"""

import json
import shutil
from pathlib import Path

import pandas as pd

BASE_DIR = Path(__file__).parent
SOURCE = BASE_DIR / "products.xlsx"
DOCS_DIR = BASE_DIR / "docs"
TARGET = DOCS_DIR / "products.json"
PHOTOS_DIR = BASE_DIR / "photos"


def text(value) -> str:
    return "" if pd.isna(value) else str(value).strip()


def main() -> None:
    df = pd.read_excel(SOURCE, sheet_name="Products")
    df = df.dropna(subset=["Product"])

    products, without_photo, broken = [], [], []

    for _, row in df.iterrows():
        photo = text(row["Photo"])
        if not photo:
            without_photo.append(row["Product"])
        elif not (PHOTOS_DIR / photo).exists():
            broken.append(f"{row['Product']} → {photo}")
            photo = ""

        products.append(
            {
                "product": text(row["Product"]),
                "format": text(row["Format"]),
                "minimum": float(row["Minimum stock"]),
                "ideal": float(row["Ideal stock"]),
                "photo": photo,
                "category": text(row["Category"]) or "Other",
            }
        )

    DOCS_DIR.mkdir(exist_ok=True)
    TARGET.write_text(
        json.dumps({"products": products}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    target_photos = DOCS_DIR / "photos"
    shutil.rmtree(target_photos, ignore_errors=True)
    shutil.copytree(PHOTOS_DIR, target_photos)

    print(f"✓ {TARGET.relative_to(BASE_DIR)} — {len(products)} products")
    print(f"✓ docs/photos/ — {len(list(target_photos.glob('*.jpg')))} photos")
    if without_photo:
        print(f"  · {len(without_photo)} without a photo: {', '.join(without_photo)}")
    if broken:
        print(f"  ⚠ {len(broken)} pointing at a photo that does not exist: {'; '.join(broken)}")


if __name__ == "__main__":
    main()
