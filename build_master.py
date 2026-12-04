"""
Rebuilds products.xlsx from the official NOMA PROJECTS checklist
(Edition 1, Validation 14-07-2026), photographed in original_photos/IMG_2016.HEIC.

Run only when the boss's checklist changes:  python3 build_master.py
"""

from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

BASE_DIR = Path(__file__).parent
TARGET = BASE_DIR / "products.xlsx"

# (Product, Format, Minimum stock, Ideal stock, Photo, Category)
# The order is the same as the boss's checklist.
#
# Minimum and ideal are always in whole packages: bottles, carafes, bags,
# packs. That is what gets counted in the storage room. The checklist writes
# four of them in kg or units instead, so they are converted here:
#   Dishwash salt    10 kg / 30 kg        → 1 / 3 bags of 10 kg
#   Yellow sponges   20 / 100 sponges     → 2 / 10 packs of 10
#   Metal sponges    25 / 100 sponges     → 1 / 4 packs of 25
#   Blue towel       100 / 450 towels     → 0,5 / 1 pack of 450
#                    (100 is less than a quarter pack; rounded to half a pack,
#                    the same halves the big carafes are counted in)
PRODUCTS = [
    ("Klorin",                      "1L bottle",      2,   6,   "klorin.jpg",              "Chemicals"),
    ("Desinfektion med ethanol 85", "1L bottle",      6,   12,  "desinfektion-ethanol.jpg","Chemicals"),
    ("Håndopvask 10",               "1L bottle",      6,   12,  "handopvask.jpg",          "Chemicals"),
    ("Safe shield",                 "5L carafe",      1,   2,   "safe-shield.jpg",         "Chemicals"),
    ("Floorchem superplus",         "5L carafe",      2,   6,   "floorchem-superplus.jpg", "Chemicals"),
    ("FAD",                         "5L carafe",      2,   4,   "fad.jpg",                 "Chemicals"),
    ("Stainless",                   "5L carafe",      2,   4,   "stainless.jpg",           "Chemicals"),
    ("Rinse aid",                   "5L carafe",      2,   4,   "rinse-aid.jpg",           "Chemicals"),
    ("P3-oxonia active S",          "22kg carafe",    0.5, 1,   "p3-oxonia-active-s.jpg",  "Chemicals"),
    ("Mip HP",                      "26kg carafe",    1,   2,   "mip-hp.jpg",              "Chemicals"),
    ("Stabicip OXI",                "21kg carafe",    1,   2,   "stabicip-oxi.jpg",        "Chemicals"),
    ("Horolith N2",                 "23kg carafe",    0.5, 1,   "horolith-n2.jpg",         "Chemicals"),
    ("Ultraclean ECO",              "20L carafe",     1,   2,   "ultraclean-eco.jpg",      "Chemicals"),
    ("Dishwash salt",               "10kg bag",       1,   3,   "dishwash-salt.jpg",       "Chemicals"),
    ("Yellow sponges",              "10 units pack",  2,   10,  "yellow-sponges.jpg",      "Utensils"),
    ("Metal sponges",               "25 units pack",  1,   4,   "metal-sponges.jpg",       "Utensils"),
    ("Blue towel",                  "450 units pack", 0.5, 1,   "blue-towel.jpg",          "Utensils"),
    ("Drain cleaner",               "1L bottle",      2,   4,   "drain-cleaner.jpg",       "Chemicals"),
    ("Red pill Rational",           "Bucket",         1,   2,   "red-pill-rational.jpg",   "Chemicals"),
    ("Blue pill Rational",          "Bucket",         1,   2,   "blue-pill-rational.jpg",  "Chemicals"),
]

COLUMNS = ["Product", "Format", "Minimum stock", "Ideal stock", "Photo", "Category"]
WIDTHS = [30, 16, 14, 13, 26, 14]


def main() -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "Products"

    header_fill = PatternFill("solid", fgColor="1F4E78")
    header_font = Font(name="Arial", bold=True, color="FFFFFF")
    normal = Font(name="Arial")
    thin = Border(*[Side(style="thin", color="BFBFBF")] * 4)

    ws.append(COLUMNS)
    for c in ws[1]:
        c.fill = header_fill
        c.font = header_font
        c.alignment = Alignment(horizontal="center")

    for row in PRODUCTS:
        ws.append(list(row))
        for c in ws[ws.max_row]:
            c.font = normal
            c.border = thin

    for i, width in enumerate(WIDTHS, start=1):
        ws.column_dimensions[get_column_letter(i)].width = width
    ws.freeze_panes = "A2"

    notes = wb.create_sheet("Instructions")
    for line in [
        ["How to keep this file up to date"],
        [""],
        ["This file is the product master. The app reads it to know what to"],
        ["check and how much to order of each thing."],
        [""],
        ["Product         Name exactly as it appears on the boss's checklist."],
        ["Format          Packaging (1L bottle, 5L carafe, 10kg bag, etc.)."],
        ["Minimum stock   Below this the app marks it red: order now."],
        ["Ideal stock     Target amount. The app orders the gap against the real count."],
        ["                Both in packages (bottles, bags, packs), never in kg or units:"],
        ["                that is what gets counted. 30 kg of salt is 3, not 30."],
        ["Photo           File name inside the photos/ folder."],
        ["                If empty, the app shows a 📦 icon."],
        ["Category        Groups the products in the app so counting is quicker."],
        [""],
        ["Where the data comes from: official NOMA PROJECTS checklist, Edition 1,"],
        ["Validation 14-07-2026 (photo in original_photos/IMG_2016.HEIC)."],
        [""],
        ["After editing this file, run:  python3 generate_data.py"],
        ["so the app picks up the changes."],
    ]:
        notes.append(line)
    notes.column_dimensions["A"].width = 78
    notes["A1"].font = Font(name="Arial", bold=True, size=13)

    wb.save(TARGET)
    print(f"✓ {TARGET.name} — {len(PRODUCTS)} products")


if __name__ == "__main__":
    main()
