// Shared only by local tooling/tests; never part of the production function.
function testConfig(env) {
  if (!/^pk_test_\S+$/.test(env.STRIPE_PUBLISHABLE_KEY || '') ||
      !/^(sk|rk)_test_\S+$/.test(env.STRIPE_SECRET_KEY || '')) {
    throw new Error('Local payments require a test publishable key and test secret key.');
  }
  return { mode: 'test', publishableKey: env.STRIPE_PUBLISHABLE_KEY, endpoint: '/.netlify/functions/payment' };
}

const mockConfig = { mode: 'test', publishableKey: 'pk_test_fixture', endpoint: '/.netlify/functions/payment' };
module.exports = { testConfig, mockConfig };
