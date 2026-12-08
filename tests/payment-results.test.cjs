const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const backendSource = fs.readFileSync(require.resolve('../lambda-src/payment.js'), 'utf8');
const fixture = () => ({ token: { id: 'tok_fixture' }, amount: 1234,
  description: 'Payment for acct# 00123', idempotency_key: '11111111-2222-4333-8444-555555555555' });
const paid = { amount: 1234, currency: 'usd', livemode: false, status: 'succeeded', paid: true, captured: true };
function backend(charge = async () => paid, key = 'sk_test_fixture') {
  const calls = [];
  const exports = {};
  vm.runInNewContext(backendSource, {
    exports, Buffer, process: { env: { STRIPE_SECRET_KEY: key } },
    require: name => name === 'dotenv' ? { config() {} } : () => ({ charges: { create: async (...args) => {
      calls.push(JSON.parse(JSON.stringify(args))); return charge(...args);
    } } })
  });
  return { calls, run: async (body = fixture(), method = 'POST') => {
    const response = await exports.handler({ httpMethod: method, body: typeof body === 'string' ? body : JSON.stringify(body) });
    return { code: response.statusCode, data: response.body ? JSON.parse(response.body) : null };
  } };
}

test('verified paid/captured matching charge reports success with the legacy request format', async () => {
  const api = backend();
  assert.deepEqual(await api.run(), { code: 200, data: { result_version: 1, status: 'succeeded', amount: 1234, currency: 'usd' } });
  await api.run();
  assert.equal(api.calls[0][0].description, 'Payment for acct# 00123');
  assert.deepEqual(api.calls[0][0].metadata, { account_number: '00123' });
  assert.equal(api.calls[0][1].idempotencyKey, fixture().idempotency_key);
  assert.deepEqual(api.calls[1], api.calls[0]);
});

test('invalid input is explicitly not processed, without a Stripe call', async () => {
  const api = backend();
  for (const body of ['{', null, [], { ...fixture(), amount: 49 }, { ...fixture(), amount: 1234.5 },
    { ...fixture(), amount: 100000000 }, { ...fixture(), description: 'arbitrary' },
    { ...fixture(), description: 'Payment for acct# 123456' }, { ...fixture(), idempotency_key: 'bad' },
    { ...fixture(), token: {} }]) {
    const result = await api.run(body);
    assert.equal(result.code, 400); assert.equal(result.data.status, 'not_processed');
  }
  assert.equal((await api.run(' '.repeat(17000))).code, 413);
  assert.equal((await api.run('', 'GET')).code, 405);
  assert.equal((await api.run('', 'OPTIONS')).code, 204);
  assert.equal((await api.run({ ...fixture(), token: { id: 'tok_<invalid>' } })).code, 400);
  assert.equal(api.calls.length, 0);
});

test('documented Stripe test-token names reach the same charge handler', async () => {
  const api = backend(async () => { throw { type: 'StripeCardError' }; });
  assert.equal((await api.run({ ...fixture(), token: { id: 'tok_visa_chargeDeclined' } })).data.status, 'declined');
  assert.equal(api.calls[0][0].source, 'tok_visa_chargeDeclined');
});

test('only verified matching results can report success', async t => {
  for (const change of [{ amount: 1235 }, { currency: 'eur' }, { livemode: true }, { paid: false }, { captured: false }]) {
    await t.test(JSON.stringify(change), async () => {
      assert.equal((await backend(async () => ({ ...paid, ...change })).run()).data.status, 'unknown');
    });
  }
  assert.equal((await backend(async () => ({ ...paid, livemode: true }), 'sk_live_fixture').run()).data.status, 'succeeded');
  assert.equal((await backend(async () => ({ ...paid, status: 'pending', paid: false })).run()).data.status, 'pending');
  assert.equal((await backend(async () => ({ ...paid, status: 'failed', paid: false })).run()).data.status, 'declined');
});

test('declines, pre-execution failures, and uncertain errors have distinct safe results', async () => {
  for (const [type, status] of [['StripeCardError', 'declined'], ['StripeAuthenticationError', 'not_processed'],
    ['StripePermissionError', 'not_processed'], ['StripeConnectionError', 'unknown'],
    ['StripeAPIError', 'unknown'], ['StripeIdempotencyError', 'unknown'], ['StripeInvalidRequestError', 'unknown']]) {
    const response = await backend(async () => { throw { type, message: 'PRIVATE_PROVIDER_DETAILS' }; }).run();
    assert.equal(response.data.status, status);
    assert.ok(!JSON.stringify(response).includes('PRIVATE_PROVIDER_DETAILS'));
  }
});
