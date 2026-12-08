const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const backendSource = fs.readFileSync(require.resolve('../lambda-src/payment.js'), 'utf8');
const frontendSource = fs.readFileSync(require.resolve('../assets/payment.js'), 'utf8');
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

async function frontend({ fetch, storage = new Map(), storageFails = false, fastTimeout = false } = {}) {
  const elements = new Map();
  const document = { activeElement: null, getElementById(id) {
    if (!elements.has(id)) elements.set(id, {
      id, value: '', textContent: '', hidden: false, disabled: false, dataset: {}, attributes: {}, listeners: {},
      classList: { toggle() {} }, scrollIntoView() {}, getClientRects: () => [{}],
      setAttribute(name, value) { this.attributes[name] = value; }, getAttribute(name) { return this.attributes[name]; },
      addEventListener(name, listener) { this.listeners[name] = listener; }, focus() { document.activeElement = this; },
      showModal() { this.open = true; }, close() { this.open = false; },
      reset() { document.getElementById('invoice-number').value = ''; document.getElementById('invoice-amount').value = ''; }
    });
    return elements.get(id);
  } };
  const calls = []; let checkout;
  const sessionStorage = {
    getItem: key => storage.get(key) || null,
    setItem(key, value) { if (storageFails) throw new Error('Storage blocked'); storage.set(key, value); },
    removeItem: key => storage.delete(key)
  };
  vm.runInNewContext(frontendSource, {
    document, window: { sessionStorage, paymentConfigReady: Promise.resolve({ mode: 'test', publishableKey: 'pk_test_fixture', endpoint: '/.netlify/functions/payment' }) }, crypto: webcrypto, AbortController, Headers, Intl,
    setTimeout: fastTimeout ? fn => setTimeout(fn, 1) : setTimeout, clearTimeout,
    fetch: async (...args) => { calls.push(args); return fetch(...args); },
    StripeCheckout: { configure: options => { checkout = options; return { open() {} }; } }
  });
  await new Promise(setImmediate);
  const el = id => document.getElementById(id);
  return { el, calls, storage, checkout: () => checkout,
    begin() {
      el('invoice-number').value = '00123'; el('invoice-amount').value = '12.34';
      el('payment-form').listeners.submit({ preventDefault() {} });
    }, token: () => checkout.token({ id: 'tok_fixture' }) };
}
const reply = (status, data) => ({ status, json: async () => data });
const success = () => reply(200, { result_version: 1, status: 'succeeded', amount: 1234, currency: 'usd' });

test('frontend reports confirmed success, resets entries, and sends at most once per attempt', async () => {
  const ui = await frontend({ fetch: async () => success() });
  ui.begin(); assert.equal(ui.el('modal-button').disabled, true);
  await ui.token(); await ui.token();
  assert.match(ui.el('payment-status').textContent, /\$12.34.*confirmed/);
  assert.equal(ui.el('modal-button').disabled, false); assert.equal(ui.storage.size, 0);
  assert.equal(ui.calls.length, 1); assert.equal(ui.el('invoice-number').value, '');
  const body = JSON.parse(ui.calls[0][1].body);
  assert.equal(body.description, 'Payment for acct# 00123'); assert.equal(body.amount, 1234);
  assert.match(body.idempotency_key, /^[0-9a-f-]{36}$/);
});

test('only explicit versioned declines/not-processed results permit correction', async () => {
  for (const [code, status] of [[402, 'declined'], [400, 'not_processed'], [503, 'not_processed']]) {
    const ui = await frontend({ fetch: async () => reply(code, { result_version: 1, status }) });
    ui.begin(); await ui.token();
    assert.equal(ui.el('modal-button').disabled, false); assert.equal(ui.storage.size, 0);
    assert.equal(ui.el('payment-feedback').dataset.state, status);
  }
});

test('network loss, malformed/old replies, and mismatched success stay locked across reload', async () => {
  for (const fetch of [async () => { throw new Error('Lost response'); },
    async () => ({ status: 200, json: async () => { throw new Error('Bad JSON'); } }),
    async () => reply(424, { status: 'failed' }), async () => reply(200, { status: 'succeeded' }),
    async () => reply(200, { result_version: 1, status: 'succeeded', amount: 999, currency: 'usd' }),
    async () => reply(202, { result_version: 1, status: 'pending' })]) {
    const ui = await frontend({ fetch }); ui.begin(); await ui.token();
    assert.equal(ui.el('modal-button').disabled, true); assert.equal(ui.el('payment-followup').hidden, false);
    assert.equal(ui.storage.size, 1);
    const saved = [...ui.storage.values()][0];
    for (const sensitive of ['00123', 'tok_fixture', '12.34']) assert.ok(!saved.includes(sensitive));
    const reload = await frontend({ fetch, storage: ui.storage });
    assert.equal(reload.el('modal-button').disabled, true);
    reload.begin(); assert.equal(reload.calls.length, 0);
  }
});

test('pending requests, timeout, cancellation, and unavailable storage are handled safely', async () => {
  let resolve;
  const ui = await frontend({ fetch: () => new Promise(done => { resolve = done; }) });
  ui.begin(); const pending = ui.token();
  ui.begin(); assert.equal(ui.calls.length, 1); assert.match(ui.el('payment-status').textContent, /Processing/);
  resolve(success()); await pending;
  const canceled = await frontend(); canceled.begin(); canceled.checkout().closed();
  assert.equal(canceled.el('modal-button').disabled, false); assert.equal(canceled.calls.length, 0);
  const blocked = await frontend({ storageFails: true }); blocked.begin(); await blocked.token();
  assert.equal(blocked.calls.length, 0); assert.match(blocked.el('payment-status').textContent, /not sent/);
  const timed = await frontend({ fastTimeout: true, fetch: (_, options) => new Promise((_, reject) => {
    options.signal.addEventListener('abort', () => reject(new Error('Timeout')));
  }) });
  timed.begin(); await timed.token(); assert.equal(timed.el('modal-button').disabled, true);
  assert.equal(timed.el('payment-feedback').dataset.state, 'unknown');
});
