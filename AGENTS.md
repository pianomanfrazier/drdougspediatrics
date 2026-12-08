# Project instructions

## Keep the site lean

- Preserve the static, framework-free design: plain HTML, CSS, and small JavaScript files.
- Keep the single-page main site and existing Payment Plans page. Prefer native HTML controls and semantics.
- Avoid adding frontend frameworks, UI libraries, build pipelines, databases, or customer portals for routine changes.
- Consider lightweight templating only when repeated markup presents a concrete maintenance problem. Keep changes focused on the requested task.

## Read the project records

- Read [README.md](README.md) for the project overview and commands.
- For accessibility or payment work, read [the accessibility audit](docs/accessibility-audit-2026-11-20.md) and [the site update plan](docs/site-update-plan.md).
- For deployment or test credentials, read [the hosting notes](docs/deployment.md). The Netlify payment endpoint also supports HostGator production; isolate test endpoints and keys. Preserve manually maintained HostGator PDFs during uploads, including protection from overwrites by stale repository copies.
- The external report is reconciled in the site update plan, which also tracks repair progress. Do not start the remaining backlog merely because it is documented; follow the user's current request and update the plan as work proceeds.
- Reconcile the external findings with the existing audit before implementing the combined work. Treat the dated audit as historical evidence and verify current behavior.

## Source and build

- Main page: `index.html`. Financing page: `payment-plans/index.html`. Shared frontend code: `assets/`.
- Edit payment-function source in `lambda-src/`. Treat `lambda/` as generated output; regenerate it through the existing build rather than hand-editing bundled code.
- `npm run lambda-build` builds the functions; `npm run lambda-serve` runs their development server. The static pages can be served with a simple local HTTP server.
- Check Node, Netlify, and SDK compatibility when changing backend dependencies.

## Payment requirements

- Preserve customer entry of the office account reference and payment amount, with manual staff reconciliation. Do not imply a balance lookup exists.
- Treat account references as strings, preserving leading zeros. Validate account references and amounts on the server and use integer USD cents.
- Hosted checkout uses server-created Stripe Checkout Sessions. Verify current official Stripe documentation and supported versions when changing this integration. Retain the legacy `payment` endpoint for cached pages until the frontend cutover and cache window are verified.
- Ensure the office reference reaches the underlying payment, not just the Checkout Session. Keep secret keys server-side.
- Verify payment status server-side before displaying success. Handle cancellation, confirmed failure, and an uncertain result separately; prevent accidental duplicate submissions.
- Use Stripe test mode or mocks for verification. Do not submit live payments as a routine test.

## Accessibility and validation

- Preserve keyboard operation, visible focus, accessible names, form labels and errors, zoom, reflow, contrast, and status announcements in relevant changes.
- For dialogs, test initial focus, containment, closing, restoration, and removal of hidden controls from navigation.
- Run checks appropriate to the change. `npm test` runs mocked payment unit/configuration and Chromium tests through Netlify Dev; install its browser with `npx playwright install chromium`. `npm run test:stripe` is a separate opt-in real Stripe test-API suite requiring test keys. Run `npm run lint` for JavaScript, HTML, and CSS.
- For interaction changes, perform focused browser and keyboard checks. Automated accessibility scans supplement manual checks; report any unverified behavior accurately.
- Mark audit findings resolved only after verifying the repair, and record material remaining limitations.

## Public repository

- Keep credentials, patient information, real customer account numbers, and payment records out of code, documentation, fixtures, and screenshots.
- Review external audit reports for confidential content and sharing restrictions before committing them. Preserve actionable findings in a public summary when the full report must remain private.
