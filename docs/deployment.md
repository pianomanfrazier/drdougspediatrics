# Hosting and payment test setup

## Hosted Checkout: current setup

December 8, 2026. Hosted Checkout is implemented locally on the
`hosted-stripe-checkout` branch; nothing has been deployed. The historical setup
and verification records below describe earlier versions.

The current browser calls `/.netlify/functions/checkout` locally and
`https://drdoug.netlify.app/.netlify/functions/checkout` on the three existing live
origins. No browser publishable key or legacy `checkout.js` popup is used. The
server creates a card-only USD Checkout Session and redirects to Stripe's hosted
page. Stripe SDK **23.2.0** uses API **2026-11-18.endive**. That API requires
`allowed_payment_method_types`, rather than the removed creation parameter
`payment_method_types`. Adaptive currency conversion is disabled, quantities are
fixed, and capture is automatic. Node 24 remains pinned.

The office account rule remains 2–5 digits, including leading zeros; ordinary
amounts such as `100`, `100.5`, and `100.50` normalize to integer USD cents.
The technical Stripe range is $0.50–$999,999.99; office-specific limits remain
unconfirmed. Customers review the reference and amount before leaving the site.
The reference reaches the Session's `client_reference_id` and metadata, plus
`payment_intent_data.metadata.account_number` and its description. Staff still
reconcile Stripe payments manually. There is no balance lookup, ledger write,
automated fulfillment, or webhook-dependent processing in this scope.

Local commands:

```sh
nvm use
npm ci
npx playwright install chromium
npm test
```

For manual hosted Checkout checks or explicit API integration tests, the ignored
`.env` needs only `STRIPE_SECRET_KEY=sk_test_your_key` (a suitably permitted
`rk_test_` key is also accepted). An existing publishable key may remain in the
file but is unused. Use `npm run dev:payments` for localhost:8888, or
`npm run test:stripe` for the opt-in API suite. The latter creates/expires unpaid
test Sessions and makes a $1 **test-mode** legacy charge; no live keys are
accepted. The local Netlify launcher and private-file exclusions remain in use.

`npm test` uses mocks, reads no dotenv keys, and performs no Stripe requests.
Backend tests verify Session parameters, payment/reference propagation, paid and
captured status checks, tampering, mode/origin validation, cancellation races,
idempotency, and local creation limits. Browser tests cover review/editing,
normalization, hosted navigation/return, focus, reload/back recovery, cancellation,
unknown results, and secret/file isolation. The real test API checks Session
creation, same-key reuse, expiration, stale-response protection, invalid input,
untrusted origins, and the retained legacy endpoint under the upgraded SDK.

Only opaque attempt/Session IDs and a timestamp persist in session storage.
Account references, amounts, payer details, and card data are not persisted.
Success returns carry the Session ID and opaque attempt ID; the page removes
them from the address bar and uses a strict-origin referrer policy. Status calls
bind those IDs to this integration and verify mode, currency, amount, underlying
PaymentIntent metadata, and the paid/captured charge. A return URL flag alone
cannot establish success. Pending/unknown results stay locked and provide a
recheck action and office contact. Open Sessions can be resumed or cancelled;
cancellation expires the Session and re-reads it before allowing a new attempt.
An unresolved legacy payment lock also survives the migration.

Creation retries reuse one key. An unfinished creation without a saved Session
ID can be restarted after reload: the page never delivered a Checkout URL,
because it must persist that ID before navigating. Keys older than 23 hours are
not replayed as creations. Protection is per browser tab/attempt, not a global
office balance or cross-device duplicate-payment check.

The creation endpoint has a bounded **warm-instance** limit of ten distinct
attempts per IP per ten minutes, allowing same-key retries. It is best effort,
not a distributed rate limit. Confirm/configure appropriate provider-wide limits
before production release; CORS is not authentication or full abuse prevention.

The existing `netlify-lambda` build uses `webpack.functions.cjs` to leave Stripe
external: webpack 4 cannot parse the current SDK. Stripe and dotenv are runtime
dependencies. The generated `lambda/` artifacts remain build output; Netlify's
local packaging was checked to include SDK 23.2.0 in both function zip files.
The legacy `payment` endpoint is retained with API version **2022-11-15** so
cached HostGator pages keep their contract during rollout. It should be retired
only after the frontend cutover and cache window are verified.

Release order and remaining checks:

1. Complete a hosted test-card payment and cancellation locally. Check keyboard,
   mobile/zoom and screen-reader behavior, return/recheck feedback, receipt email
   settings, and the account reference on the actual underlying payment. A
   successful unpaid Session API test does not prove these UI/paid-path checks.
2. Review Netlify runtime/key configuration, provider rate limits, and rollback.
   Do not change the production secret key to a test key or change account-wide
   Stripe API defaults merely to run this code.
3. Deploy the new backend with **both** `checkout` and `payment` functions first.
   Verify packaging/runtime on that deployment. Then upload `index.html`,
   `assets/payment-config.js`, `assets/payment.js`, and `assets/style.css` to
   HostGator together, preserving all PDF exclusions described below. The script
   URLs are cache-versioned. Keep the previous release available for rollback.
4. Repeat non-charging smoke/accessibility checks on the deployed version and
   arrange independent assessor retesting. Do not make a live payment as a
   routine deployment check.

Dependency review: the Stripe SDK itself has no advisory in the checked audit;
the existing CLI/webpack/netlify-lambda toolchain still has advisories. Do not
treat a clean runtime build as a clean dependency audit. Broader tooling updates
remain separate work; no force audit fix was applied.

December 8 completeness verification: **24 unit/configuration tests, 25 mocked
Chromium browser tests, and 3 Stripe test-API checks passed** under Node 24.18.1.
Lint, the function build, and whitespace checks passed. Netlify packaged both
functions with Stripe 23.2.0; the extracted packages loaded and passed non-payment
handler smoke checks. Cached-page/Back recovery was verified against newer saved
attempts and legacy unresolved payments. Unrelated hero/contact-bar refinements
in the shared workspace were preserved.

The test-API suite created/expired unpaid Checkout Sessions and made synthetic
legacy test charges; it did not complete the new hosted card-entry/paid-return
flow. That manual flow, real assistive-technology/mobile checks, office record
verification, production configuration review, and deployment remain outstanding.
No live payment, deployment, or account-wide Stripe setting change was made.

Ryan subsequently confirmed these test keys belong to the FrazierPianoStudio
sandbox. The API and hosted-page checks verify the integration in that sandbox;
they do not verify Dr. Doug's account branding, enabled payment methods, receipt
settings, or live-key ownership. Confirm the intended office account and its
configuration before production release.

References: [Stripe migration](https://docs.stripe.com/payments/checkout/migration),
[Session creation](https://docs.stripe.com/api/checkout/sessions/create),
[verified returns and fulfillment distinction](https://docs.stripe.com/payments/checkout/custom-success-page?payment-ui=stripe-hosted),
[Session expiration](https://docs.stripe.com/api/checkout/sessions/expire).

## Historical setup and verification

Recorded November 20, 2026. **Status: documentation only. Test credentials, deployment automation, and hosting changes have not been configured.**

December 6 update: Node 24.18.1 is now pinned in `.nvmrc` and
`netlify.toml` (`build.environment.NODE_VERSION`), with a `24.x` engine requirement
in `package.json`. Local install/build/server checks passed; no remote settings or
deployments were changed. See the [verification record](node-24-verification.md).
Netlify normally selects the function runtime from the supported build Node major.
Before deploying, inspect any account-level `AWS_LAMBDA_JS_RUNTIME` override and
confirm Node 24 in an isolated deployment. That override is supported through the
UI/CLI/API, **not** `netlify.toml`; the repository build pin does not override it.
See [Netlify runtime configuration](https://docs.netlify.com/build/functions/configuration/#nodejs-version-for-runtime).

Subsequent user report: the build appeared to deploy and the live site's payment
popup/checkout initiation worked without completing a payment. This partial smoke
check does not confirm the deployed Node versions or a completed charge. Details
are recorded in the [verification record](node-24-verification.md#user-reported-deployment-smoke-check).

The main website is manually uploaded to HostGator, where the office also keeps its email. The staging frontend is at [drdoug.netlify.app](https://drdoug.netlify.app/). PDFs are also uploaded manually, and newer versions may exist only on HostGator. Preserve this arrangement while preparing the [planned site updates](site-update-plan.md).

## The Netlify payment endpoint is a production dependency

The repository's `assets/payment-config.js` selects the existing live Stripe
publishable key and `https://drdoug.netlify.app/.netlify/functions/payment` for
the two production domain variants and `drdoug.netlify.app`. Localhost requires
local test configuration; unknown origins have payments disabled. The production
function reads `STRIPE_SECRET_KEY` from its environment. Consequently, a HostGator
page using this script still depends on the Netlify backend for real payments.

**Do not replace the existing `STRIPE_SECRET_KEY` with a test key merely because the Netlify frontend is called staging.** That would also affect the production payment endpoint. Netlify's production deploy context refers to the site's primary deployment, not to whether this project informally calls that frontend staging.

Recheck the deployed HostGator script before changing this topology. No account environment values were inspected as part of this documentation work.

## Proposed isolated Stripe tests

The hosted staging proposal below remains unimplemented. Local testing is now
available independently, as described next.

## Local automated payment tests

December 7, 2026: selected host-configuration and isolation ideas were adapted
from the saved `upgrade-stripe-checkout` branch. Its custom payment server and
older result handling were not restored. The SDK/API and production Netlify
configuration remain unchanged.

Use Node 24 from `.nvmrc`, then:

```sh
npm ci
npx playwright install chromium
npm test
```

`npm test` runs the maintained unit/configuration tests followed by Playwright
Chromium tests. `npm run test:payments` and `npm run test:browser` run those layers
separately. Browser tests launch Netlify Dev automatically on localhost port 8888;
stop any existing server on that port first. They use synthetic public settings,
stub Stripe Checkout, intercept payment POSTs, and block external browser
requests. They cover validation, dialog focus/containment/cancellation, success,
decline/retry, stable request data, duplicate callbacks, unconfirmed/pending
results, malformed/old replies, reload locks, and narrow feedback layout. A
direct, unintercepted HTTP check proves the mock-mode function refuses charges.

`netlify.local.toml` explicitly disables automatic dotenv-file loading. Routine
tests never read `.env` or use real keys. A small launcher copies public site
files to ignored `.netlify/payment-public` and starts the installed Netlify CLI
in offline mode; it does not implement a payment/HTTP server. That snapshot
contains neither secrets nor repository/tooling files. Restart local development
after editing source files to refresh it. The local-only functions delegate to
the actual `lambda-src/payment.js` after requiring local development and test
credentials. Mock mode refuses all Stripe execution before loading that handler.
Production still builds only `lambda-src/` into `lambda/`.

The production token-name check now also accepts underscores used by Stripe's
documented reusable test tokens; Stripe still validates the token itself. The
SDK, API version, account rule, and production endpoint are unchanged.

The pinned Netlify CLI's local launcher disables its unused Edge Functions
runtime with `--internal-disable-edge-functions`, avoiding a Deno download for
this Node-functions-only project. That switch is internal to the pinned CLI;
verify it when updating the CLI. It does not affect production configuration.

Local verification: 21 unit/configuration tests and 8 mocked Chromium browser
tests passed under Node 24.18.1 (system Chromium 157 via the optional executable
setting), together with lint and the production function build. The real Stripe
API suite was implemented but not executed; no actual Stripe requests, payments,
deployments, credential changes, or HostGator uploads were performed.

For manual Stripe test-mode browser checks, keep matching keys in ignored `.env`:

```dotenv
STRIPE_PUBLISHABLE_KEY=pk_test_your_key
STRIPE_SECRET_KEY=sk_test_your_key
```

Then run `npm run dev:payments` and open `http://localhost:8888`. It shows a
visible test-mode notice. Live/missing keys cause the launcher or local functions
to refuse payment testing. Prefix checks cannot prove that two test keys belong
to the same Stripe account/environment; obtain a matching pair. Only the test
publishable key is returned to the browser. No deployed environment variables
are changed. Do not use `netlify.local.toml` to deploy.

For an explicit real-API check:

```sh
npm run test:stripe
```

This opt-in Playwright API suite starts its own Netlify Dev instance, calls the
current payment function with Stripe's documented test tokens, verifies a $1
test charge and the synthetic `00123` reference, repeats the request/key, checks
conflicting idempotency parameters, and checks a decline. It uses the SDK to
inspect the existing charge via an identical idempotent replay; it does not list
unrelated account records. It creates test-mode records and requires valid test
keys. It never runs as part of `npm test`, has no automatic retries, and refuses
live keys before starting the server. A restricted key needs the relevant token/
charge permissions. Do not paste keys or charge records into the public repo.

Keep manual checks for the real Stripe popup, successful card tokenization,
cancellation, screen-reader announcements, and office reconciliation. Mocked
tests do not establish Stripe UI accessibility, real payment processing, or
deployed behavior. See [Stripe automated testing](https://docs.stripe.com/automated-testing)
and [test tokens/cards](https://docs.stripe.com/testing).

Optional: set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an existing Chromium
binary. Otherwise Playwright uses its installed Chromium. Reports, traces, and
the public snapshot are ignored by Git and excluded from linting.

## Hosted staging proposal

Keep the existing live payment function and its credentials intact. A small separate test function on the same Netlify site can support staging without a framework or a full Checkout migration. A separate Netlify project with only test credentials is another option if stronger deployment isolation becomes useful.

Suggested configuration for the same-site approach:

| Use | Browser key | Server key | Endpoint |
| --- | --- | --- | --- |
| HostGator production | Existing live publishable key | Existing `STRIPE_SECRET_KEY` | Existing `/.netlify/functions/payment` |
| Netlify staging | New `STRIPE_TEST_PUBLISHABLE_KEY` value | New `STRIPE_TEST_SECRET_KEY` | Separate function such as `/.netlify/functions/payment-test` |

These test variable names and endpoint are a proposal, not existing configuration. Setting the variables alone will not make the current frontend select them.

When implementing:

1. Create or select an appropriate Stripe sandbox/test environment. Obtain matching publishable and server keys from that same environment; do not assume the old commented-out test key still matches the intended account.
2. Store the test credentials through Netlify's environment-variable settings or authenticated CLI. Keep the secret or restricted server key available only to the functions that need it. Do not commit it or paste it into documentation.
3. Add a separate test endpoint that uses only the test server key and rejects live-mode key configuration. Do not let a caller choose arbitrary secret keys or fall back from missing test configuration to live credentials.
4. Supply only the publishable key to the staging browser. A small public configuration function is one way to do this without a frontend build pipeline. Its response must never contain the server key.
5. Select payment configuration explicitly for known production and staging hosts. Do not provide a browser toggle that turns staging into live payments, or silently default unknown hosts to live mode. Show a visible test-mode label on staging.
6. Keep test tokens and requests on the test endpoint. Verify that staged pages never post payments to the live endpoint and production pages keep their intended live configuration.
7. Verify configuration and responses with mocks first, then exercise Stripe test payments. Use dummy office account references. Include success, decline, cancellation, and lost-response cases and confirm that no live payment is created.

The missing `message-box` defect was repaired locally on December 7, with its
scope recorded in local audit finding 04. Mocked results are verified; real
Stripe test-mode checks remain pending. Preparing isolated tests does not by
itself authorize the full Checkout migration or broader accessibility remediation.

## Payment-result repair release order

December 7, 2026: implemented locally on the existing legacy Checkout/Charges
integration. No SDK/API upgrade, custom test server, credential change, or remote
deployment is included. `npm run test:payments` uses synthetic fixtures and
in-memory Stripe/browser mocks without loading `.env` or making network requests.
`npm run lambda-build` regenerates the tracked function bundle.

1. Deploy the updated Netlify payment function **before** uploading the frontend
   to HostGator. It retains the legacy request format and adds a versioned result
   contract. The Netlify endpoint remains a live production dependency.
2. Upload the updated `index.html`, `assets/payment-config.js`, `assets/payment.js`, and `assets/style.css`,
   preserving the PDF exclusions below. The HTML uses a versioned payment-script
   URL to avoid reusing the old result handler from browser cache.
3. Verify the deployed version and isolated test-mode success/decline/cancel and
   lost-response scenarios before treating this as an end-to-end payment pass.
   Do not complete live payments as a routine check.

The new frontend treats old/unversioned function responses as **unconfirmed**,
even if they say succeeded or failed. Rolling the function back while the new
frontend is live therefore requires coordinating a frontend rollback as well.

During a request, further submissions are disabled. An uncertain or pending
result keeps payments disabled in that tab after reload, with a visible office
phone link. Session storage holds only an opaque attempt ID and timestamp; it
does not hold the account reference, amount, card data, or Stripe token. If that
storage is unavailable, the browser does not send a charge request.

There is no automatic status-recovery endpoint in this repair. The office must
check Stripe before advising someone to pay again; after confirming no payment
was received, the customer can close the affected tab and start a fresh visit.
This protection does not extend across separate browsers/devices or new visits.
The existing 2–5 digit account rule is preserved, including leading zeros. Both
client and server enforce integer USD cents and the Stripe technical range of
$0.50–$999,999.99; these are not office-approved billing limits.

## Keep HostGator deployment simple

HostGator documents SSH and SFTP access for supported Linux hosting plans, and lists rsync support. Availability, credentials, document root, and port must be confirmed for this specific account. Its documentation lists port 2222 for shared hosting and 22 for VPS/dedicated hosting. cPanel's Git Version Control feature can also deploy selected files if enabled on the account.

For infrequent releases, a small manually invoked upload script is a reasonable starting point. A manually triggered GitHub Actions workflow could run the same deployment later. Neither requires a website framework or frontend build system. Do not configure either until the account's connection details and correct website directory are known.

The deployment should:

- Upload only public site content: `index.html`, `payment-plans/`, and the required portions of `assets/`.
- Exclude `assets/files/` from all uploads, overwrites, and deletion while HostGator remains authoritative for PDFs.
- Preserve unrelated server-managed files, including existing HostGator configuration and certificate paths.
- Keep `.git/`, `.env`, `node_modules/`, `lambda-src/`, `lambda/`, project documentation, and tooling out of the HostGator web upload. Netlify functions are deployed separately to Netlify.
- Preview the file list with a dry run before release. Do not use a blanket mirror/delete operation against the web root. Excluding PDFs from deletion alone is insufficient: stale repository copies must also be excluded from upload.

If using cPanel Git deployment, write a narrow `.cpanel.yml` that copies the intended public files and preserves the separately maintained PDF directory. Do not copy the whole repository into `public_html`.

## PDFs outside the deployment

Four PDFs are currently tracked under `assets/files/`, so existing repository copies may be older than the manually uploaded production files. Do not overwrite HostGator's versions simply because files are tracked. Adding an ignore rule would not stop Git from tracking files that are already committed.

Keep production PDF links at their existing paths and continue uploading replacements manually if that remains convenient. Before deciding to untrack anything, inventory the actual HostGator files, identify the authoritative versions, and back them up. Frequent changes alone do not prevent using Git; separate management is an operational choice here.

Netlify staging needs a separate decision for those documents: either keep an updated staging copy or point its PDF links at the production documents on HostGator. Do not assume Git deployment includes files that only exist on the server. Any staging-specific links should be handled deliberately, without changing where production customers retrieve documents.

## Website and email hosting can be separate

Moving the website to Netlify would not inherently require moving the office's mailboxes. Netlify supports using an external DNS provider for website records, and HostGator documents separate DNS records for email hosting.

This is an optional future choice, not a prerequisite for isolated Stripe tests or upload automation. If considered, inventory DNS first: preserve the actual mail destinations and email authentication records. In particular, an MX record pointing at the root domain, or a mail hostname aliased to that root, can be affected by changing the website's root address. Do not assume leaving MX text unchanged guarantees email keeps working. Plan PDF availability before any website move as well.

## Follow up when work resumes

- [ ] Confirm the deployed frontend-to-payment endpoint relationship.
- [ ] Choose the isolated test endpoint or separate test project approach.
- [ ] Configure matching test keys outside the repository and implement explicit host configuration.
- [ ] Verify payment results and staging-only test requests before using Stripe's test cards.
- [ ] Confirm HostGator SSH/SFTP access, port, and the actual site document root.
- [ ] Inventory and back up current server PDFs; define deployment exclusions.
- [ ] Prepare a dry-run-first deployment command; add manual CI deployment only if useful.
- [ ] Leave DNS and email unchanged unless a hosting move is separately requested.

## Provider references

- [Stripe API keys and sandbox separation](https://docs.stripe.com/keys)
- [Netlify environment variables, scopes, and deploy contexts](https://docs.netlify.com/build/environment-variables/overview/)
- [HostGator SSH access](https://www.hostgator.com/help/article/how-do-i-get-and-use-ssh-access)
- [HostGator SFTP and FTPS](https://www.hostgator.com/help/article/secure-ftp-sftp-and-ftps)
- [HostGator compatible technologies](https://www.hostgator.com/help/article/hg-compatible-technologies)
- [cPanel Git deployment](https://docs.cpanel.net/knowledge-base/web-services/guide-to-git-deployment/)
- [Netlify with external DNS](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/)
- [HostGator website and email DNS records](https://www.hostgator.com/help/article/how-to-point-my-domain-to-hostgator-when-using-dns-elsewhere)

Provider features can change; verify the current documentation and the actual account capabilities when implementing.
