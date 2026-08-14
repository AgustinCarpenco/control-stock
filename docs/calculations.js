/* The stock check calculations, kept apart from the screen.
 *
 * They live here and not in app.js for two reasons:
 *   - app.js stays dedicated to drawing the screen
 *   - these functions can be tested on their own with "node test.js"
 *
 * No function in this file touches the screen or saves anything:
 * a product and a number go in, a result comes out.
 */

/* 6 instead of 6.0, but a half shows as 0,5.
 *
 * The comma is on purpose: the app is used in Denmark, where half a carafe is
 * written 0,5 and not 0.5. The text is in English, the numbers are local. */
function num(n) {
  return Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
}

/**
 * How a product stands, based on what is in the storage room.
 * Returns "red" (below minimum), "amber" (short of ideal),
 * "green" (reached the ideal) or "" if it has not been counted yet.
 */
function statusOf(product, actual) {
  if (actual === undefined || actual === null) return "";
  if (actual < product.minimum) return "red";
  if (actual < product.ideal) return "amber";
  return "green";
}

/** How much has to be ordered. null if the product was not counted. */
function toOrder(product, actual) {
  if (actual === undefined || actual === null) return null;
  return Math.max(0, product.ideal - actual);
}

/** The products that have to be ordered, in checklist order. */
function missing(products, count) {
  return products.filter((p) => {
    const short = toOrder(p, count[p.product]);
    return short !== null && short > 0;
  });
}

/** The ones below the minimum: these are the urgent ones. */
function belowMinimum(products, count) {
  return products.filter((p) => statusOf(p, count[p.product]) === "red");
}

/** How many products have been counted already. */
function counted(products, count) {
  return products.filter((p) => count[p.product] !== undefined).length;
}

/** The body of the email, ready to send. */
function writeEmail(products, count, checkedBy, date) {
  const order = missing(products, count);
  const critical = belowMinimum(products, count).filter((p) => order.includes(p));
  const notCounted = products.length - counted(products, count);

  const lines = [`Stock check completed on ${date} by ${checkedBy}.`, ""];

  if (order.length === 0) {
    lines.push("All products are at or above ideal stock. Nothing to order this time.");
  } else {
    lines.push("The following products need to be ordered:", "");
    for (const p of order) {
      const urgent = statusOf(p, count[p.product]) === "red" ? "  [BELOW MINIMUM]" : "";
      lines.push(`- ${p.product} (${p.format}): ${num(toOrder(p, count[p.product]))}${urgent}`);
    }
    if (critical.length > 0) {
      lines.push("", `${critical.length} product(s) below minimum stock — priority order.`);
    }
  }

  if (notCounted > 0) {
    lines.push("", `Note: ${notCounted} product(s) were not counted in this check.`);
  }

  lines.push("", "The completed checklist is attached.", "", "Best regards,", checkedBy);
  return lines.join("\n");
}

// So these functions can be used from test.js (outside the browser).
if (typeof module !== "undefined") {
  module.exports = { num, statusOf, toOrder, missing, belowMinimum, counted, writeEmail };
}
