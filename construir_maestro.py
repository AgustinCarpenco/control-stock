"""
Reconstruye productos.xlsx a partir de la checklist oficial de NOMA PROJECTS
(Edition 1, Validation 14-07-2026), fotografiada en fotos_originales/IMG_2016.HEIC.

Ejecutar sólo cuando cambie la planilla del jefe:  python3 construir_maestro.py
"""

from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

BASE_DIR = Path(__file__).parent
DESTINO = BASE_DIR / "productos.xlsx"

# (Producto, Formato, Stock mínimo, Stock ideal, Foto, Categoría)
# El orden es el mismo que el de la planilla del jefe.
PRODUCTOS = [
    ("Klorin",                      "1L bottle",      2,   6,   "klorin.jpg",              "Químicos"),
    ("Desinfektion med ethanol 85", "1L bottle",      6,   12,  "desinfektion-ethanol.jpg","Químicos"),
    ("Håndopvask 10",               "1L bottle",      6,   12,  "handopvask.jpg",          "Químicos"),
    ("Safe shield",                 "5L carafe",      1,   2,   "safe-shield.jpg",         "Químicos"),
    ("Floorchem superplus",         "5L carafe",      2,   6,   "floorchem-superplus.jpg", "Químicos"),
    ("FAD",                         "5L carafe",      2,   4,   "fad.jpg",                 "Químicos"),
    ("Stainless",                   "5L carafe",      2,   4,   "stainless.jpg",           "Químicos"),
    ("Rinse aid",                   "5L carafe",      2,   4,   "",                        "Químicos"),
    ("P3-oxonia active S",          "22kg carafe",    0.5, 1,   "",                        "Químicos"),
    ("Mip HP",                      "26kg carafe",    1,   2,   "",                        "Químicos"),
    ("Stabicip OXI",                "21kg carafe",    1,   2,   "",                        "Químicos"),
    ("Horolith N2",                 "23kg carafe",    0.5, 1,   "",                        "Químicos"),
    ("Ultraclean ECO",              "20L carafe",     1,   2,   "",                        "Químicos"),
    ("Dishwash salt",               "10kg bag",       10,  30,  "",                        "Químicos"),
    ("Yellow sponges",              "10 units pack",  20,  100, "yellow-sponges.jpg",      "Utensilios"),
    ("Metal sponges",               "25 units pack",  25,  100, "metal-sponges.jpg",       "Utensilios"),
    ("Blue towel",                  "450 units pack", 100, 450, "blue-towel.jpg",          "Utensilios"),
    ("Drain cleaner",               "1L bottle",      2,   4,   "",                        "Químicos"),
    ("Red pill Rational",           "Bucket",         1,   2,   "",                        "Químicos"),
    ("Blue pill Rational",          "Bucket",         1,   2,   "",                        "Químicos"),
]

COLUMNAS = ["Producto", "Formato", "Stock mínimo", "Stock ideal", "Foto", "Categoría"]
ANCHOS = [30, 16, 14, 13, 26, 14]


def main() -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "Productos"

    header_fill = PatternFill("solid", fgColor="1F4E78")
    header_font = Font(name="Arial", bold=True, color="FFFFFF")
    normal = Font(name="Arial")
    thin = Border(*[Side(style="thin", color="BFBFBF")] * 4)

    ws.append(COLUMNAS)
    for c in ws[1]:
        c.fill = header_fill
        c.font = header_font
        c.alignment = Alignment(horizontal="center")

    for fila in PRODUCTOS:
        ws.append(list(fila))
        for c in ws[ws.max_row]:
            c.font = normal
            c.border = thin

    for i, ancho in enumerate(ANCHOS, start=1):
        ws.column_dimensions[get_column_letter(i)].width = ancho
    ws.freeze_panes = "A2"

    ins = wb.create_sheet("Instrucciones")
    for linea in [
        ["Cómo mantener este archivo"],
        [""],
        ["Este archivo es el maestro de productos. La app lo lee para saber qué"],
        ["controlar y cuánto pedir de cada cosa."],
        [""],
        ["Producto        Nombre tal como aparece en la checklist del jefe."],
        ["Formato         Presentación (1L bottle, 5L carafe, 10kg bag, etc.)."],
        ["Stock mínimo    Por debajo de esto la app lo marca en rojo: pedir ya."],
        ["Stock ideal     Cantidad objetivo. La app pide la diferencia contra lo real."],
        ["Foto            Nombre del archivo dentro de la carpeta fotos/."],
        ["                Si está vacío, la app muestra un ícono 📦."],
        ["Categoría       Agrupa los productos en la app para contar más rápido."],
        [""],
        ["Origen de los datos: checklist oficial NOMA PROJECTS, Edition 1,"],
        ["Validation 14-07-2026 (foto en fotos_originales/IMG_2016.HEIC)."],
        [""],
        ["Después de editar este archivo, correr:  python3 generar_datos.py"],
        ["para que la app tome los cambios."],
    ]:
        ins.append(linea)
    ins.column_dimensions["A"].width = 78
    ins["A1"].font = Font(name="Arial", bold=True, size=13)

    wb.save(DESTINO)
    print(f"✓ {DESTINO.name} — {len(PRODUCTOS)} productos")


if __name__ == "__main__":
    main()
