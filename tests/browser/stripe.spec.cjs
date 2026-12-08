const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');
const { testConfig } = require('../support/test-config.cjs');
const headers = { Origin: 'http://localhost:8888' };
const payload = () => ({ action: 'create', account_number: '00123', amount: 100,
  attempt_id: randomUUID(), started_at: Math.floor(Date.now() / 1000) });
const endpoint = '/.netlify/functions/checkout';

test.beforeAll(() => {
  if (process.env.RUN_STRIPE_TESTS !== '1') throw new Error('Explicit Stripe test opt-in required');
  testConfig(process.env);
});

test('real test Sessions preserve USD/reference, reuse the same key, and expire safely', async ({ request }) => {
  test.setTimeout(90000);
  const body = payload();
  const response = await request.post(endpoint, { headers, data: body });
  expect(response.status()).toBe(200);
  const result = await response.json();
  expect(result).toMatchObject({ result_version: 2, status: 'open', amount: 100, currency: 'usd', attempt_id: body.attempt_id });
  expect(result.url).toMatch(/^https:\/\/checkout\.stripe\.com\//);
  try {
    const again = await request.post(endpoint, { headers, data: body });
    expect((await again.json()).session_id).toBe(result.session_id);
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY, { apiVersion: '2026-11-18.endive', timeout: 20000 });
    const session = await stripe.checkout.sessions.retrieve(result.session_id);
    expect(session).toMatchObject({ livemode: false, client_reference_id: '00123', amount_total: 100, currency: 'usd',
      metadata: { purpose: 'drdoug-checkout-v1', attempt_id: body.attempt_id, account_number: '00123' } });
    expect(session.payment_method_types).toEqual(['card']);
    const wrongAttempt = await request.post(endpoint, { headers, data: { action: 'status', attempt_id: randomUUID(), session_id: result.session_id } });
    expect(wrongAttempt.status()).toBe(404);
    const conflict = await request.post(endpoint, { headers, data: { ...body, amount: 101 } });
    expect(conflict.status()).toBe(502);
  } finally {
    const cancel = await request.post(endpoint, { headers, data: { action: 'cancel', attempt_id: body.attempt_id, session_id: result.session_id } });
    expect((await cancel.json()).status).toBe('expired');
  }
  // Stripe's cached create response was originally open; our endpoint re-reads
  // the current Session and must never deliver that expired URL again.
  const old = await request.post(endpoint, { headers, data: body });
  const expired = await old.json(); expect(expired.status).toBe('expired'); expect(expired.url).toBeUndefined();
});

test('real status endpoint rejects invalid inputs and untrusted return origins', async ({ request }) => {
  expect((await request.post(endpoint, { headers, data: { ...payload(), account_number: 'invalid' } })).status()).toBe(400);
  expect((await request.post(endpoint, { headers: { Origin: 'https://evil.invalid' }, data: payload() })).status()).toBe(403);
});

test('cached legacy pages still work with the new SDK and pinned legacy API', async ({ request }) => {
  test.setTimeout(60000);
  const body = { token: { id: 'tok_visa' }, amount: 100, description: 'Payment for acct# 00123', idempotency_key: randomUUID() };
  for (let i = 0; i < 2; i++) {
    const response = await request.post('/.netlify/functions/payment', { data: body });
    expect(response.status()).toBe(200); expect((await response.json()).status).toBe('succeeded');
  }
  const response = await request.post('/.netlify/functions/payment', { data: { ...body, token: { id: 'tok_visa_chargeDeclined' }, idempotency_key: randomUUID() } });
  expect(response.status()).toBe(402); expect((await response.json()).status).toBe('declined');
});
