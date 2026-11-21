# Accessibility updates and Stripe migration plan

Recorded November 20, 2026. **Status: deferred pending the external accessibility audit report.**

Combine the external auditor's findings with the [local accessibility audit](accessibility-audit-2026-11-20.md), then implement the agreed repairs and migrate the legacy Stripe integration. The current work records findings and requirements; payment behavior and site implementation remain unchanged.

## Design constraints

- Keep the site intentionally lean: static HTML, CSS, and small JavaScript files with no frontend framework.
- Preserve the single-page design and the existing Payment Plans page.
- Prefer native HTML controls and semantics for accessible behavior. A native dialog and ordinary forms should cover payment entry without a UI library.
- Keep backend work in small Netlify functions. Add dependencies only when they serve a concrete need, such as the supported Stripe server SDK.
- Consider lightweight templating only if duplicated markup becomes a demonstrated maintenance problem. A framework, site generator, or new frontend build pipeline is outside the planned scope.
- Keep staff reconciliation manual. A database, customer portal, and billing-system integration are not required for this migration.

## Reconcile the external audit

- [ ] Review the external report for confidential content and sharing restrictions before adding it to this public repository. Record its date, scope, and actionable findings here; keep the full report private if it is not intended for publication.
- [ ] Map its findings to the local audit's finding numbers, preserving source attribution and avoiding duplicate work.
- [ ] Resolve conflicting findings through reproduction and the applicable accessibility criteria.
- [ ] Add new findings and confirm priorities, including video, document, and third-party checks that remain unverified locally.
- [ ] Update this plan and the audit checklist before implementing the combined changes.

## Preserve the payment workflow

See [hosting and payment test setup](deployment.md) before changing credentials or deployment. The Netlify payment function is also used by the frontend intended for HostGator production; staging tests must use an isolated endpoint and matching test keys.

Customers enter their office account number and the amount they want to pay. The existing billing/payment system does not provide a web integration or balance lookup. Staff use the account reference attached to the Stripe payment to apply it manually to the correct office account.

Preserve that workflow after migration. Do not imply that the entered amount has been checked against an outstanding balance. Treat the account number as a string so leading zeros are preserved. Confirm the office's actual account-number format before retaining the current two-to-five-digit validation rule.

## Proposed Stripe migration

Replace the legacy `checkout.stripe.com/checkout.js` popup and direct `stripe.charges.create` call with server-created Checkout Sessions and Stripe's hosted payment page. Use the current stable, supported Stripe SDK and API version at implementation time; verify Node/Netlify compatibility and record the selected versions then. Updating the SDK alone does not replace the legacy payment flow.

1. Keep a small accessible account-number and amount form on the site.
2. Submit the account reference and amount to a Netlify function. Validate both on the server, convert the amount safely to integer USD cents, and enforce reasonable amount limits. Do not rely on browser validation alone.
3. Create a one-time Checkout Session for the entered amount. Construct the line-item description and reconciliation fields on the server.
4. Return the session URL and redirect the browser to Stripe. Stripe handles card entry, authentication, and payment-decline feedback on its hosted page.
5. Prefer returning customers to a confirmation state on the existing page. Add a separate small confirmation page only if it provides a clear benefit. Retrieve the session server-side and check its payment status before reporting success. A URL parameter such as `success=true` is not evidence of payment.
6. Keep cancellation, confirmed failure, and an unknown outcome after a connection error distinct. Provide accessible status feedback for the portions the site owns, including inability to start checkout or verify a result.

Carry the office account reference explicitly:

| Stripe field | Purpose |
| --- | --- |
| `client_reference_id` | Reconcile the Checkout Session with the office account |
| Session `metadata.account_number` | Include the reference in session records and completion events |
| `payment_intent_data.metadata.account_number` | Attach the reference to the underlying payment, rather than only the session |
| `payment_intent_data.description` | Preserve a readable payment description for staff, subject to verifying the current API behavior |

Session metadata does not automatically copy to the underlying payment. Verify that staff can find the account reference in the actual Stripe payment view or export they use. The reference is reconciliation data, not authentication or proof of the customer's balance.

Use a consistent idempotency key for retries of one session-creation attempt, and prevent repeated form submission while checkout starts. Keep secret keys on the server and use a fixed trusted site origin for return URLs.

For any automated recording or notifications added later, use verified Stripe webhooks, check the payment status, and process duplicate deliveries safely. A return-page visit alone is not a reliable accounting event. The existing manual Dashboard workflow does not require adding an application database merely to support a redirect.

Likely files: `assets/payment.js`, `lambda-src/payment.js`, payment markup in `index.html`, focused CSS changes, and any small function needed to retrieve session status. Review the current function build setup and generated `lambda/` output when updating the SDK. Remove obsolete legacy Checkout loading and frontend key/configuration once the replacement no longer needs them.

## Accessibility work alongside migration

Use the local audit for evidence, source locations, and retest steps. Update its finding statuses as work is completed.

- [ ] Resolve findings 01–04 together: hidden focus targets, modal behavior, validation, and payment results. Replace obsolete result-handling code as part of migration rather than carrying it into the new flow.
- [ ] Resolve findings 05–07: zoom restrictions, contrast, and uncontrolled background motion.
- [ ] Resolve findings 08–14: accessible names, accordion state, frame titles, reflow, the Home link name, hours-table relationships, and the award text alternative.
- [ ] Reconcile landmark/bypass improvements and all manual checks with the external report.

## Validation before release

- [ ] Exercise successful payment, decline/retry, cancellation, session-creation failure, and lost/failed confirmation responses in Stripe test mode.
- [ ] Verify cents conversion, amount limits, leading-zero account references, and server rejection of invalid input.
- [ ] Confirm the office account reference appears on the completed payment in the staff workflow.
- [ ] Check duplicate clicks and request retries; ensure an uncertain result does not tell the customer to pay again without checking.
- [ ] Check any delayed payment methods offered by Checkout, or deliberately limit the offered methods for the initial release. Do not equate a completed session with paid status for every method.
- [ ] Verify any webhook behavior if automatic recording or notifications are implemented.
- [ ] Test keyboard navigation, screen-reader announcements, focus restoration, mobile zoom/reflow, and the external auditor's acceptance criteria.
- [ ] Run an updated accessibility scan and review relevant incomplete results manually.
- [ ] Review production keys, return URLs, and deployment/runtime configuration before release; retain a rollback path.

## Stripe references

- [Legacy Checkout migration](https://docs.stripe.com/payments/checkout/migration)
- [Create a Checkout Session](https://docs.stripe.com/api/checkout/sessions/create)
- [Metadata and propagation between Stripe objects](https://docs.stripe.com/metadata)
- [Hosted Checkout confirmation behavior](https://docs.stripe.com/payments/checkout/custom-success-page?payment-ui=stripe-hosted)

Recheck current documentation when implementation resumes, especially version-specific parameters and deployment requirements.
