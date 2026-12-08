// Loopback-only bridge for testing the existing legacy checkout before migration.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function testConfig(env) {
  if (!/^pk_test_\S+$/.test(env.STRIPE_PUBLISHABLE_KEY || '') ||
      !/^(sk|rk)_test_\S+$/.test(env.STRIPE_SECRET_KEY || '')) {
    throw new Error('Local payments require test publishable and server keys. Live or missing keys are refused.');
  }
  return { publishableKey: env.STRIPE_PUBLISHABLE_KEY, secretKey: env.STRIPE_SECRET_KEY };
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', chunk => {
      size += chunk.length;
      if (size <= 16384) chunks.push(chunk);
    });
    request.on('error', reject);
    request.on('end', () => {
      if (size > 16384) return reject({ status: 413 });
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject({ status: 400 }); }
    });
  });
}

function createServer({ env, stripe: mockStripe } = {}) {
  const config = testConfig(env || process.env);
  const stripe = mockStripe || require('stripe')(config.secretKey, { timeout: 10000 });
  const json = (response, status, data) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify(data));
  };

  return http.createServer(async (request, response) => {
    const port = request.socket.localPort;
    const origins = [`http://127.0.0.1:${port}`, `http://localhost:${port}`];
    const origin = `http://${request.headers.host}`;
    if (!origins.includes(origin)) return json(response, 403, { message: 'Local requests only.' });
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, origin).pathname); }
    catch { return json(response, 400, { message: 'Invalid request.' }); }

    if (pathname === '/__local/payment-config') {
      if (request.method !== 'GET') return json(response, 405, { message: 'Use GET.' });
      return json(response, 200, {
        mode: 'test', publishableKey: config.publishableKey, endpoint: '/__local/payment'
      });
    }

    if (pathname === '/__local/payment') {
      if (request.method !== 'POST') return json(response, 405, { message: 'Use POST.' });
      if (!origins.includes(request.headers.origin)) return json(response, 403, { status: 'failed', message: 'Local origin required.' });
      if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        return json(response, 415, { status: 'failed', message: 'JSON required.' });
      }
      let data;
      try { data = await readJson(request); }
      catch (error) { return json(response, error.status || 400, { status: 'failed', message: 'Invalid payment request.' }); }
      if (!data || typeof data !== 'object' || Array.isArray(data) ||
          typeof data.account_number !== 'string' || !/^\d{2,5}$/.test(data.account_number) ||
          !Number.isSafeInteger(data.amount) || data.amount < 50 || data.amount > 99999999 ||
          typeof data.idempotency_key !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.idempotency_key) ||
          data.token?.livemode !== false || typeof data.token.id !== 'string' || !/^tok_[a-zA-Z0-9]+$/.test(data.token.id)) {
        return json(response, 400, { status: 'failed', message: 'Use a 2–5 digit account, a test token, and 50–99999999 integer USD cents.' });
      }
      try {
        // Compute reconciliation data on the server, not from a browser description.
        const charge = await stripe.charges.create({
          amount: data.amount, currency: 'usd', source: data.token.id,
          description: `Payment for acct# ${data.account_number}`,
          metadata: { account_number: data.account_number }
        }, { idempotencyKey: data.idempotency_key });
        if (charge.livemode === false && charge.status === 'succeeded' && charge.paid === true &&
            charge.amount === data.amount && charge.currency === 'usd') {
          return json(response, 200, { status: 'succeeded' });
        }
        return json(response, 202, { status: 'unknown', message: 'Check the Stripe test Dashboard before another attempt.' });
      } catch (error) {
        if (error.type === 'StripeCardError') {
          return json(response, 402, { status: 'failed', message: 'Test payment declined. Try another Stripe test card.' });
        }
        // A lost response does not establish that a charge failed.
        return json(response, 502, { status: 'unknown', message: 'Could not confirm the test payment. Check the Stripe test Dashboard before another attempt.' });
      }
    }

    if (!['GET', 'HEAD'].includes(request.method)) return json(response, 405, { message: 'Method not allowed.' });
    if (pathname.endsWith('/')) pathname += 'index.html';
    if (!['/index.html', '/payment-plans/index.html'].includes(pathname) && !pathname.startsWith('/assets/')) {
      return json(response, 404, { message: 'Not found.' });
    }
    try {
      const file = await fs.realpath(path.resolve(root, `.${pathname}`));
      const allowed = file === path.join(root, 'index.html') || file === path.join(root, 'payment-plans/index.html') || file.startsWith(path.join(root, 'assets') + path.sep);
      if (!allowed) return json(response, 404, { message: 'Not found.' });
      const body = await fs.readFile(file);
      const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf' };
      response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : body);
    } catch { json(response, 404, { message: 'Not found.' }); }
  });
}

if (require.main === module) {
  (async () => {
    let fileEnv = {};
    try { fileEnv = require('dotenv').parse(await fs.readFile(path.join(root, '.env'))); }
    catch (error) { if (error.code !== 'ENOENT') throw new Error('Unable to read local .env.'); }
    const env = { ...fileEnv, ...process.env };
    const port = Number(env.PAYMENT_DEV_PORT || 8001);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PAYMENT_DEV_PORT must be 1–65535.');
    const server = createServer({ env });
    server.on('error', error => {
      console.error(`Unable to listen on port ${port} (${error.code || 'error'}). Choose another PAYMENT_DEV_PORT.`);
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => console.log(`Stripe TEST payments only: http://127.0.0.1:${port}`));
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { createServer, testConfig };
