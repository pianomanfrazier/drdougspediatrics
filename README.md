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
For payment work, use the isolated local server instead:

```sh
npm run dev:payments
```

Open **http://127.0.0.1:8000**. The server reads the existing `.env` entries
`STRIPE_PUBLISHABLE_KEY` and `STRIPE_SECRET_KEY`, requires test keys, and exposes
only the publishable key to the browser. The page displays a test-environment
notice. Use `PAYMENT_DEV_PORT=8002 npm run dev:payments` if another port is needed.
An ordinary static server cannot provide test configuration, so local payments
are disabled there rather than falling back to the live endpoint.

Run `npm run test:local-payments` for the focused isolation tests; these use
synthetic keys and mocked Stripe calls. See the
[local payment setup and verification](docs/deployment.md#local-payment-environment--december-7-2026).
This still tests legacy Checkout; the hosted Checkout migration has not started.

`npm test` remains an intentionally failing placeholder. See the
[Node 24 verification record](docs/node-24-verification.md) for checks performed,
remaining dependency advisories, and Netlify runtime limitations.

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
implemented locally. Title/tagline contrast work is deferred. Checkout migration
has not started.

[Payment validation followup](docs/accessibility-repairs-2026-12-06.md#payment-validation-followup)
is implemented locally with the existing 2–5 digit account rule retained; independent retesting remains pending.

## Sections

- Payment with Stripe
- Contact
- Address
- Office and Staff Pics
- FAQ & Resources
- Services & Procedures
