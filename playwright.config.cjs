const { defineConfig } = require('@playwright/test');
const { testConfig } = require('./tests/support/test-config.cjs');
const realStripe = process.env.RUN_STRIPE_TESTS === '1';

let serverEnv = { PAYMENT_TEST_MOCKS: '1', STRIPE_PUBLISHABLE_KEY: 'pk_test_fixture', STRIPE_SECRET_KEY: 'sk_test_fixture' };
if (realStripe) {
  require('dotenv').config();
  testConfig(process.env);
  serverEnv = { PAYMENT_TEST_MOCKS: '0', STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY, STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY };
}

module.exports = defineConfig({
  testDir: './tests/browser',
  testMatch: realStripe ? 'stripe.spec.cjs' : 'payments.spec.cjs',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8888',
    browserName: 'chromium',
    serviceWorkers: 'block',
    trace: realStripe ? 'off' : 'retain-on-failure',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}
  },
  webServer: {
    command: 'npm run dev:payments',
    url: 'http://localhost:8888',
    reuseExistingServer: false,
    timeout: 120000,
    env: serverEnv
  }
});
