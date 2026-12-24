const $modal = document.getElementById('payment-modal');
const $dialogStatus = document.getElementById('payment-dialog-status');
const $form = document.getElementById('payment-form');
const $errors = document.getElementById('payment-errors');
const $trigger = document.getElementById('modal-button');
const $account = document.getElementById('invoice-number');
const accountDescription = $account.getAttribute('aria-describedby');
const $amount = document.getElementById('invoice-amount');
const $entry = document.getElementById('payment-entry');
const $review = document.getElementById('payment-review');
const $confirm = document.getElementById('payment-confirm');
const $feedback = document.getElementById('payment-feedback');
const $status = document.getElementById('payment-status');
const $followup = document.getElementById('payment-followup');
const $resume = document.getElementById('payment-resume');
const $cancel = document.getElementById('payment-cancel');
const $recheck = document.getElementById('payment-recheck');
const $retry = document.getElementById('payment-retry');
const storageKey = 'drdoug.checkoutAttempt.v1';
const legacyKey = 'drdoug.paymentAttempt.v1';
const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const sessionPattern = /^cs_(test|live)_[a-zA-Z0-9]+$/;
let config, attempt, creation;
let busy = false;
let locked = true;
const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
function amountInCents(value) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ''] = value.trim().split('.');
  const cents = Number(whole + fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents >= 50 && cents <= 99999999 ? cents : null;
}
function safeCheckoutURL(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === 'checkout.stripe.com' && !url.username && !url.password; }
  catch { return false; }
}
function persist() {
  // Only opaque identifiers and a timestamp; no account, amount, or card data.
  window.sessionStorage.setItem(storageKey, JSON.stringify(attempt));
}
function controls() {
  $trigger.disabled = !config || locked;
  for (const button of [$confirm, $cancel, $recheck, $retry]) button.disabled = busy;
}
function showResult(state, message = '', url) {
  if (state) $feedback.dataset.state = state;
  else delete $feedback.dataset.state;
  $status.textContent = message;
  $followup.hidden = !['unknown', 'pending'].includes(state);
  $recheck.hidden = !attempt?.sessionId || !['unknown', 'pending', 'open'].includes(state);
  $retry.hidden = !creation || Boolean(attempt?.sessionId) || state !== 'unknown';
  $resume.hidden = state !== 'open' || !safeCheckoutURL(url);
  if (!$resume.hidden) $resume.href = url; else $resume.removeAttribute('href');
  $cancel.hidden = $resume.hidden;
  controls();
  if (state) $feedback.scrollIntoView({ block: 'nearest' });
}
function unknown() {
  locked = true;
  showResult('unknown', attempt?.sessionId
    ? 'We could not confirm your payment status. Please do not start another payment. Check the status again or contact the office.'
    : 'Secure checkout could not be confirmed. Please try opening the same checkout again or contact the office.');
}
function finish(state, message) {
  try { window.sessionStorage.removeItem(storageKey); } catch { /* Rechecking on reload remains safe. */ }
  attempt = null; creation = null; locked = false; showResult(state, message);
}
async function post(data) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(config.endpoint, { method: 'POST', cache: 'no-store', redirect: 'error',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: controller.signal });
    const result = await response.json();
    if (result?.result_version !== 2) throw new Error('Unrecognized result');
    return { response, result };
  } finally { clearTimeout(timer); }
}
function verifiedResult(result) {
  return result.attempt_id === attempt.id && result.session_id === attempt.sessionId && result.currency === 'usd' &&
    Number.isSafeInteger(result.amount) && result.amount >= 50 && result.amount <= 99999999;
}
function displayStatus(result, cancelled = false) {
  if (!verifiedResult(result)) { unknown(); return; }
  switch (result.status) {
    case 'succeeded':
      $form.reset(); finish('succeeded', `Payment received. Your payment of ${money(result.amount)} was confirmed.`); break;
    case 'expired':
      if (cancelled) {
        finish();
        $amount.value = (result.amount / 100).toFixed(2);
        showEntry(true);
        $trigger.focus({ preventScroll: true });
        $modal.showModal();
        $account.focus();
      } else {
        finish('cancelled', 'This checkout has expired without a completed payment. You can start again.');
      }
      break;
    case 'failed':
      finish('failed', 'This payment was not completed. Please check your details or contact the office before trying again.'); break;
    case 'open':
      if (!safeCheckoutURL(result.url)) { unknown(); break; }
      locked = true;
      showResult('open', 'Your payment has not been completed. Continue secure checkout, or cancel it before starting another payment.', result.url); break;
    case 'pending':
      locked = true;
      showResult('pending', 'Your payment is still processing. Please do not submit another payment. Check the status again or contact the office.'); break;
    default: unknown();
  }
}
async function checkStatus(cancelled = false) {
  if (busy || !attempt?.sessionId || !config) return;
  const focused = document.activeElement;
  busy = true; locked = true;
  showResult('checking', cancelled ? 'Checking and cancelling this checkout. Please wait.' : 'Checking your payment status. Please wait.');
  try {
    const { response, result } = await post({ action: cancelled ? 'cancel' : 'status', session_id: attempt.sessionId, attempt_id: attempt.id });
    if (response.status !== 200) { unknown(); return; }
    displayStatus(result, cancelled);
  } catch { unknown(); } finally {
    busy = false; controls();
    if (!$modal.open && [$cancel, $recheck].includes(focused)) {
      (focused.hidden ? $feedback : focused).focus({ preventScroll: true });
    }
  }
}
async function createCheckout() {
  if (busy || !creation || !config) return;
  busy = true; locked = true; showResult('processing', 'Opening secure checkout. Please wait.');
  try {
    const { response, result } = await post(creation);
    if ([400, 403, 405, 415, 429, 503].includes(response.status) && result.status === 'not_processed') {
      finish('not_processed', 'Secure checkout could not be opened. Please check your details or contact the office.'); return;
    }
    if (response.status !== 200 || result.attempt_id !== attempt.id || !sessionPattern.test(result.session_id || '') ||
        !result.session_id.startsWith(config.mode === 'live' ? 'cs_live_' : 'cs_test_') ||
        result.amount !== creation.amount || result.currency !== 'usd') { unknown(); return; }
    attempt.sessionId = result.session_id; persist();
    if (result.status === 'open' && safeCheckoutURL(result.url)) window.location.assign(result.url);
    else displayStatus(result);
  } catch { unknown(); } finally { busy = false; controls(); }
}
const fields = [
  { input: $account, error: document.getElementById('invoice-number-error'), valid: value => /^\d{2,5}$/.test(value),
    required: 'Enter your account number.', format: 'Enter 2–5 digits using numbers only, including any leading zeros.' },
  { input: $amount, error: document.getElementById('invoice-amount-error'), valid: value => amountInCents(value) !== null,
    required: 'Enter a payment amount in USD.', format: value => {
      if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return 'Enter dollars and cents, such as 100.00.';
      if (Number(value) < 0.5) return 'Enter an amount of at least $0.50.';
      return 'Enter a smaller amount, or contact the office for assistance.';
    } }
];
function fieldError(field) {
  const value = field.input.value.trim();
  return !value ? field.required : field.valid(value) ? '' : typeof field.format === 'function' ? field.format(value) : field.format;
}
function showFieldError(field, message) {
  field.input.classList.toggle('error', Boolean(message)); field.input.setAttribute('aria-invalid', String(Boolean(message)));
  field.error.textContent = message ? `Error: ${message}` : ''; field.error.hidden = !message;
}
function summary() {
  $errors.textContent = fields.some(field => field.input.getAttribute('aria-invalid') === 'true') ? 'Please correct the fields marked below.' : '';
}
function showEntry(cancelled = false) {
  $dialogStatus.hidden = !cancelled;
  $account.setAttribute('aria-describedby', cancelled ? `payment-dialog-status ${accountDescription}` : accountDescription);
  $entry.hidden = false; $review.hidden = true; fields.forEach(field => showFieldError(field, '')); summary();
}
fields.forEach(field => field.input.addEventListener('input', () => {
  if (field.input.getAttribute('aria-invalid') === 'true') { showFieldError(field, fieldError(field)); summary(); }
}));
$trigger.addEventListener('click', () => { if (!locked && config) { showEntry(); $modal.showModal(); } });
document.getElementById('close-button').addEventListener('click', () => $modal.close());
$modal.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const items = [...$modal.querySelectorAll('button, input, a[href], [tabindex]')]
    .filter(item => item.tabIndex >= 0 && !item.disabled && item.getClientRects().length);
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
$form.addEventListener('submit', event => {
  event.preventDefault(); if (locked || !config || !$review.hidden) return;
  fields.forEach(field => showFieldError(field, fieldError(field))); summary();
  const invalid = fields.find(field => field.input.getAttribute('aria-invalid') === 'true');
  if (invalid) { invalid.input.focus(); return; }
  document.getElementById('payment-review-details').textContent = `Account ${$account.value.trim()} — ${money(amountInCents($amount.value))}`;
  $entry.hidden = true; $review.hidden = false; $confirm.focus();
});
document.getElementById('payment-edit').addEventListener('click', () => { showEntry(); $account.focus(); });
$confirm.addEventListener('click', () => {
  if (locked || busy || !config) return;
  const amount = amountInCents($amount.value);
  if (!/^\d{2,5}$/.test($account.value.trim()) || amount === null) { showEntry(); return; }
  attempt = { id: crypto.randomUUID(), startedAt: Math.floor(Date.now() / 1000) };
  creation = { action: 'create', attempt_id: attempt.id, started_at: attempt.startedAt, account_number: $account.value.trim(), amount };
  try { persist(); } catch {
    finish('not_processed', 'Checkout was not opened. Please use another browser or contact the office for assistance.'); $modal.close(); return;
  }
  locked = true; $modal.close(); createCheckout();
});
$cancel.addEventListener('click', () => checkStatus(true));
$recheck.addEventListener('click', () => checkStatus());
$retry.addEventListener('click', createCheckout);
function readAttempt() {
  const stored = JSON.parse(window.sessionStorage.getItem(storageKey) || 'null');
  if (stored && (!uuidPattern.test(stored.id || '') || !Number.isSafeInteger(stored.startedAt) ||
      (stored.sessionId && !sessionPattern.test(stored.sessionId)))) throw new Error('Invalid saved attempt');
  return stored;
}
async function start() {
  controls(); config = await window.paymentConfigReady;
  const environment = document.getElementById('payment-environment');
  if (!config || !['live', 'test'].includes(config.mode)) {
    config = null; environment.hidden = false; environment.textContent = 'Payments are unavailable at this website address. Please contact the office.'; return;
  }
  environment.hidden = config.mode !== 'test';
  const url = new URL(window.location.href);
  const returning = url.searchParams.get('checkout_return');
  const returnedId = url.searchParams.get('checkout_session');
  const returnedAttempt = url.searchParams.get('checkout_attempt');
  if (returning) {
    for (const name of ['checkout_return', 'checkout_session', 'checkout_attempt']) url.searchParams.delete(name);
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  try {
    if (window.sessionStorage.getItem(legacyKey)) {
      attempt = null; creation = null; locked = true;
      showResult('unknown', 'An earlier payment could not be confirmed. Please contact the office before starting another payment.'); return;
    }
    attempt = readAttempt();
    if (attempt && returning && returnedAttempt !== attempt.id) {
      if (attempt.sessionId) await checkStatus(); else unknown(); return;
    }
    if (!attempt && returning && uuidPattern.test(returnedAttempt || '') && sessionPattern.test(returnedId || '')) {
      attempt = { id: returnedAttempt, sessionId: returnedId, startedAt: Math.floor(Date.now() / 1000) }; persist();
    }
    if (attempt?.sessionId) { await checkStatus(returning === 'cancel'); return; }
    if (returning) { unknown(); return; }
    if (attempt) {
      // Navigation requires saving a Session ID first. Without one, this page
      // never delivered a Checkout URL or collected any card details.
      finish('not_processed', 'Checkout was not opened. Please enter your details to start again.');
    } else { locked = false; controls(); }
  } catch { unknown(); }
}
window.addEventListener('pageshow', event => {
  if (!event.persisted || !config) return;
  try {
    if (window.sessionStorage.getItem(legacyKey)) {
      attempt = null; creation = null; locked = true;
      if ($modal.open) $modal.close();
      showResult('unknown', 'An earlier payment could not be confirmed. Please contact the office before starting another payment.');
      return;
    }
    // A cached page may remember an older payment while a newer one is saved.
    // Always prefer current tab storage before checking or clearing any attempt.
    const saved = readAttempt();
    if (saved) {
      if (saved.id !== attempt?.id) creation = null;
      attempt = saved;
    }
    if (attempt?.sessionId) checkStatus();
    else if (attempt) unknown();
  } catch { unknown(); }
});
start();
