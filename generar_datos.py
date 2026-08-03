"""
Prepara la app: convierte productos.xlsx en docs/productos.json y copia las
fotos a docs/fotos/. La carpeta docs/ es lo que se publica en GitHub Pages.

Correr después de cada edición del Excel o de agregar fotos:
    python3 generar_datos.py
"""

import json
import shutil
from pathlib import Path

import pandas as pd

BASE_DIR = Path(__file__).parent
ORIGEN = BASE_DIR / "productos.xlsx"
DOCS_DIR = BASE_DIR / "docs"
DESTINO = DOCS_DIR / "productos.json"
FOTOS_DIR = BASE_DIR / "fotos"


def texto(valor) -> str:
    return "" if pd.isna(valor) else str(valor).strip()


def main() -> None:
    df = pd.read_excel(ORIGEN, sheet_name="Productos")
    df = df.dropna(subset=["Producto"])

    productos, sin_foto, rotas = [], [], []

    for _, row in df.iterrows():
        foto = texto(row["Foto"])
        if not foto:
            sin_foto.append(row["Producto"])
        elif not (FOTOS_DIR / foto).exists():
            rotas.append(f"{row['Producto']} → {foto}")
            foto = ""

        productos.append(
            {
                "producto": texto(row["Producto"]),
                "formato": texto(row["Formato"]),
                "minimo": float(row["Stock mínimo"]),
                "ideal": float(row["Stock ideal"]),
                "foto": foto,
                "categoria": texto(row["Categoría"]) or "Otros",
            }
        )

    DOCS_DIR.mkdir(exist_ok=True)
    DESTINO.write_text(
        json.dumps({"productos": productos}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    destino_fotos = DOCS_DIR / "fotos"
    shutil.rmtree(destino_fotos, ignore_errors=True)
    shutil.copytree(FOTOS_DIR, destino_fotos)

    print(f"✓ {DESTINO.relative_to(BASE_DIR)} — {len(productos)} productos")
    print(f"✓ docs/fotos/ — {len(list(destino_fotos.glob('*.jpg')))} fotos")
    if sin_foto:
        print(f"  · {len(sin_foto)} sin foto: {', '.join(sin_foto)}")
    if rotas:
        print(f"  ⚠ {len(rotas)} con foto inexistente: {'; '.join(rotas)}")


if __name__ == "__main__":
    main()
