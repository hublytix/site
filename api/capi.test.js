'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const capi = require('./_lib/capi');
const {
  createReturnHandler,
  createOrderHandler,
  createHandler,
  resetOrderRateLimit,
  resetLookupRateLimit,
  sendPurchaseCapi,
  EXPECTED_PAGE_ID
} = require('./_lib/kit');

const TOKEN = 'tok_secret_value';
const FBP = 'fb.1.1700000000000.1234567890';
const FBC = 'fb.1.1700000000000.AbCdEfGhIjKl';
const sha = (v) => crypto.createHash('sha256').update(v).digest('hex');

function env(extra) {
  return Object.assign({ RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret', KIT_KEY: 'x' }, extra || {});
}
function mockRes() {
  return { statusCode: 200, headers: {}, body: null, setHeader(k, v) { this.headers[k] = v; }, end(d) { this.body = d; } };
}
function route(routes) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url: String(url), init: init || {} });
    for (const r of routes) {
      if (r.match(String(url), init || {})) {
        return { status: r.status || 200, ok: (r.status || 200) < 300, json: async () => r.body };
      }
    }
    return { status: 404, ok: false, json: async () => ({}) };
  };
  fn.calls = calls;
  fn.capiCalls = () => calls.filter((c) => c.url.indexOf('graph.facebook.com') !== -1);
  return fn;
}
const isGraph = (u) => u.indexOf('graph.facebook.com') !== -1;
const graphOk = { match: isGraph, status: 200, body: { events_received: 1 } };
const kitOrder = { id: 'order_K1', amount: 19900, currency: 'INR', status: 'paid', notes: { product: 'meta-ads-fix-kit', fbp: FBP, fbc: FBC } };
const kitPayment = { id: 'pay_K2', order_id: 'order_K1', status: 'captured', amount: 19900, currency: 'INR', created_at: 1700000100, email: 'Buyer@Example.com ', contact: '+91 98765 43210', notes: { product: 'meta-ads-fix-kit' } };
const reqHeaders = { 'x-forwarded-for': '203.0.113.7, 10.0.0.1', 'user-agent': 'Mozilla/5.0 Test', cookie: '_fbp=' + FBP + '; _fbc=' + FBC };

test('hashing normalises email and phone before SHA-256', () => {
  assert.equal(capi.hashEmail('  Buyer@Example.COM '), sha('buyer@example.com'));
  assert.equal(capi.hashEmail('not-an-email'), '');
  assert.equal(capi.hashPhone('+91 98765-43210'), sha('919876543210'));
  assert.equal(capi.hashPhone('09876543210'), sha('919876543210'));
  assert.equal(capi.hashPhone('9876543210'), sha('919876543210'));
  assert.equal(capi.hashPhone('12'), '');
});

test('fbc is kept from the cookie, else built from fbclid, else empty', () => {
  assert.equal(capi.resolveFbc(FBC, 'ignored1234', 5), FBC);
  assert.equal(capi.resolveFbc('', 'AbCdEf123456', 1700000000000), 'fb.1.1700000000000.AbCdEf123456');
  assert.equal(capi.resolveFbc('', 'bad value!', 1), '');
  assert.equal(capi.resolveFbc('junk', '', 1), '');
});

test('buildEvent has the required Meta fields and hashed user data', () => {
  const e = capi.buildEvent({
    eventName: 'Purchase', eventId: 'pay_K2', eventTime: 1700000100, sourceUrl: 'https://hublytix.ai/kit-thank-you',
    user: { email: 'buyer@example.com', phone: '9876543210', ip: '203.0.113.7', ua: 'UA', fbp: FBP, fbc: FBC }
  });
  assert.equal(e.event_name, 'Purchase');
  assert.equal(e.event_id, 'pay_K2');
  assert.equal(e.action_source, 'website');
  assert.equal(e.event_source_url, 'https://hublytix.ai/kit-thank-you');
  assert.equal(e.custom_data.value, 199);
  assert.equal(e.custom_data.currency, 'INR');
  assert.equal(e.custom_data.content_name, 'Meta Ads Fix Kit');
  assert.deepEqual(e.user_data.em, [sha('buyer@example.com')]);
  assert.deepEqual(e.user_data.ph, [sha('919876543210')]);
  assert.equal(e.user_data.external_id.length, 1);
  assert.equal(e.user_data.client_ip_address, '203.0.113.7');
  assert.equal(e.user_data.client_user_agent, 'UA');
  assert.equal(e.user_data.fbp, FBP);
  assert.equal(e.user_data.fbc, FBC);
  assert.ok(!JSON.stringify(e).includes('buyer@example.com'));
});

test('sendEvents is a no-op without META_CAPI_TOKEN', async () => {
  const f = route([graphOk]);
  const out = await capi.sendEvents(f, {}, [{ event_name: 'Purchase' }]);
  assert.equal(out.sent, false);
  assert.equal(f.calls.length, 0);
});

test('sendEvents posts to the dataset with token, test code and graph version', async () => {
  const f = route([graphOk]);
  const out = await capi.sendEvents(f, { META_CAPI_TOKEN: TOKEN, META_TEST_EVENT_CODE: 'TEST123' }, [{ event_name: 'Purchase' }]);
  assert.equal(out.sent, true);
  const c = f.calls[0];
  assert.ok(c.url.startsWith('https://graph.facebook.com/v25.0/1903002924464029/events?access_token='));
  assert.equal(JSON.parse(c.init.body).test_event_code, 'TEST123');
  const out2 = await capi.sendEvents(f, { META_CAPI_TOKEN: TOKEN, META_GRAPH_VERSION: 'v26.0' }, [{ event_name: 'x' }]);
  assert.ok(f.calls[1].url.includes('/v26.0/'));
  assert.equal(JSON.parse(f.calls[1].init.body).test_event_code, undefined);
  assert.equal(out2.sent, true);
});

test('sendEvents never throws on errors or timeouts and does not log the token', async () => {
  const logged = [];
  const orig = console.error;
  console.error = (...a) => logged.push(a.join(' '));
  try {
    const bad = await capi.sendEvents(async () => { throw new Error('boom ' + TOKEN); }, { META_CAPI_TOKEN: TOKEN }, [{}]);
    assert.equal(bad.sent, false);
    const non200 = await capi.sendEvents(route([{ match: isGraph, status: 400, body: {} }]), { META_CAPI_TOKEN: TOKEN }, [{}]);
    assert.equal(non200.sent, false);
    const slow = await capi.sendEvents(() => new Promise(() => {}), { META_CAPI_TOKEN: TOKEN }, [{}], 50);
    assert.equal(slow.sent, false);
  } finally { console.error = orig; }
  assert.ok(logged.length >= 3);
  assert.ok(!logged.join('\n').includes(TOKEN));
});

test('return handler sends a deduped server Purchase after a verified signature', async () => {
  const sig = crypto.createHmac('sha256', 'secret').update('order_K1|pay_K2').digest('hex');
  const f = route([
    { match: (u) => u.endsWith('/payments/pay_K2'), body: kitPayment },
    { match: (u) => u.endsWith('/orders/order_K1'), body: kitOrder },
    graphOk
  ]);
  const handler = createReturnHandler({ thankYouUrl: '/kit-thank-you', env: env({ META_CAPI_TOKEN: TOKEN }), fetch: f });
  const res = mockRes();
  await handler({ method: 'POST', query: {}, headers: { 'x-forwarded-for': '203.0.113.7', 'user-agent': 'Mozilla/5.0 Test' },
    body: 'razorpay_payment_id=pay_K2&razorpay_order_id=order_K1&razorpay_signature=' + sig }, res);
  assert.equal(res.statusCode, 303);
  assert.equal(res.headers.Location, '/kit-thank-you?pid=pay_K2');
  const g = f.capiCalls();
  assert.equal(g.length, 1);
  const ev = JSON.parse(g[0].init.body).data[0];
  assert.equal(ev.event_name, 'Purchase');
  assert.equal(ev.event_id, 'pay_K2');
  assert.equal(ev.event_time, 1700000100);
  assert.equal(ev.custom_data.value, 199);
  assert.equal(ev.user_data.fbp, FBP);
  assert.equal(ev.user_data.fbc, FBC);
  assert.equal(ev.user_data.client_ip_address, '203.0.113.7');
  assert.deepEqual(ev.user_data.em, [sha('buyer@example.com')]);
  assert.deepEqual(ev.user_data.ph, [sha('919876543210')]);
});

test('return handler sends no Purchase for a bad signature, and nothing without a token', async () => {
  const f = route([graphOk, { match: () => true, body: kitPayment }]);
  const res = mockRes();
  await createReturnHandler({ thankYouUrl: '/kit-thank-you', env: env({ META_CAPI_TOKEN: TOKEN }), fetch: f })(
    { method: 'POST', query: {}, body: 'razorpay_payment_id=pay_K2&razorpay_order_id=order_K1&razorpay_signature=' + 'a'.repeat(64) }, res);
  assert.equal(res.headers.Location, '/kit-thank-you?oid=order_K1');
  assert.equal(f.calls.length, 0);

  const sig = crypto.createHmac('sha256', 'secret').update('order_K1|pay_K2').digest('hex');
  const f2 = route([graphOk, { match: () => true, body: kitPayment }]);
  const res2 = mockRes();
  await createReturnHandler({ thankYouUrl: '/kit-thank-you', env: env(), fetch: f2 })(
    { method: 'POST', query: {}, body: 'razorpay_payment_id=pay_K2&razorpay_order_id=order_K1&razorpay_signature=' + sig }, res2);
  assert.equal(res2.headers.Location, '/kit-thank-you?pid=pay_K2');
  assert.equal(f2.calls.length, 0);
});

test('return handler still redirects when Meta and Razorpay fail', async () => {
  const sig = crypto.createHmac('sha256', 'secret').update('order_K1|pay_K2').digest('hex');
  const orig = console.error;
  console.error = () => {};
  try {
    const res = mockRes();
    await createReturnHandler({ thankYouUrl: '/kit-thank-you', env: env({ META_CAPI_TOKEN: TOKEN }), fetch: async () => { throw new Error('down'); } })(
      { method: 'POST', query: {}, body: 'razorpay_payment_id=pay_K2&razorpay_order_id=order_K1&razorpay_signature=' + sig }, res);
    assert.equal(res.statusCode, 303);
    assert.equal(res.headers.Location, '/kit-thank-you?pid=pay_K2');
  } finally { console.error = orig; }
});

test('sendPurchaseCapi skips wrong amount, non-kit orders and unpaid payments', async () => {
  const base = { env: env({ META_CAPI_TOKEN: TOKEN }), paymentId: 'pay_K2', orderId: 'order_K1' };
  for (const [pay, ord] of [
    [{ ...kitPayment, amount: 100 }, kitOrder],
    [kitPayment, { ...kitOrder, notes: {} }],
    [{ ...kitPayment, status: 'failed' }, kitOrder]
  ]) {
    const f = route([{ match: (u) => u.endsWith('/payments/pay_K2'), body: pay }, { match: (u) => u.endsWith('/orders/order_K1'), body: ord }, graphOk]);
    const out = await sendPurchaseCapi({ ...base, fetchFn: f, req: { headers: {} } });
    assert.equal(out.sent, false);
    assert.equal(f.capiCalls().length, 0);
  }
});

test('order poll sends Purchase once the payment is captured', async () => {
  const f = route([
    { match: (u) => u.endsWith('/orders/order_K1'), body: kitOrder },
    { match: (u) => u.endsWith('/orders/order_K1/payments'), body: { items: [{ ...kitPayment, notes: { payment_page_id: EXPECTED_PAGE_ID } }] } },
    graphOk
  ]);
  const handler = createHandler({ fetch: f, readFile: async () => Buffer.alloc(0), existsSync: () => true, env: env({ META_CAPI_TOKEN: TOKEN }), filePaths: {} });
  const res = mockRes();
  await handler({ method: 'GET', query: { oid: 'order_K1', check: '1' }, headers: reqHeaders }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).payment_id, 'pay_K2');
  const g = f.capiCalls();
  assert.equal(g.length, 1);
  assert.equal(JSON.parse(g[0].init.body).data[0].event_id, 'pay_K2');
});

test('order poll that is still pending sends nothing', async () => {
  const f = route([
    { match: (u) => u.endsWith('/orders/order_K1'), body: { ...kitOrder, status: 'attempted' } },
    { match: (u) => u.endsWith('/payments'), body: { items: [] } },
    graphOk
  ]);
  const handler = createHandler({ fetch: f, readFile: async () => Buffer.alloc(0), existsSync: () => true, env: env({ META_CAPI_TOKEN: TOKEN }), filePaths: {} });
  const res = mockRes();
  await handler({ method: 'GET', query: { oid: 'order_K1', check: '1' }, headers: reqHeaders }, res);
  assert.equal(res.statusCode, 403);
  assert.equal(f.capiCalls().length, 0);
});

test('order handler sends a server InitiateCheckout with the browser event id and stores fbp/fbc', async () => {
  resetOrderRateLimit();
  const f = route([{ match: (u, i) => u === 'https://api.razorpay.com/v1/orders' && i.method === 'POST', body: { id: 'order_New1' } }, graphOk]);
  const res = mockRes();
  await createOrderHandler({ fetch: f, env: env({ META_CAPI_TOKEN: TOKEN }) })({
    method: 'POST', headers: reqHeaders, body: JSON.stringify({ event_id: 'ic_abc123_deadbeef', fbclid: 'IgnoredBecauseCookieWins1' })
  }, res);
  assert.equal(res.statusCode, 200);
  const orderBody = JSON.parse(f.calls.find((c) => c.url.endsWith('/v1/orders')).init.body);
  assert.deepEqual(orderBody.notes, { product: 'meta-ads-fix-kit', fbp: FBP, fbc: FBC });
  const ev = JSON.parse(f.capiCalls()[0].init.body).data[0];
  assert.equal(ev.event_name, 'InitiateCheckout');
  assert.equal(ev.event_id, 'ic_abc123_deadbeef');
  assert.equal(ev.event_source_url, 'https://hublytix.ai/meta-ads-fix-kit');
  assert.equal(ev.user_data.fbc, FBC);
  assert.equal(ev.user_data.client_ip_address, '203.0.113.7');
  assert.equal(ev.user_data.em, undefined);
});

test('order handler builds fbc from fbclid when the cookie is missing', async () => {
  resetOrderRateLimit();
  const f = route([{ match: (u) => u.endsWith('/v1/orders'), body: { id: 'order_New2' } }, graphOk]);
  const res = mockRes();
  await createOrderHandler({ fetch: f, env: env({ META_CAPI_TOKEN: TOKEN }) })({
    method: 'POST', headers: { 'x-forwarded-for': '203.0.113.8' }, body: { event_id: 'ic_xyz789_cafebabe', fbclid: 'AbCdEf123456' }
  }, res);
  const ev = JSON.parse(f.capiCalls()[0].init.body).data[0];
  assert.match(ev.user_data.fbc, /^fb\.1\.\d{13}\.AbCdEf123456$/);
});

test('order handler skips CAPI without a token or a valid event id, and still creates the order', async () => {
  resetOrderRateLimit();
  const make = () => route([{ match: (u) => u.endsWith('/v1/orders'), body: { id: 'order_New3' } }, graphOk]);
  let f = make();
  let res = mockRes();
  await createOrderHandler({ fetch: f, env: env() })({ method: 'POST', headers: reqHeaders, body: { event_id: 'ic_abc123_deadbeef' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(f.capiCalls().length, 0);
  f = make();
  res = mockRes();
  await createOrderHandler({ fetch: f, env: env({ META_CAPI_TOKEN: TOKEN }) })({ method: 'POST', headers: reqHeaders, body: { event_id: 'bad id!' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(f.capiCalls().length, 0);
});

test('order handler still succeeds when the Conversions API call fails', async () => {
  resetOrderRateLimit();
  const orig = console.error;
  console.error = () => {};
  try {
    const f = route([{ match: (u) => u.endsWith('/v1/orders'), body: { id: 'order_New4' } }, { match: isGraph, status: 500, body: {} }]);
    const res = mockRes();
    await createOrderHandler({ fetch: f, env: env({ META_CAPI_TOKEN: TOKEN }) })({ method: 'POST', headers: reqHeaders, body: { event_id: 'ic_abc123_deadbeef' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(JSON.parse(res.body).order_id, 'order_New4');
  } finally { console.error = orig; }
});

test('sendEvents logs status, events_received and fbtrace_id, never the token', async () => {
  const lines = [];
  const origLog = console.log;
  const origErr = console.error;
  console.log = (...a) => lines.push(a.join(' '));
  console.error = (...a) => lines.push(a.join(' '));
  try {
    const ok = route([{ match: isGraph, status: 200, body: { events_received: 1, fbtrace_id: 'AaBbCc' } }]);
    await capi.sendEvents(ok, { META_CAPI_TOKEN: TOKEN }, [{ event_name: 'InitiateCheckout' }]);
    const fail = route([{ match: isGraph, status: 400, body: { error: { message: 'Invalid OAuth access token. EAAXXXXTOKEN and access_token=EAAYYYY', fbtrace_id: 'DdEeFf' } } }]);
    await capi.sendEvents(fail, { META_CAPI_TOKEN: TOKEN }, [{ event_name: 'InitiateCheckout' }]);
  } finally {
    console.log = origLog;
    console.error = origErr;
  }
  const text = lines.join('\n');
  assert.match(text, /status 200 events_received 1 fbtrace_id AaBbCc/);
  assert.match(text, /status 400 error .*fbtrace_id DdEeFf/);
  assert.ok(!text.includes(TOKEN));
  assert.ok(!text.includes('EAAXXXXTOKEN'));
  assert.ok(!text.includes('EAAYYYY'));
  assert.ok(text.includes('[redacted]'));
});
