const { testConfig } = require('../support/test-config.cjs');

exports.handler = async event => {
  // The automated browser suite may never reach Stripe, even if routing breaks.
  try {
    if (process.env.NETLIFY_DEV !== 'true' || process.env.PAYMENT_TEST_MOCKS === '1') {
      throw new Error('Real Stripe calls disabled');
    }
    testConfig(process.env);
  } catch {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ result_version: 1, status: 'not_processed' })
    };
  }
  // Exercise the current production handler, with test credentials only.
  return require('../../lambda-src/payment.js').handler(event);
};
