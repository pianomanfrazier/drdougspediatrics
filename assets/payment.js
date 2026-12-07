// see https://stackoverflow.com/questions/105034/how-do-i-create-a-guid-uuid/2117523#2117523
function uuidv4() {
    return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
}

// DEV API URL
// const LAMBDA_ENDPOINT = 'http://localhost:9000/payment';
// PRODUCTION API URL
const LAMBDA_ENDPOINT = 'https://drdoug.netlify.app/.netlify/functions/payment';
// DEV STRIPE KEY
// const STRIPE_PUBLISHABLE_KEY = 'pk_test_51MAx11Ec8kJgDWMnTVQ98MVsQBzf37f7bL0PnoW4APs6y9LMUhg8sfFyYjoVIQit5xhK7ylUoEoyozzzddzAJksj00asdMnQKa'
const STRIPE_PUBLISHABLE_KEY = 'pk_live_51M0B4tE9w1qc3jb7BNiVdC5OIBsJpB7cQfQZjPUP8xsRrjwTU7UD8pGncXj6GxUCan38t3FvbND43dYorc5QthfK00UgXBElgR'

let amount = "";
let invoiceNumber = "";
const description = (invoiceNumber) => 'Payment for acct# ' + invoiceNumber;

const $messageBox = document.getElementById('message-box');


const $paymentModal = document.getElementById('payment-modal');
const $paymentButton = document.getElementById('payment-button');
const $modalBtn = document.getElementById('modal-button');
const $closeBtn = document.getElementById('close-button');

const $invoiceNumber = document.getElementById('invoice-number');
const $invoiceAmount = document.getElementById('invoice-amount');

const validateAmount = (amount) => amount && /^\d+(?:\.\d{2})$/.test(amount.trim());
const validateInvoiceNumber = (number) => number && /^\d{2,5}$/.test(number.trim());

const handler = (invoiceNumber, invoiceAmount) => StripeCheckout.configure({
  key: STRIPE_PUBLISHABLE_KEY, 
  image: 'https://stripe.com/img/documentation/checkout/marketplace.png',
  locale: 'auto',
  closed: function () {
  },
  token: async function(token) {

    let response, data;

    try {
      response = await fetch(LAMBDA_ENDPOINT, {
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

$modalBtn.addEventListener('click', () => {
  $paymentModal.showModal();
});

$invoiceNumber.addEventListener('input', (evt) => {
  const value = evt.target.value;
  invoiceNumber = value;

})
$invoiceAmount.addEventListener('input', (evt) => {
  const value = evt.target.value;
  amount = value;
})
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

$paymentButton.addEventListener('click', () => {
  // check if valid form
  if (validateAmount(amount) && validateInvoiceNumber(invoiceNumber)) {
    $invoiceAmount.classList.remove('error');
    $invoiceNumber.classList.remove('error');

    $paymentModal.close();

    const fmtAmount = parseInt(amount.replace('.', ''))
    handler(invoiceNumber, fmtAmount).open({
      amount: fmtAmount,
      name: "Dr. Doug's Pediatric Dentistry",
      description: description(invoiceNumber)
    });
  } else {
    $invoiceAmount.classList.remove('error');
    $invoiceNumber.classList.remove('error');
    // display errors
    if (!validateAmount(amount)) {
      $invoiceAmount.classList.add('error');
    }
    if (!validateInvoiceNumber(invoiceNumber)) {
      $invoiceNumber.classList.add('error');
    }
  }
});
