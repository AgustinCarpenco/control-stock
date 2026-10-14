/* Checks that the stock check calculations come out right.
 *
 * Run with:   node test.js
 *
 * Nothing needs installing: it only uses what Node ships with.
 * If any line comes out with ✗, something broke.
 */

const fs = require("fs");
const path = require("path");

const calc = require("./docs/calculations.js");
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "docs", "products.json"), "utf8"));
const products = data.products;

let errors = 0;

function check(wentWell, description) {
  console.log((wentWell ? "✓" : "✗") + " " + description);
  if (!wentWell) errors++;
}

function product(name) {
  return products.find((p) => p.product === name);
}

// --------------------------------------------------------------------------
// 1. Each product's status, based on what is in the storage room
// --------------------------------------------------------------------------

const klorin = product("Klorin"); // minimum 2, ideal 6

check(calc.statusOf(klorin, 1) === "red", "Klorin with 1 is below the minimum (red)");
check(calc.statusOf(klorin, 2) === "amber", "Klorin with 2 sits right on the minimum (amber)");
check(calc.statusOf(klorin, 4) === "amber", "Klorin with 4 is short of the ideal (amber)");
check(calc.statusOf(klorin, 6) === "green", "Klorin with 6 reached the ideal (green)");
check(calc.statusOf(klorin, 9) === "green", "Klorin with 9 is above the ideal (green)");
check(calc.statusOf(klorin, undefined) === "", "Klorin uncounted has no status");

// --------------------------------------------------------------------------
// 2. How much has to be ordered
// --------------------------------------------------------------------------

check(calc.toOrder(klorin, 1) === 5, "Klorin with 1 → order 5");
check(calc.toOrder(klorin, 6) === 0, "Klorin with 6 → order nothing");
check(calc.toOrder(klorin, 10) === 0, "Klorin to spare → order nothing (never negative)");
check(calc.toOrder(klorin, undefined) === null, "Klorin uncounted → null, not 0");

// This one comes in halves: we have to make sure the 0,5 does not break.
const oxonia = product("P3-oxonia active S"); // minimum 0,5 · ideal 1
check(calc.toOrder(oxonia, 0.5) === 0.5, "P3-oxonia with 0,5 → order 0,5");
check(calc.statusOf(oxonia, 0.5) === "amber", "P3-oxonia right on the minimum is amber");
check(calc.statusOf(oxonia, 0) === "red", "P3-oxonia at 0 is below the minimum");

// These are counted in packages, not in kg or units: 30 kg of salt is 3 bags.
const salt = product("Dishwash salt"); // minimum 1 · ideal 3 (bags of 10 kg)
check(calc.toOrder(salt, 0) === 3, "Dishwash salt with no bags → order 3 bags, not 30");
check(calc.statusOf(salt, 3) === "green", "Dishwash salt with 3 bags reached the ideal");

const sponges = product("Yellow sponges"); // minimum 2 · ideal 10 (packs of 10)
check(calc.toOrder(sponges, 1) === 9, "Yellow sponges with 1 pack → order 9 packs");

// --------------------------------------------------------------------------
// 3. The numbers as they are shown
// --------------------------------------------------------------------------

check(calc.num(6) === "6", "the 6 shows as 6, not as 6.0");
check(calc.num(0.5) === "0,5", "a half shows with a comma: 0,5");
check(calc.num(12) === "12", "whole numbers show with no decimals");

// --------------------------------------------------------------------------
// 4. The lists and the email, with a sample check
// --------------------------------------------------------------------------

const count = {
  "Klorin": 1,                        // below minimum → order 5
  "Desinfektion med ethanol 85": 12,  // right on the ideal → order nothing
  "Håndopvask 10": 8,                 // short of the ideal → order 4
  "Blue towel": 0,                    // below minimum → order 1 pack
  "Yellow sponges": 12,               // to spare → order nothing
};

const order = calc.missing(products, count);
const urgent = calc.belowMinimum(products, count);

check(calc.counted(products, count) === 5, "5 products were counted");
check(order.length === 3, "there are 3 products to order");
check(urgent.length === 2, "there are 2 products below the minimum");
check(
  order[0].product === "Klorin",
  "the order list keeps the checklist's order"
);

const email = calc.writeEmail(products, count, "Agustin", "03/08/2026");

check(email.includes("- Klorin (1L bottle): 5  [BELOW MINIMUM]"), "the email flags the urgent one");
check(email.includes("- Håndopvask 10 (1L bottle): 4"), "the email lists what is short");
check(!email.includes("Yellow sponges"), "the email does not name what is complete");
check(email.includes("2 product(s) below minimum"), "the email sums up how many are urgent");
check(email.includes("15 product(s) were not counted"), "the email flags what was left uncounted");
check(email.includes("Best regards,\nAgustin"), "the email is signed");

// And the case where everything is complete: it should order nothing.
const fullCount = {};
for (const p of products) fullCount[p.product] = p.ideal;
const fullEmail = calc.writeEmail(products, fullCount, "Agustin", "03/08/2026");

check(
  calc.missing(products, fullCount).length === 0,
  "with everything at the ideal there is nothing to order"
);
check(
  fullEmail.includes("Nothing to order this time"),
  "the email says so when there is nothing to order"
);

// --------------------------------------------------------------------------
// 5. That the data and the photos are in order
// --------------------------------------------------------------------------

check(products.length === 20, "there are 20 products, as on the boss's checklist");

let brokenPhotos = 0;
for (const p of products) {
  if (p.photo && !fs.existsSync(path.join(__dirname, "docs", "photos", p.photo))) brokenPhotos++;
}
check(brokenPhotos === 0, "every photo listed really exists");

let badlyLoaded = 0;
for (const p of products) {
  if (p.minimum > p.ideal) badlyLoaded++;
}
check(badlyLoaded === 0, "no product has its minimum above its ideal");

// --------------------------------------------------------------------------

console.log("");
if (errors === 0) {
  console.log("All good: the numbers add up and the data is complete.");
} else {
  console.log("There are " + errors + " problem(s) to look at.");
  process.exit(1);
}
