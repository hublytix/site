'use strict';

/**
 * Meta Conversions API (server-side events) for the 199 INR Meta Ads Fix Kit.
 *
 * Needs META_CAPI_TOKEN in the environment. Without it every function here
 * is a no-op, so the site works the same before the token is added.
 * Optional: META_TEST_EVENT_CODE (shows events in Events Manager > Test
 * events), META_GRAPH_VERSION (default v25.0).
 *
 * Events share an event_id with the browser pixel, so Meta dedups the pair:
 *   InitiateCheckout  event_id = id made in the browser on Buy click
 *   Purchase          event_id = Razorpay payment id (pay_xxx)
 * Personal data (email, phone, external_id) is SHA-256 hashed after
 * normalising, as Meta requires. Nothing here ever throws or logs the token.
 */

const crypto = require('crypto');

const PIXEL_ID = '1903002924464029';
const DEFAULT_GRAPH_VERSION = 'v25.0';
const DEFAULT_TIMEOUT_MS = 2500;
const FBP_RE = /^fb\.[0-9]\.[0-9]{10,16}\.[0-9]{1,20}$/;
const FBC_RE = /^fb\.[0-9]\.[0-9]{10,16}\.[A-Za-z0-9_-]{6,500}$/;
const FBCLID_RE = /^[A-Za-z0-9_-]{6,500}$/;
const EVENT_ID_RE = /^[A-Za-z0-9_.:-]{8,80}$/;
const CONTENT_NAME = 'Meta Ads Fix Kit';
const CONTENT_ID = 'meta-ads-fix-kit';

function capiEnabled(env) {
  return !!(env && env.META_CAPI_TOKEN);
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function hashEmail(value) {
  const e = String(value || '').trim().toLowerCase();
  if (!e || e.indexOf('@') === -1) return '';
  return sha256(e);
}

/** Digits only, country code included, no leading zeros or plus (Meta format). */
function hashPhone(value) {
  let d = String(value || '').replace(/\D/g, '');
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf('0') === 0) d = d.slice(1);
  if (d.length === 10) d = '91' + d;
  if (d.length < 8 || d.length > 15) return '';
  return sha256(d);
}

function parseCookies(header) {
  const out = {};
  String(header || '').split(';').forEach(function (part) {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    if (k && !(k in out)) {
      try { out[k] = decodeURIComponent(part.slice(i + 1).trim()); } catch (e) { out[k] = part.slice(i + 1).trim(); }
    }
  });
  return out;
}

function validFbp(v) { return typeof v === 'string' && FBP_RE.test(v) ? v : ''; }
function validFbc(v) { return typeof v === 'string' && FBC_RE.test(v) ? v : ''; }
function validEventId(v) { return typeof v === 'string' && EVENT_ID_RE.test(v) ? v : ''; }

/** fbc from the cookie when valid, else built from fbclid as fb.1.<ms>.<fbclid>. */
function resolveFbc(cookieFbc, fbclid, nowMs) {
  const c = validFbc(cookieFbc);
  if (c) return c;
  if (typeof fbclid === 'string' && FBCLID_RE.test(fbclid)) {
    return 'fb.1.' + (nowMs || Date.now()) + '.' + fbclid;
  }
  return '';
}

function headerOf(req, name) {
  const h = (req && req.headers) || {};
  const v = h[name] || h[name.toLowerCase()] || '';
  return Array.isArray(v) ? String(v[0] || '') : String(v);
}

function requestIp(req) {
  const xff = headerOf(req, 'x-forwarded-for');
  return (xff.split(',')[0] || '').trim() || headerOf(req, 'x-real-ip').trim();
}

function buildUserData(info) {
  const u = {};
  const em = hashEmail(info.email);
  const ph = hashPhone(info.phone);
  if (em) u.em = [em];
  if (ph) u.ph = [ph];
  const ext = em || ph;
  if (ext) u.external_id = [sha256('hublytix:' + ext)];
  u.country = [sha256('in')];
  if (info.ip && info.ip !== 'unknown') u.client_ip_address = String(info.ip);
  if (info.ua) u.client_user_agent = String(info.ua).slice(0, 500);
  const fbp = validFbp(info.fbp);
  const fbc = validFbc(info.fbc);
  if (fbp) u.fbp = fbp;
  if (fbc) u.fbc = fbc;
  return u;
}

function buildEvent(opts) {
  const now = Math.floor(Date.now() / 1000);
  let t = Number(opts.eventTime) || now;
  if (t > now) t = now;
  return {
    event_name: opts.eventName,
    event_time: t,
    event_id: opts.eventId,
    action_source: 'website',
    event_source_url: opts.sourceUrl,
    user_data: buildUserData(opts.user || {}),
    custom_data: {
      value: 199,
      currency: 'INR',
      content_name: CONTENT_NAME,
      content_type: 'product',
      content_ids: [CONTENT_ID]
    }
  };
}

/**
 * POST events to the Graph API. Resolves {sent:boolean}; never rejects and
 * never waits longer than timeoutMs.
 */
async function sendEvents(fetchFn, env, events, timeoutMs) {
  if (!capiEnabled(env) || typeof fetchFn !== 'function' || !events || !events.length) return { sent: false };
  const version = /^v[0-9]+\.[0-9]$/.test(String(env.META_GRAPH_VERSION || '')) ? env.META_GRAPH_VERSION : DEFAULT_GRAPH_VERSION;
  const payload = { data: events };
  if (env.META_TEST_EVENT_CODE) payload.test_event_code = String(env.META_TEST_EVENT_CODE);
  const url = 'https://graph.facebook.com/' + version + '/' + PIXEL_ID + '/events?access_token=' + encodeURIComponent(env.META_CAPI_TOKEN);
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const ms = timeoutMs || DEFAULT_TIMEOUT_MS;
  let timer;
  try {
    const timeout = new Promise(function (resolve) {
      timer = setTimeout(function () { if (ctrl) ctrl.abort(); resolve(null); }, ms);
    });
    const res = await Promise.race([
      fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }),
      timeout
    ]);
    if (!res) { console.error('meta capi: timed out'); return { sent: false }; }
    let body = {};
    try {
      if (typeof res.json === 'function') body = (await res.json()) || {};
    } catch (e) { body = {}; }
    const received = body.events_received;
    const err = body.error || {};
    const trace = body.fbtrace_id || err.fbtrace_id || '';
    let errMsg = '';
    if (typeof err.message === 'string') {
      errMsg = err.message.slice(0, 200)
        .replace(/access_token=[^&\s]+/gi, 'access_token=[redacted]')
        .replace(/EAA[A-Za-z0-9]+/g, '[redacted]');
    }
    // Status, events_received and fbtrace_id only. Never the token, payload or PII.
    if (!res.ok) {
      console.error('meta capi: status ' + res.status + (errMsg ? ' error ' + errMsg : '') + (trace ? ' fbtrace_id ' + trace : ''));
      return { sent: false };
    }
    console.log('meta capi: status ' + res.status + ' events_received ' + received + (trace ? ' fbtrace_id ' + trace : ''));
    return { sent: true };
  } catch (e) {
    console.error('meta capi: request failed');
    return { sent: false };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = {
  PIXEL_ID,
  DEFAULT_GRAPH_VERSION,
  CONTENT_NAME,
  CONTENT_ID,
  capiEnabled,
  sha256,
  hashEmail,
  hashPhone,
  parseCookies,
  validFbp,
  validFbc,
  validEventId,
  resolveFbc,
  requestIp,
  headerOf,
  buildUserData,
  buildEvent,
  sendEvents
};
