/**
 * Manda el control de stock por mail, con el Excel adjunto.
 *
 * Este archivo NO corre en el celular ni se publica con la app: va pegado en
 * Google Apps Script, y queda andando en los servidores de Google. La app lo
 * llama cuando tocás "Enviar", y Google manda el mail desde tu propia cuenta.
 *
 * Hace falta porque un teléfono no puede mandar un mail solo. O abre la app
 * de Mail para que lo mandes vos —y así no se puede adjuntar el Excel— o
 * alguien lo manda por vos. Esto es ese alguien.
 *
 * Cómo ponerlo a andar: está paso por paso en el README, sección
 * "Mandar el mail solo".
 */

// Poné acá una clave larga e inventada, y la misma en docs/config.js.
// No es una contraseña seria: sirve para que si alguien llega a averiguar la
// dirección de este script, igual no pueda usarlo para mandar mails.
const CLAVE = "CAMBIAR-POR-UNA-CLAVE-LARGA-INVENTADA";

const TIPO_EXCEL =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";


/** Lo que corre cada vez que la app toca "Enviar". */
function doPost(e) {
  try {
    const datos = JSON.parse(e.postData.contents);

    if (datos.clave !== CLAVE) {
      return responder({ ok: false, error: "La clave no coincide." });
    }
    if (!datos.para) {
      return responder({ ok: false, error: "Falta a quién mandarlo." });
    }
    if (!datos.excel) {
      return responder({ ok: false, error: "Falta el Excel." });
    }

    // El Excel viaja convertido a texto (base64), porque un archivo no se
    // puede mandar tal cual dentro de un mensaje de este tipo. Acá se vuelve
    // a armar como archivo.
    const adjunto = Utilities.newBlob(
      Utilities.base64Decode(datos.excel),
      TIPO_EXCEL,
      datos.nombreArchivo || "stock-check.xlsx"
    );

    MailApp.sendEmail({
      to: datos.para,
      subject: datos.asunto || "Stock check",
      body: datos.texto || "",
      attachments: [adjunto],
    });

    return responder({ ok: true });
  } catch (error) {
    return responder({ ok: false, error: String(error) });
  }
}


/** Para probar desde el navegador que quedó bien publicado.
 *  Pegá la dirección que termina en /exec y tenés que ver un ok. */
function doGet() {
  return responder({ ok: true, mensaje: "El enviador de mails está andando." });
}


function responder(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}
