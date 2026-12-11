const fs = require('node:fs');
const path = require('node:path');
const { copyPublicSite } = require('./copy-public-site.cjs');
const { mockConfig } = require('../tests/support/test-config.cjs');

const target = path.resolve(__dirname, '../.netlify/lighthouse-public');
copyPublicSite(target);
// Serve only the public configuration needed to render the payment trigger.
const functions = path.join(target, '.netlify/functions');
fs.mkdirSync(functions, { recursive: true });
fs.writeFileSync(path.join(functions, 'payment-config'), JSON.stringify(mockConfig));
