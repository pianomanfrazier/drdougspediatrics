require('dotenv').config();

const secretKey = process.env.STRIPE_SECRET_KEY;
// Retain the legacy API contract for cached pages during the hosted cutover.
const stripe = require('stripe')(secretKey, { apiVersion: '2022-11-15' });
const liveMode = /^(sk|rk)_live_/.test(secretKey || '');
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
};
const result = (statusCode, status, extra = {}) => ({
  statusCode, headers,
  body: JSON.stringify({ result_version: 1, status, ...extra })
});

exports.handler = async function(event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return result(405, 'not_processed');
  if (typeof event.body !== 'string') return result(400, 'not_processed');
  if (Buffer.byteLength(event.body, 'utf8') > 16384) return result(413, 'not_processed');

  let data;
  try { data = JSON.parse(event.body); }
  catch { return result(400, 'not_processed'); }
  // Retain the legacy request format for cached pages, but derive the office
  // reference on the server instead of accepting an arbitrary description.
  const reference = typeof data?.description === 'string'
    ? /^Payment for acct#\s+(\d{2,5})\s*$/.exec(data.description)?.[1] : null;
  if (!reference || !Number.isSafeInteger(data.amount) || data.amount < 50 || data.amount > 99999999 ||
      typeof data.token?.id !== 'string' || !/^tok_[a-zA-Z0-9_]+$/.test(data.token.id) ||
      typeof data.idempotency_key !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.idempotency_key)) {
    return result(400, 'not_processed');
  }

  try {
    const charge = await stripe.charges.create({
      amount: data.amount,
      currency: 'usd',
      source: data.token.id,
      receipt_email: typeof data.token.email === 'string' ? data.token.email : undefined,
      description: `Payment for acct# ${reference}`,
      metadata: { account_number: reference }
    }, { idempotencyKey: data.idempotency_key });

    const matches = charge && charge.amount === data.amount && charge.currency === 'usd' && charge.livemode === liveMode;
    if (matches && charge.status === 'succeeded' && charge.paid === true && charge.captured === true) {
      return result(200, 'succeeded', { amount: charge.amount, currency: charge.currency });
    }
    if (matches && charge.status === 'failed' && charge.paid === false) return result(402, 'declined');
    if (matches && charge.status === 'pending') return result(202, 'pending');
    return result(502, 'unknown');
  } catch (error) {
    if (error?.type === 'StripeCardError') return result(402, 'declined');
    // Authentication failures happen before charge creation. Network, API, and
    // idempotency errors can follow a charge, so never report those as declines.
    if (['StripeAuthenticationError', 'StripePermissionError'].includes(error?.type)) {
      return result(503, 'not_processed');
    }
    return result(502, 'unknown');
  }
};
