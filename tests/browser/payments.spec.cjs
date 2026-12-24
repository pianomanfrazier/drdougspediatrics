const { test, expect } = require('@playwright/test');
const base = 'http://localhost:8888';
const endpoint = '/.netlify/functions/checkout';
let posts, sessions, escaped, failCreate, failStatus, badJSON, refused;

test.beforeEach(async ({ page, context }) => {
  posts = []; sessions = new Map(); escaped = []; failCreate = false; failStatus = false; badJSON = false; refused = false;
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === 'https://checkout.stripe.com' && request.isNavigationRequest()) {
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Mock secure checkout</title><p>Stripe UI excluded from automated tests.</p>' });
    }
    if (url.origin !== base) {
      if (request.method() === 'POST') escaped.push(url.origin + url.pathname);
      return route.abort();
    }
    if (url.pathname === '/assets/map-loader.js') return route.fulfill({ contentType: 'application/javascript', body: '' });
    if (url.pathname !== endpoint || request.method() !== 'POST') return route.continue();
    const body = request.postDataJSON(); posts.push(body);
    if (body.action === 'create') {
      if (refused) return route.fulfill({ status: 400, json: { result_version: 2, status: 'not_processed' } });
      if (!sessions.has(body.attempt_id)) sessions.set(body.attempt_id, {
        result_version: 2, status: 'open', session_id: 'cs_test_fixture' + (sessions.size + 1), attempt_id: body.attempt_id,
        amount: body.amount, currency: 'usd', url: 'https://checkout.stripe.com/c/pay/cs_test_fixture' + (sessions.size + 1)
      });
      if (failCreate) return route.abort();
    } else if (failStatus) return route.abort();
    const session = sessions.get(body.attempt_id);
    if (!session || (body.session_id && body.session_id !== session.session_id)) return route.fulfill({ status: 404, json: { result_version: 2, status: 'unknown' } });
    if (body.action === 'cancel' && session.status === 'open') session.status = 'expired';
    if (badJSON) return route.fulfill({ contentType: 'application/json', body: '{' });
    return route.fulfill({ json: session });
  });
  await page.goto('/'); await expect(trigger(page)).toBeEnabled();
  await expect(page.locator('#payment-environment')).toHaveText(/Test mode/);
});
test.afterEach(() => expect(escaped).toEqual([]));
const trigger = page => page.getByRole('button', { name: 'Make a Payment', exact: true });
async function review(page, value = '12.34') {
  await trigger(page).click();
  await page.getByLabel('Account number', { exact: true }).fill('00123');
  await page.getByLabel('Amount (USD)', { exact: true }).fill(value);
  await page.getByRole('button', { name: 'Review payment' }).click();
  await expect(page.locator('#payment-review-details')).toHaveText('Account 00123 — $12.34');
}
async function begin(page, value) {
  await review(page, value);
  await page.getByRole('button', { name: 'Continue to secure payment' }).click();
  await page.waitForURL('https://checkout.stripe.com/**');
  return [...sessions.values()].at(-1);
}
async function returning(page, session, kind = 'success') {
  await page.goto(`${base}/?checkout_return=${kind}&checkout_attempt=${session.attempt_id}&checkout_session=${session.session_id}`);
}

test('dialog keyboard, validation, review, editing, and closing', async ({ page }) => {
  await trigger(page).focus(); await page.keyboard.press('Enter');
  const account = page.getByLabel('Account number', { exact: true });
  const close = page.getByRole('button', { name: 'Close payment dialog' });
  const submit = page.getByRole('button', { name: 'Review payment' });
  await expect(account).toBeFocused();
  await submit.focus(); await page.keyboard.press('Tab'); await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(submit).toBeFocused();
  await submit.click(); await expect(account).toBeFocused();
  await expect(page.locator('#invoice-number-error')).toHaveText(/Enter your account number/);
  await page.keyboard.press('Escape'); await expect(trigger(page)).toBeFocused();
  await review(page);
  await expect(page.getByRole('button', { name: 'Continue to secure payment' })).toBeFocused();
  await page.getByRole('button', { name: 'Edit details' }).click(); await expect(account).toBeFocused();
  expect(posts).toHaveLength(0);
});

test('hosted redirect and server-verified success preserve cents/reference', async ({ page }) => {
  const session = await begin(page);
  expect(posts[0]).toMatchObject({ action: 'create', account_number: '00123', amount: 1234 });
  session.status = 'succeeded'; await returning(page, session);
  await expect(page.getByRole('status')).toHaveText(/\$12.34.*confirmed/);
  await expect(trigger(page)).toBeEnabled();
  expect(await page.evaluate(() => sessionStorage.getItem('drdoug.checkoutAttempt.v1'))).toBeNull();
  expect(page.url()).not.toContain('checkout_session');
  await expect(page.locator('script[src*="checkout.stripe.com"]')).toHaveCount(0);
});

for (const value of ['12.34', '12.340', '12.3', '12', '-1', '0', '1000000']) {
  test(`amount normalization and validation: ${value}`, async ({ page }) => {
    await trigger(page).click(); await page.getByLabel('Account number', { exact: true }).fill('00123');
    await page.getByLabel('Amount (USD)', { exact: true }).fill(value);
    await page.getByRole('button', { name: 'Review payment' }).click();
    if (['12.34', '12.3', '12'].includes(value)) {
      await expect(page.locator('#payment-review')).toBeVisible();
    } else await expect(page.locator('#invoice-amount-error')).toBeVisible();
    expect(posts).toHaveLength(0);
  });
}

test('lost creation is retried with the same key; storage contains no entry data', async ({ page }) => {
  failCreate = true; await review(page); await page.getByRole('button', { name: 'Continue to secure payment' }).click();
  await expect(page.getByRole('status')).toHaveText(/could not be confirmed/); await expect(trigger(page)).toBeDisabled();
  failCreate = false; await page.getByRole('button', { name: 'Try opening checkout again' }).click();
  await page.waitForURL('https://checkout.stripe.com/**');
  expect(posts[0]).toEqual(posts[1]); expect(sessions.size).toBe(1);
  const session = [...sessions.values()][0]; await returning(page, session);
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('drdoug.checkoutAttempt.v1')));
  expect(saved).toEqual({ id: session.attempt_id, startedAt: expect.any(Number), sessionId: session.session_id });
  await expect(trigger(page)).toBeDisabled();
});

test('cancel expires the old Session before permitting a new attempt', async ({ page }) => {
  const session = await begin(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await returning(page, session, 'cancel');
  const dialog = page.getByRole('dialog');
  const account = dialog.getByRole('textbox', { name: 'Account number' });
  await expect(dialog.getByRole('status')).toHaveText(
    'Checkout cancelled. No payment was completed. You can edit your details and start again.'
  );
  await expect(page.locator('#payment-feedback')).not.toHaveAttribute('data-state');
  await expect(page.locator('#payment-status')).toBeEmpty();
  await expect(account).toBeFocused();
  await expect(account).toHaveAccessibleDescription(/Checkout cancelled.*2–5 digit account number/);
  await expect(page.getByLabel('Amount (USD)', { exact: true })).toHaveValue('12.34');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('#payment-status')).toBeEmpty();
  await expect(trigger(page)).toBeFocused();
  await trigger(page).click();
  await expect(dialog.getByRole('status')).toHaveCount(0);
  await expect(account).toBeFocused();
  await expect(account).toHaveAccessibleDescription(/^Enter the 2–5 digit account number/);
  await page.keyboard.press('Escape');
  await expect(trigger(page)).toBeFocused();
  const next = await begin(page);
  expect(session.status).toBe('expired'); expect(next.attempt_id).not.toBe(session.attempt_id);
  expect(posts.some(post => post.action === 'cancel')).toBe(true);
});

test('a completed payment wins over a simultaneous cancellation', async ({ page }) => {
  const session = await begin(page); session.status = 'succeeded'; await returning(page, session, 'cancel');
  await expect(page.getByRole('status')).toHaveText(/confirmed/);
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

for (const outcome of ['pending', 'unknown', 'lost', 'malformed']) {
  test(`${outcome} stays blocked on reload and can be rechecked`, async ({ page }) => {
    const session = await begin(page);
    session.status = outcome === 'pending' ? 'pending' : 'unknown';
    failStatus = outcome === 'lost'; badJSON = outcome === 'malformed';
    await returning(page, session);
    await expect(page.getByRole('status')).toHaveText(outcome === 'pending' ? /still processing/ : /could not confirm/);
    await page.reload(); await expect(trigger(page)).toBeDisabled();
    await expect(page.locator('#payment-followup a')).toHaveAttribute('href', 'tel:435-792-3033');
    await page.setViewportSize({ width: 320, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    failStatus = false; badJSON = false; session.status = 'succeeded';
    await page.getByRole('button', { name: 'Check payment status' }).click();
    await expect(page.getByRole('status')).toHaveText(/confirmed/);
    expect(posts.filter(post => post.action === 'create')).toHaveLength(1);
  });
}

test('back navigation resumes the existing Session; a success URL alone proves nothing', async ({ page }) => {
  const session = await begin(page); await returning(page, session);
  await expect(page.getByRole('status')).toHaveText(/has not been completed/);
  await expect(trigger(page)).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Continue secure checkout' })).toHaveAttribute('href', session.url);
  await page.getByRole('button', { name: 'Cancel this payment' }).click();
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText(/Checkout cancelled/);
});

test('legacy unconfirmed payments remain blocked after migration', async ({ page }) => {
  await page.evaluate(() => sessionStorage.setItem('drdoug.paymentAttempt.v1', '{"key":"legacy"}'));
  await page.reload(); await expect(trigger(page)).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText(/earlier payment/);
  expect(posts).toHaveLength(0);
});

test('storage failure prevents Session creation', async ({ page }) => {
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('Storage unavailable'); }; });
  await review(page); await page.getByRole('button', { name: 'Continue to secure payment' }).click();
  await expect(page.getByRole('status')).toHaveText(/Checkout was not opened/); expect(posts).toHaveLength(0);
});

test('review and confirmation fit a narrow viewport and keep keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await review(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const confirm = page.getByRole('button', { name: 'Continue to secure payment' });
  await expect(confirm).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.getByRole('button', { name: 'Edit details' })).toBeFocused();
  await page.keyboard.press('Tab'); await expect(page.getByRole('button', { name: 'Close payment dialog' })).toBeFocused();
});

test('a different return token cannot replace an existing pending attempt', async ({ page }) => {
  const session = await begin(page);
  await page.goto(`${base}/?checkout_return=success&checkout_attempt=00000000-0000-4000-8000-000000000000&checkout_session=cs_test_other`);
  await expect(page.getByRole('status')).toHaveText(/has not been completed/);
  expect(posts.at(-1).attempt_id).toBe(session.attempt_id);
  await expect(trigger(page)).toBeDisabled();
});

test('a returned Session can be checked in a fresh tab without exposing entry data', async ({ page, context }) => {
  const session = await begin(page); session.status = 'succeeded';
  const receipt = await context.newPage(); await returning(receipt, session);
  await expect(receipt.getByRole('status')).toHaveText(/confirmed/);
  await receipt.close();
});

test('browser Back and cached-page restoration recheck the current saved attempt', async ({ page }) => {
  const session = await begin(page);
  await page.goBack();
  await expect(page.getByRole('status')).toHaveText(/has not been completed/);
  await expect(trigger(page)).toBeDisabled();
  const current = { ...session, attempt_id: '00000000-0000-4000-8000-000000000001', session_id: 'cs_test_current', status: 'pending' };
  sessions.set(current.attempt_id, current);
  await page.evaluate(current => {
    sessionStorage.setItem('drdoug.checkoutAttempt.v1', JSON.stringify({ id: current.attempt_id, sessionId: current.session_id, startedAt: Math.floor(Date.now() / 1000) }));
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  }, current);
  await expect(page.getByRole('status')).toHaveText(/still processing/);
  expect(posts.at(-1).attempt_id).toBe(current.attempt_id);
  await expect(trigger(page)).toBeDisabled();
});

test('a cached page cannot use an older hosted result to unlock a legacy unresolved payment', async ({ page }) => {
  await begin(page); await page.goBack();
  await expect(page.getByRole('status')).toHaveText(/has not been completed/);
  await page.evaluate(() => {
    sessionStorage.setItem('drdoug.paymentAttempt.v1', '{"key":"legacy"}');
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await expect(page.getByRole('status')).toHaveText(/earlier payment/);
  await expect(trigger(page)).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Check payment status' })).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Try opening checkout again' })).not.toBeVisible();
});

test('mock-mode functions cannot reach Stripe; private files are not served', async ({ request }) => {
  const result = await request.post(endpoint, { data: { action: 'create' } }); expect(result.status()).toBe(503);
  for (const path of ['/.env', '/package.json', '/lambda-src/checkout.js', '/tests/checkout.test.cjs']) expect((await request.get(path)).status()).toBe(404);
});
