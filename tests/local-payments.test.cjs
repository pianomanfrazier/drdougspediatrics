const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const http = require('node:http');
const { createServer, testConfig } = require('../scripts/dev-payments.cjs');

// Synthetic fixtures only. These are not Stripe-issued keys or customer data.
const env = { STRIPE_PUBLISHABLE_KEY: 'pk_test_fixture', STRIPE_SECRET_KEY: 'sk_test_fixture' };
const requestBody = () => ({
  account_number: '00123', amount: 1234,
  token: { id: 'tok_fixture', livemode: false },
  idempotency_key: '11111111-2222-4333-8444-555555555555'
});
const paid = { livemode: false, status: 'succeeded', paid: true, amount: 1234, currency: 'usd' };

async function localServer(t, charge = async () => paid) {
  const calls = [];
  const server = createServer({ env, stripe: { charges: { create: async (...args) => {
    calls.push(args);
    return charge(...args);
  } } } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const post = (body = requestBody(), headers = {}) => fetch(`${origin}/__local/payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });
  return { origin, post, calls };
}

test('missing, live, and mixed credentials are refused before a server is created', () => {
  for (const bad of [{}, { ...env, STRIPE_SECRET_KEY: 'sk_live_fixture' },
    { ...env, STRIPE_PUBLISHABLE_KEY: 'pk_live_fixture' }, { ...env, STRIPE_SECRET_KEY: '' }]) {
    assert.throws(() => createServer({ env: bad }), /test publishable and server keys/);
  }
  assert.equal(testConfig(env).publishableKey, env.STRIPE_PUBLISHABLE_KEY);
  assert.doesNotThrow(() => testConfig({ ...env, STRIPE_SECRET_KEY: 'rk_test_fixture' }));
});

test('configuration exposes only public test settings; private files cannot be served', async t => {
  const { origin } = await localServer(t);
  const response = await fetch(`${origin}/__local/payment-config`);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), {
    mode: 'test', publishableKey: env.STRIPE_PUBLISHABLE_KEY, endpoint: '/__local/payment'
  });
  for (const pathname of ['/.env', '/.env.local', '/scripts/dev-payments.cjs', '/lambda-src/payment.js',
    '/node_modules/stripe/package.json', '/netlify.toml', '/assets/..%2f.env']) {
    const result = await fetch(origin + pathname);
    assert.equal(result.status, 404, pathname);
    assert.ok(!(await result.text()).includes(env.STRIPE_SECRET_KEY));
  }
  assert.equal((await fetch(`${origin}/`)).status, 200);
  assert.equal((await fetch(`${origin}/assets/payment-config.js`)).status, 200);
});

test('foreign origins, unexpected hosts, and unsupported methods are rejected', async t => {
  const { origin, post, calls } = await localServer(t);
  assert.equal((await post(requestBody(), { Origin: 'https://example.invalid' })).status, 403);
  assert.equal((await fetch(`${origin}/__local/payment`)).status, 405);
  assert.equal((await post(requestBody(), { 'Content-Type': 'text/plain' })).status, 415);
  const hostile = await new Promise(resolve => {
    http.get(origin, { headers: { Host: 'example.invalid' } }, response => {
      response.resume();
      response.on('end', () => resolve(response.statusCode));
    });
  });
  assert.equal(hostile, 403);
  assert.equal(calls.length, 0);
});

test('malformed, oversized, live-token, and invalid field requests never reach Stripe', async t => {
  const { post, calls } = await localServer(t);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post(' '.repeat(17000))).status, 413);
  for (const patch of [{ account_number: 123 }, { account_number: '123456' },
    { account_number: 'a123' }, { amount: 0 }, { amount: -50 }, { amount: 49 },
    { amount: 50.5 }, { amount: 100000000 }, { idempotency_key: 'not-a-uuid' },
    { token: { id: 'tok_fixture', livemode: true } }, { token: { id: 'tok_fixture' } }]) {
    assert.equal((await post({ ...requestBody(), ...patch })).status, 400);
  }
  assert.equal((await post([])).status, 400);
  assert.equal(calls.length, 0);
});

test('test charges use server-derived references, integer cents, and stable idempotency', async t => {
  const { post, calls } = await localServer(t);
  const body = { ...requestBody(), description: 'Do not trust this', metadata: { account_number: 'wrong' } };
  for (let i = 0; i < 2; i++) {
    const response = await post(body);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'succeeded' });
  }
  assert.deepEqual(calls[0], [{
    amount: 1234, currency: 'usd', source: 'tok_fixture',
    description: 'Payment for acct# 00123', metadata: { account_number: '00123' }
  }, { idempotencyKey: body.idempotency_key }]);
  assert.deepEqual(calls[1], calls[0]);
});

test('only a verified matching paid test charge can report success', async t => {
  for (const change of [{ livemode: true }, { paid: false }, { currency: 'eur' },
    { amount: 1235 }, { status: 'pending' }]) {
    await t.test(JSON.stringify(change), async t => {
      const { post } = await localServer(t, async () => ({ ...paid, ...change }));
      const response = await post();
      assert.equal(response.status, 202);
      assert.equal((await response.json()).status, 'unknown');
    });
  }
});

test('declines and uncertain network outcomes are distinct and provider details stay private', async t => {
  for (const [type, status, expected] of [['StripeCardError', 402, 'failed'], ['StripeConnectionError', 502, 'unknown']]) {
    await t.test(type, async t => {
      const { post } = await localServer(t, async () => { throw { type, message: 'PRIVATE_PROVIDER_DETAILS' }; });
      const response = await post();
      assert.equal(response.status, status);
      const body = await response.text();
      assert.equal(JSON.parse(body).status, expected);
      assert.ok(!body.includes('PRIVATE_PROVIDER_DETAILS'));
    });
  }
});

const configSource = fs.readFileSync(require.resolve('../assets/payment-config.js'), 'utf8');
async function browserConfig(url, fetch = async () => { throw new Error('Unexpected network request'); }) {
  const window = { location: new URL(url) };
  vm.runInNewContext(configSource, { window, fetch });
  return JSON.parse(JSON.stringify(await window.paymentConfigReady));
}

test('only explicit production origins retain the existing live endpoint', async () => {
  for (const origin of ['https://drdougspediatrics.com', 'https://www.drdougspediatrics.com', 'https://drdoug.netlify.app']) {
    const result = await browserConfig(origin);
    assert.equal(result.mode, 'live');
    assert.ok(result.publishableKey.startsWith('pk_live_'));
    assert.equal(result.endpoint, 'https://drdoug.netlify.app/.netlify/functions/payment');
  }
  for (const origin of ['https://random-preview.netlify.app', 'https://drdougspediatrics.com.example.invalid', 'file:///index.html']) {
    assert.equal((await browserConfig(origin)).mode, 'disabled');
  }
});

test('local configuration requires test mode, a test key, and the exact local endpoint', async () => {
  const valid = { mode: 'test', publishableKey: env.STRIPE_PUBLISHABLE_KEY, endpoint: '/__local/payment' };
  for (const host of ['localhost', '127.0.0.1']) {
    const config = await browserConfig(`http://${host}:8000`, async (url, options) => {
      assert.equal(url, '/__local/payment-config');
      assert.equal(options.redirect, 'error');
      return { ok: true, json: async () => valid };
    });
    assert.deepEqual(config, valid);
  }
  for (const invalid of [{ ...valid, mode: 'live' }, { ...valid, publishableKey: 'pk_live_fixture' },
    { ...valid, endpoint: 'https://drdoug.netlify.app/.netlify/functions/payment' }]) {
    const config = await browserConfig('http://localhost:8000', async () => ({ ok: true, json: async () => invalid }));
    assert.equal(config.mode, 'disabled');
  }
  assert.equal((await browserConfig('http://localhost:8000')).mode, 'disabled');
});
