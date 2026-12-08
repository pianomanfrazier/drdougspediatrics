// Shared only by local tooling/tests; never part of the production function.
function testConfig(env) {
  if (!/^(sk|rk)_test_\S+$/.test(env.STRIPE_SECRET_KEY || '')) {
    throw new Error('Local checkout requires a test secret key.');
  }
  return { mode: 'test', endpoint: '/.netlify/functions/checkout' };
}

const mockConfig = { mode: 'test', endpoint: '/.netlify/functions/checkout' };
module.exports = { testConfig, mockConfig };
