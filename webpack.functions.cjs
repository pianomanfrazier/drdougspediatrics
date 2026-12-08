// Let Node 24 load Stripe's current SDK. Webpack 4 cannot parse its modern
// syntax; Netlify's function packaging includes this runtime dependency.
module.exports = { externals: { stripe: 'commonjs stripe' } };
