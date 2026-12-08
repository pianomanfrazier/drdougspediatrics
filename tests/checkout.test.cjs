const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { randomUUID } = require('node:crypto');
const source = fs.readFileSync(require.resolve('../lambda-src/checkout.js'), 'utf8');
const id = '11111111-2222-4333-8444-555555555555';
const sid = 'cs_test_fixture';
const metadata = () => ({ purpose: 'drdoug-checkout-v1', attempt_id: id, account_number: '00123' });
const open = () => ({ id: sid, mode: 'payment', livemode: false, metadata: metadata(), client_reference_id: '00123',
  amount_total: 1234, currency: 'usd', status: 'open', payment_status: 'unpaid', payment_intent: null,
  url: 'https://checkout.stripe.com/c/pay/' + sid });
const paid = () => ({ ...open(), status: 'complete', payment_status: 'paid', payment_intent: {
  status: 'succeeded', livemode: false, currency: 'usd', amount: 1234, amount_received: 1234, metadata: metadata(),
  latest_charge: { paid: true, captured: true, amount: 1234, currency: 'usd', livemode: false }
} });
const create = () => ({ action: 'create', attempt_id: id, account_number: '00123', amount: 1234, started_at: Math.floor(Date.now() / 1000) });
const status = action => ({ action: action || 'status', attempt_id: id, session_id: sid });
function api({ session = open(), error, expire, env = {} } = {}) {
  const calls = []; const exports = {};
  const stripe = { checkout: { sessions: {
    create: async (...args) => { calls.push(['create', ...args]); if (error) throw error; return { id: sid }; },
    retrieve: async (...args) => { calls.push(['retrieve', ...args]); if (error) throw error; return session; },
    expire: async (...args) => { calls.push(['expire', ...args]); if (expire) session = await expire(session); else session = { ...session, status: 'expired', url: null }; }
  } } };
  vm.runInNewContext(source, { exports, URL, Buffer, Date, Set, Map, process: { env: { STRIPE_SECRET_KEY: 'sk_test_fixture', NETLIFY_DEV: 'true', ...env } },
    require: name => name === 'dotenv' ? { config() {} } : function Stripe(key, options) {
      assert.equal(options.apiVersion, '2026-11-18.endive'); return stripe;
    } });
  return { calls, async run(body = create(), overrides = {}) {
    const response = await exports.handler({ httpMethod: 'POST', headers: { origin: 'http://localhost:8888', 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body), ...overrides });
    return { code: response.statusCode, headers: response.headers, data: response.body ? JSON.parse(response.body) : null };
  } };
}

test('server-created Sessions have fixed USD totals, office references, trusted URLs, and stable idempotency', async () => {
  const server = api(); const body = create();
  for (let i = 0; i < 2; i++) assert.equal((await server.run(body)).data.status, 'open');
  const creations = server.calls.filter(call => call[0] === 'create');
  assert.deepEqual(creations[0], creations[1]);
  const args = creations[0][1];
  assert.equal(args.line_items[0].price_data.unit_amount, 1234);
  assert.equal(args.line_items[0].price_data.product_data.description, 'Payment for account 00123');
  assert.equal(args.line_items[0].quantity, 1);
  assert.equal(args.client_reference_id, '00123');
  assert.equal(args.metadata.account_number, '00123');
  assert.equal(args.payment_intent_data.metadata.account_number, '00123');
  assert.equal(args.payment_intent_data.description, 'Payment for acct# 00123');
  assert.equal(args.payment_intent_data.capture_method, 'automatic');
  assert.equal(args.adaptive_pricing.enabled, false);
  assert.deepEqual(Array.from(args.allowed_payment_method_types), ['card']);
  assert.equal(creations[0][2].idempotencyKey, 'checkout-' + id);
  assert.ok(args.success_url.includes('{CHECKOUT_SESSION_ID}'));
  assert.ok(!args.success_url.includes('00123'));
  assert.ok(args.cancel_url.startsWith('http://localhost:8888/'));
  assert.equal(server.calls.filter(call => call[0] === 'retrieve').length, 2);
});

test('invalid inputs, old attempts, methods, and foreign origins do not call Stripe', async () => {
  const server = api();
  for (const body of ['{', null, [], { ...create(), account_number: 123 }, { ...create(), account_number: '1' },
    { ...create(), amount: 49 }, { ...create(), amount: 100000000 }, { ...create(), amount: 1234.5 },
    { ...create(), attempt_id: 'bad' }, { ...create(), attempt_id: { toString: 'bad' } },
    { ...create(), started_at: 0 }, { ...create(), action: 'arbitrary' }]) {
    assert.equal((await server.run(body)).code, 400);
  }
  assert.equal((await server.run('x'.repeat(5000))).code, 400);
  assert.equal((await server.run(create(), { httpMethod: 'GET' })).code, 405);
  assert.equal((await server.run(create(), { httpMethod: 'OPTIONS' })).code, 204);
  assert.equal((await server.run(create(), { headers: { origin: 'https://evil.invalid' } })).code, 403);
  assert.equal((await server.run(create(), { headers: { origin: 'http://localhost:8888' } })).code, 415);
  assert.equal(server.calls.length, 0);
  assert.equal((await api({ env: { STRIPE_SECRET_KEY: 'sk_live_fixture' } }).run()).code, 403);
  assert.equal((await api().run(create(), { headers: { origin: 'https://drdougspediatrics.com' } })).code, 503);
});

test('only the intended paid and captured payment can report success', async () => {
  assert.equal((await api({ session: paid() }).run(status())).data.status, 'succeeded');
  for (const patch of [{ payment_status: 'unpaid' }, { livemode: true }, { metadata: { ...metadata(), purpose: 'other' } },
    { metadata: { ...metadata(), attempt_id: randomUUID() } }, { currency: 'eur' }]) {
    const result = await api({ session: { ...paid(), ...patch } }).run(status());
    assert.notEqual(result.data.status, 'succeeded');
  }
  for (const patch of [{ status: 'processing' }, { amount_received: 1 }, { metadata: {} },
    { latest_charge: { ...paid().payment_intent.latest_charge, captured: false } },
    { latest_charge: { ...paid().payment_intent.latest_charge, refunded: true } }]) {
    assert.notEqual((await api({ session: { ...paid(), payment_intent: { ...paid().payment_intent, ...patch } } }).run(status())).data.status, 'succeeded');
  }
});

test('creation rechecks current state rather than replaying a stale unpaid Session', async () => {
  const result = await api({ session: paid() }).run();
  assert.equal(result.data.status, 'succeeded'); assert.ok(!('url' in result.data));
});

test('cancellation expires an unpaid Session and checks again for a simultaneous payment', async () => {
  const cancel = api();
  assert.equal((await cancel.run(status('cancel'))).data.status, 'expired');
  assert.equal(cancel.calls.filter(call => call[0] === 'expire').length, 1);
  assert.equal((await api({ expire: async () => paid() }).run(status('cancel'))).data.status, 'succeeded');
  const pending = { ...paid(), payment_status: 'unpaid', payment_intent: { ...paid().payment_intent, status: 'processing' } };
  const server = api({ session: pending });
  assert.equal((await server.run(status('cancel'))).data.status, 'pending');
  assert.ok(!server.calls.some(call => call[0] === 'expire'));
});

test('wrong attempt/mode identifiers and unknown errors remain uncertain without raw details', async () => {
  assert.equal((await api().run({ ...status(), attempt_id: randomUUID() })).code, 404);
  assert.equal((await api().run({ ...status(), session_id: 'cs_live_fixture' })).code, 400);
  for (const type of ['StripeConnectionError', 'StripeAPIError', 'StripeIdempotencyError']) {
    const result = await api({ error: { type, message: 'PRIVATE_PROVIDER_DETAILS' } }).run();
    assert.equal(result.data.status, 'unknown'); assert.ok(!JSON.stringify(result).includes('PRIVATE_PROVIDER_DETAILS'));
  }
});

test('repeated-creation limits permit same-key retries and bound new attempts', async () => {
  const server = api();
  for (let i = 0; i < 10; i++) assert.notEqual((await server.run({ ...create(), attempt_id: i === 0 ? id : randomUUID() })).code, 429);
  assert.equal((await server.run({ ...create(), attempt_id: randomUUID() })).code, 429);
  assert.notEqual((await server.run()).code, 429);
});
