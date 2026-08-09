/* Adónde manda el mail la app al terminar el control.
 *
 * Esto se llena una sola vez, siguiendo los pasos del README (sección
 * "Mandar el mail solo").
 *
 * Mientras esté vacío la app anda igual: en vez del casillero para enviar,
 * muestra el texto del mail para copiar y pegar, como venía haciendo.
 */

const CONFIG = {
  // La dirección que da Google al publicar el Apps Script. Termina en /exec.
  ENVIAR_URL:
    "https://script.google.com/macros/s/AKfycbz6C8lFTkSdNwAw7J1fCh7dVJTMUFxTXsigdiY2TEqbs3d3smhf499lc-6P8gehG_bRQQ/exec",

  // La misma clave que pusiste arriba de todo en enviar_mail.gs.
  ENVIAR_CLAVE: "noma-stock-4718-perro-azul",

  // El mail que aparece ya escrito en el casillero. Se puede cambiar a mano
  // antes de enviar, y la app recuerda el último que usaste.
  MAIL_POR_DEFECTO: "",
};
