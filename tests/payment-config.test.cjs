const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { testConfig, mockConfig } = require('./support/test-config.cjs');
const source = fs.readFileSync(require.resolve('../assets/payment-config.js'), 'utf8');

async function browserConfig(origin, config = mockConfig, unavailable = false) {
  let requests = 0;
  const window = { location: new URL(origin) };
  vm.runInNewContext(source, { window, fetch: async url => {
    requests++;
    assert.equal(url, '/.netlify/functions/payment-config');
    return { ok: !unavailable, json: async () => config };
  } });
  return { config: JSON.parse(JSON.stringify(await window.paymentConfigReady)), requests };
}

test('only known production origins keep the existing live configuration', async () => {
  for (const origin of ['https://drdougspediatrics.com', 'https://www.drdougspediatrics.com', 'https://drdoug.netlify.app']) {
    const result = await browserConfig(origin);
    assert.equal(result.config.mode, 'live');
    assert.ok(result.config.publishableKey.startsWith('pk_live_'));
    assert.equal(result.config.endpoint, 'https://drdoug.netlify.app/.netlify/functions/payment');
    assert.equal(result.requests, 0);
  }
  for (const origin of ['https://random.netlify.app', 'https://drdougspediatrics.com.example.invalid', 'file:///index.html']) {
    const result = await browserConfig(origin);
    assert.equal(result.config.mode, 'disabled'); assert.equal(result.requests, 0);
  }
});

test('localhost requires public test settings and the local payment endpoint', async () => {
  for (const origin of ['http://localhost:8888', 'http://127.0.0.1:8888']) {
    assert.deepEqual((await browserConfig(origin)).config, mockConfig);
    for (const config of [{}, { ...mockConfig, mode: 'live' }, { ...mockConfig, publishableKey: 'pk_live_fixture' },
      { ...mockConfig, endpoint: 'https://drdoug.netlify.app/.netlify/functions/payment' }]) {
      assert.equal((await browserConfig(origin, config)).config.mode, 'disabled');
    }
    assert.equal((await browserConfig(origin, mockConfig, true)).config.mode, 'disabled');
  }
});

test('local test configuration rejects missing/live keys and exposes no secret', () => {
  const env = { STRIPE_PUBLISHABLE_KEY: 'pk_test_fixture', STRIPE_SECRET_KEY: 'sk_test_fixture' };
  for (const bad of [{}, { ...env, STRIPE_PUBLISHABLE_KEY: 'pk_live_fixture' },
    { ...env, STRIPE_SECRET_KEY: 'sk_live_fixture' }, { ...env, STRIPE_SECRET_KEY: 'sk_test_bad key' }]) {
    assert.throws(() => testConfig(bad), /test publishable key and test secret key/);
  }
  assert.deepEqual(testConfig(env), mockConfig);
  assert.ok(!JSON.stringify(testConfig(env)).includes(env.STRIPE_SECRET_KEY));
  assert.doesNotThrow(() => testConfig({ ...env, STRIPE_SECRET_KEY: 'rk_test_fixture' }));
});

test('local function refuses Stripe execution outside local test mode', async () => {
  const functionSource = fs.readFileSync(require.resolve('./local-functions/payment.js'), 'utf8');
  for (const env of [{}, { NETLIFY_DEV: 'true', PAYMENT_TEST_MOCKS: '1' },
    { NETLIFY_DEV: 'true', STRIPE_PUBLISHABLE_KEY: 'pk_test_fixture', STRIPE_SECRET_KEY: 'sk_live_fixture' }]) {
    let handlerCalls = 0;
    const exports = {};
    vm.runInNewContext(functionSource, { exports, process: { env }, require: name => {
      if (name.endsWith('test-config.cjs')) return { testConfig };
      handlerCalls++; throw new Error('Production handler must not load');
    } });
    const response = await exports.handler({ httpMethod: 'POST', body: '{}' });
    assert.equal(response.statusCode, 503); assert.equal(handlerCalls, 0);
  }
});

test('local configuration function returns public mock settings without consulting real keys', async () => {
  const functionSource = fs.readFileSync(require.resolve('./local-functions/payment-config.js'), 'utf8');
  const exports = {};
  vm.runInNewContext(functionSource, {
    exports, process: { env: { NETLIFY_DEV: 'true', PAYMENT_TEST_MOCKS: '1', STRIPE_SECRET_KEY: 'sk_live_fixture' } },
    require: () => ({ testConfig, mockConfig })
  });
  const response = await exports.handler();
  assert.deepEqual(JSON.parse(response.body), mockConfig);
  assert.equal(response.headers['Cache-Control'], 'no-store');
});

test('routine browser configuration cannot select real Stripe tests or read dotenv', () => {
  const configSource = fs.readFileSync(require.resolve('../playwright.config.cjs'), 'utf8');
  function configure(env) {
    const module = { exports: {} }; let reads = 0;
    vm.runInNewContext(configSource, { module, process: { env }, require: name => {
      if (name === '@playwright/test') return { defineConfig: value => value };
      if (name === 'dotenv') return { config() { reads++; } };
      return { testConfig };
    } });
    return { config: module.exports, reads };
  }
  const normal = configure({ STRIPE_SECRET_KEY: 'sk_live_fixture' });
  assert.equal(normal.reads, 0);
  assert.equal(normal.config.testMatch, 'payments.spec.cjs');
  assert.equal(normal.config.webServer.env.PAYMENT_TEST_MOCKS, '1');
  const optIn = { RUN_STRIPE_TESTS: '1', STRIPE_SECRET_KEY: 'sk_test_fixture', STRIPE_PUBLISHABLE_KEY: 'pk_test_fixture' };
  assert.equal(configure(optIn).config.testMatch, 'stripe.spec.cjs');
  assert.equal(configure(optIn).config.webServer.env.PAYMENT_TEST_MOCKS, '0');
  assert.throws(() => configure({ ...optIn, STRIPE_SECRET_KEY: 'sk_live_fixture' }), /test publishable key and test secret key/);
});

test('explicit local test mode delegates to the production handler', async () => {
  const functionSource = fs.readFileSync(require.resolve('./local-functions/payment.js'), 'utf8');
  const env = { NETLIFY_DEV: 'true', STRIPE_SECRET_KEY: 'sk_test_fixture', STRIPE_PUBLISHABLE_KEY: 'pk_test_fixture' };
  const exports = {}; let forwarded;
  vm.runInNewContext(functionSource, { exports, process: { env }, require: name => {
    if (name.endsWith('test-config.cjs')) return { testConfig };
    assert.equal(name, '../../lambda-src/payment.js');
    return { handler: async event => { forwarded = event; return { statusCode: 200 }; } };
  } });
  const event = { httpMethod: 'POST', body: '{}' };
  assert.equal((await exports.handler(event)).statusCode, 200);
  assert.equal(forwarded, event);
});
