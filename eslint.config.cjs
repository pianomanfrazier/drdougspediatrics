const js = require('@eslint/js');
const globals = require('globals');
const html = require('eslint-plugin-html');

module.exports = [
  { ignores: ['lambda/**', 'node_modules/**'] },
  {
    files: ['**/*.{js,cjs}', '**/*.html'],
    rules: js.configs.recommended.rules
  },
  {
    files: ['assets/**/*.js', '**/*.html'],
    languageOptions: {
      sourceType: 'script',
      globals: globals.browser
    }
  },
  {
    files: ['assets/map.js'],
    languageOptions: { globals: { L: 'readonly' } }
  },
  {
    files: ['assets/payment.js'],
    languageOptions: { globals: { StripeCheckout: 'readonly' } }
  },
  {
    files: ['**/*.html'],
    plugins: { html }
  },
  {
    files: ['payment-plans/index.html'],
    languageOptions: { globals: { _hw: 'readonly' } }
  },
  {
    files: ['lambda-src/**/*.js', '**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node }
  }
];
