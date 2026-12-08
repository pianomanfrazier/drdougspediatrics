const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { testConfig } = require('../tests/support/test-config.cjs');

if (process.env.PAYMENT_TEST_MOCKS !== '1') {
  require('dotenv').config();
  testConfig(process.env);
}

// Netlify serves only a public snapshot, never .env, source, or repository files.
const root = path.resolve(__dirname, '..');
const target = path.join(root, '.netlify/payment-public');
fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });
for (const entry of ['index.html', 'payment-plans', 'assets']) {
  fs.cpSync(path.join(root, entry), path.join(target, entry), { recursive: true });
}
console.log('Prepared public files for local Netlify Dev. Restart after source edits.');

const workspace = path.join(root, '.netlify/payment-dev');
fs.mkdirSync(workspace, { recursive: true });
const localConfig = fs.readFileSync(path.join(root, 'netlify.local.toml'), 'utf8')
  .replaceAll('".netlify/payment-public"', JSON.stringify(target))
  .replace('"tests/local-functions"', JSON.stringify(path.join(root, 'tests/local-functions')));
fs.writeFileSync(path.join(workspace, 'netlify.toml'), localConfig);

// A launcher for the established CLI, not a replacement HTTP/payment server.
const cli = path.join(path.dirname(require.resolve('netlify-cli/package.json')), 'bin/run.js');
// This pinned CLI otherwise downloads Deno even though this site has no Edge
// Functions. Its internal switch is local-only; revisit when upgrading the CLI.
const child = spawn(process.execPath, [cli, 'dev', '--offline', '--cwd', workspace,
  '--functions', path.join(root, 'tests/local-functions'), '--internal-disable-edge-functions'], {
  cwd: root, stdio: 'inherit', env: { ...process.env, NETLIFY_TELEMETRY_DISABLED: '1' }
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('error', () => { console.error('Netlify Dev could not start.'); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
