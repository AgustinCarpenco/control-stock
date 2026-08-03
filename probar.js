/* Prueba que las cuentas del control de stock den bien.
 *
 * Correr con:   node probar.js
 *
 * No hace falta instalar nada: usa sólo lo que trae Node.
 * Si alguna línea sale con ✗, algo se rompió.
 */

const fs = require("fs");
const path = require("path");

const calculos = require("./docs/calculos.js");
const datos = JSON.parse(fs.readFileSync(path.join(__dirname, "docs", "productos.json"), "utf8"));
const productos = datos.productos;

let errores = 0;

function comprobar(salioBien, descripcion) {
  console.log((salioBien ? "✓" : "✗") + " " + descripcion);
  if (!salioBien) errores++;
}

function producto(nombre) {
  return productos.find((p) => p.producto === nombre);
}

// --------------------------------------------------------------------------
// 1. El estado de cada producto según lo que hay en el depósito
// --------------------------------------------------------------------------

const klorin = producto("Klorin"); // mínimo 2, ideal 6

comprobar(calculos.estadoDe(klorin, 1) === "rojo", "Klorin con 1 está bajo mínimo (rojo)");
comprobar(calculos.estadoDe(klorin, 2) === "ambar", "Klorin con 2 está justo en el mínimo (ámbar)");
comprobar(calculos.estadoDe(klorin, 4) === "ambar", "Klorin con 4 falta para el ideal (ámbar)");
comprobar(calculos.estadoDe(klorin, 6) === "verde", "Klorin con 6 llegó al ideal (verde)");
comprobar(calculos.estadoDe(klorin, 9) === "verde", "Klorin con 9 está por encima del ideal (verde)");
comprobar(calculos.estadoDe(klorin, undefined) === "", "Klorin sin contar no tiene estado");

// --------------------------------------------------------------------------
// 2. Cuánto hay que pedir
// --------------------------------------------------------------------------

comprobar(calculos.aPedir(klorin, 1) === 5, "Klorin con 1 → pedir 5");
comprobar(calculos.aPedir(klorin, 6) === 0, "Klorin con 6 → no pedir nada");
comprobar(calculos.aPedir(klorin, 10) === 0, "Klorin de sobra → no pedir (nunca negativo)");
comprobar(calculos.aPedir(klorin, undefined) === null, "Klorin sin contar → null, no 0");

// Este es medio producto: hay que asegurarse de que los 0,5 no se rompan.
const oxonia = producto("P3-oxonia active S"); // mínimo 0,5 · ideal 1
comprobar(calculos.aPedir(oxonia, 0.5) === 0.5, "P3-oxonia con 0,5 → pedir 0,5");
comprobar(calculos.estadoDe(oxonia, 0.5) === "ambar", "P3-oxonia justo en el mínimo es ámbar");
comprobar(calculos.estadoDe(oxonia, 0) === "rojo", "P3-oxonia en 0 está bajo mínimo");

// --------------------------------------------------------------------------
// 3. Los números que se muestran
// --------------------------------------------------------------------------

comprobar(calculos.num(6) === "6", "el 6 se muestra como 6, no como 6.0");
comprobar(calculos.num(0.5) === "0,5", "el medio se muestra con coma: 0,5");
comprobar(calculos.num(450) === "450", "los números grandes se muestran enteros");

// --------------------------------------------------------------------------
// 4. Las listas y el mail, con un control de ejemplo
// --------------------------------------------------------------------------

const conteo = {
  "Klorin": 1,                        // bajo mínimo → pedir 5
  "Desinfektion med ethanol 85": 12,  // justo en el ideal → no pedir
  "Håndopvask 10": 8,                 // falta para el ideal → pedir 4
  "Blue towel": 50,                   // bajo mínimo → pedir 400
  "Yellow sponges": 150,              // de sobra → no pedir
};

const pedir = calculos.faltantes(productos, conteo);
const urgentes = calculos.bajoMinimo(productos, conteo);

comprobar(calculos.contados(productos, conteo) === 5, "se contaron 5 productos");
comprobar(pedir.length === 3, "hay 3 productos para pedir");
comprobar(urgentes.length === 2, "hay 2 productos bajo mínimo");
comprobar(
  pedir[0].producto === "Klorin",
  "la lista de pedido respeta el orden de la planilla"
);

const mail = calculos.redactarMail(productos, conteo, "Agustin", "03/08/2026");

comprobar(mail.includes("- Klorin (1L bottle): 5  [BELOW MINIMUM]"), "el mail marca lo urgente");
comprobar(mail.includes("- Håndopvask 10 (1L bottle): 4"), "el mail lista lo que falta");
comprobar(!mail.includes("Yellow sponges"), "el mail no nombra lo que está completo");
comprobar(mail.includes("2 product(s) below minimum"), "el mail resume cuántos son urgentes");
comprobar(mail.includes("15 product(s) were not counted"), "el mail avisa lo que quedó sin contar");
comprobar(mail.includes("Best regards,\nAgustin"), "el mail va firmado");

// Y el caso en que está todo completo: no debería pedir nada.
const conteoCompleto = {};
for (const p of productos) conteoCompleto[p.producto] = p.ideal;
const mailCompleto = calculos.redactarMail(productos, conteoCompleto, "Agustin", "03/08/2026");

comprobar(
  calculos.faltantes(productos, conteoCompleto).length === 0,
  "con todo en el ideal no hay nada que pedir"
);
comprobar(
  mailCompleto.includes("Nothing to order this time"),
  "el mail lo dice cuando no hay que pedir nada"
);

// --------------------------------------------------------------------------
// 5. Que los datos y las fotos estén bien
// --------------------------------------------------------------------------

comprobar(productos.length === 20, "hay 20 productos, como en la planilla del jefe");

let fotosRotas = 0;
for (const p of productos) {
  if (p.foto && !fs.existsSync(path.join(__dirname, "docs", "fotos", p.foto))) fotosRotas++;
}
comprobar(fotosRotas === 0, "todas las fotos que figuran existen de verdad");

let malCargados = 0;
for (const p of productos) {
  if (p.minimo > p.ideal) malCargados++;
}
comprobar(malCargados === 0, "ningún producto tiene el mínimo por encima del ideal");

// --------------------------------------------------------------------------

console.log("");
if (errores === 0) {
  console.log("Todo bien: " + "las cuentas dan y los datos están completos.");
} else {
  console.log("Hay " + errores + " problema(s) para revisar.");
  process.exit(1);
}
