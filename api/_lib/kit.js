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
    const paymentId = collectPaymentId(query, body);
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
      res.setHeader('Content-Disposition', 'attachment; filename="Hublytix-Meta-Ads-Fix-Kit.pdf"');
      res.setHeader('Content-Length', String(data.length));
      res.end(data);
    } catch (err) {
      console.error('kit download: could not serve file');
      deny(500);
    }
  };
}

module.exports = {
  EXPECTED_AMOUNT,
  EXPECTED_CURRENCY,
  EXPECTED_PAGE_ID,
  DEFAULT_AUDIT_URL,
  isPayId,
  isCheckRequest,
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
  createHandler
};
