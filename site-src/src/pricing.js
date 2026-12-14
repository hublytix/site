/* Pricing logic for /pricing. Pure functions, no DOM, so it can be unit tested with node --test.
   All amounts are INR. Change a price here and the page, the quote and the structured data follow. */

export const PRICES = {
  call: 249,
  landing: 7999,
  siteBase: 14999,        /* includes siteIncluded pages */
  siteIncluded: 5,
  siteExtraPage: 1500,    /* each page above siteIncluded */
  siteFewerPage: 2000,    /* each page below siteIncluded, down to siteMinPages */
  siteMinPages: 3,        /* a 1 or 2 page site is a Landing page, so the Website starts at 3 pages */
  siteMaxPages: 15,
  siteFloor: 7999,        /* the Website never prices below this */
  brand: 4999,
  designPage: 1999,
  designMin: 1,
  designMax: 20,
  agentBase: 9999,        /* 1 platform and 1 use case */
  agentExtraPlatform: 2999,
  agentVoice: 4999,
  agentExtraUseCase: 2499,
  social: 6999,           /* per month */
  adsChannel: 5999,       /* per channel per month */
  adsMaxChannels: 3,
  agentMgmt: 3999,        /* per month */
  startupPct: 15,
  startupMonths: 3,
  agencyMultiple: 2.5,    /* indicative estimate only */
};

/* PLACEHOLDER. No hosting price exists in the approved draft, the brochure or anywhere on the box.
   Set priceInr to a number (per year) once Gowtham confirms it. While it is null the page shows
   "Price to be confirmed" and the line is left out of every total. */
export const HOSTING = { priceInr: null, unit: "year" };

export const CALL_URL = "https://rzp.io/rzp/lCbVSYV";

export const PLATFORMS = [
  ["web", "Website chat widget"], ["wa", "WhatsApp"], ["ig", "Instagram and Facebook DMs"],
  ["email", "Email assistant"], ["work", "Slack or Microsoft Teams"],
];
export const USE_CASES = [
  ["lead", "Lead capture and qualification"], ["book", "Appointment booking"], ["support", "Customer support and FAQs"],
  ["orders", "Order tracking and updates"], ["follow", "Sales follow ups"], ["kb", "Internal knowledge assistant"],
];

export const fmt = (n) => {
  const s = String(Math.round(n));
  const last3 = s.slice(-3), rest = s.slice(0, -3);
  return "\u20B9" + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," : "") + last3;
};

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.round(Number(n) || lo)));

export const websitePrice = (pages) => {
  const p = clamp(pages, PRICES.siteMinPages, PRICES.siteMaxPages);
  const raw = p >= PRICES.siteIncluded
    ? PRICES.siteBase + (p - PRICES.siteIncluded) * PRICES.siteExtraPage
    : PRICES.siteBase - (PRICES.siteIncluded - p) * PRICES.siteFewerPage;
  return Math.max(PRICES.siteFloor, raw);
};

export const EMPTY_SEL = {
  landing: false, website: false, pages: 5, brand: false, design: false, designPages: 5,
  agent: false, platforms: [], voice: false, useCases: [], hosting: false,
  social: false, ads: false, channels: 1, agentMgmt: false, startup: false,
};

export function quote(sel) {
  const s = { ...EMPTY_SEL, ...sel };
  const once = [], month = [];
  const pageWord = (n) => n + (n === 1 ? " page" : " pages");
  if (s.landing) once.push({ label: "Landing page", detail: "1 page", amount: PRICES.landing });
  if (s.website) {
    const p = clamp(s.pages, PRICES.siteMinPages, PRICES.siteMaxPages);
    once.push({ label: "Website", detail: pageWord(p), amount: websitePrice(p) });
  }
  if (s.brand) once.push({ label: "Brand starter kit", detail: "Logo, colours, social templates", amount: PRICES.brand });
  if (s.design) {
    const n = clamp(s.designPages, PRICES.designMin, PRICES.designMax);
    once.push({ label: "Design", detail: pageWord(n) + " at " + fmt(PRICES.designPage), amount: n * PRICES.designPage });
  }
  if (s.agent) {
    const plat = (s.platforms || []).length, uc = (s.useCases || []).length;
    const extraP = Math.max(0, plat - 1), extraU = Math.max(0, uc - 1);
    const amount = PRICES.agentBase + extraP * PRICES.agentExtraPlatform + (s.voice ? PRICES.agentVoice : 0) + extraU * PRICES.agentExtraUseCase;
    const bits = [Math.max(1, plat) + (Math.max(1, plat) === 1 ? " platform" : " platforms")];
    if (s.voice) bits.push("voice");
    bits.push(Math.max(1, uc) + (Math.max(1, uc) === 1 ? " use case" : " use cases"));
    once.push({ label: "Custom AI agent", detail: bits.join(", "), amount });
  }
  if (s.hosting) {
    if (typeof HOSTING.priceInr === "number") once.push({ label: "Hosting", detail: "per " + HOSTING.unit, amount: HOSTING.priceInr });
    else once.push({ label: "Hosting", detail: "", amount: 0, tbc: true });
  }
  if (s.social) month.push({ label: "Social media management", detail: "", amount: PRICES.social });
  if (s.ads) {
    const c = clamp(s.channels, 1, PRICES.adsMaxChannels);
    month.push({ label: "Ads management", detail: c + (c === 1 ? " channel" : " channels"), amount: c * PRICES.adsChannel });
  }
  if (s.agentMgmt) month.push({ label: "AI agent management", detail: "", amount: PRICES.agentMgmt });

  const onceTotal = once.reduce((a, l) => a + l.amount, 0);
  const monthTotal = month.reduce((a, l) => a + l.amount, 0);
  const discounted = !!s.startup && monthTotal > 0;
  const monthDisc = discounted ? Math.round(monthTotal * (100 - PRICES.startupPct) / 100) : monthTotal;
  const total = onceTotal + monthDisc;           /* one time cost plus the first month */
  const agency = Math.round(total * PRICES.agencyMultiple);
  const saving = agency - total;
  const savingPct = agency > 0 ? Math.round(100 * saving / agency) : 0;
  return {
    once, month, onceTotal, monthTotal, discounted, monthDisc, discountPerMonth: monthTotal - monthDisc,
    total, agency, saving, savingPct, empty: once.length + month.length === 0,
    hostingTbc: once.some((l) => l.tbc),
  };
}

export function quoteText(sel) {
  const q = quote(sel);
  const row = (l, per) => "- " + l.label + (l.detail ? " (" + l.detail + ")" : "") + ": " + (l.tbc ? "price to be confirmed" : fmt(l.amount) + (per || ""));
  const out = ["Hublytix quote request (indicative, prices in INR)", ""];
  if (q.once.length) { out.push("One time"); q.once.forEach((l) => out.push(row(l))); out.push("One time total: " + fmt(q.onceTotal), ""); }
  if (q.month.length) {
    out.push("Monthly"); q.month.forEach((l) => out.push(row(l, " per month")));
    out.push("Monthly total: " + fmt(q.monthTotal) + " per month");
    if (q.discounted) out.push("Startup or one person company discount: " + PRICES.startupPct + "% off for the first " + PRICES.startupMonths + " months, so " + fmt(q.monthDisc) + " per month for " + PRICES.startupMonths + " months, then " + fmt(q.monthTotal) + " per month");
    out.push("");
  }
  out.push("One time cost plus first month: " + fmt(q.total));
  out.push("Third party AI subscriptions and usage fees are billed by the provider at cost. No GST charged.");
  return out.join("\n");
}
