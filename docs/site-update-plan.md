# Accessibility remediation and Stripe Checkout plan

Updated December 8, 2026. **Status: first accessibility repair batch, accordion, map, reflow, contact-bar contrast, motion, uniform focus, payment-dialog, validation, legacy payment-result, and title/tagline contrast and sizing followups implemented locally. Hosted Checkout is implemented locally on the hosted-stripe-checkout branch; deployment and final manual payment checks remain pending; independent retesting has not started. No assessor-confirmed closures yet.**

Node 24 preparation was subsequently completed locally on December 6; see the
[verification record](node-24-verification.md). Accessibility repair progress is
recorded below; remaining repairs, deployment, manual hosted payment checks, and
independent retesting are still pending. Hosted Checkout implementation resumed
on December 8 at Ryan's request; the current implementation and release checks
are recorded in [the hosting notes](deployment.md#hosted-checkout-current-setup).

December 7 testing followup: local Netlify Dev configuration, maintained mocked
browser tests, and an opt-in Stripe test-API suite are implemented separately
from the Checkout upgrade. See [local test instructions](deployment.md#local-automated-payment-tests).
Mocked coverage does not replace real Stripe popup or assistive-technology checks.

Address the external WCAG 2.1 AA assessment and the [November 20 local audit](accessibility-audit-2026-11-20.md) together. Replace legacy Stripe Checkout while repairing payment entry, validation, and feedback. Preserve the static single-page main site, Payment Plans page, plain HTML/CSS/JavaScript, and small Netlify functions. No frontend framework, customer portal, billing integration, or database is needed for the proposed manual reconciliation workflow.

## Assessment scope and evidence

December 8 Checkout followup: the hosted payment item's description now includes
“Payment for account” followed by the entered office reference, preserving leading
zeros. This supports review of the payment details; it does not close an additional
audit finding. Source-level verification covers the description; deployed Stripe
display still needs a fresh Checkout Session after deployment.

RSI Security tested Home, Payment Plans, and three patient PDFs on November 19, 2026, with developer payment-flow confirmation dated November 20. The report is marked confidential: keep the original and detailed evidence outside this public repository. This plan paraphrases actionable findings without reproducing report pages or contact details. Recommendations in the report are evidence for planning, not authorization to contact vendors, deploy, or change accounts.

| Measure | Reported total |
| --- | --- |
| Individual issues | 26 |
| Priority 1 issues | 22 |
| Priority 2 issues | 4 |
| WCAG 2.1 A/AA criteria met | 21 |
| Criteria not met or partly met | 19 |
| Criteria not applicable | 10 |

Issues and criteria are different counts: a repair can address several criteria, and one criterion can have several issues. The identifiers run from ADA-001 through ADA-027 with **no ADA-005**. Preserve the assessor's IDs. The PDF does not contain the complete 50-criterion results matrix; obtain it with the retest evidence rather than inventing individual pass records.

Planning review inspected repository revision `1cc9b27`: zoom restrictions, opacity-only dialog hiding, legacy Checkout, direct Charges API, missing result element, accordion-state omissions, and other cited markup/CSS remain present. This was source inspection, not a new browser audit. The web tool retrieved live Home text; direct source comparison was unavailable in this environment and the live Payment Plans fetch failed. Verify production parity, current widgets/PDFs, and interactions before implementation and release. An unavailable fetch is not evidence of an accessibility failure.

The external benchmark is WCAG 2.1 AA. Retain additional local WCAG 2.2 observations as engineering checks without silently changing the assessment benchmark or its issue count.

### December 22 retest follow-up

The confidential retest confirmed 23 findings from the initial assessment and
reported two new first-party findings. ADA-028 extends local finding 01 to
include focus-indicator contrast on the scrolling Back to top link. ADA-029
extends local finding 04 to cover status feedback when a cancelled Stripe
Checkout reopens the payment dialog. The retest records vendor findings against
the versions tested. See the vendor notes below for subsequent local changes.

- **ADA-028 — WCAG 1.4.11.** Back to top has a white inner focus ring and a
  dark outer ring so the indicator remains visible over varied backgrounds.
- **ADA-029 — WCAG 4.1.3.** A verified cancellation is shown inside the reopened
  dialog and included in the accessible description of the first focused field.
  The dialog retains the amount for a retry and clears the message on a normal
  open. The page also retains the result after the dialog closes.

Both repairs are local. See the [retest checklist](audit-handoff-checklist.md#december-22-retest-follow-up)
for verification and remaining checks. Keep the confidential report outside the
public repository.

## Complete issue crosswalk

Maintain the [auditor handoff checklist](audit-handoff-checklist.md) alongside
implementation so the final release can be handed over with plain-language
changes, report IDs, WCAG mappings, and outstanding retest checks.

Use the current repair status below with this crosswalk; issues not listed there
remain **open**. “Local” means finding numbers or additional-review letters in the
historical audit. Ryan owns code/deployment; the office owns document sources and
vendor accounts, with technical support from Ryan.

| External ID | Priority | Repair and acceptance condition | Owner / batch | Local overlap |
| --- | --- | --- | --- | --- |
| ADA-001 | P1 | Allow Home zoom; verify pinch zoom and enlarged layout. | Ryan / pages | 05 |
| ADA-002 | P1 | Allow Payment Plans zoom; verify widget and Home link at enlargement. | Ryan / pages | 05 |
| ADA-003 | P1 | Name informational/reviews frames distinctly; remove decorative background from assistive navigation. Check all 10 frames, including collapsed panels. | Ryan / semantics | 10 |
| ADA-004 | P1 | Name social links and payment close button; hide decorative SVGs from assistive technology. | Ryan / semantics + payment | 08 |
| ADA-006 | P1 | Put all 13 accordion buttons inside headings; synchronize expanded state and panel visibility. | Ryan / semantics | 09 |
| ADA-007 | P2 | Add day row headers and time-period column headers to hours; verify table navigation. | Ryan / semantics | 13 |
| ADA-008 | P1 | Add visible field-specific payment errors, invalid state, associations, and first-error focus. | Ryan / payment | 03 |
| ADA-009 | P1 | Explain account syntax and USD amounts before entry; retain help when errors appear. | Ryan / payment | 03 |
| ADA-010 | P1 | Describe award, office-building, and family photos; remove misleading family-photo tooltip. | Ryan / semantics | 14; external adds two photos |
| ADA-011 | P1* | Correct Cherry image alternative/decorative treatment and verify rendered widget. | Office + Cherry / vendors | D; external confirms failure |
| ADA-012 | P1 | Make errors understandable without color; verify error text/border contrast. | Ryan / payment | 03, 06 |
| ADA-013 | P1 | Give top contact links reliable contrast across video frames and viewports. | Ryan / pages | 06 |
| ADA-014 | P1 | Add visible working background-video pause/resume control, or replace with a static image. | Ryan / pages | 07 |
| ADA-015 | P1 | Remove closed-dialog and invisible back-to-top controls from navigation; focused controls must be visible. | Ryan / pages + payment | 01 |
| ADA-016 | P1* | Remove invisible Cherry focus stops or provide visibility and a clear indicator. | Office + Cherry / vendors | D; external confirms failure |
| ADA-017 | P1 | Use a named modal with initial focus, containment, Escape/Close, inert background, and focus restoration. | Ryan / payment | 01, 02 |
| ADA-018 | P1 | Repair current New Patient PDF: tags, reading structure, language, meaningful title; verify PAC and screen-reader use. | Office / documents | C; live/repository discrepancy |
| ADA-019 | P1 | Repair Medical History PDF: five graphics' alternatives/decorative roles, reported structure errors, and title. | Office / documents | C; external supplies details |
| ADA-020 | P1 | Repair Small Smiles PDF: tags, structure, language, title, decorative image treatment; verify PAC and reading order. | Office / documents | C |
| ADA-021 | P1 | Ensure Payment Plans link's accessible name includes visible “Home.” | Ryan / pages | 12 |
| ADA-022 | P1 | Strengthen payment field boundaries and close icon, including focus/error states. | Ryan / payment | 06; external adds close icon |
| ADA-023 | P1* | Repair OperaDDS rating, badge, and date contrast through settings/provider update; measure rendered colors. | Office + OperaDDS / vendors | D; external confirms failure |
| ADA-024 | P2 | Name map marker/popup close control; verify keyboard operation and close-icon contrast. | Ryan / map | 08, 06 |
| ADA-025 | P2 | Replace faint Payment Plans Home focus indicator and measure contrast. | Ryan / pages | New external finding |
| ADA-026 | P2 | Provide equivalent single-pointer map functionality; remove required two-finger interaction or add equivalent controls. | Ryan / map | New external finding |
| ADA-027 | P1 | Wrap section menu at 320 CSS pixels/400% zoom; all links visible without horizontal menu scrolling. | Ryan / pages | 11; external emphasizes menu |

*The vendor section does not explicitly label its three issues. Schedule ADA-011, ADA-016, and ADA-023 as P1: this reconciles the stated 22 P1 total with the four explicitly labeled P2 items (007, 024, 025, 026). Confirm this attribution with the assessor. There are 20 first-party code issues, three document issues, and three vendor issues. ADA-004 and ADA-015 span multiple batches and need all affected controls verified before closure.*

## Reconcile differences and retain local findings

### Current repair status — December 6

The [first batch verification record](accessibility-repairs-2026-12-06.md) preserves
the specific checks and limitations. These changes have not been deployed as part
of this batch. “Verified locally” refers to the stated first-party checks, not an
independent conformance determination or complete assistive-technology coverage.

| IDs | Current status |
| --- | --- |
| ADA-001, ADA-002 | Zoom restrictions removed; 2× emulated page scaling checked. Actual phone pinch zoom and enlarged-layout acceptance remain pending. |
| ADA-003 | Parent-frame names verified locally for all nine informational/reviews frames, including opened panels; decorative background excluded from the local accessibility tree. Third-party player internals remain unverified. |
| ADA-006 | All 13 heading/button relationships, expanded states, hidden panels, keyboard behavior, and narrow layouts verified locally. Screen-reader speech and independent retest remain pending. |
| ADA-007 | Table headers implemented, with closed days explicit in both time periods; native header roles verified locally. Screen-reader table navigation remains pending. |
| ADA-014 | Background-video stop/play control implemented locally; static reduced-motion/no-JavaScript fallback. Play restarts the player. Keyboard, preference, and responsive checks verified with external playback excluded; live-video/device and auditor retests pending. |
| ADA-010 | Three photo alternatives checked against the images and browser names; misleading family tooltip removed. Verified locally. |
| ADA-013; local 06, partial | Contact-bar translucent backing provides at least 5.05:1 text contrast alone; darkest rendered test measured 7.66:1 with the existing overlay. Hover/focus, narrow layouts, enlarged text, spacing, and simulated video extremes verified locally. Title/tagline design changes reverted and that local contrast work deferred at Ryan's request. Payment/vendor contrast and live-site/device retests remain open. |
| ADA-021, ADA-025 | Home name, keyboard activation, and dark focus outline verified locally. |
| ADA-024, ADA-026 | Map names, native popup close button, focus restoration/indicators, zoom, touch gesture removal, and the office-provided Google Maps link verified locally, including touch emulation and narrow layouts. Desktop mouse dragging is retained. Real-device/screen-reader, live-tile, and external-destination retests remain pending. |
| ADA-027; local 11 | Menu and header/footer email wrapping verified locally from 320–1600 CSS pixels, with no document/menu overflow. Removed global overflow hiding and accommodated rotated media. Keyboard navigation, 200% root text sizing, and increased text spacing checked. Actual browser zoom, real-phone, and live-embed retests remain pending. |
| ADA-004 | Social links and native payment close button named; decorative control icons hidden. Browser names, keyboard behavior, and focused scans verified locally; screen-reader/live retest pending. |
| ADA-015, ADA-017 | Native named dialog, initial account focus, background inertness, forward/reverse focus containment, Escape/Close restoration, and closed-control hiding verified locally. Legacy Stripe handoff mocked only; actual test-mode, screen-reader, and device checks pending. |
| ADA-012, ADA-022 | Explicit non-color error text and stronger normal/error field boundaries implemented and checked locally. Error text 6.82:1 on dialog; normal boundaries 3.85:1 on dialog/4.19:1 on white. Live/device retests pending. |
| ADA-008, ADA-009 | Form submission, error associations/invalid states, first-error focus, correction clearing, required fields, and USD help prepared and checked locally. Account instructions/error guidance now explain the existing 2–5-digit rule, retained at Ryan’s direction December 7. Independent retest pending. |

- **Reflow:** the report describes general reflow positively but fails the horizontal menu. Local finding 11 also recorded clipped header/footer email text. The [reflow followup](accessibility-repairs-2026-12-06.md#reflow-followup) repairs both and removes global overflow hiding. Retain actual browser-zoom and device checks before closure.
- **Contrast:** the [contrast followup](accessibility-repairs-2026-12-06.md#contrast-followup) repairs the reported contact bar. Title/tagline changes were reverted and their local contrast repair deferred at Ryan's request. Payment controls/errors and vendor contrast also remain open; retain live-page checks across video frames and viewports. Normal text needs 4.5:1; qualifying large text and required control boundaries/icons need 3:1.
- **Results:** both reviews identify the absent `message-box`. The report treats absent status messages as 4.1.3 not applicable, rather than an extra failure. The [December 7 legacy result repair](accessibility-repairs-2026-12-06.md#payment-result-followup) now supplies visible status feedback, verified backend outcomes, and conservative retry blocking without the Checkout migration. Mocked tests pass; real test-mode, screen-reader, and deployed checks remain pending. Do not inflate the external issue count.
- **PDF versions:** local inspection found a tagged repository New Patient form; the external assessor found an untagged, newer live form. Both can be correct. Inventory HostGator and editable sources before replacing anything.
- **Media:** retain the external evidence of accurate captions for eight speech videos; verify captions remain usable and check meaningful visual information/audio description where applicable. Local media checks were incomplete; caption-track presence alone proves little.
- **Other local improvements:** add appropriate landmarks/bypass navigation and reduced-motion support while changing those areas. These are not new external IDs. A reduced-motion preference does not replace a pause control for other visitors if autoplay continues.

## Delivery sequence and effort

December 10 hero-video sizing repair: the player now covers the actual hero
container rather than the viewport. After a remaining strip was reported in
Firefox at 320px, the initial container-unit approach was replaced with measured
pixel dimensions, a ResizeObserver on the hero, and a window-resize listener.
Both dimensions retain 16:9 proportions and round outward to avoid fractional
gaps. Local Chromium and Firefox checks covered 320–1920px widths and 320px with
200% root text sizing, keyboard pause/play, focus retention, and reduced-motion
fallback. Live Vimeo was also inspected in Firefox at 320px; the exact reported
strip was not reproduced in the test browser. User-browser/deployment confirmation
remains pending. This is a regression repair, not another report finding.

December 8 title/tagline update (supersedes the December 6 deferral above):
Ryan requested a stronger overlay, darker text, and larger mobile typography.
The gray video overlay now has 0.75 opacity. The initial `#111` title/tagline
was subsequently softened to the existing charcoal `#303636`, with desktop
sizes reduced to 4em/2.5em; mobile retains 2.2em/1.5em. All these sizes qualify
as large text. Rendered background extremes verify at least **3.47:1** contrast, exceeding the
3:1 large-text requirement for this portion of local finding 06. Title/tagline
wrapping, scalable line spacing, increased text spacing, 200% root text sizing,
and contact-link keyboard operation were checked locally. Normal layouts fit at
11 widths from 320–1920 CSS pixels. At 320px combined with 200% root text sizing,
the title/tagline fit but unrelated page content still produces a 522px document;
the original hero styles reproduce the same overflow. Retain this limitation for
reflow followup. Actual browser zoom, real devices, live video, and independent
retest remain pending. See the [verification record](accessibility-repairs-2026-12-06.md#title-and-tagline-followup).

Allow approximately **6–10 working days of development and verification**, spread over two to three calendar weeks after implementation starts. This is an estimate; older function tooling, document remediation, and vendor turnaround may extend it. Start office/vendor work on day one. Track first-party completion separately from closure of all 26 issues.

December 8 contact-bar refinement (supersedes the December 6 white-backing design
for ADA-013/local 06): the bar is transparent, with `#1a1a1a` contact text and
focus-ring color over the shared 0.75 gray video overlay. Rendered background
extremes verify at least **4.91:1** text contrast, exceeding 4.5:1; normal layouts,
text enlargement/spacing, and contact keyboard checks pass locally. This depends
on retaining the shared overlay. See the [transparent-bar record](accessibility-repairs-2026-12-06.md#transparent-top-bar-followup)
for evidence and remaining deployment/live-video/device/independent checks.

December 8 video-control placement: the existing circular button is now aligned
at the contact row's far right, with separate space for wrapping contact links.
Responsive layouts, contact-to-button Tab order, Enter/Space operation, focus
retention, and reduced-motion behavior pass locally. See the [placement record](accessibility-repairs-2026-12-06.md#right-aligned-video-control-followup);
ADA-014/local 07 still require live-video/device and independent retests.

| Sequence | Deliverable | Completion gate |
| --- | --- | --- |
| 1. Baseline, day 1 | Reproduce barriers on current hosts; inventory PDFs; office obtains sources, PAC details, and provider responses. Record deployment configuration privately. | Authoritative files and isolated test setup identified; no production payment submissions. |
| 2. Page repairs, days 1–3 | Zoom, menu/contact wrapping, contrast, motion, focus, social/frame/image names, accordions, hours, Home link, map, landmarks. | Focused keyboard, screen-reader, contrast, and zoom checks on both pages. Can release independently if payment work takes longer. |
| 3. Checkout migration, days 3–6 | Accessible dialog/form, hosted Checkout, validation, reference propagation, retry protection, cancellation, verified results. | Supported runtime/build, isolated payment tests, staff reconciliation review. |
| 4. Documents/vendors, from day 1 | Office repairs forms and pursues widget fixes; Ryan verifies replacements/settings or alternatives. | PAC plus manual document checks; actual rendered widget retest. External turnaround remains unknown. |
| 5. Integration/release, days 7–10 | Complete browser/payment checks, per-ID evidence, controlled release and rollback preparation. | All first-party checks pass; unresolved external barriers explicitly recorded. |
| 6. Independent retest | Office arranges RSI retest of pages, PDFs, and new payment flow. | Assessor confirms repairs and reconciles remaining findings. |

Day ranges overlap and should be adjusted after reproduction. The report's suggested remediation window is not a determination of a legal deadline for this practice; this plan does not establish regulatory applicability.

## Stripe: customer experience

1. A native **Make a Payment** button opens a labeled native `<dialog>`. Set initial focus inside, contain keyboard navigation, allow Escape/Close, make the background inert, and restore trigger focus on closing. Closed controls are absent from navigation. Check dialog scrolling with mobile zoom/software keyboard.
2. Keep manual entry of office account reference and USD amount. Explain that no balance lookup exists. Preserve leading zeros by treating the reference as a string; confirm actual account syntax before retaining the old two-to-five-digit rule.
3. Use a real form with Enter submission, persistent format help, visible field errors, `aria-invalid`, associated descriptions, and first-error focus. Accept ordinary amounts such as `100`, `100.5`, and `100.50`, normalize for review, and explain unsupported formats. Reject zero, negative, excessive, or malformed amounts.
4. Show reference and formatted amount before leaving, with **Continue to secure payment** and a brief redirect explanation. Keep amount/quantity fixed in Checkout. Stripe hosts card entry, authentication, and decline/retry feedback. Use server-created Sessions and redirect to the returned URL, following [Stripe's legacy Checkout migration guide](https://docs.stripe.com/payments/checkout/migration).
5. Configure a cancel return that reopens payment entry for correction. Keep values only for the current tab/attempt as needed; do not put reference or amount in return URLs. Changed inputs need a new attempt and protection against unintentionally reusing the old Session. Returning/canceling is not proof of payment failure; verify an uncertain existing attempt before allowing another payment.
6. On payment return, display **checking payment** and retrieve status server-side. Announce success only after verified paid status. Distinguish confirmed failure, unpaid/canceled/expired, processing, and unknown/unavailable results. Offer recheck/contact assistance for uncertainty without encouraging immediate repayment. Put status/error regions in the page before updating them. See [Stripe confirmation guidance](https://docs.stripe.com/payments/checkout/custom-success-page?payment-ui=stripe-hosted).

## Stripe: implementation requirements

- Validate account reference and decimal amount server-side; convert safely to integer USD cents and enforce office-approved limits. Validate JSON, request size, and methods. Do not trust browser descriptions, totals, or redirect origins.
- Configure trusted staging/production return URLs and explicit allowed origins, including HostGator cross-origin preflight handling. Add appropriate repeated-creation limits; CORS alone is not abuse prevention. Return safe validation/operational errors without raw Stripe internals.
- Use one stable idempotency key per creation attempt, including retries after a lost response. Disable duplicate submission while pending. Do not generate a fresh key per retry. Input changes/new intentional attempts need a new key and safe handling of any prior session. Test double clicks, reload, back navigation, cancellation/editing, and recovery.
- Store only minimal current-tab attempt data needed for recovery and clear it after terminal outcomes. Keep sensitive data out of logs, fixtures, and screenshots.
- Add a small server-side status function. Validate the identifier and bind the Session to its originating attempt with a suitable opaque token. Return minimal status/amount data without caching or exposing unnecessary payer details. Check intended mode/purpose, USD amount, and `payment_status`; a success URL parameter or Session `status=complete` alone is insufficient.
- Initially support card payments and supported card wallets after testing. Defer delayed payment methods unless pending/failure states are implemented. Stripe can handle declines within Checkout; network loss must not become an invented final failure.
- Remove obsolete browser token/Charges handling, legacy Checkout script, and unused browser keys/configuration after cutover. Direct hosted URL navigation need not retain a publishable key.

Carry the office reference on the payment as well as the Session:

| Stripe field | Purpose |
| --- | --- |
| `client_reference_id` | Session reconciliation |
| Session `metadata.account_number` | Session records/events |
| `payment_intent_data.metadata.account_number` | Underlying payment reconciliation |
| `payment_intent_data.description` | Human-readable payment reference for staff |

Session metadata does not automatically propagate to the payment; set nested PaymentIntent fields explicitly. Verify the reference, including leading zeros, in the actual Dashboard/export workflow staff use. Add no unnecessary patient/treatment details. See [Stripe metadata propagation](https://docs.stripe.com/metadata).

Staff continue applying verified Stripe payments manually. The return page confirms status to the customer; it does not update a ledger or trigger fulfillment. If automated recording, notifications, or fulfillment is added, first implement signed webhooks and duplicate-event handling: Stripe documents that customer return is not a reliable fulfillment trigger. No such automation is required for the proposed manual workflow.

### Versions and build compatibility

Official sources checked December 6, 2026 list API **`2026-11-18.endive`** and stable **`stripe-node` 23.2.0**. Pin the tested API explicitly and lock the selected SDK; recheck releases/changelogs when implementation begins. Do not change the account-wide default API solely for this migration. Sources: [API versioning](https://docs.stripe.com/api/versioning), [SDK release](https://github.com/stripe/stripe-node/releases/tag/v23.2.0).

The SDK declares Node **20 or newer**. The Node preparation task has now pinned
**24.18.1** for local development and Netlify builds, and verified the existing
function build after compatible tooling/security updates. The deployed function
runtime remains to be checked. The installed Stripe SDK is still **11.5.0**;
testing the new SDK and Checkout integration remains migration work. The legacy
build tooling also has remaining advisories; plan its replacement as a focused
follow-up rather than treating the dependency audit as clean. No frontend pipeline
is needed. Source: [SDK runtime requirement](https://github.com/stripe/stripe-node/blob/v23.2.0/package.json).

Edit `lambda-src/`, update package/lockfile and runtime configuration as needed, and regenerate `lambda/` with the supported build; never hand-edit bundled functions. Likely frontend changes are payment markup in `index.html`, `assets/payment.js`, and focused shared CSS. Add only the small server helpers actually required.

### Test isolation and cutover

Follow [hosting and payment test notes](deployment.md). Their earlier publishable-key examples apply to legacy token checkout; the new pure hosted redirect may not need a browser key.

- The Netlify `payment` endpoint is a live HostGator dependency. Keep its live secret/behavior intact while testing.
- Prefer a separate test Netlify project for the runtime/SDK migration so a build change cannot replace the live backend. A separate test function is acceptable only with demonstrated code, credential, and deployment isolation. Use test secrets only, fail closed if missing, and never fall back to live credentials.
- Explicitly select endpoints for known hosts, label staging as test mode, and reject unknown-host payment configuration. Never use a browser toggle to activate live payments.
- Deploy new production Session/status endpoints before switching HostGator frontend assets. Keep legacy endpoint support briefly for cached pages, then retire it after cutover checks. Keep new status endpoints available for already-created Sessions during rollback. Version assets where needed to prevent mixed releases.
- Back up the existing frontend/function release, confirm configuration privately, and release the tested pair. Verify staging traffic goes only to test endpoints; no routine live payment tests.

## Patient PDFs

December 11, 2026 — ADA-018, ADA-019, ADA-020 and local finding C. The
[editable Word files](patient-forms/) and the three linked repository PDFs were
updated using the supplied Word files as the approved wording. The New Patient
packet includes the supplied HIPAA authorization and financial options, and the
Small Smiles terms follow the supplied sign-up sheet. All three are still
print-and-fill forms.

- **ADA-018:** Rebuilt the registration and policies with headings, numbered
  and bulleted lists, and column headers for the patient and Medicaid tables.
- **ADA-019:** Replaced the five decorative layout shapes and rebuilt the
  condition checklist so each of the 77 entries reads with its own Yes/No prompt.
  Restored the split condition labels and corrected the “Heart Attach” typo.
- **ADA-020:** Removed the decorative smiley and divider. Tagged the enrollment
  table's column headers and both the row and column headers in the rate tables.

All three PDFs passed veraPDF 1.30.4's automated PDF/UA-1 checks. Local review
covered the English language and title metadata, tag order, heading levels,
table headers, page renders, and signature lines. PAC, human screen-reader
checks, independent retesting, and HostGator upload are pending. Confirm what
completion assistance the office can offer for these print forms.

For future edits, save changes in the Word source and export with document
structure tags enabled, using LibreOffice Writer's PDF/UA option or Word's
tagged PDF export. The first cell of each data row in the two Small Smiles rate
tables was assigned row-header scope after export. Verify that scope after each
export and restore it in the PDF table editor if needed. Check the exported
files again before release.

The office owns current editable sources and approved wording; Ryan supports checks/links/uploads. Use the latest office-approved sources for future revisions.

1. Inventory/back up actual HostGator PDFs and Word/Acrobat sources. Compare privately; the report identifies a newer live New Patient form than the repository version.
2. Repair source headings, lists/tables, reading order, image alternatives/decorative roles, title, and English language. Export Word PDFs with document structure tags enabled, not Print to PDF. Exporting alone does not establish accessibility.
3. Use detailed PAC results to repair Medical History graphics/structure and inspect the complete document.
4. Run PAC on all three replacements and manually inspect reading order, headings/tables, images, zoom, title, language, and instructions with a screen reader. Record any remaining PAC findings and their manual disposition.
5. Confirm an accessible completion route for these print-and-fill forms, such as office assistance by phone/at the visit. If independent digital completion is required, consider accessible fillable versions. A patient-data collection backend is outside this incidental repair.
6. Upload verified replacements at existing links, verify downloaded live files, then deliberately synchronize approved repository/staging copies. General deployment must exclude `assets/files/` from upload, overwrite, and deletion; PDF replacement is a separate explicit operation.

The inactive breach-notice PDF is outside the three-document assessment scope. Preserve it and reassess if linked publicly again.

## Vendors and fallback decisions

These are proposed office actions; no messages have been sent:

- **Cherry:** the Payment Plans page uses Cherry's supplied image-free settings with the site's existing colors, Roboto body text, and Catamaran headings. On the local page at 320px and 1280px, Chromium loaded the vendor widget, showed the calculator, explanation, and FAQ, and found no hero image. The initial Tab sequence had no hidden or offscreen focus targets in these checks. Analytics was mocked. Confirm ADA-011 and ADA-016 in the deployed widget, including visible focus and the other calculator, language, and navigation states.
- **OperaDDS:** inspect rating/badge/date color settings; otherwise request a provider correction and current VPAT/ACR for ADA-023. Measure rendered output. Naming the parent frame does not fix internal contrast.
- **RSI:** obtain detailed PAC reports/screenshots and the criterion matrix through the office's existing channel; clarify vendor priorities and arrange retest after release.

If barriers persist, consider accessible first-party information and clearly named links in place of an embed, or a replacement provider/presentation. Verify destination accessibility and equivalent functionality before closure. A phone number alone does not establish full equivalence. Use supported settings/markup repairs where possible; cross-origin frame internals need a provider change or replacement.

Record residual barriers explicitly. Do not claim entire pages conform by simply adding “except third-party widgets”: WCAG includes full pages and complete processes. Discuss accurate scope and any partial-conformance statement with the assessor. Sources: [WCAG conformance requirements](https://www.w3.org/TR/WCAG21/#conformance-reqs), [third-party partial conformance](https://www.w3.org/TR/WCAG21/#statement-of-partial-conformance-third-party-content).

## Verification and closure

Lighthouse now audits Home and Payment Plans on pull requests and pushes to
`master`. The same mobile audit runs locally with `npm run lighthouse`.
The reports include externally hosted content that loads during each visit.
Use them alongside the keyboard and axe tests when preparing retest evidence.
The README describes the checks and report locations.

December 10 performance followup. The pages now serve the existing fonts and
Normalize CSS locally. Home defers the map and lower embeds and uses WebP for
the hero, office exterior, and hospital photos. Across three mobile Lighthouse
runs per page before and after, median performance rose from 96 to 100 on Home
and 77 to 82 on Payment Plans. These measurements used the local static server.
The 320px browser check covered reduced motion, hero playback and pause, map
popup keyboard controls, and directions with the map CDN blocked. The Diagnostic
Tools accordion loaded its Vimeo frame, but Vimeo restricted playback on the
test connection. HostGator timings and that video's playback need a live recheck.

The hero now requests adaptive playback capped at 540p when playback starts at
viewport widths up to 768px. Wider viewports request 720p. A local Chrome check
with live Vimeo confirmed 540p at 390px and 720p at 1280px. Keyboard pause and
play, resizing during playback, and the reduced-motion photo fallback passed.

The Small Smiles Club link now names the sign-up form. All
lazy-loaded homepage images declare their source dimensions. The local
Lighthouse link-text and image-dimensions checks passed. Lighthouse still
reported third-party cookies from the OperaDDS reviews and Vimeo embeds.

December 10 automated accessibility followup: `@axe-core/playwright` is integrated
with the mocked Playwright suite (`npm run test:a11y`, also included in `npm test`).
It scans WCAG 2.1 A/AA rules on both page shells at 320px/1280px, payment entry,
validation and review, all 13 opened accordion panels, and mocked payment-result
states. Full JSON reports preserve violations and incomplete/manual-review items.
Vendor documents, CDN assets/fonts, generated map controls and PDFs remain outside
this offline suite; see README for the exact scope. No audit closure is implied.

**New verification followup:** the initial 320px Home scan flags all three
horizontal table wrappers with `scrollable-region-focusable`: keyboard users need
to be able to reach and scroll these regions (WCAG 2.1.1). This supplements
table/reflow work (ADA-007/027 and local 11); it is not an additional numbered
external report issue. The initial test failure is preserved in the record below;
the repair is recorded in the subsequent followup.

Verification on December 10 under Node 24.18.1: lint and all 24 payment/configuration
unit tests passed. The complete browser run on port 8888 passed 34 of 35 tests:
all 25 existing payment tests and nine of the ten new accessibility cases passed.
The remaining failure is the three table scroll regions in the 320px Home scan;
no rules were disabled or violation baselines added. Incomplete contrast results
remain in the JSON reports for manual review. No real Stripe requests were made.

December 10 table-scrolling repair: all three wrappers are named native sections
with an HTML `tabindex="0"` fallback. The small `assets/tables.js` script removes
Tab stops when content fits and observes wrapper/table resizing and font loading
to restore them when scrolling is needed. Native arrow-key scrolling and the
existing teal focus ring are retained; no custom key handling is added. Chromium
checks now pass for the previously failing axe scan, keyboard entry/exit and
scrolling in both directions, responsive Tab stops, enlarged text and disabled
JavaScript. Live deployment and screen-reader checks remain pending.

Post-repair verification on December 10: `npm run lint` and `npm test` passed
under Node 24.18.1: all 24 unit/configuration tests and all 37 Chromium browser
tests, including the 12 accessibility/keyboard cases. No axe rules were disabled
and no violation baselines were added. The original table failure is repaired;
other incomplete/manual checks remain outside this pass.
The two table keyboard tests also passed in Firefox, including the
no-JavaScript fallback.

`npm test` runs the maintained mocked payment unit/configuration and Chromium
checks through Netlify Dev. `npm run test:stripe` separately exercises the real
Stripe test API with test credentials; it is excluded from routine runs. Run
`npm run lint` and the function build under the selected runtime, and retain
manual browser/assistive-technology checks. See the [local test setup](deployment.md#local-automated-payment-tests).

| Area | Required checks |
| --- | --- |
| Keyboard/dialog | Fresh-load Tab order, visible focus, Enter/Space, initial focus, both navigation directions, containment, Escape/Close, inert background, restoration, no hidden controls. Back-to-top is visible whenever focusable. |
| Responsive | Actual 200% enlargement, 400% browser zoom, 320 CSS pixel layout, phone pinch zoom, orientation, email wrapping, text spacing, dialog/software keyboard, no clipped content/hidden menu links. Retain horizontal scrolling only where appropriate for genuinely two-dimensional tables. |
| Assistive technology | NVDA or Narrator on Windows and VoiceOver/Safari where available: labels/help/errors/status, headings, 13 accordion states, hours, frames, images, social/map controls, Home label. Record untested combinations. |
| Contrast/motion | Text, icons, borders, focus/hover/error states, multiple video frames, provider output; pause/resume and error handling; reduced-motion static alternative. |
| Server/payment | Invalid JSON/fields, amount limits/cents parsing, leading zeros, browser bypass; test-mode success, decline/retry, authentication, cancellation/editing, expiry, lost creation/confirmation response, duplicate requests/reload, tampered session/return data, wrong mode, pending/unknown results. Verify one intended payment and staff reference visibility. |
| Documents | Authoritative versions, PAC plus manual checks, completion instructions, live replacement download matches approved file. |
| Regression | Fresh axe scan with open/closed panels and dialog states; manually inspect incomplete results; both hosts/pages, widgets, then independent retest. No scan alone establishes conformance. |

For every ID, record changed files/settings, test date/environment/browser/assistive technology, evidence location, limitations, and assessor result. Use **open → implemented, awaiting verification → verified → assessor-confirmed**. Keep sensitive evidence private. Preserve historical audit measurements and append current results rather than rewriting original observations.

## Decisions at implementation start

These do not block independent page repairs:

- Office: actual reference syntax, minimum/maximum amount, receipt preferences, and the Dashboard/export fields staff use.
- Office: current editable forms/approved wording, completion assistance, PAC details, and vendor account access/contacts.
- Ryan: live deployment/configuration, HostGator document root/access, isolated test project, supported Netlify runtime/build.
- Office and Ryan: retain hero video with controls (default plan) or use an approved static image; decide widget replacement if providers cannot repair barriers.

Initial plan preparation changed documentation only. Subsequent Node preparation
and the first accessibility batch are recorded separately above; payment settings,
credentials, and PDFs have not been changed by those tasks.
