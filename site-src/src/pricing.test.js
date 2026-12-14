import test from "node:test";
import assert from "node:assert/strict";
import { quote, websitePrice, fmt, PRICES, HOSTING } from "./pricing.js";

test("fmt uses Indian grouping", () => {
  assert.equal(fmt(7999), "\u20B97,999");
  assert.equal(fmt(136488), "\u20B91,36,488");
  assert.equal(fmt(0), "\u20B90");
});
test("website ladder is monotonic and never at or below a landing page", () => {
  let prev = PRICES.landing;
  for (let p = PRICES.siteMinPages; p <= PRICES.siteMaxPages; p++) { const v = websitePrice(p); assert.ok(v > prev, "pages " + p); prev = v; }
  assert.equal(websitePrice(5), 14999);
  assert.equal(websitePrice(8), 14999 + 3 * 1500);
  assert.equal(websitePrice(4), 12999);
  assert.equal(websitePrice(3), 10999);
  assert.equal(websitePrice(1), 10999); /* clamped to the 3 page minimum */
  assert.equal(websitePrice(99), websitePrice(15));
});
test("one time combo", () => {
  const q = quote({ landing: true, brand: true, design: true, designPages: 8 });
  assert.equal(q.onceTotal, 7999 + 4999 + 8 * 1999);
  assert.equal(q.monthTotal, 0);
  assert.equal(q.total, q.onceTotal);
  assert.equal(q.agency, Math.round(q.total * 2.5));
});
test("agent pricing", () => {
  assert.equal(quote({ agent: true }).onceTotal, 9999);
  assert.equal(quote({ agent: true, platforms: ["web"], useCases: ["lead"] }).onceTotal, 9999);
  assert.equal(quote({ agent: true, platforms: ["web", "wa", "ig"], useCases: ["lead", "book"], voice: true }).onceTotal, 9999 + 2 * 2999 + 4999 + 2499);
  assert.equal(quote({ agent: true, voice: true }).onceTotal, 9999 + 4999);
});
test("monthly and startup discount", () => {
  const sel = { social: true, ads: true, channels: 2, agentMgmt: true };
  const base = quote(sel);
  assert.equal(base.monthTotal, 6999 + 2 * 5999 + 3999);
  assert.equal(base.total, base.monthTotal);
  const disc = quote({ ...sel, startup: true });
  assert.equal(disc.monthDisc, Math.round(base.monthTotal * 0.85));
  assert.equal(disc.discountPerMonth, base.monthTotal - disc.monthDisc);
  assert.equal(quote({ startup: true, landing: true }).discounted, false); /* nothing monthly to discount */
});
test("mixed full quote", () => {
  const q = quote({ website: true, pages: 8, agent: true, platforms: ["web", "wa"], useCases: ["lead", "book"], social: true, ads: true, channels: 2, startup: true });
  assert.equal(q.onceTotal, 19499 + (9999 + 2999 + 2499));
  assert.equal(q.monthTotal, 6999 + 11998);
  assert.equal(q.total, q.onceTotal + Math.round(q.monthTotal * 0.85));
  assert.equal(q.saving, q.agency - q.total);
  assert.equal(q.savingPct, 60);
});
test("hosting placeholder stays out of totals", () => {
  assert.equal(HOSTING.priceInr, null);
  const q = quote({ landing: true, hosting: true });
  assert.equal(q.onceTotal, 7999);
  assert.equal(q.hostingTbc, true);
});
