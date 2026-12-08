// see https://stackoverflow.com/questions/105034/how-do-i-create-a-guid-uuid/2117523#2117523
function uuidv4() {
    return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
}

const description = (invoiceNumber) => 'Payment for acct# ' + invoiceNumber;

const $messageBox = document.getElementById('message-box');


const $paymentModal = document.getElementById('payment-modal');
const $paymentForm = document.getElementById('payment-form');
const $paymentErrors = document.getElementById('payment-errors');
const $modalBtn = document.getElementById('modal-button');
const $closeBtn = document.getElementById('close-button');

const $invoiceNumber = document.getElementById('invoice-number');
const $invoiceAmount = document.getElementById('invoice-amount');

let paymentConfig = null;
let testPaymentLocked = false;
const $environment = document.getElementById('payment-environment');
const $testStatus = document.getElementById('test-payment-status');
$modalBtn.disabled = true;

Promise.resolve(window.paymentConfigReady || { mode: 'disabled', message: 'Payment configuration did not load. Please refresh the page.' }).then(config => {
  if (config.mode === 'disabled') {
    $environment.textContent = config.message;
    $environment.hidden = false;
    return;
  }
  paymentConfig = config;
  $environment.hidden = config.mode !== 'test';
  if (config.mode === 'test') {
    document.getElementById('invoice-amount-help').textContent += ' For test card payments, use $0.50 to $999,999.99.';
  }
  $modalBtn.disabled = false;
});

function unlockTestPayment() {
  testPaymentLocked = false;
  $modalBtn.disabled = false;
}

function testStatus(message) {
  $testStatus.textContent = message;
  $testStatus.scrollIntoView({ block: 'nearest' });
}

async function sendTestPayment(config, token, account, cents, key) {
  testPaymentLocked = true;
  $modalBtn.disabled = true;
  testStatus('Checking the test payment…');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(config.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, redirect: 'error',
      signal: controller.signal,
      body: JSON.stringify({ token, account_number: account, amount: cents, idempotency_key: key })
    });
    const result = await response.json();
    if (response.ok && result.status === 'succeeded') {
      testStatus('Test payment succeeded. No real money was collected.');
      unlockTestPayment();
    } else if (result.status === 'failed' && [400, 402, 403, 413, 415].includes(response.status)) {
      testStatus('Test payment was not completed. Check your entries and use a Stripe test card.');
      unlockTestPayment();
    } else {
      testStatus('Test payment outcome is unconfirmed. Check the Stripe test Dashboard before starting another attempt.');
    }
  } catch {
    testStatus('Test payment outcome is unconfirmed. Check the Stripe test Dashboard before starting another attempt.');
  } finally {
    clearTimeout(timeout);
  }
}

const amountInCents = (amount) => {
  if (!/^\d+\.\d{2}$/.test(amount.trim())) return null;
  const cents = Number(amount.trim().replace('.', ''));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
};
const validateAmount = (amount) => amountInCents(amount) !== null;
const validateInvoiceNumber = (number) => number && /^\d{2,5}$/.test(number.trim());

function handler(invoiceNumber, invoiceAmount, config) {
  const testAttemptKey = config.mode === 'test' ? uuidv4() : null;
  let tokenSent = false;
  return StripeCheckout.configure({
    key: config.publishableKey,
    image: 'https://stripe.com/img/documentation/checkout/marketplace.png',
    locale: 'auto',
    closed: function () {
      if (config.mode === 'test' && !tokenSent) {
        unlockTestPayment();
        $modalBtn.focus({ preventScroll: true });
      }
    },
    token: async function(token) {
      if (config.mode === 'test') {
        if (tokenSent) return;
        tokenSent = true;
        await sendTestPayment(config, token, invoiceNumber, invoiceAmount, testAttemptKey);
        return;
      }

      let response, data;

      try {
        response = await fetch(config.endpoint, {
          method: 'POST',
          body: JSON.stringify({
            token,
            amount: invoiceAmount,
            idempotency_key: uuidv4(),
            description: description(invoiceNumber)
          }),
          headers: new Headers({
            'Content-Type': 'application/json'
          })
        });

        data = await response.json();
      } catch (error) {
        console.error(error.message);
        return;
      }

      let message = typeof data === 'object' && data.status === 'succeeded'
        ? 'Charge was successful!'
        : 'Charge failed.'
      $messageBox.querySelector('h2').innerHTML = message;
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
  if (!paymentConfig || testPaymentLocked) return;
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
  if (!paymentConfig || testPaymentLocked) return;
  fields.forEach(field => showFieldError(field, fieldError(field)));
  updateErrorSummary();
  const firstInvalid = fields.find(field => field.input.getAttribute('aria-invalid') === 'true');
  if (firstInvalid) {
    firstInvalid.input.focus();
    return;
  }

  const invoiceNumber = $invoiceNumber.value.trim();
  const fmtAmount = amountInCents($invoiceAmount.value);
  if (paymentConfig.mode === 'test' && (fmtAmount < 50 || fmtAmount > 99999999)) {
    showFieldError(fields[1], 'For test card payments, enter $0.50 to $999,999.99.');
    updateErrorSummary();
    $invoiceAmount.focus();
    return;
  }
  if (typeof StripeCheckout === 'undefined') {
    $paymentErrors.textContent = 'The secure payment form could not load. Please refresh and try again.';
    return;
  }
  const checkout = handler(invoiceNumber, fmtAmount, paymentConfig);
  if (paymentConfig.mode === 'test') {
    testPaymentLocked = true;
    $modalBtn.disabled = true;
  }
  $paymentModal.close();
  checkout.open({
    amount: fmtAmount,
    name: "Dr. Doug's Pediatric Dentistry",
    description: description(invoiceNumber)
  });
});
