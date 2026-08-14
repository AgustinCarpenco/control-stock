/* Stock Check — NOMA Projects
 *
 * This app installs on the phone and works with no connection.
 * Whatever gets counted is saved on the phone (localStorage), so if the signal
 * drops or the app is closed, the count is still there.
 *
 * The calculations are in calculations.js. This file is only the screen.
 */

// Header details taken from the boss's checklist.
const EDITION = "1";
const VALIDATION = "14-07-2026";

// The names we save things under on the phone.
const SAVED_COUNT = "noma.count";
const SAVED_NAME = "noma.name";
const SAVED_EMAIL = "noma.email";

let products = [];   // loaded from products.json
let count = {};      // { "Klorin": 3, ... }

// ------------------------------------------------------------------- helpers ---

function find(id) {
  return document.getElementById(id);
}

function save(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch (e) {
    // If the phone refuses to save (private mode, disk full) the app keeps
    // working just the same, it only will not bring the count back later.
  }
}

function load(name, ifMissing) {
  try {
    const saved = localStorage.getItem(name);
    return saved === null ? ifMissing : JSON.parse(saved);
  } catch (e) {
    return ifMissing;
  }
}

/** Turns text into something safe to drop inside the HTML. */
function safeText(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// -------------------------------------------------------------------- screen ---

function drawList() {
  const list = find("list");
  list.innerHTML = "";

  // We group by category so the list is quicker to walk through.
  const categories = [];
  for (const p of products) {
    if (!categories.includes(p.category)) categories.push(p.category);
  }

  for (const category of categories) {
    const inGroup = products.filter((p) => p.category === category);

    const title = document.createElement("div");
    title.className = "category";
    title.textContent = category + " · " + inGroup.length;
    list.appendChild(title);

    for (const p of inGroup) {
      list.appendChild(drawProduct(p));
    }
  }
}

function drawProduct(p) {
  const card = document.createElement("div");
  card.className = "item";
  card.dataset.product = p.product;

  const photo = p.photo
    ? '<img class="photo" src="photos/' + p.photo + '" alt="" loading="lazy">'
    : '<div class="photo empty">📦</div>';

  card.innerHTML =
    photo +
    '<div class="details">' +
      '<div class="name">' + safeText(p.product) + "</div>" +
      '<div class="meta">' + safeText(p.format) +
        " · min " + num(p.minimum) + " · ideal " + num(p.ideal) + "</div>" +
      '<div class="status"></div>' +
    "</div>" +
    '<div class="counter">' +
      '<button type="button" data-step="-1" aria-label="Subtract">−</button>' +
      '<input type="number" inputmode="decimal" min="0" step="1" placeholder="—">' +
      '<button type="button" data-step="1" aria-label="Add">+</button>' +
    "</div>";

  const field = card.querySelector("input");
  if (count[p.product] !== undefined) {
    field.value = count[p.product];
  }

  field.addEventListener("input", function () {
    const typed = field.value.trim();
    if (typed === "") {
      delete count[p.product];
    } else {
      const number = parseFloat(typed.replace(",", "."));
      count[p.product] = isNaN(number) ? 0 : Math.max(0, number);
    }
    onChange(p, card);
  });

  const buttons = card.querySelectorAll("button");
  for (const button of buttons) {
    button.addEventListener("click", function () {
      const step = Number(button.dataset.step);
      const now = count[p.product] === undefined ? 0 : count[p.product];
      count[p.product] = Math.max(0, now + step);
      field.value = count[p.product];
      onChange(p, card);
    });
  }

  paintStatus(p, card);
  return card;
}

function onChange(p, card) {
  save(SAVED_COUNT, count);
  paintStatus(p, card);
  updateProgress();
}

function paintStatus(p, card) {
  const actual = count[p.product];
  const status = statusOf(p, actual);
  const short = toOrder(p, actual);

  card.classList.remove("red", "amber", "green");
  if (status !== "") card.classList.add(status);

  const line = card.querySelector(".status");
  line.className = "status " + status;

  if (status === "red") line.textContent = "Below minimum — order " + num(short);
  else if (status === "amber") line.textContent = "Order " + num(short);
  else if (status === "green") line.textContent = "OK";
  else line.textContent = "";
}

function updateProgress() {
  const done = counted(products, count);
  const total = products.length;

  find("bar").style.width = total === 0 ? "0" : (done / total) * 100 + "%";
  find("progress").textContent = done + " of " + total + " counted";

  const urgent = belowMinimum(products, count).length;
  find("alerts").textContent = urgent === 0 ? "" : urgent + " below minimum";

  const name = find("checker").value.trim();
  find("finish").disabled = done === 0 || name === "";
}

// --------------------------------------------------------------------- Excel ---

/* Builds the Excel file in the same format as the boss's checklist.
 * It is made right here, on the phone: no internet needed. */
async function buildExcel(checkedBy, date) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Stock check");

  const BLUE = "FF1F4E78";
  const RED_FILL = "FFFFC7CE";
  const RED_TEXT = "FF9C0006";

  const line = { style: "thin", color: { argb: "FFBFBFBF" } };
  const border = { top: line, left: line, bottom: line, right: line };
  const centred = { horizontal: "center", vertical: "middle" };

  sheet.columns = [
    { width: 30 }, { width: 16 }, { width: 15 },
    { width: 13 }, { width: 13 }, { width: 11 },
  ];

  // --- header, the same as the checklist's ---
  sheet.mergeCells("A1:B2");
  sheet.getCell("A1").value = "Cleaning products checklist";
  sheet.getCell("A1").font = { name: "Arial", bold: true, size: 12 };
  sheet.getCell("A1").alignment = centred;

  sheet.getCell("C1").value = "Edition";
  sheet.getCell("D1").value = EDITION;
  sheet.getCell("C2").value = "Validation";
  sheet.getCell("D2").value = VALIDATION;
  for (const cell of ["C1", "D1", "C2", "D2"]) {
    sheet.getCell(cell).font = { name: "Arial", bold: true, size: 10 };
    sheet.getCell(cell).alignment = centred;
  }

  sheet.mergeCells("E1:F2");
  sheet.getCell("E1").value = "NOMA\nPROJECTS";
  sheet.getCell("E1").font = { name: "Arial", bold: true, size: 11 };
  sheet.getCell("E1").alignment = { horizontal: "center", vertical: "middle", wrapText: true };

  for (const cell of ["A1", "C1", "D1", "C2", "D2", "E1"]) {
    sheet.getCell(cell).border = border;
  }
  sheet.getRow(1).height = 22;
  sheet.getRow(2).height = 22;

  // --- column titles ---
  const titles = sheet.addRow([
    "Product", "Format", "Minimum stock", "Ideal stock", "Real stock", "To order",
  ]);
  titles.height = 20;
  titles.eachCell(function (cell) {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BLUE } };
    cell.font = { name: "Arial", bold: true, size: 10, color: { argb: "FFFFFFFF" } };
    cell.alignment = centred;
    cell.border = border;
  });

  // --- one row per product ---
  for (const p of products) {
    const actual = count[p.product];
    const wasCounted = actual !== undefined;
    const urgent = statusOf(p, actual) === "red";

    const row = sheet.addRow([
      p.product,
      p.format,
      p.minimum,
      p.ideal,
      wasCounted ? actual : "",
      wasCounted ? toOrder(p, actual) : "",
    ]);

    row.eachCell({ includeEmpty: true }, function (cell, column) {
      cell.border = border;
      if (column > 1) cell.alignment = centred;

      if (urgent) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: RED_FILL } };
        cell.font = { name: "Arial", size: 10, bold: true, color: { argb: RED_TEXT } };
      } else {
        cell.font = { name: "Arial", size: 10 };
      }
    });
  }

  // --- at the end: who did it and when ---
  sheet.addRow([]);
  const footer = sheet.addRow(["Checked by", checkedBy, "", "Date", date, ""]);
  footer.eachCell(function (cell, column) {
    cell.font = { name: "Arial", size: 10, bold: column === 1 || column === 4 };
  });

  sheet.views = [{ state: "frozen", ySplit: 3 }];
  return book.xlsx.writeBuffer();
}

function download(content, fileName) {
  const file = new Blob([content], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const address = URL.createObjectURL(file);

  const link = document.createElement("a");
  link.href = address;
  link.download = fileName;
  link.click();

  setTimeout(function () {
    URL.revokeObjectURL(address);
  }, 1000);
}

// ---------------------------------------------------------------- send email ---

/* Is automatic sending set up?
 *
 * If config.js is empty the app does not show the send box: it leaves the
 * email text to copy and paste, which is how it used to work. That way there
 * is never a button that does nothing. */
function canSend() {
  return (
    typeof CONFIG !== "undefined" &&
    !!CONFIG.SEND_URL &&
    !!CONFIG.SEND_KEY
  );
}

/** Bare minimum check: an at sign, and a dot after it. */
function looksLikeEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

/* The Excel is a file, and only text travels inside a message. This turns it
 * into text (base64); on the other side, the Google script puts it back
 * together as a file.
 *
 * It goes in batches because handing the whole file at once to
 * String.fromCharCode blows up on big files. */
function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const BATCH = 8192;
  let text = "";
  for (let i = 0; i < bytes.length; i += BATCH) {
    text += String.fromCharCode.apply(null, bytes.subarray(i, i + BATCH));
  }
  return btoa(text);
}

/** Asks the Google script to send the email. If something goes wrong, it says so. */
async function sendTheEmail(to, subject, body, excel, fileName) {
  const response = await fetch(CONFIG.SEND_URL, {
    method: "POST",
    // Sent as plain text on purpose. If we tell it this is "json", the browser
    // first asks a permission question that Apps Script does not know how to
    // answer, and the send fails without even being attempted.
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      key: CONFIG.SEND_KEY,
      to: to,
      subject: subject,
      body: body,
      excel: toBase64(excel),
      fileName: fileName,
    }),
  });

  if (!response.ok) {
    throw new Error("Google answered with an error (" + response.status + ")");
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.error || "It could not be sent.");
  }
}

// ------------------------------------------------------------------- summary ---

async function finish() {
  const checkedBy = find("checker").value.trim();
  const date = new Date().toLocaleDateString("en-GB");
  save(SAVED_NAME, checkedBy);

  find("list").classList.add("hidden");
  find("footer").classList.add("hidden");
  find("summary").classList.remove("hidden");
  window.scrollTo(0, 0);

  const order = missing(products, count);
  const urgent = belowMinimum(products, count);
  const notCounted = products.length - counted(products, count);
  const email = writeEmail(products, count, checkedBy, date);

  let rows = "";
  for (const p of order) {
    const isUrgent = statusOf(p, count[p.product]) === "red";
    rows +=
      '<li class="' + (isUrgent ? "critical" : "") + '">' +
        "<span>" + safeText(p.product) +
          '<br><small style="color:var(--muted)">' + safeText(p.format) + "</small></span>" +
        '<span class="qty">' + num(toOrder(p, count[p.product])) + "</span>" +
      "</li>";
  }

  const countNotice =
    notCounted > 0
      ? '<div class="notice warn"><strong>' + notCounted +
        "</strong> products were left uncounted. They go into the Excel with an empty cell.</div>"
      : '<div class="notice ok">Check complete: all ' +
        products.length + " products were counted.</div>";

  const orderBlock =
    order.length > 0
      ? '<div class="block"><h2>To order</h2><ul class="order-list">' + rows + "</ul></div>"
      : '<div class="notice ok">Nothing to order: everything is at the ideal or above.</div>';

  // The send box only shows up if config.js is filled in.
  const savedEmail =
    load(SAVED_EMAIL, "") ||
    (typeof CONFIG !== "undefined" ? CONFIG.DEFAULT_EMAIL : "") || "";

  const sendBlock = canSend()
    ? '<div class="block"><h2>Send the check</h2>' +
        '<div class="send">' +
          '<input type="text" id="to" inputmode="email" autocomplete="email" ' +
            'placeholder="manager\'s email" enterkeyhint="send" ' +
            'value="' + safeText(savedEmail) + '">' +
          '<button class="btn wide" id="send">Send with the Excel attached</button>' +
          '<div class="status" id="status"></div>' +
        "</div>" +
      "</div>"
    : "";

  /* With sending working, copying the text by hand is no longer needed.
     If it is not set up it is, because that is the only way to get it out. */
  const copyButton = canSend()
    ? ""
    : '<button class="btn wide grey" id="copy">Copy the email text</button>';

  find("summary").innerHTML =
    '<div class="cards">' +
      '<div class="card"><div class="n">' + order.length +
        '</div><div class="l">products to order</div></div>' +
      '<div class="card ' + (urgent.length > 0 ? "alert" : "") + '">' +
        '<div class="n">' + urgent.length + '</div><div class="l">below minimum</div></div>' +
    "</div>" +
    countNotice +
    orderBlock +
    '<div class="block"><h2>Email for the manager</h2>' +
      '<pre class="mail">' + safeText(email) + "</pre></div>" +
    sendBlock +
    '<div class="actions">' +
      '<button class="btn wide grey" id="download">Download the Excel</button>' +
      copyButton +
    "</div>" +
    '<button class="link" id="new">Start a new check</button>';

  const excelContent = await buildExcel(checkedBy, date);
  const fileName = "stock-check_" + new Date().toISOString().slice(0, 10) + ".xlsx";

  find("download").addEventListener("click", function () {
    download(excelContent, fileName);
  });

  if (canSend()) {
    const button = find("send");
    const box = find("to");
    const status = find("status");

    const report = function (className, text) {
      status.className = "status " + className;
      status.textContent = text;
    };

    /* Turns the browser's errors into something understandable.
     *
     * "Failed to fetch" (Chrome) and "Load failed" (Safari) are the same case:
     * we could not even talk to Google. Almost always the signal, but it also
     * happens if the address in config.js was typed wrong. */
    const inPlainEnglish = function (error) {
      const m = error.message || "";
      if (m === "Failed to fetch" || m === "Load failed") {
        return "we could not talk to Google. It may be the signal, or the " +
               "address in config.js may be wrong.";
      }
      return m.endsWith(".") ? m.toLowerCase() : m.toLowerCase() + ".";
    };

    button.addEventListener("click", async function () {
      const to = box.value.trim();

      if (!looksLikeEmail(to)) {
        report("bad", "Check the address: that does not look like an email.");
        box.focus();
        return;
      }
      if (!navigator.onLine) {
        report("bad", "No signal. Download the Excel and send it when it is back.");
        return;
      }

      // Saved before trying: if the send fails, at least the address does not
      // have to be typed again.
      save(SAVED_EMAIL, to);

      button.disabled = true;
      button.textContent = "Sending…";
      report("", "");

      try {
        await sendTheEmail(
          to,
          "Stock check " + date + " — NOMA Projects",
          email,
          excelContent,
          fileName
        );
        button.textContent = "Sent ✓";
        report("good", "It reached " + to + ", with the Excel attached.");
      } catch (error) {
        button.disabled = false;
        button.textContent = "Try sending again";
        report(
          "bad",
          "It could not be sent: " + inPlainEnglish(error) +
            "\nThe count was not lost. You can try again, or download the Excel " +
            "and send it by hand."
        );
      }
    });
  }

  if (copyButton) {
    find("copy").addEventListener("click", async function (event) {
      const button = event.target;
      try {
        await navigator.clipboard.writeText(email);
        button.textContent = "Copied ✓";
        setTimeout(function () {
          button.textContent = "Copy the email text";
        }, 1800);
      } catch (e) {
        button.textContent = "Could not copy";
      }
    });
  }

  find("new").addEventListener("click", function () {
    if (!confirm("Start from scratch? The current count is deleted.")) return;
    localStorage.removeItem(SAVED_COUNT);
    location.reload();
  });
}

// ------------------------------------------------------------------- startup ---

function showIfOffline() {
  find("chip").classList.toggle("visible", !navigator.onLine);
}

async function start() {
  const response = await fetch("products.json");
  const data = await response.json();
  products = data.products;

  count = load(SAVED_COUNT, {});
  find("checker").value = load(SAVED_NAME, "");
  find("sub").textContent =
    "NOMA Projects · Edition " + EDITION + " · " + products.length + " products";

  drawList();
  updateProgress();

  find("checker").addEventListener("input", updateProgress);
  find("finish").addEventListener("click", finish);

  window.addEventListener("online", showIfOffline);
  window.addEventListener("offline", showIfOffline);
  showIfOffline();

  // The service worker is what makes the app work with no connection.
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }

  // We ask the phone not to delete the count.
  // This is needed on iPhone above all: when the app is opened from the
  // browser (for example by tapping the phone on the NFC tag), iOS deletes
  // the data of pages that are not used for a week. With this it treats them
  // like an installed app's data instead. If the phone says no, nothing
  // breaks: it keeps working as before.
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(function () {});
  }
}

start();
