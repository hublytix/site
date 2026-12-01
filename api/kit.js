'use strict';

/**
 * GET /api/kit?pid=pay_xxx&f=pdf|html
 * GET /api/kit?pid=pay_xxx&check=1  -> JSON {ok, amount, currency, payment_id}
 * POST /api/kit  lookup=1 + email or phone -> JSON {ok, payment_id} or 303 to thank-you
 *
 * Also accepts razorpay_payment_id or payment_id (query or POST body).
 * Official Payment Pages docs do not list redirect query names; Checkout
 * callback_url and Payment Links commonly send razorpay_payment_id (and
 * sometimes razorpay_payment_link_id, which is not a pay_* id and is ignored).
 *
 * Streams the kit only after Razorpay confirms the payment:
 * status=captured, amount=19900 paise, currency=INR, and
 * payment page id pl_U6ipAsohfdEZyw when that id is present on the payment.
 * check=1 runs the same checks and returns JSON, with no file content.
 *
 * Requires Vercel env (Production): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
 * and KIT_KEY (base64 of the 32-byte AES-256-GCM key; not required for check=1).
 * Optional: AUDIT_URL.
 */

const fs = require('fs');
const path = require('path');
const { createHandler } = require('./_lib/kit');

function resolveKit(name) {
  const candidates = [
    path.join(process.cwd(), 'private', 'kit', name),
    path.join(__dirname, '..', 'private', 'kit', name)
  ];
  for (let i = 0; i < candidates.length; i++) {
    if (fs.existsSync(candidates[i])) return candidates[i];
  }
  return candidates[0];
}

module.exports = createHandler({
  fetch: globalThis.fetch,
  readFile: fs.promises.readFile,
  existsSync: fs.existsSync,
  env: process.env,
  filePaths: {
    pdf: resolveKit('meta-ads-fix-kit.pdf.enc'),
    html: resolveKit('meta-ads-fix-kit.html.enc')
  },
  salesUrl: '/meta-ads-fix-kit'
});
