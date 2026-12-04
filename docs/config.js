/* Where the app sends the email once the check is finished.
 *
 * This is filled in once, following the steps in the README (section
 * "Sending the email on its own").
 *
 * While it is empty the app works just the same: instead of the send box it
 * shows the email text to copy and paste, the way it used to.
 */

const CONFIG = {
  // The address Google gives you when you deploy the Apps Script. Ends in /exec.
  SEND_URL:
    "https://script.google.com/macros/s/AKfycbz6C8lFTkSdNwAw7J1fCh7dVJTMUFxTXsigdiY2TEqbs3d3smhf499lc-6P8gehG_bRQQ/exec",

  // The same key you put at the top of send_email.gs.
  SEND_KEY: "noma-stock-4718-perro-azul",

  // The email that shows up already typed in the box. It can be changed by
  // hand before sending, and the app remembers the last one you used.
  DEFAULT_EMAIL: "",
};
