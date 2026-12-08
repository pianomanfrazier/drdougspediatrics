const { testConfig, mockConfig } = require('../support/test-config.cjs');

exports.handler = async () => {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  try {
    if (process.env.NETLIFY_DEV !== 'true') throw new Error('Local development only');
    const config = process.env.PAYMENT_TEST_MOCKS === '1' ? mockConfig : testConfig(process.env);
    return { statusCode: 200, headers, body: JSON.stringify(config) };
  } catch {
    return { statusCode: 503, headers, body: JSON.stringify({ mode: 'disabled' }) };
  }
};
