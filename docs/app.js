/* Control de Stock — NOMA Projects
 *
 * Esta app se instala en el celular y funciona sin conexión.
 * Lo que se va contando se guarda en el teléfono (localStorage), así que si
 * se cae la señal o se cierra la app, el conteo sigue estando.
 *
 * Las cuentas están en calculos.js. Acá está sólo la pantalla.
 */

// Datos del encabezado de la planilla del jefe.
const EDICION = "1";
const VALIDACION = "14-07-2026";

// Nombres con los que guardamos las cosas en el teléfono.
const GUARDADO_CONTEO = "noma.conteo";
const GUARDADO_NOMBRE = "noma.nombre";
const GUARDADO_MAIL = "noma.mail";

let productos = [];   // se carga desde productos.json
let conteo = {};      // { "Klorin": 3, ... }

// ------------------------------------------------------------------ ayudas ---

function buscar(id) {
  return document.getElementById(id);
}

function guardar(nombre, valor) {
  try {
    localStorage.setItem(nombre, JSON.stringify(valor));
  } catch (e) {
    // Si el teléfono no deja guardar (modo privado, disco lleno) la app
    // sigue funcionando igual, sólo que sin recuperar el conteo después.
  }
}

function recuperar(nombre, siNoHay) {
  try {
    const guardado = localStorage.getItem(nombre);
    return guardado === null ? siNoHay : JSON.parse(guardado);
  } catch (e) {
    return siNoHay;
  }
}

/** Convierte texto en algo seguro de meter dentro del HTML. */
function textoSeguro(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// ----------------------------------------------------------------- pantalla ---

function dibujarLista() {
  const lista = buscar("lista");
  lista.innerHTML = "";

  // Agrupamos por categoría para que sea más rápido de recorrer.
  const categorias = [];
  for (const p of productos) {
    if (!categorias.includes(p.categoria)) categorias.push(p.categoria);
  }

  for (const categoria of categorias) {
    const delGrupo = productos.filter((p) => p.categoria === categoria);

    const titulo = document.createElement("div");
    titulo.className = "categoria";
    titulo.textContent = categoria + " · " + delGrupo.length;
    lista.appendChild(titulo);

    for (const p of delGrupo) {
      lista.appendChild(dibujarProducto(p));
    }
  }
}

function dibujarProducto(p) {
  const tarjeta = document.createElement("div");
  tarjeta.className = "item";
  tarjeta.dataset.producto = p.producto;

  const foto = p.foto
    ? '<img class="foto" src="fotos/' + p.foto + '" alt="" loading="lazy">'
    : '<div class="foto vacia">📦</div>';

  tarjeta.innerHTML =
    foto +
    '<div class="datos">' +
      '<div class="nombre">' + textoSeguro(p.producto) + "</div>" +
      '<div class="meta">' + textoSeguro(p.formato) +
        " · mín " + num(p.minimo) + " · ideal " + num(p.ideal) + "</div>" +
      '<div class="estado"></div>' +
    "</div>" +
    '<div class="contador">' +
      '<button type="button" data-paso="-1" aria-label="Restar">−</button>' +
      '<input type="number" inputmode="decimal" min="0" step="1" placeholder="—">' +
      '<button type="button" data-paso="1" aria-label="Sumar">+</button>' +
    "</div>";

  const campo = tarjeta.querySelector("input");
  if (conteo[p.producto] !== undefined) {
    campo.value = conteo[p.producto];
  }

  campo.addEventListener("input", function () {
    const escrito = campo.value.trim();
    if (escrito === "") {
      delete conteo[p.producto];
    } else {
      const numero = parseFloat(escrito.replace(",", "."));
      conteo[p.producto] = isNaN(numero) ? 0 : Math.max(0, numero);
    }
    alCambiar(p, tarjeta);
  });

  const botones = tarjeta.querySelectorAll("button");
  for (const boton of botones) {
    boton.addEventListener("click", function () {
      const paso = Number(boton.dataset.paso);
      const ahora = conteo[p.producto] === undefined ? 0 : conteo[p.producto];
      conteo[p.producto] = Math.max(0, ahora + paso);
      campo.value = conteo[p.producto];
      alCambiar(p, tarjeta);
    });
  }

  pintarEstado(p, tarjeta);
  return tarjeta;
}

function alCambiar(p, tarjeta) {
  guardar(GUARDADO_CONTEO, conteo);
  pintarEstado(p, tarjeta);
  actualizarProgreso();
}

function pintarEstado(p, tarjeta) {
  const real = conteo[p.producto];
  const estado = estadoDe(p, real);
  const falta = aPedir(p, real);

  tarjeta.classList.remove("rojo", "ambar", "verde");
  if (estado !== "") tarjeta.classList.add(estado);

  const linea = tarjeta.querySelector(".estado");
  linea.className = "estado " + estado;

  if (estado === "rojo") linea.textContent = "Bajo mínimo — pedir " + num(falta);
  else if (estado === "ambar") linea.textContent = "Pedir " + num(falta);
  else if (estado === "verde") linea.textContent = "OK";
  else linea.textContent = "";
}

function actualizarProgreso() {
  const listos = contados(productos, conteo);
  const total = productos.length;

  buscar("barra").style.width = total === 0 ? "0" : (listos / total) * 100 + "%";
  buscar("progreso").textContent = listos + " de " + total + " cargados";

  const urgentes = bajoMinimo(productos, conteo).length;
  buscar("alertas").textContent = urgentes === 0 ? "" : urgentes + " bajo mínimo";

  const nombre = buscar("controlador").value.trim();
  buscar("finalizar").disabled = listos === 0 || nombre === "";
}

// -------------------------------------------------------------------- Excel ---

/* Arma el archivo Excel con el mismo formato que la planilla del jefe.
 * Se genera acá, en el celular: no hace falta internet. */
async function armarExcel(nombreControlador, fecha) {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("Stock check");

  const AZUL = "FF1F4E78";
  const ROJO_FONDO = "FFFFC7CE";
  const ROJO_LETRA = "FF9C0006";

  const linea = { style: "thin", color: { argb: "FFBFBFBF" } };
  const borde = { top: linea, left: linea, bottom: linea, right: linea };
  const centrado = { horizontal: "center", vertical: "middle" };

  hoja.columns = [
    { width: 30 }, { width: 16 }, { width: 15 },
    { width: 13 }, { width: 13 }, { width: 11 },
  ];

  // --- encabezado, igual al de la planilla ---
  hoja.mergeCells("A1:B2");
  hoja.getCell("A1").value = "Cleaning products checklist";
  hoja.getCell("A1").font = { name: "Arial", bold: true, size: 12 };
  hoja.getCell("A1").alignment = centrado;

  hoja.getCell("C1").value = "Edition";
  hoja.getCell("D1").value = EDICION;
  hoja.getCell("C2").value = "Validation";
  hoja.getCell("D2").value = VALIDACION;
  for (const celda of ["C1", "D1", "C2", "D2"]) {
    hoja.getCell(celda).font = { name: "Arial", bold: true, size: 10 };
    hoja.getCell(celda).alignment = centrado;
  }

  hoja.mergeCells("E1:F2");
  hoja.getCell("E1").value = "NOMA\nPROJECTS";
  hoja.getCell("E1").font = { name: "Arial", bold: true, size: 11 };
  hoja.getCell("E1").alignment = { horizontal: "center", vertical: "middle", wrapText: true };

  for (const celda of ["A1", "C1", "D1", "C2", "D2", "E1"]) {
    hoja.getCell(celda).border = borde;
  }
  hoja.getRow(1).height = 22;
  hoja.getRow(2).height = 22;

  // --- títulos de las columnas ---
  const titulos = hoja.addRow([
    "Product", "Format", "Minimum stock", "Ideal stock", "Real stock", "To order",
  ]);
  titulos.height = 20;
  titulos.eachCell(function (celda) {
    celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } };
    celda.font = { name: "Arial", bold: true, size: 10, color: { argb: "FFFFFFFF" } };
    celda.alignment = centrado;
    celda.border = borde;
  });

  // --- una fila por producto ---
  for (const p of productos) {
    const real = conteo[p.producto];
    const contado = real !== undefined;
    const urgente = estadoDe(p, real) === "rojo";

    const fila = hoja.addRow([
      p.producto,
      p.formato,
      p.minimo,
      p.ideal,
      contado ? real : "",
      contado ? aPedir(p, real) : "",
    ]);

    fila.eachCell({ includeEmpty: true }, function (celda, columna) {
      celda.border = borde;
      if (columna > 1) celda.alignment = centrado;

      if (urgente) {
        celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ROJO_FONDO } };
        celda.font = { name: "Arial", size: 10, bold: true, color: { argb: ROJO_LETRA } };
      } else {
        celda.font = { name: "Arial", size: 10 };
      }
    });
  }

  // --- al final: quién lo hizo y cuándo ---
  hoja.addRow([]);
  const pie = hoja.addRow(["Checked by", nombreControlador, "", "Date", fecha, ""]);
  pie.eachCell(function (celda, columna) {
    celda.font = { name: "Arial", size: 10, bold: columna === 1 || columna === 4 };
  });

  hoja.views = [{ state: "frozen", ySplit: 3 }];
  return libro.xlsx.writeBuffer();
}

function descargar(contenido, nombreArchivo) {
  const archivo = new Blob([contenido], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const direccion = URL.createObjectURL(archivo);

  const enlace = document.createElement("a");
  enlace.href = direccion;
  enlace.download = nombreArchivo;
  enlace.click();

  setTimeout(function () {
    URL.revokeObjectURL(direccion);
  }, 1000);
}

// -------------------------------------------------------------- mandar mail ---

/* ¿Está configurado el envío automático?
 *
 * Si config.js está vacío, la app no muestra el casillero para enviar: deja
 * el texto del mail para copiar y pegar, que es como venía andando. Así nunca
 * queda un botón que no hace nada. */
function sePuedeEnviar() {
  return (
    typeof CONFIG !== "undefined" &&
    !!CONFIG.ENVIAR_URL &&
    !!CONFIG.ENVIAR_CLAVE
  );
}

/** Comprobación mínima: que tenga un arroba y un punto después. */
function pareceMail(texto) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto);
}

/* El Excel es un archivo, y adentro de un mensaje sólo viaja texto. Esto lo
 * convierte a texto (base64); del otro lado, el script de Google lo vuelve a
 * armar como archivo.
 *
 * Va de a tandas porque pasarle el archivo entero de una vez a
 * String.fromCharCode revienta en los archivos grandes. */
function aBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const TANDA = 8192;
  let texto = "";
  for (let i = 0; i < bytes.length; i += TANDA) {
    texto += String.fromCharCode.apply(null, bytes.subarray(i, i + TANDA));
  }
  return btoa(texto);
}

/** Le pide al script de Google que mande el mail. Si algo sale mal, avisa. */
async function mandarElMail(para, asunto, texto, excel, nombreArchivo) {
  const respuesta = await fetch(CONFIG.ENVIAR_URL, {
    method: "POST",
    // Se manda como texto plano a propósito. Si le decimos que es "json", el
    // navegador hace antes una pregunta de permiso que Apps Script no sabe
    // contestar, y el envío falla sin llegar a intentarse.
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      clave: CONFIG.ENVIAR_CLAVE,
      para: para,
      asunto: asunto,
      texto: texto,
      excel: aBase64(excel),
      nombreArchivo: nombreArchivo,
    }),
  });

  if (!respuesta.ok) {
    throw new Error("Google contestó con un error (" + respuesta.status + ")");
  }

  const resultado = await respuesta.json();
  if (!resultado.ok) {
    throw new Error(resultado.error || "No se pudo enviar.");
  }
}

// ------------------------------------------------------------------ resumen ---

async function finalizar() {
  const nombreControlador = buscar("controlador").value.trim();
  const fecha = new Date().toLocaleDateString("en-GB");
  guardar(GUARDADO_NOMBRE, nombreControlador);

  buscar("lista").classList.add("oculto");
  buscar("pie").classList.add("oculto");
  buscar("resumen").classList.remove("oculto");
  window.scrollTo(0, 0);

  const pedir = faltantes(productos, conteo);
  const urgentes = bajoMinimo(productos, conteo);
  const sinContar = productos.length - contados(productos, conteo);
  const mail = redactarMail(productos, conteo, nombreControlador, fecha);

  let filas = "";
  for (const p of pedir) {
    const esUrgente = estadoDe(p, conteo[p.producto]) === "rojo";
    filas +=
      '<li class="' + (esUrgente ? "critico" : "") + '">' +
        "<span>" + textoSeguro(p.producto) +
          '<br><small style="color:var(--suave)">' + textoSeguro(p.formato) + "</small></span>" +
        '<span class="cant">' + num(aPedir(p, conteo[p.producto])) + "</span>" +
      "</li>";
  }

  const avisoConteo =
    sinContar > 0
      ? '<div class="aviso warn">Quedaron <strong>' + sinContar +
        "</strong> productos sin contar. Van al Excel con la celda vacía.</div>"
      : '<div class="aviso ok">Control completo: se contaron los ' +
        productos.length + " productos.</div>";

  const bloquePedido =
    pedir.length > 0
      ? '<div class="bloque"><h2>Hay que pedir</h2><ul class="lista-pedido">' + filas + "</ul></div>"
      : '<div class="aviso ok">No hay nada para pedir: todo está en el ideal o por encima.</div>';

  // El casillero para enviar sólo aparece si config.js está completo.
  const mailGuardado =
    recuperar(GUARDADO_MAIL, "") ||
    (typeof CONFIG !== "undefined" ? CONFIG.MAIL_POR_DEFECTO : "") || "";

  const bloqueEnviar = sePuedeEnviar()
    ? '<div class="bloque"><h2>Mandar el control</h2>' +
        '<div class="enviar">' +
          '<input type="text" id="para" inputmode="email" autocomplete="email" ' +
            'placeholder="mail del jefe" enterkeyhint="send" ' +
            'value="' + textoSeguro(mailGuardado) + '">' +
          '<button class="btn ancho" id="enviar">Enviar con el Excel adjunto</button>' +
          '<div class="estado" id="estado"></div>' +
        "</div>" +
      "</div>"
    : "";

  /* Con el envío andando, copiar el texto a mano ya no hace falta.
     Si no está configurado sí, porque es la única forma de sacarlo. */
  const botonCopiar = sePuedeEnviar()
    ? ""
    : '<button class="btn ancho gris" id="copiar">Copiar el texto del mail</button>';

  buscar("resumen").innerHTML =
    '<div class="tarjetas">' +
      '<div class="tarjeta"><div class="n">' + pedir.length +
        '</div><div class="l">productos a pedir</div></div>' +
      '<div class="tarjeta ' + (urgentes.length > 0 ? "alerta" : "") + '">' +
        '<div class="n">' + urgentes.length + '</div><div class="l">bajo mínimo</div></div>' +
    "</div>" +
    avisoConteo +
    bloquePedido +
    '<div class="bloque"><h2>Mail para el jefe</h2>' +
      '<pre class="mail">' + textoSeguro(mail) + "</pre></div>" +
    bloqueEnviar +
    '<div class="acciones">' +
      '<button class="btn ancho gris" id="descargar">Descargar el Excel</button>' +
      botonCopiar +
    "</div>" +
    '<button class="enlace" id="nuevo">Empezar un control nuevo</button>';

  const contenidoExcel = await armarExcel(nombreControlador, fecha);
  const nombreArchivo = "stock-check_" + new Date().toISOString().slice(0, 10) + ".xlsx";

  buscar("descargar").addEventListener("click", function () {
    descargar(contenidoExcel, nombreArchivo);
  });

  if (sePuedeEnviar()) {
    const boton = buscar("enviar");
    const casilla = buscar("para");
    const estado = buscar("estado");

    const avisar = function (clase, texto) {
      estado.className = "estado " + clase;
      estado.textContent = texto;
    };

    /* Traduce los errores del navegador a algo que se entienda.
     *
     * "Failed to fetch" (Chrome) y "Load failed" (Safari) son el mismo caso:
     * no se pudo ni hablar con Google. Casi siempre es la señal, pero también
     * pasa si la dirección de config.js quedó mal escrita. */
    const enCriollo = function (error) {
      const m = error.message || "";
      if (m === "Failed to fetch" || m === "Load failed") {
        return "no se pudo hablar con Google. Puede ser la señal, o que la " +
               "dirección de config.js esté mal.";
      }
      return m.endsWith(".") ? m.toLowerCase() : m.toLowerCase() + ".";
    };

    boton.addEventListener("click", async function () {
      const para = casilla.value.trim();

      if (!pareceMail(para)) {
        avisar("mal", "Revisá la dirección: no parece un mail.");
        casilla.focus();
        return;
      }
      if (!navigator.onLine) {
        avisar("mal", "Sin señal. Descargá el Excel y mandalo cuando vuelva.");
        return;
      }

      // Se guarda antes de intentar: si el envío falla, al menos no hay que
      // volver a escribir la dirección.
      guardar(GUARDADO_MAIL, para);

      boton.disabled = true;
      boton.textContent = "Enviando…";
      avisar("", "");

      try {
        await mandarElMail(
          para,
          "Stock check " + fecha + " — NOMA Projects",
          mail,
          contenidoExcel,
          nombreArchivo
        );
        boton.textContent = "Enviado ✓";
        avisar("bien", "Le llegó a " + para + ", con el Excel adjunto.");
      } catch (error) {
        boton.disabled = false;
        boton.textContent = "Reintentar el envío";
        avisar(
          "mal",
          "No se pudo enviar: " + enCriollo(error) +
            "\nEl conteo no se perdió. Podés reintentar, o descargar el Excel " +
            "y mandarlo a mano."
        );
      }
    });
  }

  if (botonCopiar) {
    buscar("copiar").addEventListener("click", async function (evento) {
      const boton = evento.target;
      try {
        await navigator.clipboard.writeText(mail);
        boton.textContent = "Copiado ✓";
        setTimeout(function () {
          boton.textContent = "Copiar el texto del mail";
        }, 1800);
      } catch (e) {
        boton.textContent = "No se pudo copiar";
      }
    });
  }

  buscar("nuevo").addEventListener("click", function () {
    if (!confirm("¿Empezar de cero? Se borra el conteo actual.")) return;
    localStorage.removeItem(GUARDADO_CONTEO);
    location.reload();
  });
}

// ----------------------------------------------------------------- arranque ---

function mostrarSiHayConexion() {
  buscar("chip").classList.toggle("visible", !navigator.onLine);
}

async function iniciar() {
  const respuesta = await fetch("productos.json");
  const datos = await respuesta.json();
  productos = datos.productos;

  conteo = recuperar(GUARDADO_CONTEO, {});
  buscar("controlador").value = recuperar(GUARDADO_NOMBRE, "");
  buscar("sub").textContent =
    "NOMA Projects · Edition " + EDICION + " · " + productos.length + " productos";

  dibujarLista();
  actualizarProgreso();

  buscar("controlador").addEventListener("input", actualizarProgreso);
  buscar("finalizar").addEventListener("click", finalizar);

  window.addEventListener("online", mostrarSiHayConexion);
  window.addEventListener("offline", mostrarSiHayConexion);
  mostrarSiHayConexion();

  // El service worker es lo que hace que la app ande sin conexión.
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }

  // Le pedimos al celular que no borre el conteo.
  // Hace falta sobre todo en iPhone: cuando la app se abre desde el
  // navegador (por ejemplo al apoyar el celular en el tag NFC), iOS borra
  // los datos de las páginas que no se usan por una semana. Con esto pasa
  // a tratarlos como los de una app instalada. Si el celular dice que no,
  // no se rompe nada: sigue funcionando como antes.
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () {});
  }
}

iniciar();
