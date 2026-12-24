const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const fs = require('node:fs/promises');

// Match the external assessment's WCAG 2.1 A/AA scope. Rules outside these tags
// are not evaluated; incomplete/manual-review results are retained in reports.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const attempt = '11111111-2222-4333-8444-555555555555';
const session = 'cs_test_accessibility';
let checkoutRequests;

test.beforeEach(async ({ context, baseURL }) => {
  const base = new URL(baseURL).origin;
  checkoutRequests = [];
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === base) {
      // The CDN-dependent map is outside this offline suite; the first-party
      // map section/address/link remain scanned. Do not fake a Leaflet pass.
      if (url.pathname === '/assets/map-loader.js') {
        return route.fulfill({ contentType: 'application/javascript', body: '' });
      }
      if (request.method() !== 'GET' && request.method() !== 'HEAD') {
        checkoutRequests.push(url.pathname);
        return route.abort();
      }
      return route.continue();
    }
    // Preserve real parent iframe markup/names but replace vendor documents.
    // No Stripe, Cherry, OperaDDS, Vimeo, tiles or CDN scripts are loaded.
    if (request.isNavigationRequest()) {
      return route.fulfill({ contentType: 'text/html', body:
        '<!doctype html><html lang="en"><title>External content excluded</title><main>Vendor content is tested separately.</main></html>' });
    }
    return route.abort();
  });
});

test.afterEach(() => expect(checkoutRequests, 'No payment requests should be sent by accessibility scans').toEqual([]));

async function scan(page, testInfo, state, scope) {
  await page.evaluate(() => document.fonts.ready);
  const builder = new AxeBuilder({ page }).withTags(tags);
  if (scope) builder.include(scope);
  const results = await builder.analyze();
  const report = testInfo.outputPath(`axe-${state}.json`);
  await fs.writeFile(report, JSON.stringify(results, null, 2));
  await testInfo.attach(`axe-${state}`, {
    path: report, contentType: 'application/json'
  });
  const failures = results.violations.map(({ id, impact, help, helpUrl, nodes }) => ({
    id, impact, help, helpUrl,
    nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary }))
  }));
  expect(failures, `WCAG 2.1 A/AA violations in ${state}; see the axe JSON attachment`).toEqual([]);
}

async function home(page) {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Make a Payment', exact: true })).toBeEnabled();
  await expect(page.locator('#video-toggle')).toBeVisible();
}

test('Back to top has a two-color keyboard focus ring', async ({ page }) => {
  await home(page);
  const backToTop = page.getByRole('link', { name: 'Back to top' });
  await expect(backToTop).toHaveCount(0);

  await page.locator('.gallery').scrollIntoViewIfNeeded();
  await expect(backToTop).toBeVisible();
  await page.getByRole('link', { name: 'FAQ', exact: true }).evaluate(el => el.focus({ preventScroll: true }));
  await page.keyboard.press('Tab');
  await expect(backToTop).toBeFocused();
  await expect(backToTop).toHaveCSS('outline', 'rgb(255, 255, 255) solid 3px');
  await expect(backToTop).toHaveCSS('box-shadow', 'rgb(26, 26, 26) 0px 0px 0px 6px');
  await page.keyboard.press('Enter');
  await expect(backToTop).toHaveCount(0);
});

for (const width of [320, 1280]) {
  test.describe(`${width}px first-party accessibility`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });

    test('Home with closed dialog and accordions', async ({ page }, testInfo) => {
      await home(page);
      await expect(page.locator('#payment-modal')).not.toBeVisible();
      await expect(page.locator('.accordion-btn[aria-expanded="true"]')).toHaveCount(0);
      await scan(page, testInfo, 'home');
    });

    test('Payment Plans shell (Cherry excluded)', async ({ page }, testInfo) => {
      await page.goto('/payment-plans/');
      await expect(page.getByRole('heading', { name: 'Payment Plans', exact: true })).toBeVisible();
      await scan(page, testInfo, 'payment-plans');
    });

    test('payment dialog entry, validation errors, and review', async ({ page }, testInfo) => {
      await home(page);
      await page.getByRole('button', { name: 'Make a Payment', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'Make a Payment' })).toBeVisible();
      await scan(page, testInfo, 'dialog-entry', '#payment-modal');
      await page.getByRole('button', { name: 'Review payment' }).click();
      await expect(page.getByLabel('Account number', { exact: true })).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('#payment-errors')).toBeVisible();
      await scan(page, testInfo, 'dialog-errors', '#payment-modal');
      await page.getByLabel('Account number', { exact: true }).fill('00123');
      await page.getByLabel('Amount (USD)', { exact: true }).fill('12.34');
      await page.getByRole('button', { name: 'Review payment' }).click();
      await expect(page.locator('#payment-review')).toBeVisible();
      await scan(page, testInfo, 'dialog-review', '#payment-modal');
    });
  });
}

test('all 13 expanded accordion panels', async ({ page }, testInfo) => {
  await home(page);
  const buttons = page.locator('.accordion-btn');
  await expect(buttons).toHaveCount(13);
  for (let i = 0; i < await buttons.count(); i++) {
    const button = buttons.nth(i);
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#' + await button.getAttribute('aria-controls'))).toBeVisible();
    await scan(page, testInfo, `accordion-${i + 1}`);
  }
});

test('overflowing tables support keyboard scrolling and adapt their Tab stops', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await home(page);
  const wrappers = page.locator('.table-wrapper');
  await expect(wrappers).toHaveCount(3);
  for (const name of ['Hours', 'Small Smiles Regular Cleanings', 'Small Smiles Emergency Appointments']) {
    const region = page.getByRole('region', { name, exact: true });
    await expect(region).toHaveAttribute('tabindex', '0');
    await region.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(region).toBeFocused();
    await expect(region).toHaveCSS('outline-color', 'rgb(68, 137, 137)');
    await expect(region).toHaveCSS('outline-width', '4px');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBe(0);
    await page.keyboard.press('Tab');
    await expect(region).not.toBeFocused();
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.locator('.table-wrapper[tabindex="-1"]')).toHaveCount(3);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.evaluate(() => document.documentElement.style.fontSize = '200%');
  await expect(page.locator('.table-wrapper[tabindex="0"]')).toHaveCount(3);
});

test.describe('tables without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 900 } });
  test('the HTML fallback keeps native keyboard scrolling available', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.table-wrapper[tabindex="0"]')).toHaveCount(3);
    const region = page.getByRole('region', { name: 'Hours', exact: true });
    await region.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press('Tab');
    await expect(region).not.toBeFocused();
  });
});

for (const status of ['succeeded', 'expired', 'unknown']) {
  test(`payment feedback: ${status}`, async ({ page }, testInfo) => {
    // Mock the status endpoint only. No Session or payment is created.
    await page.route('**/.netlify/functions/checkout', route => route.fulfill({ json: {
      result_version: 2, status, session_id: session, attempt_id: attempt,
      amount: 1234, currency: 'usd'
    } }));
    await page.addInitScript(({ attempt, session }) => {
      sessionStorage.setItem('drdoug.checkoutAttempt.v1', JSON.stringify({
        id: attempt, sessionId: session, startedAt: Math.floor(Date.now() / 1000)
      }));
    }, { attempt, session });
    await page.goto('/');
    await expect(page.locator('#payment-feedback')).toHaveAttribute('data-state', status === 'expired' ? 'cancelled' : status);
    await expect(page.getByRole('status')).not.toBeEmpty();
    await scan(page, testInfo, `feedback-${status}`);
  });
}
