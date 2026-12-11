const fs = require('node:fs');
const path = require('node:path');

function copyPublicSite(target) {
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  for (const entry of ['index.html', 'payment-plans', 'assets']) {
    fs.cpSync(path.resolve(__dirname, '..', entry), path.join(target, entry), { recursive: true });
  }
}

module.exports = { copyPublicSite };
