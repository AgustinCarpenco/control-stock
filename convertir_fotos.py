"""
Convierte las fotos del celular (.HEIC) a .jpg chicos para la web.

Uso:
  1. Copiá las fotos nuevas del celular a  fotos_originales/
  2. python3 convertir_fotos.py
  3. Mirá fotos_web/, identificá cuál es cuál y copiá cada una a fotos/
     con el nombre que figura en la columna "Foto" de productos.xlsx.
     Por ejemplo:   cp fotos_web/IMG_2050.jpg fotos/rinse-aid.jpg
  4. python3 generar_datos.py
"""

import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).parent
ORIGINALES = BASE_DIR / "fotos_originales"
DESTINO = BASE_DIR / "fotos_web"

LADO_MAX = 900   # px del lado más largo
CALIDAD = 60


def main() -> None:
    if not ORIGINALES.exists():
        print(f"No existe {ORIGINALES.name}/ — copiá ahí las fotos del celular.")
        return

    DESTINO.mkdir(exist_ok=True)
    fuentes = sorted(
        p for p in ORIGINALES.iterdir()
        if p.suffix.lower() in {".heic", ".jpg", ".jpeg", ".png"}
    )
    if not fuentes:
        print(f"No hay fotos en {ORIGINALES.name}/")
        return

    nuevas = 0
    for src in fuentes:
        dst = DESTINO / f"{src.stem}.jpg"
        if dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime:
            continue
        subprocess.run(
            ["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(CALIDAD),
             "-Z", str(LADO_MAX), str(src), "--out", str(dst)],
            check=True, capture_output=True,
        )
        nuevas += 1
        print(f"  · {src.name} → fotos_web/{dst.name}")

    total_kb = sum(p.stat().st_size for p in DESTINO.glob("*.jpg")) / 1024
    print(f"\n✓ {len(fuentes)} fotos ({nuevas} nuevas) — fotos_web/ pesa {total_kb:.0f} KB")

    sin_usar = {p.name for p in DESTINO.glob("*.jpg")}
    usadas = {p.name for p in (BASE_DIR / "fotos").glob("*.jpg")}
    print(f"  {len(usadas)} ya asignadas a productos en fotos/")


if __name__ == "__main__":
    main()
