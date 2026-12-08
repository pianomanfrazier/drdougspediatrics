const { testConfig } = require('../support/test-config.cjs');
exports.handler = async event => {
  try {
    if (process.env.NETLIFY_DEV !== 'true' || process.env.PAYMENT_TEST_MOCKS === '1') throw new Error('Local test mode required');
    testConfig(process.env);
  } catch {
    return { statusCode: 503, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ result_version: 2, status: 'not_processed' }) };
  }
  return require('../../lambda-src/checkout.js').handler(event);
};
