"""
Control de Stock — App móvil
============================
Lee productos.xlsx, permite cargar el stock real de cada producto desde el
celular, calcula qué pedir y genera:
  1. Un Excel con el mismo formato que la planilla del jefe (controles/)
  2. El texto del mail de pedido listo para copiar y enviar

Ejecutar:  streamlit run app.py
"""

from datetime import datetime
from pathlib import Path

import pandas as pd
import streamlit as st
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

# ----------------------------- Configuración ------------------------------

BASE_DIR = Path(__file__).parent
FOTOS_DIR = BASE_DIR / "fotos"
CONTROLES_DIR = BASE_DIR / "controles"
PRODUCTOS_XLSX = BASE_DIR / "productos.xlsx"

st.set_page_config(
    page_title="Control de Stock",
    page_icon="📦",
    layout="centered",
)

# CSS mobile-first: botones y números grandes, tarjetas limpias
st.markdown(
    """
    <style>
    .block-container {padding-top: 1.2rem; padding-bottom: 2rem; max-width: 480px;}
    div[data-testid="stNumberInput"] input {font-size: 1.4rem; text-align: center;}
    div[data-testid="stNumberInput"] button {width: 3rem;}
    .stButton button {font-size: 1.1rem; padding: 0.6rem 1rem; width: 100%;}
    h1 {font-size: 1.5rem !important;}
    </style>
    """,
    unsafe_allow_html=True,
)

# ------------------------------- Datos ------------------------------------


@st.cache_data
def cargar_productos() -> pd.DataFrame:
    df = pd.read_excel(PRODUCTOS_XLSX, sheet_name="Productos")
    df = df.dropna(subset=["Producto"]).reset_index(drop=True)
    df["Stock mínimo"] = pd.to_numeric(df["Stock mínimo"], errors="coerce").fillna(0)
    df["Stock ideal"] = pd.to_numeric(df["Stock ideal"], errors="coerce").fillna(0)
    return df


def ruta_foto(nombre_archivo) -> Path | None:
    """Devuelve la ruta de la foto si existe, si no None."""
    if pd.isna(nombre_archivo) or not str(nombre_archivo).strip():
        return None
    p = FOTOS_DIR / str(nombre_archivo).strip()
    return p if p.exists() else None


# --------------------------- Generar resultados ----------------------------


def calcular_pedido(df: pd.DataFrame, conteos: dict) -> pd.DataFrame:
    """Arma la tabla final con stock real y cantidad a pedir."""
    filas = []
    for _, row in df.iterrows():
        real = conteos.get(row["Producto"])
        ideal = row["Stock ideal"]
        minimo = row["Stock mínimo"]
        a_pedir = max(0, ideal - real) if real is not None else None
        filas.append(
            {
                "Product": row["Producto"],
                "Format": row["Formato"] if pd.notna(row["Formato"]) else "",
                "Minimum stock": minimo,
                "Ideal stock": ideal,
                "Real stock": real,
                "To order": a_pedir,
                "Bajo mínimo": (real is not None and real < minimo),
            }
        )
    return pd.DataFrame(filas)


def guardar_excel(resultado: pd.DataFrame, controlador: str) -> Path:
    """Genera el Excel del control con el mismo formato que la planilla del jefe."""
    ahora = datetime.now()
    nombre = f"control_{ahora:%Y-%m-%d_%H%M}.xlsx"
    destino = CONTROLES_DIR / nombre
    CONTROLES_DIR.mkdir(exist_ok=True)

    wb = Workbook()
    ws = wb.active
    ws.title = "Stock check"

    header_fill = PatternFill("solid", fgColor="1F4E78")
    header_font = Font(name="Arial", bold=True, color="FFFFFF")
    normal = Font(name="Arial")
    rojo = PatternFill("solid", fgColor="FFC7CE")
    thin = Border(*[Side(style="thin", color="BFBFBF")] * 4)

    ws.append(["Cleaning products checklist", "", "Date", f"{ahora:%d-%m-%Y %H:%M}", "Checked by", controlador])
    for c in ws[1]:
        c.font = Font(name="Arial", bold=True)

    cols = ["Product", "Format", "Minimum stock", "Ideal stock", "Real stock", "To order"]
    ws.append(cols)
    for c in ws[2]:
        c.fill = header_fill
        c.font = header_font
        c.alignment = Alignment(horizontal="center")

    for _, r in resultado.iterrows():
        ws.append([r[c] for c in cols])
        fila = ws[ws.max_row]
        for c in fila:
            c.font = normal
            c.border = thin
        if r["Bajo mínimo"]:
            for c in fila:
                c.fill = rojo

    for col, w in zip("ABCDEF", [28, 16, 15, 12, 12, 10]):
        ws.column_dimensions[col].width = w

    wb.save(destino)
    return destino


def redactar_mail(resultado: pd.DataFrame, controlador: str) -> str:
    """Redacta el mail de pedido en base a los faltantes."""
    pedir = resultado[(resultado["To order"].notna()) & (resultado["To order"] > 0)]
    fecha = datetime.now().strftime("%d/%m/%Y")

    lineas = [
        "Subject: Stock check completed — order needed",
        "",
        "Hi,",
        "",
        f"Stock check completed on {fecha} by {controlador}.",
        "",
    ]
    if pedir.empty:
        lineas.append("All products are at or above ideal stock. Nothing to order this time.")
    else:
        lineas.append("The following products need to be ordered:")
        lineas.append("")
        for _, r in pedir.iterrows():
            fmt = f" ({r['Format']})" if r["Format"] else ""
            urgente = "  ⚠ BELOW MINIMUM" if r["Bajo mínimo"] else ""
            lineas.append(f"- {r['Product']}{fmt}: {int(r['To order'])}{urgente}")
        criticos = pedir[pedir["Bajo mínimo"]]
        if not criticos.empty:
            lineas += ["", f"⚠ {len(criticos)} product(s) are below minimum stock — priority order."]
    lineas += ["", "The updated Excel file is attached.", "", "Best regards,", controlador]
    return "\n".join(lineas)


# ------------------------------- Interfaz ----------------------------------

df = cargar_productos()

if "conteos" not in st.session_state:
    st.session_state.conteos = {}
if "finalizado" not in st.session_state:
    st.session_state.finalizado = False

st.title("📦 Control de Stock")

if not st.session_state.finalizado:
    st.caption(f"{len(df)} productos para controlar. Cargá la cantidad real de cada uno.")

    for i, row in df.iterrows():
        with st.container(border=True):
            col_foto, col_datos = st.columns([1, 2])
            foto = ruta_foto(row.get("Foto (nombre de archivo)"))
            with col_foto:
                if foto:
                    st.image(str(foto), use_container_width=True)
                else:
                    st.markdown(
                        "<div style='font-size:3rem;text-align:center'>📦</div>",
                        unsafe_allow_html=True,
                    )
            with col_datos:
                st.markdown(f"**{row['Producto']}**")
                fmt = row["Formato"] if pd.notna(row["Formato"]) else ""
                st.caption(f"{fmt} · mín {row['Stock mínimo']:g} · ideal {row['Stock ideal']:g}")
                valor = st.number_input(
                    "Stock real",
                    min_value=0.0,
                    step=1.0,
                    value=None,
                    key=f"n_{i}",
                    placeholder="¿Cuántos hay?",
                    label_visibility="collapsed",
                )
                if valor is not None:
                    st.session_state.conteos[row["Producto"]] = valor
                    if valor < row["Stock mínimo"]:
                        st.error("Bajo mínimo — pedir ya", icon="⚠️")
                    elif valor < row["Stock ideal"]:
                        st.warning(f"Pedir {row['Stock ideal'] - valor:g}", icon="🛒")
                    else:
                        st.success("OK", icon="✅")

    st.divider()
    cargados = len(st.session_state.conteos)
    st.progress(cargados / len(df), text=f"{cargados} de {len(df)} productos cargados")

    controlador = st.text_input("Tu nombre", placeholder="¿Quién hizo el control?")

    if st.button("✅ Finalizar control", type="primary", disabled=(cargados == 0 or not controlador)):
        st.session_state.controlador = controlador
        st.session_state.finalizado = True
        st.rerun()

else:
    resultado = calcular_pedido(df, st.session_state.conteos)
    controlador = st.session_state.controlador
    if "excel_path" not in st.session_state:
        st.session_state.excel_path = guardar_excel(resultado, controlador)
    excel_path = st.session_state.excel_path
    mail = redactar_mail(resultado, controlador)

    st.success(f"Control finalizado por **{controlador}** ✅")

    pedir = resultado[(resultado["To order"].notna()) & (resultado["To order"] > 0)]
    criticos = pedir[pedir["Bajo mínimo"]]
    c1, c2 = st.columns(2)
    c1.metric("Productos a pedir", len(pedir))
    c2.metric("Bajo mínimo", len(criticos))

    st.dataframe(
        resultado.drop(columns=["Bajo mínimo"]),
        use_container_width=True,
        hide_index=True,
    )

    with open(excel_path, "rb") as f:
        st.download_button(
            "⬇️ Descargar Excel del control",
            f,
            file_name=excel_path.name,
            mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )

    st.subheader("📧 Mail para el jefe")
    st.code(mail, language=None)
    st.caption("Tocá el ícono de copiar, pegalo en un mail nuevo y adjuntá el Excel.")

    if st.button("🔄 Nuevo control"):
        for k in list(st.session_state.keys()):
            del st.session_state[k]
        st.rerun()
