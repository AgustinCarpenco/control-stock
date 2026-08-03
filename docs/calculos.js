/* Las cuentas del control de stock, separadas de la pantalla.
 *
 * Están acá y no en app.js por dos motivos:
 *   - app.js queda dedicado a dibujar la pantalla
 *   - estas funciones se pueden probar solas con "node probar.js"
 *
 * Ninguna función de este archivo toca la pantalla ni guarda nada:
 * entra un producto y un número, sale un resultado.
 */

/** 6 en vez de 6.0, pero 0,5 se muestra con coma. */
function num(n) {
  return Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
}

/**
 * Cómo está un producto según lo que hay en el depósito.
 * Devuelve "rojo" (bajo mínimo), "ambar" (falta para el ideal),
 * "verde" (llegó al ideal) o "" si todavía no se contó.
 */
function estadoDe(producto, real) {
  if (real === undefined || real === null) return "";
  if (real < producto.minimo) return "rojo";
  if (real < producto.ideal) return "ambar";
  return "verde";
}

/** Cuánto hay que pedir. null si el producto no se contó. */
function aPedir(producto, real) {
  if (real === undefined || real === null) return null;
  return Math.max(0, producto.ideal - real);
}

/** Los productos que hay que pedir, en el orden de la planilla. */
function faltantes(productos, conteo) {
  return productos.filter((p) => {
    const falta = aPedir(p, conteo[p.producto]);
    return falta !== null && falta > 0;
  });
}

/** Los que están por debajo del mínimo: son los urgentes. */
function bajoMinimo(productos, conteo) {
  return productos.filter((p) => estadoDe(p, conteo[p.producto]) === "rojo");
}

/** Cuántos productos ya se contaron. */
function contados(productos, conteo) {
  return productos.filter((p) => conteo[p.producto] !== undefined).length;
}

/** El texto del mail, en inglés, listo para mandar. */
function redactarMail(productos, conteo, controlador, fecha) {
  const pedir = faltantes(productos, conteo);
  const criticos = bajoMinimo(productos, conteo).filter((p) => pedir.includes(p));
  const sinContar = productos.length - contados(productos, conteo);

  const lineas = [`Stock check completed on ${fecha} by ${controlador}.`, ""];

  if (pedir.length === 0) {
    lineas.push("All products are at or above ideal stock. Nothing to order this time.");
  } else {
    lineas.push("The following products need to be ordered:", "");
    for (const p of pedir) {
      const urgente = estadoDe(p, conteo[p.producto]) === "rojo" ? "  [BELOW MINIMUM]" : "";
      lineas.push(`- ${p.producto} (${p.formato}): ${num(aPedir(p, conteo[p.producto]))}${urgente}`);
    }
    if (criticos.length > 0) {
      lineas.push("", `${criticos.length} product(s) below minimum stock — priority order.`);
    }
  }

  if (sinContar > 0) {
    lineas.push("", `Note: ${sinContar} product(s) were not counted in this check.`);
  }

  lineas.push("", "The completed checklist is attached.", "", "Best regards,", controlador);
  return lineas.join("\n");
}

// Para poder usar estas funciones desde probar.js (fuera del navegador).
if (typeof module !== "undefined") {
  module.exports = { num, estadoDe, aPedir, faltantes, bajoMinimo, contados, redactarMail };
}
