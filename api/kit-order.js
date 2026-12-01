'use strict';

/**
 * POST /api/kit-order -> {ok, order_id, key_id, amount, currency}
 * Creates the 199 INR Razorpay Order that checkout.js on /meta-ads-fix-kit
 * opens. After payment, Checkout POSTs to /kit-thank-you (api/kit-return),
 * which 303s to ?pid. The thank-you page can also poll ?oid=..&check=1.
 */

const { createOrderHandler } = require('./_lib/kit');

module.exports = createOrderHandler({
  fetch: globalThis.fetch,
  env: process.env
});
