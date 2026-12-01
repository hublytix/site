'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {
  collectPaymentId,
  paymentAllowed,
  createHandler,
  createReturnHandler,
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
