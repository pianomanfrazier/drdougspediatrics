require('dotenv').config();
const Stripe = require('stripe');

const API_VERSION = '2026-11-18.endive';
const PURPOSE = 'drdoug-checkout-v1';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const SESSION = /^cs_(test|live)_[a-zA-Z0-9]+$/;
const liveOrigins = new Set(['https://drdougspediatrics.com', 'https://www.drdougspediatrics.com', 'https://drdoug.netlify.app']);
const creationLimits = new Map();

function checkoutURL(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === 'checkout.stripe.com' && !url.username && !url.password; }
  catch { return false; }
}

function verified(session, attempt, liveMode) {
  return session && SESSION.test(session.id || '') && session.id.startsWith('cs_live_') === liveMode &&
    session.mode === 'payment' && session.livemode === liveMode &&
    session.metadata?.purpose === PURPOSE && session.metadata?.attempt_id === attempt &&
    /^\d{2,5}$/.test(session.client_reference_id || '') &&
    session.metadata.account_number === session.client_reference_id && session.currency === 'usd' &&
    Number.isSafeInteger(session.amount_total) && session.amount_total >= 50 && session.amount_total <= 99999999;
}

function state(session) {
  const intent = session.payment_intent;
  if (intent && typeof intent !== 'object') return 'unknown';
  if (intent && (intent.livemode !== session.livemode || intent.currency !== 'usd' || intent.amount !== session.amount_total ||
      intent.metadata?.purpose !== PURPOSE || intent.metadata?.attempt_id !== session.metadata.attempt_id ||
      intent.metadata?.account_number !== session.client_reference_id)) return 'unknown';
  if (session.payment_status === 'paid') {
    const charge = intent?.latest_charge;
    return intent?.status === 'succeeded' && intent.amount_received === session.amount_total &&
      charge?.paid === true && charge.captured === true && charge.amount === session.amount_total &&
      charge.currency === 'usd' && charge.livemode === session.livemode && !charge.refunded && !charge.amount_refunded ? 'succeeded' : 'unknown';
  }
  if (intent && ['processing', 'requires_capture', 'succeeded'].includes(intent.status)) return 'pending';
  if (session.payment_status !== 'unpaid') return 'unknown';
  if (session.status === 'expired') return intent?.status === 'canceled' && intent.last_payment_error
    ? 'failed' : 'expired';
  if (session.status === 'complete') return 'pending';
  if (session.status === 'open' && checkoutURL(session.url)) return 'open';
  return 'unknown';
}

// A bounded, best-effort warm-instance limit. Shared/global limits must be
// enforced by the hosting provider; CORS and this map are not authentication.
function allowCreation(event, attempt) {
  const now = Date.now();
  for (const [key, value] of creationLimits) if (value.until < now) creationLimits.delete(key);
  if (creationLimits.size > 5000) return false;
  const key = event.headers?.['x-nf-client-connection-ip'] || event.requestContext?.identity?.sourceIp || 'local';
  const value = creationLimits.get(key) || { until: now + 600000, attempts: new Set() };
  if (value.attempts.size >= 10 && !value.attempts.has(attempt)) return false;
  value.attempts.add(attempt); creationLimits.set(key, value); return true;
}

exports.handler = async event => {
  const key = process.env.STRIPE_SECRET_KEY || '';
  const liveMode = /^(sk|rk)_live_/.test(key);
  const origin = event.headers?.origin || event.headers?.Origin;
  const local = process.env.NETLIFY_DEV === 'true' && !liveMode &&
    ['http://localhost:8888', 'http://127.0.0.1:8888'].includes(origin);
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin',
    'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  const reply = (code, status, extra = {}) => ({ statusCode: code, headers, body: JSON.stringify({ result_version: 2, status, ...extra }) });
  if (!liveOrigins.has(origin) && !local) return reply(403, 'not_processed');
  headers['Access-Control-Allow-Origin'] = origin;
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return reply(405, 'not_processed');
  if (!/^(sk|rk)_(test|live)_\S+$/.test(key)) return reply(503, 'not_processed');
  if (!local && !liveMode) return reply(503, 'not_processed');
  if (!/^application\/json(?:;|$)/i.test(event.headers?.['content-type'] || event.headers?.['Content-Type'] || '')) return reply(415, 'not_processed');
  if (typeof event.body !== 'string' || Buffer.byteLength(event.body) > 4096) return reply(400, 'not_processed');
  let data;
  try { data = JSON.parse(event.body); } catch { return reply(400, 'not_processed'); }
  if (!data || typeof data.attempt_id !== 'string' || !UUID.test(data.attempt_id) ||
      !['create', 'status', 'cancel'].includes(data.action)) return reply(400, 'not_processed');
  const stripe = new Stripe(key, { apiVersion: API_VERSION, timeout: 20000, maxNetworkRetries: 1 });
  const retrieve = id => stripe.checkout.sessions.retrieve(id, { expand: ['payment_intent.latest_charge'] });
  try {
    let session;
    if (data.action === 'create') {
      const age = Math.floor(Date.now() / 1000) - data.started_at;
      if (typeof data.account_number !== 'string' || !/^\d{2,5}$/.test(data.account_number) ||
          !Number.isSafeInteger(data.amount) || data.amount < 50 || data.amount > 99999999 ||
          !Number.isSafeInteger(data.started_at) || age < -60 || age > 82800) return reply(400, 'not_processed');
      if (!allowCreation(event, data.attempt_id)) return reply(429, 'not_processed');
      const metadata = { purpose: PURPOSE, attempt_id: data.attempt_id, account_number: data.account_number };
      const created = await stripe.checkout.sessions.create({
        mode: 'payment', allowed_payment_method_types: ['card'], adaptive_pricing: { enabled: false },
        line_items: [{ price_data: { currency: 'usd', unit_amount: data.amount,
          product_data: { name: "Payment to Dr. Doug's Pediatric Dentistry",
            description: `Payment for account ${data.account_number}` } }, quantity: 1 }],
        client_reference_id: data.account_number, metadata,
        payment_intent_data: { metadata, capture_method: 'automatic', description: `Payment for acct# ${data.account_number}` },
        success_url: `${origin}/?checkout_return=success&checkout_session={CHECKOUT_SESSION_ID}&checkout_attempt=${data.attempt_id}`,
        cancel_url: `${origin}/?checkout_return=cancel&checkout_attempt=${data.attempt_id}`
      }, { idempotencyKey: `checkout-${data.attempt_id}` });
      if (!SESSION.test(created.id || '')) return reply(502, 'unknown');
      // Creation's idempotent response may be stale after someone paid. Read the
      // current Session before returning a URL or enabling any further action.
      session = await retrieve(created.id);
      if (!verified(session, data.attempt_id, liveMode) || session.amount_total !== data.amount ||
          session.client_reference_id !== data.account_number) return reply(502, 'unknown');
    } else {
      if (typeof data.session_id !== 'string' || !SESSION.test(data.session_id) ||
          data.session_id.startsWith('cs_live_') !== liveMode) return reply(400, 'unknown');
      session = await retrieve(data.session_id);
      if (!verified(session, data.attempt_id, liveMode)) return reply(404, 'unknown');
      if (data.action === 'cancel' && state(session) === 'open') {
        try { await stripe.checkout.sessions.expire(session.id); }
        catch { /* A simultaneous payment may have completed; always re-read. */ }
        session = await retrieve(session.id);
        if (!verified(session, data.attempt_id, liveMode)) return reply(502, 'unknown');
      }
    }
    const status = state(session);
    return reply(200, status, { session_id: session.id, attempt_id: data.attempt_id, amount: session.amount_total, currency: 'usd',
      ...(status === 'open' ? { url: session.url } : {}) });
  } catch (error) {
    if (data.action === 'create' && ['StripeAuthenticationError', 'StripePermissionError'].includes(error?.type)) return reply(503, 'not_processed');
    return reply(502, 'unknown');
  }
};
