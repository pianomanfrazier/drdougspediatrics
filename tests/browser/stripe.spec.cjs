const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');
const { testConfig } = require('../support/test-config.cjs');

// This file is selected only by npm run test:stripe, never npm test.
test.beforeAll(() => {
  if (process.env.RUN_STRIPE_TESTS !== '1') throw new Error('Explicit Stripe test opt-in required');
  testConfig(process.env);
});

const payload = token => ({ token: { id: token }, amount: 100,
  description: 'Payment for acct# 00123', idempotency_key: randomUUID() });
const endpoint = '/.netlify/functions/payment';

test('actual test charge preserves reference/cents and repeated submissions are idempotent', async ({ request }) => {
  test.setTimeout(60000);
  const body = payload('tok_visa');
  for (let i = 0; i < 2; i++) {
    const response = await request.post(endpoint, { data: body });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ result_version: 1, status: 'succeeded', amount: 100, currency: 'usd' });
  }
  const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY, { maxNetworkRetries: 0, timeout: 15000 });
  // Replay the same Stripe operation/key to inspect the existing charge rather
  // than querying unrelated account records or creating a separate payment.
  const charge = await stripe.charges.create({
    amount: 100, currency: 'usd', source: body.token.id,
    description: body.description, metadata: { account_number: '00123' }
  }, { idempotencyKey: body.idempotency_key });
  expect(charge).toMatchObject({ livemode: false, amount: 100, currency: 'usd',
    paid: true, captured: true, metadata: { account_number: '00123' }, description: body.description });
  // A changed amount under that same key must not produce a new charge.
  const conflict = await request.post(endpoint, { data: { ...body, amount: 101 } });
  expect(conflict.status()).toBe(502);
  expect(await conflict.json()).toMatchObject({ status: 'unknown' });
});

test('actual test decline is reported distinctly', async ({ request }) => {
  const response = await request.post(endpoint, { data: payload('tok_visa_chargeDeclined') });
  expect(response.status()).toBe(402);
  expect(await response.json()).toEqual({ result_version: 1, status: 'declined' });
});
