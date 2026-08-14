/**
 * Sends the stock check by email, with the Excel attached.
 *
 * This file does NOT run on the phone and is not published with the app: it
 * gets pasted into Google Apps Script and lives on Google's servers. The app
 * calls it when you tap "Send", and Google sends the email from your own
 * account.
 *
 * It is needed because a phone cannot send an email on its own. Either it
 * opens the Mail app so you send it yourself — and then the Excel cannot be
 * attached — or somebody sends it for you. This is that somebody.
 *
 * How to get it running: step by step in the README, section
 * "Sending the email on its own".
 */

// Put a long made-up key here, and the same one in docs/config.js.
// It is not a serious password: it is there so that if somebody finds out
// this script's address, they still cannot use it to send emails.
const KEY = "REPLACE-WITH-A-LONG-MADE-UP-KEY";

const EXCEL_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";


/** What runs every time the app taps "Send". */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (data.key !== KEY) {
      return reply({ ok: false, error: "The key does not match." });
    }
    if (!data.to) {
      return reply({ ok: false, error: "Missing who to send it to." });
    }
    if (!data.excel) {
      return reply({ ok: false, error: "The Excel is missing." });
    }

    // The Excel travels turned into text (base64), because a file cannot be
    // sent as it is inside a message of this kind. Here it is put back
    // together as a file.
    const attachment = Utilities.newBlob(
      Utilities.base64Decode(data.excel),
      EXCEL_TYPE,
      data.fileName || "stock-check.xlsx"
    );

    MailApp.sendEmail({
      to: data.to,
      subject: data.subject || "Stock check",
      body: data.body || "",
      attachments: [attachment],
    });

    return reply({ ok: true });
  } catch (error) {
    return reply({ ok: false, error: String(error) });
  }
}


/** To check from the browser that it got deployed properly.
 *  Paste the address ending in /exec and you should see an ok. */
function doGet() {
  return reply({ ok: true, message: "The email sender is up and running." });
}


function reply(object) {
  return ContentService
    .createTextOutput(JSON.stringify(object))
    .setMimeType(ContentService.MimeType.JSON);
}
