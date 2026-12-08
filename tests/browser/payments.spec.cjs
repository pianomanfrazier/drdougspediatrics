const { test, expect } = require('@playwright/test');

const endpoint = '/.netlify/functions/payment';
let outcome;
let posts;
let escaped;

test.beforeEach(async ({ page, context }) => {
  outcome = 'succeeded'; posts = []; escaped = [];
  await context.addInitScript(() => {
    window.StripeCheckout = { configure: callbacks => ({ open: options => {
      window.checkoutMock = { callbacks, options };
    } }) };
  });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== 'http://localhost:8888') {
      if (request.method() === 'POST') escaped.push(url.origin + url.pathname);
      return route.abort();
    }
    // External map/player libraries are intentionally excluded from payment tests.
    if (url.pathname === '/assets/map.js') return route.fulfill({ contentType: 'application/javascript', body: '' });
    if (url.pathname === endpoint && request.method() === 'POST') {
      const body = request.postDataJSON(); posts.push(body);
      if (outcome === 'lost') return route.abort();
      if (outcome === 'bad-json') return route.fulfill({ contentType: 'application/json', body: '{' });
      if (outcome === 'old') return route.fulfill({ json: { status: 'succeeded' } });
      const status = { succeeded: 200, declined: 402, pending: 202, not_processed: 503 }[outcome];
      return route.fulfill({ status, json: { result_version: 1, status: outcome, amount: body.amount, currency: 'usd' } });
    }
    return route.continue();
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Make a Payment', exact: true })).toBeEnabled();
  await expect(page.locator('#payment-environment')).toHaveText(/Test mode/);
});

test.afterEach(() => { expect(escaped).toEqual([]); });

const trigger = page => page.getByRole('button', { name: 'Make a Payment', exact: true });
async function begin(page) {
  await trigger(page).click();
  await page.getByLabel('Account number', { exact: true }).fill('00123');
  await page.getByLabel('Amount (USD)', { exact: true }).fill('12.34');
  await page.getByRole('button', { name: /Go to Payment/i }).click();
  await expect(trigger(page)).toBeDisabled();
}
const send = page => page.evaluate(() => window.checkoutMock.callbacks.token({ id: 'tok_fixture', livemode: false }));

test('dialog keyboard containment, validation, and cancellation', async ({ page }) => {
  await trigger(page).focus(); await page.keyboard.press('Enter');
  const account = page.getByLabel('Account number', { exact: true });
  const close = page.getByRole('button', { name: 'Close payment dialog' });
  const submit = page.getByRole('button', { name: /Go to Payment/i });
  await expect(account).toBeFocused();
  await submit.focus(); await page.keyboard.press('Tab'); await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(submit).toBeFocused();
  await submit.click(); await expect(account).toBeFocused();
  await expect(account).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#invoice-number-error')).toHaveText(/Enter your account number/);
  await page.keyboard.press('Escape'); await expect(trigger(page)).toBeFocused();
  await begin(page);
  await page.evaluate(() => window.checkoutMock.callbacks.closed());
  await expect(trigger(page)).toBeEnabled(); await expect(trigger(page)).toBeFocused();
  expect(posts).toHaveLength(0);
});

test('confirmed success preserves cents/reference and suppresses duplicate callbacks', async ({ page }) => {
  await begin(page); await send(page); await send(page);
  await expect(page.getByRole('status')).toHaveText(/\$12.34.*confirmed/);
  await expect(trigger(page)).toBeEnabled();
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({ amount: 1234, description: 'Payment for acct# 00123' });
  expect(posts[0].idempotency_key).toMatch(/^[0-9a-f-]{36}$/);
  await expect(page.getByLabel('Account number', { exact: true })).toHaveValue('');
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test('decline permits a new attempt with a fresh idempotency key', async ({ page }) => {
  outcome = 'declined'; await begin(page); await send(page);
  await expect(page.getByRole('status')).toHaveText(/declined/); await expect(trigger(page)).toBeEnabled();
  outcome = 'succeeded'; await begin(page); await send(page);
  expect(posts).toHaveLength(2);
  expect(posts[0].idempotency_key).not.toBe(posts[1].idempotency_key);
});

for (const result of ['lost', 'pending', 'bad-json', 'old']) {
  test(`${result} remains unconfirmed and blocked after reload`, async ({ page }) => {
    outcome = result; await begin(page); await send(page);
    await expect(page.getByRole('status')).toHaveText(result === 'pending' ? /still processing/ : /could not confirm/);
    await expect(page.locator('#payment-followup a')).toHaveAttribute('href', 'tel:435-792-3033');
    await expect(trigger(page)).toBeDisabled();
    const stored = await page.evaluate(() => sessionStorage.getItem('drdoug.paymentAttempt.v1'));
    expect(JSON.parse(stored)).toEqual({ key: posts[0].idempotency_key, startedAt: expect.any(Number) });
    await page.reload(); await expect(trigger(page)).toBeDisabled();
    await expect(page.getByRole('status')).toHaveText(/could not confirm/);
    await page.locator('#payment-form').evaluate(form => form.requestSubmit());
    expect(posts).toHaveLength(1);
    await page.setViewportSize({ width: 320, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('local server refuses unmapped payment calls and does not serve private files', async ({ request }) => {
  // Unintercepted request proves that a missing browser mock cannot charge Stripe.
  const payment = await request.post(endpoint, { data: { token: { id: 'tok_fixture' } } });
  expect(payment.status()).toBe(503);
  expect(await payment.json()).toMatchObject({ status: 'not_processed' });
  for (const file of ['/.env', '/lambda-src/payment.js', '/package.json', '/tests/payment-results.test.cjs']) {
    expect((await request.get(file)).status()).toBe(404);
  }
});
