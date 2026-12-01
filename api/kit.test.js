'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {
  collectPaymentId,
  paymentAllowed,
  createHandler,
  createReturnHandler,
  createOrderHandler,
  collectOrderId,
  verifyCheckoutSignature,
  resetOrderRateLimit,
  encryptKit,
  decryptKit,
  parseKitKey,
  applyAuditUrl,
  resolveAuditUrl,
  DEFAULT_AUDIT_URL,
  EXPECTED_PAGE_ID,
  normalizeEmail,
  normalizePhone,
  phonesMatch,
  paymentMatchesLookup,
  isLookupRequest,
  resetLookupRateLimit,
  LOOKUP_MAX
} = require('./_lib/kit');

test('collectPaymentId reads pid, razorpay_payment_id and payment_id', () => {
  assert.equal(collectPaymentId({ pid: 'pay_Abc123' }, {}), 'pay_Abc123');
  assert.equal(collectPaymentId({ razorpay_payment_id: 'pay_Abc123' }, {}), 'pay_Abc123');
  assert.equal(collectPaymentId({ payment_id: 'pay_Abc123' }, {}), 'pay_Abc123');
  assert.equal(collectPaymentId({}, { razorpay_payment_id: 'pay_FromBody' }), 'pay_FromBody');
});

test('collectPaymentId ignores order and link ids and junk', () => {
  assert.equal(collectPaymentId({
    razorpay_order_id: 'order_123',
    razorpay_payment_link_id: 'plink_123',
    razorpay_signature: 'abc'
  }, {}), '');
  assert.equal(collectPaymentId({ razorpay_payment_id: 'not-a-pay-id' }, {}), '');
  assert.equal(collectPaymentId({}, {}), '');
});

test('query pid wins over a body field of a different name only when present', () => {
  assert.equal(
    collectPaymentId({ pid: 'pay_Query' }, { razorpay_payment_id: 'pay_Body' }),
    'pay_Query'
  );
});

const goodPayment = {
  id: 'pay_Good',
  status: 'captured',
  amount: 19900,
  currency: 'INR',
  notes: { payment_page_id: EXPECTED_PAGE_ID }
};

test('paymentAllowed accepts captured 199 INR for the kit page', () => {
  assert.deepEqual(paymentAllowed(goodPayment), { ok: true });
});

test('paymentAllowed allows a captured 199 INR payment with no page id', () => {
  const p = { status: 'captured', amount: '19900', currency: 'INR' };
  assert.deepEqual(paymentAllowed(p), { ok: true });
});

test('paymentAllowed rejects failed, wrong amount, wrong currency, wrong page', () => {
  assert.equal(paymentAllowed({ ...goodPayment, status: 'failed' }).reason, 'status');
  assert.equal(paymentAllowed({ ...goodPayment, status: 'authorized' }).reason, 'status');
  assert.equal(paymentAllowed({ ...goodPayment, amount: 24900 }).reason, 'amount');
  assert.equal(paymentAllowed({ ...goodPayment, currency: 'USD' }).reason, 'currency');
  assert.equal(paymentAllowed({
    ...goodPayment,
    notes: { payment_page_id: 'pl_OtherPageId123' }
  }).reason, 'page');
});

function mockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    end(data) { this.body = data; }
  };
  return res;
}

function paymentJson(overrides) {
  return Object.assign({
    id: 'pay_TestPay1',
    status: 'captured',
    amount: 19900,
    currency: 'INR',
    notes: { payment_page_id: EXPECTED_PAGE_ID }
  }, overrides);
}

function mockFetch(status, payload) {
  return async function () {
    return {
      status,
      ok: status >= 200 && status < 300,
      json: async () => payload
    };
  };
}

const TEST_KEY = crypto.randomBytes(32);
const TEST_KIT_KEY = TEST_KEY.toString('base64');
const PLAIN_PDF = Buffer.from('%PDF-fake');
const PLAIN_HTML = Buffer.from('<html>mobile href="AUDIT_URL">book</html>');
const ENC_PDF = encryptKit(PLAIN_PDF, TEST_KEY);
const ENC_HTML = encryptKit(PLAIN_HTML, TEST_KEY);

function baseEnv(extra) {
  return Object.assign({
    RAZORPAY_KEY_ID: 'rzp_test_x',
    RAZORPAY_KEY_SECRET: 'secret',
    KIT_KEY: TEST_KIT_KEY
  }, extra || {});
}

function makeHandler(opts) {
  return createHandler({
    fetch: opts.fetch,
    readFile: async (p) => {
      if (String(p).endsWith('.html.enc') || String(p).endsWith('.html')) return ENC_HTML;
      return ENC_PDF;
    },
    existsSync: (p) => opts.missingHtml && (String(p).endsWith('.html.enc') || String(p).endsWith('.html')) ? false : true,
    env: opts.env || baseEnv(),
    filePaths: { pdf: '/tmp/kit.pdf.enc', html: '/tmp/kit.html.enc' },
    salesUrl: '/meta-ads-fix-kit'
  });
}

test('handler 403 when payment id is missing', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({ method: 'GET', query: {} }, res);
  assert.equal(res.statusCode, 403);
  assert.match(String(res.body), /could not confirm this payment/i);
  assert.match(String(res.body), /\/meta-ads-fix-kit/);
});

test('handler 403 for a bad payment id and does not call Razorpay', async () => {
  let called = 0;
  const handler = makeHandler({
    fetch: async () => { called += 1; throw new Error('should not fetch'); }
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'not-a-pay-id' } }, res);
  assert.equal(called, 0);
  assert.equal(res.statusCode, 403);
});

test('handler streams PDF for a captured payment', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', f: 'pdf' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'application/pdf');
  assert.equal(res.headers['Content-Disposition'], 'inline; filename="Hublytix-Meta-Ads-Fix-Kit.pdf"');
  assert.equal(String(res.body).startsWith('%PDF') || Buffer.from(res.body).toString().startsWith('%PDF'), true);
});

test('handler streams HTML when f=html', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({ method: 'GET', query: { razorpay_payment_id: 'pay_TestPay1', f: 'html' } }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['Content-Type'], /text\/html/);
  assert.match(String(res.body), /mobile/);
});

test('handler accepts payment_id in a POST body', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({
    method: 'POST',
    query: {},
    body: 'razorpay_payment_id=pay_TestPay1&razorpay_order_id=order_1'
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'application/pdf');
});

test('handler 403 for failed payment', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson({ status: 'failed' })) });
  const res = mockRes();
  await handler({ method: 'GET', query: { payment_id: 'pay_TestPay1' } }, res);
  assert.equal(res.statusCode, 403);
});

test('handler 403 for wrong amount', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson({ amount: 10000 })) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1' } }, res);
  assert.equal(res.statusCode, 403);
});

test('handler 403 when Razorpay returns 404', async () => {
  const handler = makeHandler({ fetch: mockFetch(404, { error: { description: 'Not found' } }) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_Missing1' } }, res);
  assert.equal(res.statusCode, 403);
});

test('handler does not call Razorpay when pid is missing', async () => {
  let called = 0;
  const handler = makeHandler({
    fetch: async () => { called += 1; throw new Error('should not fetch'); }
  });
  const res = mockRes();
  await handler({ method: 'GET', query: {} }, res);
  assert.equal(called, 0);
  assert.equal(res.statusCode, 403);
});

test('handler 500 when Razorpay env vars are missing', async () => {
  const handler = makeHandler({
    fetch: mockFetch(200, paymentJson()),
    env: {}
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1' } }, res);
  assert.equal(res.statusCode, 500);
  assert.match(String(res.body), /could not confirm this payment/i);
});

test('encryptKit and decryptKit round-trip', () => {
  const key = crypto.randomBytes(32);
  const plain = Buffer.from('hello kit');
  const blob = encryptKit(plain, key);
  assert.equal(blob.subarray(0, 4).toString(), 'HXK1');
  assert.deepEqual(decryptKit(blob, key), plain);
});

test('parseKitKey accepts 32-byte base64 and rejects junk', () => {
  const key = crypto.randomBytes(32);
  assert.deepEqual(parseKitKey(key.toString('base64')), key);
  assert.equal(parseKitKey(''), null);
  assert.equal(parseKitKey('not-base64-@@@'), null);
  assert.equal(parseKitKey(crypto.randomBytes(16).toString('base64')), null);
});

test('handler decrypts the PDF for a captured payment', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', f: 'pdf' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Content-Type'], 'application/pdf');
  assert.equal(Buffer.from(res.body).toString(), '%PDF-fake');
});

test('handler decrypts HTML and replaces AUDIT_URL with the ₹249 call by default', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({ method: 'GET', query: { razorpay_payment_id: 'pay_TestPay1', f: 'html' } }, res);
  assert.equal(res.statusCode, 200);
  const body = String(res.body);
  assert.match(body, /mobile/);
  assert.match(body, /href="https:\/\/rzp\.io\/rzp\/lCbVSYV"/);
  assert.equal(body.includes('href="AUDIT_URL"'), false);
});

test('handler replaces AUDIT_URL with AUDIT_URL env when set', async () => {
  const handler = makeHandler({
    fetch: mockFetch(200, paymentJson()),
    env: baseEnv({ AUDIT_URL: 'https://example.com/audit' })
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', f: 'html' } }, res);
  assert.equal(res.statusCode, 200);
  assert.match(String(res.body), /href="https:\/\/example\.com\/audit"/);
});

test('handler 500 when KIT_KEY is missing', async () => {
  const handler = makeHandler({
    fetch: mockFetch(200, paymentJson()),
    env: { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret' }
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1' } }, res);
  assert.equal(res.statusCode, 500);
  assert.match(String(res.body), /could not confirm this payment/i);
});

test('handler 500 when KIT_KEY cannot decrypt the file', async () => {
  const handler = makeHandler({
    fetch: mockFetch(200, paymentJson()),
    env: baseEnv({ KIT_KEY: crypto.randomBytes(32).toString('base64') })
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1' } }, res);
  assert.equal(res.statusCode, 500);
  assert.match(String(res.body), /could not confirm this payment/i);
});

test('resolveAuditUrl falls back to the ₹249 call URL', () => {
  assert.equal(DEFAULT_AUDIT_URL, 'https://rzp.io/rzp/lCbVSYV');
  assert.equal(resolveAuditUrl({}), DEFAULT_AUDIT_URL);
  assert.equal(resolveAuditUrl({ AUDIT_URL: 'AUDIT_URL_PLACEHOLDER' }), DEFAULT_AUDIT_URL);
  assert.equal(resolveAuditUrl({ AUDIT_URL: 'https://pay.example/audit' }), 'https://pay.example/audit');
});

test('check=1 returns JSON for a captured 199 INR payment and does not stream the file', async () => {
  let readCalls = 0;
  const handler = createHandler({
    fetch: mockFetch(200, paymentJson({ id: 'pay_TestPay1' })),
    readFile: async () => { readCalls += 1; return ENC_PDF; },
    existsSync: () => true,
    env: baseEnv(),
    filePaths: { pdf: '/tmp/kit.pdf.enc', html: '/tmp/kit.html.enc' },
    salesUrl: '/meta-ads-fix-kit'
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', check: '1' } }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.headers['Content-Type'], /application\/json/);
  assert.deepEqual(JSON.parse(String(res.body)), {
    ok: true,
    amount: 199,
    currency: 'INR',
    payment_id: 'pay_TestPay1'
  });
  assert.equal(readCalls, 0);
});

test('check=1 succeeds without KIT_KEY', async () => {
  const handler = makeHandler({
    fetch: mockFetch(200, paymentJson({ id: 'pay_TestPay1' })),
    env: { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret' }
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { razorpay_payment_id: 'pay_TestPay1', check: '1' } }, res);
  assert.equal(res.statusCode, 200);
  const body = JSON.parse(String(res.body));
  assert.equal(body.ok, true);
  assert.equal(body.amount, 199);
  assert.equal(body.currency, 'INR');
  assert.equal(body.payment_id, 'pay_TestPay1');
});

test('check=1 returns 403 JSON when the payment id is missing', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson()) });
  const res = mockRes();
  await handler({ method: 'GET', query: { check: '1' } }, res);
  assert.equal(res.statusCode, 403);
  assert.match(res.headers['Content-Type'], /application\/json/);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: false });
});

test('check=1 returns 403 JSON when Razorpay returns 404', async () => {
  const handler = makeHandler({ fetch: mockFetch(404, { error: { description: 'Not found' } }) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_FAKE123', check: 'true' } }, res);
  assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: false });
});

test('check=1 returns 403 JSON for the wrong amount', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson({ amount: 24900 })) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', check: '1' } }, res);
  assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: false });
});

test('check=1 returns 403 JSON for a failed payment', async () => {
  const handler = makeHandler({ fetch: mockFetch(200, paymentJson({ status: 'failed' })) });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', check: '1' } }, res);
  assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: false });
});

test('check=1 with missing Razorpay env returns JSON, not the HTML deny page', async () => {
  const handler = makeHandler({
    fetch: mockFetch(200, paymentJson()),
    env: {}
  });
  const res = mockRes();
  await handler({ method: 'GET', query: { pid: 'pay_TestPay1', check: '1' } }, res);
  assert.equal(res.statusCode, 500);
  assert.match(res.headers['Content-Type'], /application\/json/);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: false });
});

test('normalizeEmail and phonesMatch cover +91 and case', () => {
  assert.equal(normalizeEmail('  A@B.Com '), 'a@b.com');
  assert.equal(normalizePhone('+91 95662 25659'), '9566225659');
  assert.equal(normalizePhone('09566225659'), '9566225659');
  assert.equal(normalizePhone('00919566225659'), '9566225659');
  assert.equal(phonesMatch('+919566225659', '9566225659'), true);
  assert.equal(phonesMatch('9566225659', '8888888888'), false);
});

test('isLookupRequest is POST-only', () => {
  assert.equal(isLookupRequest({ lookup: '1' }, {}, 'GET'), false);
  assert.equal(isLookupRequest({ lookup: '1' }, {}, 'POST'), true);
  assert.equal(isLookupRequest({}, { lookup: '1', email: 'a@b.com' }, 'POST'), true);
});

test('paymentMatchesLookup accepts captured 199 INR with matching email even without a page id', () => {
  const payment = {
    id: 'pay_Look1',
    status: 'captured',
    amount: 19900,
    currency: 'INR',
    notes: { email: 'Buyer@Example.com' }
  };
  assert.equal(paymentMatchesLookup(payment, 'buyer@example.com', ''), true);
  assert.equal(paymentMatchesLookup(payment, 'other@example.com', ''), false);
});

test('paymentMatchesLookup rejects the wrong amount and a different payment page', () => {
  assert.equal(paymentMatchesLookup({
    status: 'captured', amount: 24900, currency: 'INR', notes: { email: 'a@b.com' }
  }, 'a@b.com', ''), false);
  assert.equal(paymentMatchesLookup({
    status: 'captured', amount: 19900, currency: 'INR',
    notes: { email: 'a@b.com', payment_page_id: 'pl_OtherPageId123' }
  }, 'a@b.com', ''), false);
});

function lookupHandler(opts) {
  return makeHandler(opts);
}

test('lookup returns only ok and payment_id for a matching email', async () => {
  resetLookupRateLimit();
  const items = [
    paymentJson({ id: 'pay_OldNo', status: 'failed', notes: { email: 'buyer@example.com' } }),
    paymentJson({ id: 'pay_Match9', status: 'captured', amount: 19900, currency: 'INR', created_at: 200, notes: { email: 'Buyer@Example.com' } }),
    paymentJson({ id: 'pay_Other', status: 'captured', amount: 19900, currency: 'INR', created_at: 300, notes: { email: 'someone.else@example.com' } })
  ];
  const handler = lookupHandler({
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ items }) })
  });
  const res = mockRes();
  await handler({
    method: 'POST',
    query: {},
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ lookup: '1', email: 'buyer@example.com' })
  }, res);
  assert.equal(res.statusCode, 200);
  const body = JSON.parse(String(res.body));
  assert.deepEqual(body, { ok: true, payment_id: 'pay_Match9' });
  assert.equal(Object.keys(body).join(','), 'ok,payment_id');
});

test('lookup matches a +91 phone against notes.phone', async () => {
  resetLookupRateLimit();
  const items = [
    paymentJson({
      id: 'pay_Phone1',
      status: 'captured',
      created_at: 1,
      notes: { phone: '9566225659' }
    })
  ];
  const handler = lookupHandler({
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ items }) })
  });
  const res = mockRes();
  await handler({
    method: 'POST',
    query: { lookup: '1' },
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ phone: '+91 95662 25659' })
  }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: true, payment_id: 'pay_Phone1' });
});

test('lookup returns generic failure for an unknown email and does not leak', async () => {
  resetLookupRateLimit();
  const items = [
    paymentJson({ id: 'pay_Secret', status: 'captured', notes: { email: 'real@example.com' } })
  ];
  const handler = lookupHandler({
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ items }) })
  });
  const res = mockRes();
  await handler({
    method: 'POST',
    query: {},
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ lookup: '1', email: 'wrong@example.com' })
  }, res);
  assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(String(res.body)), { ok: false });
  assert.equal(String(res.body).includes('real@example.com'), false);
  assert.equal(String(res.body).includes('pay_Secret'), false);
});

test('lookup is rate limited per IP', async () => {
  resetLookupRateLimit();
  const handler = lookupHandler({
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ items: [] }) })
  });
  let last = mockRes();
  for (let i = 0; i < LOOKUP_MAX + 1; i++) {
    last = mockRes();
    await handler({
      method: 'POST',
      query: {},
      headers: { accept: 'application/json', 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' },
      body: JSON.stringify({ lookup: '1', email: 'nobody@example.com' })
    }, last);
  }
  assert.equal(last.statusCode, 429);
  assert.deepEqual(JSON.parse(String(last.body)), { ok: false });
});

test('createReturnHandler 303-redirects a POST razorpay_payment_id to the thank-you query', async () => {
  const handler = createReturnHandler({ thankYouUrl: '/kit-thank-you' });
  const res = mockRes();
  await handler({
    method: 'POST',
    query: {},
    body: 'razorpay_payment_id=pay_FromRzp&razorpay_order_id=order_1&razorpay_signature=abc'
  }, res);
  assert.equal(res.statusCode, 303);
  assert.equal(res.headers.Location, '/kit-thank-you?pid=pay_FromRzp');
});

test('createReturnHandler 303-redirects a POST without an id to the thank-you page', async () => {
  const handler = createReturnHandler({ thankYouUrl: '/kit-thank-you' });
  const res = mockRes();
  await handler({ method: 'POST', query: {}, body: 'foo=bar' }, res);
  assert.equal(res.statusCode, 303);
  assert.equal(res.headers.Location, '/kit-thank-you');
});

test('lookup form POST without JSON accept 303-redirects to thank-you with pid', async () => {
  resetLookupRateLimit();
  const items = [paymentJson({ id: 'pay_Form9', notes: { email: 'form@example.com' } })];
  const handler = lookupHandler({
    fetch: async () => ({ status: 200, ok: true, json: async () => ({ items }) })
  });
  const res = mockRes();
  await handler({
    method: 'POST',
    query: {},
    headers: { accept: 'text/html', 'content-type': 'application/x-www-form-urlencoded' },
    body: 'lookup=1&email=form%40example.com'
  }, res);
  assert.equal(res.statusCode, 303);
  assert.equal(res.headers.Location, '/kit-thank-you?pid=pay_Form9');
});

function routeFetch(routes) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    for (const r of routes) {
      if (r.match(url, init)) {
        return { status: r.status, ok: r.status >= 200 && r.status < 300, json: async () => r.body };
      }
    }
    return { status: 404, ok: false, json: async () => ({}) };
  };
  fn.calls = calls;
  return fn;
}

const kitOrder = { id: 'order_Kit1', amount: 19900, currency: 'INR', status: 'paid', notes: { product: 'meta-ads-fix-kit' } };

test('collectOrderId reads oid and razorpay_order_id and ignores junk', () => {
  assert.equal(collectOrderId({ oid: 'order_Abc1' }, {}), 'order_Abc1');
  assert.equal(collectOrderId({}, { razorpay_order_id: 'order_Body1' }), 'order_Body1');
  assert.equal(collectOrderId({ oid: 'pay_Abc1' }, {}), '');
  assert.equal(collectOrderId({ oid: 'order_<x>' }, {}), '');
});

test('verifyCheckoutSignature matches Razorpay HMAC and rejects tampering', () => {
  const sig = crypto.createHmac('sha256', 'secret').update('order_A1|pay_B2').digest('hex');
  assert.equal(verifyCheckoutSignature('order_A1', 'pay_B2', sig, 'secret'), true);
  assert.equal(verifyCheckoutSignature('order_A1', 'pay_Other', sig, 'secret'), false);
  assert.equal(verifyCheckoutSignature('order_A1', 'pay_B2', sig, 'wrong'), false);
  assert.equal(verifyCheckoutSignature('order_A1', 'pay_B2', 'abc', 'secret'), false);
});

test('order handler creates a 199 INR kit order and returns only public fields', async () => {
  resetOrderRateLimit();
  const fetch = routeFetch([{ match: (u, i) => u === 'https://api.razorpay.com/v1/orders' && i.method === 'POST', status: 200, body: { id: 'order_New1', amount: 19900 } }]);
  const handler = createOrderHandler({ fetch, env: baseEnv() });
  const res = mockRes();
  await handler({ method: 'POST', headers: {} }, res);
  assert.equal(res.statusCode, 200);
  const out = JSON.parse(res.body);
  assert.deepEqual(out, { ok: true, order_id: 'order_New1', key_id: 'rzp_test_x', amount: 19900, currency: 'INR' });
  assert.ok(!res.body.includes('secret'));
  const sent = JSON.parse(fetch.calls[0].init.body);
  assert.equal(sent.amount, 19900);
  assert.equal(sent.currency, 'INR');
  assert.equal(sent.notes.product, 'meta-ads-fix-kit');
});

test('order handler is POST only, needs env, and maps Razorpay errors to 502', async () => {
  resetOrderRateLimit();
  let res = mockRes();
  await createOrderHandler({ fetch: routeFetch([]), env: baseEnv() })({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  res = mockRes();
  await createOrderHandler({ fetch: routeFetch([]), env: {} })({ method: 'POST', headers: {} }, res);
  assert.equal(res.statusCode, 500);
  res = mockRes();
  await createOrderHandler({ fetch: routeFetch([{ match: () => true, status: 401, body: {} }]), env: baseEnv() })({ method: 'POST', headers: {} }, res);
  assert.equal(res.statusCode, 502);
});

test('order handler is rate limited per IP', async () => {
  resetOrderRateLimit();
  const fetch = routeFetch([{ match: () => true, status: 200, body: { id: 'order_R1' } }]);
  const handler = createOrderHandler({ fetch, env: baseEnv() });
  let last;
  for (let i = 0; i < 21; i++) {
    last = mockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' } }, last);
  }
  assert.equal(last.statusCode, 429);
});

test('oid check returns the captured kit payment on that order', async () => {
  const fetch = routeFetch([
    { match: (u) => u.endsWith('/orders/order_Kit1'), status: 200, body: kitOrder },
    { match: (u) => u.endsWith('/orders/order_Kit1/payments'), status: 200, body: { items: [
      paymentJson({ id: 'pay_Failed1', status: 'failed', order_id: 'order_Kit1', created_at: 2 }),
      paymentJson({ id: 'pay_Paid1', order_id: 'order_Kit1', notes: { product: 'meta-ads-fix-kit' }, created_at: 1 })
    ] } }
  ]);
  const handler = makeHandler({ fetch });
  const res = mockRes();
  await handler({ method: 'GET', query: { oid: 'order_Kit1', check: '1' } }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), { ok: true, amount: 199, currency: 'INR', payment_id: 'pay_Paid1' });
});

test('oid check says pending when the order has no captured payment yet', async () => {
  const fetch = routeFetch([
    { match: (u) => u.endsWith('/orders/order_Kit1'), status: 200, body: { ...kitOrder, status: 'attempted' } },
    { match: (u) => u.endsWith('/payments'), status: 200, body: { items: [paymentJson({ id: 'pay_Auth1', status: 'authorized' })] } }
  ]);
  const res = mockRes();
  await makeHandler({ fetch })({ method: 'GET', query: { oid: 'order_Kit1', check: '1' } }, res);
  assert.equal(res.statusCode, 403);
  assert.deepEqual(JSON.parse(res.body), { ok: false, pending: true });
});

test('oid check rejects orders that are not the kit order', async () => {
  const fetch = routeFetch([
    { match: (u) => u.endsWith('/orders/order_Other1'), status: 200, body: { ...kitOrder, id: 'order_Other1', notes: {} } },
    { match: (u) => u.endsWith('/payments'), status: 200, body: { items: [paymentJson()] } }
  ]);
  const res = mockRes();
  await makeHandler({ fetch })({ method: 'GET', query: { oid: 'order_Other1', check: '1' } }, res);
  assert.equal(res.statusCode, 403);
  assert.equal(JSON.parse(res.body).ok, false);
  assert.equal(fetch.calls.length, 1);
});

test('oid without check=1 never streams the file', async () => {
  const fetch = routeFetch([]);
  const res = mockRes();
  await makeHandler({ fetch })({ method: 'GET', query: { oid: 'order_Kit1' } }, res);
  assert.equal(res.statusCode, 403);
  assert.equal(fetch.calls.length, 0);
});

test('return handler keeps pid when the checkout signature is valid', async () => {
  const sig = crypto.createHmac('sha256', 'secret').update('order_K1|pay_K2').digest('hex');
  const handler = createReturnHandler({ thankYouUrl: '/kit-thank-you', env: baseEnv() });
  const res = mockRes();
  await handler({ method: 'POST', query: { oid: 'order_K1' }, body: 'razorpay_payment_id=pay_K2&razorpay_order_id=order_K1&razorpay_signature=' + sig }, res);
  assert.equal(res.statusCode, 303);
  assert.equal(res.headers.Location, '/kit-thank-you?pid=pay_K2');
});

test('return handler drops a pid with a bad signature and falls back to the order', async () => {
  const handler = createReturnHandler({ thankYouUrl: '/kit-thank-you', env: baseEnv() });
  const res = mockRes();
  await handler({ method: 'POST', query: { oid: 'order_K1' }, body: 'razorpay_payment_id=pay_K2&razorpay_order_id=order_K1&razorpay_signature=' + 'a'.repeat(64) }, res);
  assert.equal(res.headers.Location, '/kit-thank-you?oid=order_K1');
});

test('return handler sends a failed checkout POST to the order poll', async () => {
  const handler = createReturnHandler({ thankYouUrl: '/kit-thank-you', env: baseEnv() });
  const res = mockRes();
  await handler({ method: 'POST', query: { oid: 'order_K1' }, body: 'error%5Bcode%5D=BAD_REQUEST_ERROR' }, res);
  assert.equal(res.headers.Location, '/kit-thank-you?oid=order_K1');
});
