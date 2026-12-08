# Hosting and payment test setup

Recorded November 20, 2026. **Historical plan; the local-only payment environment
was implemented December 7. No remote credentials, hosting, or deployments changed.**

## Local payment environment — December 7, 2026

Run `nvm use`, then **`npm run dev:payments`**, and open
**http://127.0.0.1:8001**. The default port avoids the existing static server on
8000. To use another port, set `PAYMENT_DEV_PORT`, for example
`PAYMENT_DEV_PORT=8002 npm run dev:payments`. Stop with Ctrl+C. Restart after
changing credentials; `.env` is read at startup, not served to the browser.

The existing root `.env` supplies `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`) and
`STRIPE_SECRET_KEY` (`sk_test_…`, or a suitably permitted `rk_test_…`). Process
environment values take precedence. Missing/live/mixed key types refuse startup.
The two keys must belong to the same intended Stripe test environment; prefix
checks do not independently establish that they match. No new keys were created,
existing `.env` contents were not changed, and secret values were not printed.

The plain Node server binds only to 127.0.0.1 and serves the site and local routes
from one origin. `/__local/payment-config` returns only the public test settings;
`/__local/payment` accepts only local-origin JSON with a bounded body, a 2–5 digit
account string, test token, UUID idempotency key, and integer USD cents from 50 to
99999999. Those are Stripe's technical charge bounds, not newly approved office
payment policies. It builds the charge description and account metadata on the
server and passes the idempotency key to Stripe. No raw provider errors or payment
records are logged or returned. `.env`, source/tooling, and dependencies are not
served; public assets/PDFs are read only.

The browser selects payment configuration explicitly:

| Page origin | Payment behavior |
| --- | --- |
| HTTP localhost or 127.0.0.1, on the local server's port | Fetch local test configuration; use only the local test endpoint and test publishable key. Show a test notice. |
| The existing HTTPS drdougspediatrics.com, www.drdougspediatrics.com, or drdoug.netlify.app | Retain the existing live publishable key and Netlify payment endpoint. |
| Any other origin, file URL, missing config, or ordinary local static server | Disable payment; never fall back to live mode. |

The local browser blocks repeated attempts while test Checkout is open or a result
is pending/uncertain. Cancellation before token submission unlocks it. Confirmed
declines can be corrected; a lost/unknown result instructs the tester to check the
Stripe test Dashboard before another attempt. Success requires a server-confirmed,
paid test charge matching USD and the expected amount. Local POST redirects are
not followed. These local test results use an accessible status region.

This is a **temporary bridge for the existing legacy Checkout flow**, not the
planned hosted Checkout migration. It uses the installed SDK without changing
versions. Stripe deprecates direct charge creation; replace this testing bridge
alongside legacy Checkout in the next migration task. The existing live function,
its credentials, and its known result-handling defect remain unchanged. There is
no local-to-live toggle, Netlify preview configuration, or remote test deployment.
Any future test Netlify host must be explicitly configured; copying keys alone
will not enable it. References: [Stripe keys](https://docs.stripe.com/keys),
[charge parameters/deprecation](https://docs.stripe.com/api/charges/create),
[token mode](https://docs.stripe.com/api/tokens/object),
[idempotency](https://docs.stripe.com/api/idempotent_requests).

### Verification

- Node 24.18.1; `npm run test:local-payments`: **16 tests passed** using synthetic
  keys, loopback requests, and mocked Stripe calls. Covered key types, host/origin
  rejection, private-file protection, invalid/oversized requests, integer amounts,
  leading-zero references, idempotency propagation, verified results, safe errors,
  explicit production hosts, and local config failing closed.
- Chromium 157/Playwright checks exercised the real local HTTP routes with a
  mocked Stripe backend and blocked external POSTs. Verified test key selection,
  visible test notice, cancellation, success, decline, uncertain-result lock,
  duplicate callback suppression, missing-config rejection, and narrow/desktop
  layouts. No external POST or Stripe payment was submitted.
- Started the server with the existing `.env` on 8001. GET-only checks confirmed
  test configuration, public-only JSON, and 404 for `.env`. Stripe credential
  validity/pairing and actual test-card processing were not verified.
- `npm run lambda-build` passed; generated `lambda/payment.js` matched its prior
  bytes exactly. `lambda-src/`, production environment settings, PDFs, and hosting
  were unchanged. JavaScript syntax/whitespace checks passed.

For manual testing, use only Stripe's [test cards](https://docs.stripe.com/testing)
and synthetic office references, such as a reference with leading zeros. Check the
test notice and that the request targets this local server before submitting.
Do not use real card/patient details. After an uncertain result, check the test
Dashboard before starting over; durable recovery/status lookup comes with the
hosted Checkout migration. Actual Stripe test-card, screen-reader, additional
browser/device, and remote deployment checks remain pending.

`npm test` is still the historical failing placeholder; the focused maintained
suite is `npm run test:local-payments`. Temporary browser evidence is under
`/tmp/drdoug-accessibility-check/local-payment-browser.cjs` and related screenshots.

When uploading future frontend changes to HostGator, include the new
`assets/payment-config.js` with `assets/payment.js` and `index.html`; missing
configuration disables payments. Publish configuration before the consuming
script, or release the files together. Do not upload `.env`, `scripts/`, `tests/`,
or dependencies. The existing PDF upload exclusions below still apply.

## Historical hosting notes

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

The repository's `assets/payment.js` uses a live Stripe publishable key and posts charges to `https://drdoug.netlify.app/.netlify/functions/payment`. The function reads `STRIPE_SECRET_KEY` from its environment. Consequently, a HostGator page using this script also depends on the Netlify backend for real payments.

**Do not replace the existing `STRIPE_SECRET_KEY` with a test key merely because the Netlify frontend is called staging.** That would also affect the production payment endpoint. Netlify's production deploy context refers to the site's primary deployment, not to whether this project informally calls that frontend staging.

Recheck the deployed HostGator script before changing this topology. No account environment values were inspected as part of this documentation work.

## Proposed isolated Stripe tests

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

The current missing `message-box` defect still affects meaningful end-to-end testing. Handle visible and accessible test results as part of this work, with its scope recorded in audit finding 04. Preparing isolated tests does not by itself authorize the full Checkout migration or broader accessibility remediation.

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
