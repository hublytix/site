'use strict';

/**
 * POST /kit-thank-you is rewritten here (see vercel.json).
 *
 * Razorpay Payment Pages can "Redirect to your website" after payment, but
 * official docs do not list the query names. Checkout callback_url sends a
 * POST with razorpay_payment_id. If that POST hits the static thank-you
 * page, Vercel cannot read the body, so this function 303-redirects to
 * /kit-thank-you?pid=pay_xxx (or to the thank-you page if no id is present).
 */

const { createReturnHandler } = require('./_lib/kit');

module.exports = createReturnHandler({
  thankYouUrl: '/kit-thank-you',
  fetch: globalThis.fetch,
  env: process.env
});
