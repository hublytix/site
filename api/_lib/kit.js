'use strict';

const EXPECTED_AMOUNT = 19900; // ₹199 in paise
const EXPECTED_CURRENCY = 'INR';
const EXPECTED_PAGE_ID = 'pl_U6ipAsohfdEZyw';
const PAY_ID_RE = /^pay_[A-Za-z0-9]+$/;
const PAGE_ID_RE = /pl_[A-Za-z0-9]+/g;
const DEFAULT_SALES_URL = '/meta-ads-fix-kit';

function isPayId(value) {
  return typeof value === 'string' && PAY_ID_RE.test(value) && value.length <= 80;
}

function isCheckRequest(query) {
  const v = String((query && query.check) || '').toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function isTruthyFlag(value) {
  const v = String(value == null ? '' : value).toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function isLookupRequest(query, body, method) {
  if (String(method || 'GET').toUpperCase() !== 'POST') return false;
  const src = Object.assign({}, query || {}, body || {});
  return isTruthyFlag(src.lookup) || isTruthyFlag(src.find);
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizePhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.indexOf('00') === 0) digits = digits.slice(2);
  if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
  if (digits.length === 11 && digits.indexOf('0') === 0) digits = digits.slice(1);
  return digits;
}

function phonesMatch(a, b) {
  const x = normalizePhone(a);
  const y = normalizePhone(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const nx = x.length >= 10 ? x.slice(-10) : x;
  const ny = y.length >= 10 ? y.slice(-10) : y;
  return nx.length === 10 && nx === ny;
}

function collectLookupContacts(query, body) {
  const src = Object.assign({}, query || {}, body || {});
  const email = normalizeEmail(src.email || src.contact_email || '');
  let phone = String(src.phone || src.contact || '');
  const combined = String(src.contact_value || src.q || src.query || '').trim();
  if (!email && !phone && combined) {
    if (combined.indexOf('@') !== -1) return { email: normalizeEmail(combined), phone: '' };
    return { email: '', phone: combined };
  }
  return { email: email, phone: phone };
}

function paymentContactValues(payment) {
  const emails = [];
  const phones = [];
  function addEmail(v) { const e = normalizeEmail(v); if (e) emails.push(e); }
  function addPhone(v) { if (v) phones.push(v); }
  if (!payment || typeof payment !== 'object') return { emails: emails, phones: phones };
  addEmail(payment.email);
  addPhone(payment.contact);
  const notes = payment.notes;
  if (notes && typeof notes === 'object') {
    addEmail(notes.email);
    addEmail(notes.contact_email);
    addPhone(notes.phone);
    addPhone(notes.contact);
  }
  return { emails: emails, phones: phones };
}

function paymentMatchesLookup(payment, email, phone) {
  if (!paymentAllowed(payment).ok) return false;
  const pages = collectPageIds(payment);
  if (pages.length && pages.indexOf(EXPECTED_PAGE_ID) === -1) return false;
  const contacts = paymentContactValues(payment);
  if (email) {
    const want = normalizeEmail(email);
    if (contacts.emails.some(function (e) { return e === want; })) return true;
  }
  if (phone) {
    if (contacts.phones.some(function (p) { return phonesMatch(p, phone); })) return true;
  }
  return false;
}

const LOOKUP_WINDOW_MS = 15 * 60 * 1000;
const LOOKUP_MAX = 8;
const lookupHits = new Map();

function clientIp(req) {
  const headers = (req && req.headers) || {};
  function hdr(name) {
    return headers[name] || headers[name.toLowerCase()] || '';
  }
  const xff = String(hdr('x-forwarded-for') || hdr('X-Forwarded-For') || '');
  const ip = (xff.split(',')[0] || '').trim() || String(hdr('x-real-ip') || hdr('X-Real-Ip') || '').trim();
  return ip || 'unknown';
}

function lookupRateLimited(ip) {
  const now = Date.now();
  const rec = lookupHits.get(ip);
  if (!rec || now - rec.start > LOOKUP_WINDOW_MS) {
    lookupHits.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > LOOKUP_MAX;
}

function resetLookupRateLimit() {
  lookupHits.clear();
}

/**
 * Razorpay Payment Pages can redirect after payment, but official Page Settings
 * docs only say "Redirect to your website" and do not list query names.
 * Checkout callback_url (POST) sends razorpay_payment_id, razorpay_order_id,
 * razorpay_signature. Payment Links typically append razorpay_payment_id,
 * razorpay_payment_link_id, razorpay_payment_link_reference_id,
 * razorpay_payment_link_status and razorpay_signature.
 * We accept a pay_* id from pid, razorpay_payment_id, payment_id, or any
 * other razorpay_*id query/body field, in GET or POST.
 */
function collectPaymentId(query, body) {
  const src = Object.assign({}, body || {}, query || {});
  const preferred = ['pid', 'razorpay_payment_id', 'payment_id'];
  for (let i = 0; i < preferred.length; i++) {
    const v = String(src[preferred[i]] || '').trim();
    if (isPayId(v)) return v;
  }
  const keys = Object.keys(src);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (/^razorpay_/i.test(key) && /id$/i.test(key)) {
      const v = String(src[key] || '').trim();
      if (isPayId(v)) return v;
    }
  }
  return '';
}

function collectPageIds(payment) {
  const found = [];
  function walk(value) {
    if (typeof value === 'string') {
      const matches = value.match(PAGE_ID_RE);
      if (matches) found.push.apply(found, matches);
    } else if (value && typeof value === 'object') {
      const vals = Array.isArray(value) ? value : Object.values(value);
      for (let i = 0; i < vals.length; i++) walk(vals[i]);
    }
  }
  if (!payment || typeof payment !== 'object') return [];
  walk(payment.payment_page_id);
  walk(payment.payment_page);
  walk(payment.notes);
  walk(payment.description);
  return found.filter(function (id, i, arr) { return arr.indexOf(id) === i; });
}

function paymentAllowed(payment) {
  if (!payment || typeof payment !== 'object') {
    return { ok: false, reason: 'invalid' };
  }
  if (payment.status !== 'captured') {
    return { ok: false, reason: 'status' };
  }
  if (Number(payment.amount) !== EXPECTED_AMOUNT) {
    return { ok: false, reason: 'amount' };
  }
  if (String(payment.currency) !== EXPECTED_CURRENCY) {
    return { ok: false, reason: 'currency' };
  }
  const pages = collectPageIds(payment);
  if (pages.length && pages.indexOf(EXPECTED_PAGE_ID) === -1) {
    return { ok: false, reason: 'page' };
  }
  return { ok: true };
}

function parseBody(req) {
  const body = req && req.body;
  if (!body) return {};
  if (typeof body === 'object' && !Buffer.isBuffer(body)) return body;
  const text = String(body);
  if (!text) return {};
  try { return JSON.parse(text); } catch (e) { /* fall through */ }
  try { return Object.fromEntries(new URLSearchParams(text)); } catch (e) { return {}; }
}

function deniedPage(salesUrl) {
  const href = salesUrl || DEFAULT_SALES_URL;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Payment needed | Hublytix</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500&display=swap" rel="stylesheet">
<style>
  :root{--paper:#F8F7F4;--ink:#24365A;--ink-2:#3C5077;--muted:#728096;--blue:#0057FF;--blue-hover:#0049D9;--line:#E4E7EC;--white:#fff}
  *{box-sizing:border-box}
  body{margin:0;background:var(--paper);color:var(--ink);font-family:'Space Grotesk',system-ui,sans-serif;line-height:1.6;padding:48px 20px;font-size:16px}
  .box{max-width:520px;margin:0 auto;background:var(--white);border:1px solid var(--line);border-radius:16px;padding:32px}
  h1{font-size:28px;letter-spacing:-.8px;font-weight:500;margin:0 0 12px;line-height:1.15}
  p{color:var(--ink-2);margin:0 0 14px}
  a.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;background:var(--blue);color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:500;margin-top:8px}
  a.btn:hover{background:var(--blue-hover)}
  .muted{color:var(--muted);font-size:16px;margin-top:18px}
  .muted a{color:var(--blue)}
</style>
</head>
<body>
  <div class="box">
    <h1>We could not confirm this payment.</h1>
    <p>The Meta Ads Fix Kit is available after a successful ₹199 payment. If you have not paid yet, you can go back to the kit page.</p>
    <a class="btn" href="${href}">Back to the Meta Ads Fix Kit</a>
    <p class="muted">If you already paid, email <a href="mailto:hello@hublytix.ai">hello@hublytix.ai</a> and we will help.</p>
  </div>
</body>
</html>`;
}


const crypto = require('crypto');
const capi = require('./capi');

const ENC_MAGIC = Buffer.from('HXK1');
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const DEFAULT_AUDIT_URL = 'https://rzp.io/rzp/lCbVSYV';

/**
 * Encrypted kit format (binary):
 *   HXK1 (4) + IV (12) + auth tag (16) + ciphertext
 * Cipher: AES-256-GCM. KIT_KEY is the raw 32-byte key, base64-encoded.
 */
function parseKitKey(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  let raw;
  try { raw = Buffer.from(trimmed, 'base64'); } catch (e) { return null; }
  if (raw.length !== KEY_LENGTH) return null;
  return raw;
}

function encryptKit(plain, key) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([ENC_MAGIC, iv, tag, ciphertext]);
}

function decryptKit(blob, key) {
  if (!Buffer.isBuffer(blob) || blob.length < 4 + IV_LENGTH + TAG_LENGTH) {
    throw new Error('invalid blob');
  }
  if (!blob.subarray(0, 4).equals(ENC_MAGIC)) {
    throw new Error('invalid blob');
  }
  const iv = blob.subarray(4, 4 + IV_LENGTH);
  const tag = blob.subarray(4 + IV_LENGTH, 4 + IV_LENGTH + TAG_LENGTH);
  const ciphertext = blob.subarray(4 + IV_LENGTH + TAG_LENGTH);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

function resolveAuditUrl(env) {
  const v = env && typeof env.AUDIT_URL === 'string' ? env.AUDIT_URL.trim() : '';
  if (!v || v === 'AUDIT_URL' || v === 'AUDIT_URL_PLACEHOLDER') return DEFAULT_AUDIT_URL;
  return v;
}

function applyAuditUrl(html, env) {
  return String(html).split('AUDIT_URL').join(resolveAuditUrl(env));
}

function createHandler(deps) {
  const fetchFn = deps.fetch;
  const readFile = deps.readFile;
  const existsSync = deps.existsSync;
  const env = deps.env;
  const files = deps.filePaths;
  const salesUrl = deps.salesUrl || DEFAULT_SALES_URL;

  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');

    if (req.method !== 'GET' && req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'GET, POST');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Method not allowed');
      return;
    }

    const query = req.query || {};
    const body = parseBody(req);

    if (isLookupRequest(query, body, req.method)) {
      await handleLookup(req, res, { fetchFn: fetchFn, env: env, query: query, body: body });
      return;
    }

    const paymentId = collectPaymentId(query, body);
    const orderId = paymentId ? '' : collectOrderId(query, {});
    if (orderId && isCheckRequest(query)) {
      await handleOrderCheck(req, res, { fetchFn: fetchFn, env: env, orderId: orderId });
      return;
    }
    const format = String((query.f || query.format || 'pdf')).toLowerCase() === 'html' ? 'html' : 'pdf';
    const checkOnly = isCheckRequest(query);

    function deny(status) {
      res.statusCode = status || 403;
      if (checkOnly) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false }));
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(deniedPage(salesUrl));
    }

    if (!paymentId) {
      deny(403);
      return;
    }

    const keyId = env.RAZORPAY_KEY_ID;
    const keySecret = env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      console.error('kit download: Razorpay env vars are not set');
      deny(500);
      return;
    }

    let payment;
    try {
      const auth = Buffer.from(keyId + ':' + keySecret).toString('base64');
      const rzpRes = await fetchFn('https://api.razorpay.com/v1/payments/' + encodeURIComponent(paymentId), {
        method: 'GET',
        headers: {
          Authorization: 'Basic ' + auth,
          Accept: 'application/json'
        }
      });
      if (rzpRes.status === 404 || rzpRes.status === 400) {
        deny(403);
        return;
      }
      if (!rzpRes.ok) {
        console.error('kit download: Razorpay API status', rzpRes.status);
        deny(502);
        return;
      }
      payment = await rzpRes.json();
    } catch (err) {
      console.error('kit download: Razorpay request failed');
      deny(502);
      return;
    }

    const check = paymentAllowed(payment);
    if (!check.ok) {
      deny(403);
      return;
    }

    if (checkOnly) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({
        ok: true,
        amount: EXPECTED_AMOUNT / 100,
        currency: EXPECTED_CURRENCY,
        payment_id: payment.id || paymentId
      }));
      return;
    }

    const key = parseKitKey(env.KIT_KEY);
    if (!key) {
      console.error('kit download: KIT_KEY is not set');
      deny(500);
      return;
    }

    const filePath = format === 'html' ? files.html : files.pdf;
    if (!existsSync(filePath)) {
      if (format === 'html') {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Phone version coming soon | Hublytix</title>
<style>body{margin:0;background:#F8F7F4;color:#24365A;font-family:'Space Grotesk',system-ui,sans-serif;padding:48px 20px;line-height:1.6;font-size:16px}
.box{max-width:520px;margin:0 auto;background:#fff;border:1px solid #E4E7EC;border-radius:16px;padding:32px}
a{color:#0057FF}</style></head><body><div class="box">
<h1 style="font-weight:500;letter-spacing:-.6px">Your payment is confirmed.</h1>
<p>The phone version is being added. Please download the PDF for now, or email <a href="mailto:hello@hublytix.ai">hello@hublytix.ai</a>.</p>
<p><a href="/api/kit?pid=${encodeURIComponent(paymentId)}&amp;f=pdf">Download PDF</a></p>
</div></body></html>`);
        return;
      }
      deny(500);
      return;
    }

    let data;
    try {
      const blob = await readFile(filePath);
      data = decryptKit(blob, key);
    } catch (err) {
      console.error('kit download: could not decrypt kit');
      deny(500);
      return;
    }

    try {
      if (format === 'html') {
        const html = applyAuditUrl(data.toString('utf8'), env);
        const out = Buffer.from(html, 'utf8');
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Content-Disposition', 'inline; filename="Hublytix-Meta-Ads-Fix-Kit.html"');
        res.end(out);
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="Hublytix-Meta-Ads-Fix-Kit.pdf"');
      res.setHeader('Content-Length', String(data.length));
      res.end(data);
    } catch (err) {
      console.error('kit download: could not serve file');
      deny(500);
    }
  };
}

async function handleLookup(req, res, opts) {
  const fetchFn = opts.fetchFn;
  const env = opts.env || {};
  const contacts = collectLookupContacts(opts.query, opts.body);
  const email = contacts.email;
  const phone = contacts.phone;
  const headers = (req && req.headers) || {};
  const accept = String(headers.accept || headers.Accept || '');
  const contentType = String(headers['content-type'] || headers['Content-Type'] || '');
  const wantsJson = /application\/json/i.test(accept) || /application\/json/i.test(contentType);

  function finish(status, payload, pid) {
    if (!wantsJson && pid) {
      res.statusCode = 303;
      res.setHeader('Location', '/kit-thank-you?pid=' + encodeURIComponent(pid));
      res.end();
      return;
    }
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(payload));
  }

  if (!email && !normalizePhone(phone)) {
    finish(403, { ok: false });
    return;
  }

  const ip = clientIp(req);
  if (lookupRateLimited(ip)) {
    finish(429, { ok: false });
    return;
  }

  const keyId = env.RAZORPAY_KEY_ID;
  const keySecret = env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    console.error('kit lookup: Razorpay env vars are not set');
    finish(500, { ok: false });
    return;
  }

  const from = Math.floor(Date.now() / 1000) - 48 * 60 * 60;
  let items = [];
  try {
    const auth = Buffer.from(keyId + ':' + keySecret).toString('base64');
    const rzpRes = await fetchFn(
      'https://api.razorpay.com/v1/payments?count=100&from=' + encodeURIComponent(String(from)),
      {
        method: 'GET',
        headers: {
          Authorization: 'Basic ' + auth,
          Accept: 'application/json'
        }
      }
    );
    if (!rzpRes.ok) {
      console.error('kit lookup: Razorpay API status', rzpRes.status);
      finish(502, { ok: false });
      return;
    }
    const data = await rzpRes.json();
    items = (data && data.items) || [];
  } catch (err) {
    console.error('kit lookup: Razorpay request failed');
    finish(502, { ok: false });
    return;
  }

  const matches = items.filter(function (p) { return paymentMatchesLookup(p, email, phone); });
  matches.sort(function (a, b) { return (b.created_at || 0) - (a.created_at || 0); });
  const found = matches[0];
  if (!found || !isPayId(found.id)) {
    finish(403, { ok: false });
    return;
  }
  await sendPurchaseCapi({ fetchFn: fetchFn, env: env, req: req, paymentId: found.id, payment: found });
  finish(200, { ok: true, payment_id: found.id }, found.id);
}

const ORDER_ID_RE = /^order_[A-Za-z0-9]+$/;
const KIT_PRODUCT = 'meta-ads-fix-kit';

function isOrderId(value) {
  return typeof value === 'string' && ORDER_ID_RE.test(value) && value.length <= 80;
}

function collectOrderId(query, body) {
  const src = Object.assign({}, body || {}, query || {});
  const keys = ['oid', 'razorpay_order_id', 'order_id'];
  for (let i = 0; i < keys.length; i++) {
    const v = String(src[keys[i]] || '').trim();
    if (isOrderId(v)) return v;
  }
  return '';
}

function razorpayAuth(env) {
  const keyId = env && env.RAZORPAY_KEY_ID;
  const keySecret = env && env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return '';
  return 'Basic ' + Buffer.from(keyId + ':' + keySecret).toString('base64');
}

/**
 * Checkout signature for an order payment:
 * HMAC-SHA256(order_id + "|" + payment_id, key_secret), hex.
 */
function verifyCheckoutSignature(orderId, paymentId, signature, secret) {
  if (!isOrderId(orderId) || !isPayId(paymentId) || !secret) return false;
  const sig = String(signature || '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sig)) return false;
  const expected = crypto.createHmac('sha256', secret).update(orderId + '|' + paymentId).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'));
  } catch (e) {
    return false;
  }
}

function orderIsKit(order) {
  return !!order && typeof order === 'object' &&
    Number(order.amount) === EXPECTED_AMOUNT &&
    String(order.currency) === EXPECTED_CURRENCY &&
    !!order.notes && order.notes.product === KIT_PRODUCT;
}

/**
 * GET /api/kit?oid=order_xxx&check=1
 * The order is created by /api/kit-order for this kit only. Returns the
 * captured 199 INR payment id on that order, so the thank-you page can
 * unlock without the buyer typing anything. pending=true means the order
 * exists but no captured payment is on it yet (the page keeps polling).
 */
async function handleOrderCheck(req, res, opts) {
  const fetchFn = opts.fetchFn;
  const orderId = opts.orderId;
  function finish(status, payload) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(payload));
  }
  const auth = razorpayAuth(opts.env);
  if (!auth) {
    console.error('kit order check: Razorpay env vars are not set');
    finish(500, { ok: false });
    return;
  }
  const headers = { Authorization: auth, Accept: 'application/json' };
  try {
    const oRes = await fetchFn('https://api.razorpay.com/v1/orders/' + encodeURIComponent(orderId), { method: 'GET', headers: headers });
    if (oRes.status === 404 || oRes.status === 400) { finish(403, { ok: false }); return; }
    if (!oRes.ok) { console.error('kit order check: Razorpay API status', oRes.status); finish(502, { ok: false }); return; }
    const order = await oRes.json();
    if (!orderIsKit(order)) { finish(403, { ok: false }); return; }
    const pRes = await fetchFn('https://api.razorpay.com/v1/orders/' + encodeURIComponent(orderId) + '/payments', { method: 'GET', headers: headers });
    if (!pRes.ok) { console.error('kit order check: Razorpay API status', pRes.status); finish(502, { ok: false }); return; }
    const data = await pRes.json();
    const items = ((data && data.items) || []).filter(function (p) {
      return paymentAllowed(p).ok && isPayId(p.id) && (!p.order_id || p.order_id === orderId);
    });
    items.sort(function (a, b) { return (b.created_at || 0) - (a.created_at || 0); });
    if (items[0]) {
      await sendPurchaseCapi({ fetchFn: fetchFn, env: opts.env, req: req, paymentId: items[0].id, orderId: orderId, payment: items[0], order: order });
      finish(200, { ok: true, amount: EXPECTED_AMOUNT / 100, currency: EXPECTED_CURRENCY, payment_id: items[0].id });
      return;
    }
    finish(403, { ok: false, pending: order.status !== 'paid' });
  } catch (err) {
    console.error('kit order check: Razorpay request failed');
    finish(502, { ok: false });
  }
}

const ORDER_WINDOW_MS = 15 * 60 * 1000;
const ORDER_MAX = 20;
const orderHits = new Map();

function orderRateLimited(ip) {
  const now = Date.now();
  const rec = orderHits.get(ip);
  if (!rec || now - rec.start > ORDER_WINDOW_MS) {
    orderHits.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > ORDER_MAX;
}

function resetOrderRateLimit() {
  orderHits.clear();
}

/**
 * POST /api/kit-order -> {ok, order_id, key_id, amount, currency}
 * Creates a 199 INR Razorpay Order for the kit, used by checkout.js on the
 * sales page. key_id is the public key; the secret never leaves the server.
 */
function createOrderHandler(deps) {
  const fetchFn = deps.fetch;
  const env = deps.env || {};
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (!req || req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST');
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    if (orderRateLimited(clientIp(req))) {
      res.statusCode = 429;
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    const auth = razorpayAuth(env);
    if (!auth) {
      console.error('kit order: Razorpay env vars are not set');
      res.statusCode = 500;
      res.end(JSON.stringify({ ok: false }));
      return;
    }
    // Browser fields for the Conversions API. Cookies are read here because the
    // later checkout POST back to us is cross-site and would not carry them.
    const body = parseBody(req);
    const cookies = capi.parseCookies(capi.headerOf(req, 'cookie'));
    const fbp = capi.validFbp(cookies._fbp);
    const fbc = capi.resolveFbc(cookies._fbc, String(body.fbclid || ''), Date.now());
    const eventId = capi.validEventId(String(body.event_id || ''));
    const orderNotes = { product: KIT_PRODUCT };
    if (fbp) orderNotes.fbp = fbp;
    if (fbc) orderNotes.fbc = fbc;
    const capiDone = (capi.capiEnabled(env) && eventId)
      ? capi.sendEvents(fetchFn, env, [capi.buildEvent({
          eventName: 'InitiateCheckout',
          eventId: eventId,
          sourceUrl: SALES_PAGE_URL,
          user: { ip: capi.requestIp(req), ua: capi.headerOf(req, 'user-agent'), fbp: fbp, fbc: fbc }
        })])
      : Promise.resolve({ sent: false });
    try {
      const rzpRes = await fetchFn('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: { Authorization: auth, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: EXPECTED_AMOUNT,
          currency: EXPECTED_CURRENCY,
          receipt: 'kit_' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'),
          payment_capture: 1,
          notes: orderNotes
        })
      });
      if (!rzpRes.ok) {
        console.error('kit order: Razorpay API status', rzpRes.status);
        res.statusCode = 502;
        res.end(JSON.stringify({ ok: false }));
        return;
      }
      const order = await rzpRes.json();
      if (!order || !isOrderId(order.id)) {
        res.statusCode = 502;
        res.end(JSON.stringify({ ok: false }));
        return;
      }
      await capiDone;
      res.statusCode = 200;
      res.end(JSON.stringify({
        ok: true,
        order_id: order.id,
        key_id: env.RAZORPAY_KEY_ID,
        amount: EXPECTED_AMOUNT,
        currency: EXPECTED_CURRENCY
      }));
    } catch (err) {
      console.error('kit order: Razorpay request failed');
      res.statusCode = 502;
      res.end(JSON.stringify({ ok: false }));
    }
  };
}

const THANK_YOU_URL = 'https://hublytix.ai/kit-thank-you';
const SALES_PAGE_URL = 'https://hublytix.ai/meta-ads-fix-kit';

/**
 * Server-side Purchase for Meta Conversions API. event_id is the Razorpay
 * payment id, the same value the browser Purchase uses as eventID, so Meta
 * dedups the pair. No-op without META_CAPI_TOKEN. Never throws. Only call it
 * after the payment is proven (checkout signature, captured order payment, or
 * captured payment matched on email/phone). Pass payment/order when already
 * fetched, otherwise they are loaded from Razorpay.
 */
async function sendPurchaseCapi(opts) {
  try {
    const env = opts.env || {};
    if (!capi.capiEnabled(env) || !isPayId(opts.paymentId)) return { sent: false };
    const auth = razorpayAuth(env);
    if (!auth) return { sent: false };
    const headers = { Authorization: auth, Accept: 'application/json' };
    const fetchFn = opts.fetchFn;
    async function getJson(url) {
      const r = await fetchFn(url, { method: 'GET', headers: headers });
      return r.ok ? r.json() : null;
    }
    let payment = opts.payment || null;
    let order = opts.order || null;
    const orderId = opts.orderId || (payment && payment.order_id) || '';
    const loads = [];
    if (!payment) loads.push(getJson('https://api.razorpay.com/v1/payments/' + encodeURIComponent(opts.paymentId)).then(function (p) { payment = p; }));
    if (!order && isOrderId(orderId)) loads.push(getJson('https://api.razorpay.com/v1/orders/' + encodeURIComponent(orderId)).then(function (o) { order = o; }));
    await Promise.all(loads);
    if (!payment || payment.id !== opts.paymentId) return { sent: false };
    if (Number(payment.amount) !== EXPECTED_AMOUNT || String(payment.currency) !== EXPECTED_CURRENCY) return { sent: false };
    if (payment.status !== 'captured' && payment.status !== 'authorized') return { sent: false };
    if (order && !orderIsKit(order)) return { sent: false };
    const notes = (order && order.notes) || {};
    const cookies = capi.parseCookies(capi.headerOf(opts.req, 'cookie'));
    const contacts = paymentContactValues(payment);
    const event = capi.buildEvent({
      eventName: 'Purchase',
      eventId: opts.paymentId,
      eventTime: payment.created_at,
      sourceUrl: opts.sourceUrl || THANK_YOU_URL,
      user: {
        email: contacts.emails[0],
        phone: contacts.phones[0],
        ip: capi.requestIp(opts.req),
        ua: capi.headerOf(opts.req, 'user-agent'),
        fbp: capi.validFbp(notes.fbp) || cookies._fbp,
        fbc: capi.validFbc(notes.fbc) || cookies._fbc
      }
    });
    return await capi.sendEvents(fetchFn, env, [event], opts.timeoutMs);
  } catch (e) {
    console.error('meta capi: purchase event failed');
    return { sent: false };
  }
}

function createReturnHandler(deps) {
  const thankYouUrl = (deps && deps.thankYouUrl) || '/kit-thank-you';
  const env = (deps && deps.env) || {};
  const fetchFn = (deps && deps.fetch) || globalThis.fetch;
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    const query = (req && req.query) || {};
    const body = parseBody(req);
    let paymentId = collectPaymentId(query, body);
    const orderId = collectOrderId(query, body);
    const src = Object.assign({}, body, query);
    const signature = src.razorpay_signature;
    // Checkout POSTs order id + payment id + signature. When we can check
    // the signature and it is wrong, drop the pid. /api/kit re-verifies
    // every pid with Razorpay anyway.
    let verified = false;
    if (paymentId && orderId && signature && env.RAZORPAY_KEY_SECRET) {
      if (verifyCheckoutSignature(orderId, paymentId, signature, env.RAZORPAY_KEY_SECRET)) verified = true;
      else paymentId = '';
    }
    // Server-side Purchase, only for a signature-verified payment. Bounded by a
    // short timeout and never throws, so it cannot block or break the redirect.
    if (verified) {
      await sendPurchaseCapi({ fetchFn: fetchFn, env: env, req: req, paymentId: paymentId, orderId: orderId });
    }
    let location = thankYouUrl;
    if (paymentId) location = thankYouUrl + '?pid=' + encodeURIComponent(paymentId);
    else if (orderId) location = thankYouUrl + '?oid=' + encodeURIComponent(orderId);
    res.statusCode = 303;
    res.setHeader('Location', location);
    res.end();
  };
}

module.exports = {
  EXPECTED_AMOUNT,
  EXPECTED_CURRENCY,
  EXPECTED_PAGE_ID,
  DEFAULT_AUDIT_URL,
  isPayId,
  isCheckRequest,
  isLookupRequest,
  collectPaymentId,
  collectPageIds,
  paymentAllowed,
  parseBody,
  deniedPage,
  parseKitKey,
  encryptKit,
  decryptKit,
  resolveAuditUrl,
  applyAuditUrl,
  createHandler,
  createReturnHandler,
  createOrderHandler,
  collectOrderId,
  isOrderId,
  sendPurchaseCapi,
  verifyCheckoutSignature,
  orderIsKit,
  resetOrderRateLimit,
  KIT_PRODUCT,
  normalizeEmail,
  normalizePhone,
  phonesMatch,
  paymentMatchesLookup,
  paymentContactValues,
  collectLookupContacts,
  resetLookupRateLimit,
  LOOKUP_MAX
};
