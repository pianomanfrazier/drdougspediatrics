# Dr. Doug's Pediatric Dentist Website

This is a super simple static one page website.

To run it for development use something like the live html server in VSCode. Or just open the html page with your file explorer.

## Development

Use the Node 24 release pinned in `.nvmrc` (currently 24.18.1):

```sh
nvm install
nvm use
npm ci
npm run lambda-build
```

Serve the static pages with `python3 -m http.server 8000` or a similar local
server. `npm run lambda-serve` builds, watches, and serves functions on port 9000.
Local payment testing uses `npm run dev:payments` and a Stripe test secret key in
your ignored `.env`. Hosted Checkout collects card details on Stripe's page;
the browser no longer needs a publishable key. Unknown hosts have payments
disabled. See the [current Checkout setup](docs/deployment.md#hosted-checkout-current-setup).

Install the test browser once with `npx playwright install chromium`, then run
`npm test`. This runs the payment/configuration unit tests and mocked Chromium
tests through Netlify Dev. It does not load `.env` or contact Stripe. Individual
commands are `npm run test:payments` and `npm run test:browser`.

`npm run test:a11y` runs the automated accessibility checks separately using
`@axe-core/playwright`. They also run as part of `npm test` / `npm run test:browser`.
Stop any local server on port 8888 first; Playwright starts its own mocked Netlify
Dev instance. No Stripe credentials or payments are needed.

The suite checks WCAG 2.1 A/AA rules on Home and Payment Plans at 320px and 1280px,
the payment dialog's entry/error/review states, all 13 expanded accordion panels,
and mocked success, expired/cancelled, and uncertain payment feedback. Every scan
writes a full `axe-*.json` report under ignored `test-results/` and attaches it to
the test result. Failures list rule IDs, affected selectors, and repair guidance;
the JSON also preserves incomplete results for manual review. For an HTML report,
run `npm run test:a11y -- --reporter=list,html`, then `npx playwright show-report`.

These are **offline first-party regression checks**. External scripts, fonts,
stylesheets, map tiles, and vendor requests are blocked; vendor iframe documents
are replaced by placeholders while their actual parent markup remains scanned.
The CDN-dependent map initialization is omitted. This does not verify Cherry,
OperaDDS, Stripe's hosted UI, Vimeo content, generated Leaflet controls, PDFs,
or contrast across live video frames. The site's locally hosted fonts load
during the scans. Native dialog scans target the active dialog; page scans
cover the rest of the page separately.
The WCAG filter does not include axe's additional best-practice rules. Retain
manual keyboard, screen-reader, zoom/reflow, media, and live-vendor checks;
passing scans do not establish conformance.

December 10 table followup: the initial `scrollable-region-focusable` findings
are repaired. The three named table regions enter the Tab order only while they
overflow, retain native arrow-key scrolling, and use the shared focus outline.
Keyboard regression checks cover scrolling, leaving with Tab, responsive Tab
stops, enlarged text, and the no-JavaScript fallback.

`npm run test:stripe` explicitly reads test credentials, creates/expires test
Checkout Sessions, and creates a $1 test charge to check legacy compatibility.
It is excluded from `npm test`; see the setup and manual release checks in the
hosting notes. The new hosted flow still needs a manual completed test payment.
See the
[Node 24 verification record](docs/node-24-verification.md) for checks performed,
remaining dependency advisories, and Netlify runtime limitations.

## Lighthouse

With the pinned Node version, npm dependencies and Chrome installed, run
`npm run lighthouse`. Set `CHROME_PATH` to your Chromium executable if needed.
The command starts a local server on an available port and runs one mobile
Lighthouse audit each for Home and Payment Plans. Open the two HTML reports
under `.lighthouseci/` for the scores, affected elements and audit details.
The JSON files in the same directory are suitable for comparison between runs.
Each run replaces the previous local reports.

The audits measure accessibility, performance, best practices and SEO. The
pages load their usual external assets and embedded providers, so results can
vary with network conditions and vendor availability. Home uses a static test
payment configuration. The audit only loads the pages and needs no Stripe keys.
Use `npm run test:a11y` for keyboard interactions and payment-dialog states.

The Lighthouse GitHub Actions workflow runs on pull requests, pushes to
`master` and manual dispatch. It retains the reports as workflow artifacts for
seven days. A failed page status, missing page title or missing page language
fails the check. Accessibility scores below 100 produce a warning for review.
The other category scores are reported without thresholds.
See the [Lighthouse CI configuration reference](https://googlechrome.github.io/lighthouse-ci/docs/configuration.html).

## Linting

Run `npm run lint` before committing. It runs all three checks:

- `npm run lint:js`: ESLint recommended rules for browser scripts, function
  source, tests, configuration, and inline HTML script blocks. Generated
  `lambda/` bundles and installed dependencies are excluded.
- `npm run lint:html`: HTML-Validate recommended rules for the site pages,
  including document structure, attributes, and static accessibility checks.
- `npm run lint:css`: Stylelint recommended error checks for stylesheets and
  CSS embedded in HTML, using `postcss-html`. Existing naming and formatting
  conventions are retained. `no-descending-specificity` is disabled because the
  stylesheet groups independent components, such as the contact bar and footer;
  that rule compares their selectors without considering which elements match.

Configuration lives in `eslint.config.cjs`, `.htmlvalidate.json`,
`.htmlvalidateignore`, and `.stylelintrc.json`. Library globals are declared only where used. These are
development tools and do not change the static-site build or add browser code.
For optional JavaScript autofixes, use `npm run lint:js -- --fix` and review the
diff. Linting supplements the payment tests and manual browser/accessibility
checks; it cannot establish WCAG conformance.

VS Code users can install the recommended ESLint, HTML-Validate, and Stylelint extensions
from `.vscode/extensions.json` for the same rules while editing. The ESLint
workspace settings include HTML so embedded scripts and CSS are checked too.

Other repository file types have no dedicated lint command: JSON and TOML
configuration are parsed by their consuming tools, Markdown documentation and
standalone SVG assets receive review, and images/PDFs require visual and
accessibility checks. Inline SVG is part of the HTML input rather than a
separate SVG validation pass. Generated
function bundles are checked through the function build rather than linted.

## Netlify Lambda

There are a couple of small lambda functions to process stripe online payments.

## Planned updates

The site intentionally uses plain HTML, CSS, and JavaScript. Keep it lean and
framework-free; consider templating only if repeated markup becomes a maintenance
problem.

- [Accessibility audit and open findings](docs/accessibility-audit-2026-11-20.md)
- [Accessibility remediation and Stripe Checkout plan](docs/site-update-plan.md)
- [Auditor handoff checklist](docs/audit-handoff-checklist.md)
- [Hosting, isolated Stripe tests, and PDF deployment notes](docs/deployment.md)

The external assessment has been reconciled with the local audit in the update
plan (December 6, 2026). The plan maps all 26 issues, payment migration,
document/vendor work, and release checks. Node 24 preparation is complete, and the
[first accessibility repair batch](docs/accessibility-repairs-2026-12-06.md),
[accordion followup](docs/accessibility-repairs-2026-12-06.md#accordion-followup),
[map followup](docs/accessibility-repairs-2026-12-06.md#map-followup),
[reflow followup](docs/accessibility-repairs-2026-12-06.md#reflow-followup),
[contrast followup](docs/accessibility-repairs-2026-12-06.md#contrast-followup),
[background-video followup](docs/accessibility-repairs-2026-12-06.md#background-video-followup), and
[payment-dialog followup](docs/accessibility-repairs-2026-12-06.md#payment-dialog-followup) are
implemented locally. [Title/tagline contrast and sizing](docs/accessibility-repairs-2026-12-06.md#title-and-tagline-followup)
are also repaired locally as of December 8. Hosted Checkout migration is
implemented on the `hosted-stripe-checkout` branch, awaiting manual verification
and deployment.

[Payment validation followup](docs/accessibility-repairs-2026-12-06.md#payment-validation-followup)
is implemented locally with the existing 2–5 digit account rule retained; independent retesting remains pending.

[Payment-result feedback](docs/accessibility-repairs-2026-12-06.md#payment-result-followup)
is also repaired locally using the existing Checkout integration. Deploy the
updated Netlify function before uploading the frontend; see the release notes in
[deployment documentation](docs/deployment.md#payment-result-repair-release-order).

## Sections

- Payment with Stripe
- Contact
- Address
- Office and Staff Pics
- FAQ & Resources
- Services & Procedures
