// see https://stackoverflow.com/questions/105034/how-do-i-create-a-guid-uuid/2117523#2117523
function uuidv4() {
    return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
}

const description = (invoiceNumber) => 'Payment for acct# ' + invoiceNumber;

const $paymentFeedback = document.getElementById('payment-feedback');
const $paymentStatus = document.getElementById('payment-status');
const $paymentFollowup = document.getElementById('payment-followup');
const pendingStorageKey = 'drdoug.paymentAttempt.v1';
let paymentLocked = false;
let paymentConfig = null;

function showPaymentResult(state, message) {
  $paymentFeedback.dataset.state = state;
  $paymentStatus.textContent = message;
  $paymentFollowup.hidden = !['pending', 'unknown'].includes(state);
  $paymentFeedback.scrollIntoView({ block: 'nearest' });
}

function finishPayment(state, message) {
  try { window.sessionStorage.removeItem(pendingStorageKey); } catch { /* Stay conservative on reload if removal fails. */ }
  paymentLocked = false;
  $modalBtn.disabled = false;
  showPaymentResult(state, message);
}

function unconfirmedPayment(state = 'unknown') {
  showPaymentResult(state, state === 'pending'
    ? 'Your payment is still processing. Please do not submit another payment. Contact the office to confirm the result.'
    : 'We could not confirm whether your payment was received. Please do not submit another payment. Contact the office for assistance.');
}


const $paymentModal = document.getElementById('payment-modal');
const $paymentForm = document.getElementById('payment-form');
const $paymentErrors = document.getElementById('payment-errors');
const $modalBtn = document.getElementById('modal-button');
const $closeBtn = document.getElementById('close-button');

const $invoiceNumber = document.getElementById('invoice-number');
const $invoiceAmount = document.getElementById('invoice-amount');
const $environment = document.getElementById('payment-environment');

$modalBtn.disabled = true;
Promise.resolve(window.paymentConfigReady || { mode: 'disabled' }).then(config => {
  if (!['live', 'test'].includes(config.mode)) {
    $environment.textContent = config.message || 'Payment configuration did not load. Please refresh or contact the office.';
    $environment.hidden = false;
    return;
  }
  paymentConfig = config;
  $environment.hidden = config.mode !== 'test';
  $modalBtn.disabled = paymentLocked;
});

const amountInCents = (amount) => {
  if (!/^\d+\.\d{2}$/.test(amount.trim())) return null;
  const cents = Number(amount.trim().replace('.', ''));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
};
const validateAmount = (amount) => amountInCents(amount) !== null;
const validateInvoiceNumber = (number) => number && /^\d{2,5}$/.test(number.trim());

function handler(invoiceNumber, invoiceAmount, attemptKey) {
  let tokenReceived = false;
  return StripeCheckout.configure({
    key: paymentConfig.publishableKey,
    image: 'https://stripe.com/img/documentation/checkout/marketplace.png',
    locale: 'auto',
    closed: function () {
      if (!tokenReceived) {
        paymentLocked = false;
        $modalBtn.disabled = false;
        $modalBtn.focus({ preventScroll: true });
      }
    },
    token: async function(token) {
      if (tokenReceived) return;
      tokenReceived = true;
      paymentLocked = true;
      $modalBtn.disabled = true;
      // Store only an opaque attempt ID, never account/card/token information.
      // If storage is unavailable, do not send an unrecoverable payment request.
      try {
        window.sessionStorage.setItem(pendingStorageKey, JSON.stringify({ key: attemptKey, startedAt: Date.now() }));
      } catch {
        finishPayment('not_processed', 'Payment was not sent. Please use another browser or contact the office for assistance.');
        return;
      }
      showPaymentResult('processing', 'Processing your payment. Please wait.');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      try {
        const response = await fetch(paymentConfig.endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: new Headers({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ token, amount: invoiceAmount, idempotency_key: attemptKey, description: description(invoiceNumber) })
        });
        const data = await response.json();
        // Old endpoints report every exception as "failed". Only the new,
        // versioned contract can establish a safe, confirmed outcome.
        if (data?.result_version !== 1) { unconfirmedPayment(); return; }
        if (response.status === 200 && data.status === 'succeeded' && data.amount === invoiceAmount && data.currency === 'usd') {
          $paymentForm.reset();
          finishPayment('succeeded', `Payment received. Your payment of ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(invoiceAmount / 100)} was confirmed.`);
        } else if (response.status === 402 && data.status === 'declined') {
          finishPayment('declined', 'Your payment was declined. You can try again with a different card.');
        } else if ([400, 405, 413, 415, 503].includes(response.status) && data.status === 'not_processed') {
          finishPayment('not_processed', 'No payment was processed. Please check your details or contact the office for assistance.');
        } else {
          unconfirmedPayment(data.status === 'pending' ? 'pending' : 'unknown');
        }
      } catch {
        unconfirmedPayment();
      } finally {
        clearTimeout(timeout);
      }
    }
  });
}

const fields = [
  {
    input: $invoiceNumber,
    error: document.getElementById('invoice-number-error'),
    validate: validateInvoiceNumber,
    requiredMessage: 'Enter your account number.',
    formatMessage: 'Enter 2–5 digits using numbers only, including any leading zeros.'
  },
  {
    input: $invoiceAmount,
    error: document.getElementById('invoice-amount-error'),
    validate: validateAmount,
    requiredMessage: 'Enter a payment amount in USD.',
    formatMessage: value => {
      if (!/^\d+\.\d{2}$/.test(value)) {
        return 'Enter a positive amount with two decimal places, such as 100.00.';
      }
      if (Number(value) === 0) return 'Enter an amount greater than $0.00.';
      return 'Enter a smaller amount, or contact the office for assistance.';
    }
  }
];

function fieldError(field) {
  const value = field.input.value.trim();
  if (!value) return field.requiredMessage;
  if (field.validate(value)) return '';
  return typeof field.formatMessage === 'function' ? field.formatMessage(value) : field.formatMessage;
}

function showFieldError(field, message) {
  field.input.classList.toggle('error', Boolean(message));
  field.input.setAttribute('aria-invalid', String(Boolean(message)));
  field.error.textContent = message ? `Error: ${message}` : '';
  field.error.hidden = !message;
}

function updateErrorSummary() {
  const count = fields.filter(field => field.input.getAttribute('aria-invalid') === 'true').length;
  $paymentErrors.textContent = count ? `Please correct ${count === 1 ? 'the field' : 'the fields'} marked below.` : '';
}

fields.forEach(field => {
  field.input.addEventListener('input', () => {
    // Validate during correction only after this field has failed submission.
    if (field.input.getAttribute('aria-invalid') !== 'true') return;
    showFieldError(field, fieldError(field));
    updateErrorSummary();
  });
});

$modalBtn.addEventListener('click', () => {
  if (paymentLocked || !paymentConfig) return;
  fields.forEach(field => showFieldError(field, ''));
  updateErrorSummary();
  $paymentModal.showModal();
});

$paymentModal.addEventListener('keydown', (event) => {
  if (event.key !== 'Tab') return;
  const controls = [...$paymentModal.querySelectorAll('button, input, a[href], [tabindex]')]
    .filter(control => control.tabIndex >= 0 && !control.disabled && control.getClientRects().length);
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

$closeBtn.addEventListener('click', () => {
  $paymentModal.close();
});

$paymentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (paymentLocked || !paymentConfig) return;
  fields.forEach(field => showFieldError(field, fieldError(field)));
  updateErrorSummary();
  const firstInvalid = fields.find(field => field.input.getAttribute('aria-invalid') === 'true');
  if (firstInvalid) {
    firstInvalid.input.focus();
    return;
  }

  const invoiceNumber = $invoiceNumber.value.trim();
  const fmtAmount = amountInCents($invoiceAmount.value);
  if (fmtAmount < 50 || fmtAmount > 99999999) {
    showFieldError(fields[1], 'Enter an amount from $0.50 to $999,999.99.');
    updateErrorSummary();
    $invoiceAmount.focus();
    return;
  }
  let checkout;
  try { checkout = handler(invoiceNumber, fmtAmount, uuidv4()); }
  catch {
    $paymentErrors.textContent = 'The secure payment form could not load. Please refresh or contact the office.';
    return;
  }
  paymentLocked = true;
  $modalBtn.disabled = true;
  $paymentModal.close();
  checkout.open({
    amount: fmtAmount,
    name: "Dr. Doug's Pediatric Dentistry",
    description: description(invoiceNumber)
  });
});

// A reload must not silently make an interrupted attempt look safe to repeat.
try {
  if (window.sessionStorage.getItem(pendingStorageKey)) {
    paymentLocked = true;
    $modalBtn.disabled = true;
    unconfirmedPayment();
  }
} catch { /* Storage availability is checked again before any request is sent. */ }
