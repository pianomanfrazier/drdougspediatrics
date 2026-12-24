# Accessibility audit handoff checklist

Dr. Doug's Pediatric Dentistry · Updated December 6, 2026 · Draft for auditor retest

This checklist records changes made in response to the WCAG 2.1 AA assessment.
A checked box means the described change is implemented; it does **not** mean
the auditor has approved the finding. Partial findings stay unchecked.

Retest pages: [Home](https://drdougspediatrics.com/) and
[Payment Plans](https://drdougspediatrics.com/payment-plans/).
Release commit and deployment date: **add before handoff**. Deployment of the
accessibility changes has not yet been confirmed in this record.

## Changes implemented

- [x] **ADA-001 — Allow visitors to enlarge the Home page.** Removed the settings
  that restricted mobile zoom. **Requirement:** WCAG 1.4.4 Resize Text (AA).
  **Checked:** the automated zoom restriction check passes; browser emulation
  reached 2× page scaling. **Retest:** pinch zoom on a real phone and confirm text
  can be enlarged to at least 200% without losing content or controls.

- [x] **ADA-002 — Allow visitors to enlarge Payment Plans.** Removed the same
  zoom restrictions from this page. **Requirement:** WCAG 1.4.4 Resize Text (AA).
  **Checked:** the automated restriction check passes; browser emulation reached
  2× page scaling. **Retest:** real-phone pinch zoom and enlarged content, including
  the Cherry widget and Home link.

- [x] **ADA-003 — Give videos and reviews meaningful names.** Added titles to
  all 10 embedded frames, including those inside expandable sections. The
  decorative background video is excluded from assistive navigation.
  **Requirement:** WCAG 4.1.2 Name, Role, Value (A). **Checked:** browser names for
  the nine informational/reviews frames, including five panels opened with the
  keyboard. **Retest:** screen-reader frame navigation with the real embeds loaded.
  The background-motion control is recorded separately under ADA-014.

- [x] **ADA-004 — Give icon controls meaningful names.** Social links retain
  their names, and the payment close control is now a native button named Close
  payment dialog. Decorative button icons are excluded from announcements.
  **Requirements:** WCAG 2.4.4 Link Purpose (In Context) (A) and 4.1.2 Name, Role,
  Value (A). **Checked:** browser names, targeted scans, and keyboard operation.
  **Retest:** screen-reader identification and operation of social/close controls.

- [x] **ADA-006 — Make accordion headings and open/closed state understandable.**
  Each of the 13 buttons now sits inside a heading and identifies the content it
  controls. Opening or closing a section updates its expanded state and hides
  closed content from navigation. Light backgrounds, stronger hover/open states,
  visible keyboard focus, and directional chevrons clarify interaction.
  **Requirements:** WCAG 1.3.1 Info and Relationships (A) and 4.1.2 Name, Role,
  Value (A). **Checked:** all 13 controls with keyboard activation, state changes,
  mutual closing, narrow layouts, and targeted accessibility scans.
  **Retest:** screen-reader heading navigation and expanded/collapsed announcements
  with the real video players loaded.

- [x] **ADA-007 — Make the office-hours table understandable with assistive
  technology.** Added Day, Morning, and Afternoon column headers and a day header
  for every row. Closed days say CLOSED in both time periods. A pale header
  background and divider make the heading row easier to distinguish visually.
  **Requirement:** WCAG 1.3.1 Info and Relationships (A); the semantic headers
  address the finding. **Checked:** browser header roles, desktop layout, and
  access to the afternoon column by scrolling the table at a narrow width.
  **Retest:** screen-reader cell navigation announces the correct day/time period.

- [x] **ADA-010 — Describe the three informative photographs.** Added text
  descriptions for the 2020 award certificate, office building, and family photo.
  Removed the family photo's incorrect tooltip. **Requirement:** WCAG 1.1.1
  Non-text Content (A). **Checked:** descriptions against the actual photographs
  and the names exposed by the browser. **Retest:** the descriptions convey the
  intended information with a screen reader; decorative photos remain decorative.

- [x] **ADA-012 — Explain errors without relying on color.** Each error includes
  explicit Error text, a summary, and its field association. Error text has about
  6.82:1 contrast on the dialog; error borders have about 7.43:1 against the white
  input. **Requirements:** WCAG 1.4.1 Use of Color (A) and 1.4.3 Contrast (Minimum)
  (AA). **Checked:** required and invalid amount states, correction, and contrast
  calculations. **Retest:** deployed appearance and assistive-technology feedback.

- [x] **ADA-013 — Keep contact links readable over the background video.**
  The contact bar now has a translucent light backing, hover underlines, and a
  dark keyboard focus outline. The original title, tagline, and video layout
  are retained; their separate local contrast repair is deferred at Ryan's request.
  **Requirement:** WCAG 1.4.3 Contrast (Minimum) (AA).
  **Checked:** the backing alone provides at least 5.05:1 text contrast; darkest
  rendered test measured 7.66:1 with the existing video overlay. Narrow layouts,
  keyboard focus/navigation, enlarged text, and text spacing checked. Automated
  contrast results requiring manual review were checked with pixel comparisons
  over simulated black/white video frames.
  **Retest:** deployed appearance and focus with the actual video loaded, on
  desktop and phone. The video control is recorded separately under ADA-014.

- [x] **ADA-014 — Let visitors stop background motion.** A small icon-only native
  button with a screen-reader name sits at the top right below the contact bar. Pause removes the player
  and shows the office photo; Play restarts the video from the beginning.
  Reduced-motion visitors receive the photo without loading the video and may
  explicitly choose Play. The photo also remains when JavaScript is unavailable.
  The supplied Lucide play/pause icons follow the action; labels are visually hidden.
  **Requirement:** WCAG 2.2.2 Pause, Stop, Hide (A). Reduced-motion support is an
  additional local improvement. **Checked:** keyboard activation, focus retention,
  desktop/phone placement, preference changes, and initial reduced-motion load.
  **Retest:** actual Vimeo playback, real devices, screen readers, and deployment.

- [x] **ADA-015 — Keep invisible controls out of keyboard navigation.** Closed
  payment controls are now hidden by the native dialog; they cannot receive focus.
  The earlier back-to-top repair is retained. **Requirement:** WCAG 2.4.7 Focus
  Visible (AA). **Checked:** hidden controls reject focus; closing restores visible
  trigger focus. **Retest:** fresh-load and post-close keyboard navigation on the
  deployed page, including the actual Stripe flow.

- [x] **ADA-017 — Make the payment popup a usable modal dialog.** Added a named
  native dialog and a native Make a Payment trigger. Account reference receives
  initial focus, Tab/Shift+Tab wrap inside, background controls are inert, and
  Escape/Close restore trigger focus. The dialog scrolls within a narrow viewport.
  **Supports:** WCAG 2.4.3 Focus Order (A) and 4.1.2 Name, Role, Value (A).
  **Checked:** keyboard behavior, native dialog name, 320px/desktop layouts, root
  text enlargement, and mocked legacy Stripe handoff without sending a payment.
  **Retest:** screen-reader announcements, real device/zoom, and isolated Stripe
  test-mode handoff. Field instructions/errors remain separate open findings.

- [x] **ADA-021 — Make the Home link's spoken name match its visible text.**
  The Payment Plans link is now named Home. **Requirement:** WCAG 2.5.3 Label in
  Name (A). **Checked:** browser name, Tab focus, and Enter navigation.
  **Retest:** screen reader announces Home and voice control can identify the link
  using its visible label.

- [x] **ADA-022 — Make payment controls distinguishable.** Darkened input borders
  and error borders; retained the named dark close icon and shared focus outline.
  **Requirement:** WCAG 1.4.11 Non-text Contrast (AA). **Checked:** normal borders
  are about 3.85:1 against the dialog and 4.19:1 against white; error borders exceed
  6:1 against both. **Retest:** normal, focused, and error states on the live page.

- [x] **ADA-024 — Make map controls identifiable and usable.** Named the office
  marker and map region. Replaced the popup's unnamed close link with a dark,
  named button. The marker exposes whether details are open; Enter/Space opens
  them, and closing with the button or Escape returns focus to the marker.
  **Requirements:** WCAG 4.1.2 Name, Role, Value (A) and 2.4.4 Link Purpose
  (In Context) (A), as mapped in the report. Close-icon contrast also addresses
  the local 1.4.11 Non-text Contrast (AA) observation. **Checked:** browser names,
  keyboard behavior, visible focus, and the close icon's approximately 12.3:1
  contrast on white. **Retest:** screen-reader operation and the actual live map.

- [x] **ADA-025 — Make keyboard focus on Home easier to see.** Replaced the
  faint outline with the shared muted-teal focus ring. **Requirement:** WCAG 1.4.11
  Non-text Contrast (AA). **Checked:** visible focus at desktop and narrow widths;
  approximately 4.05:1 ring contrast against a white background.
  **Retest:** the focus indicator remains clearly visible on the deployed page.

- [x] **ADA-026 — Remove the need for complex gestures on the phone map.**
  Following the report's suggested approach, touch devices show the office preview
  without map dragging or two-finger map gestures. Zoom buttons remain available.
  An Open in Google Maps link uses the office-provided destination for exploring
  the area in a separate tab, with a visible new-tab notice. Desktop mouse dragging
  remains available. **Requirement:** WCAG 2.5.1 Pointer Gestures (A).
  **Checked:** touch gesture handlers are disabled, a one-finger swipe scrolls the
  page without moving the map, zoom works, and keyboard/touch activation opens
  the supplied link separately. Link text fits at 320px and 390px.
  **Retest:** real-phone scrolling/zoom and the external map destination.

- [x] **ADA-027 — Keep every menu link visible on narrow or enlarged layouts.**
  The section menu wraps into rows instead of requiring horizontal scrolling.
  Header and footer email addresses also wrap without clipping, addressing local
  finding 11. Removed page-wide overflow hiding and contained decorative media
  within the page. **Requirement:** WCAG 1.4.10 Reflow (AA).
  **Checked:** no document or menu overflow at 320, 375, 768, 1000, 1001, 1280,
  and 1600 CSS pixels; full email text remains visible. All five menu links are
  reachable with Tab and FAQ activates with Enter. Enlarged text and increased
  text spacing also fit in the tested layouts; data tables retain local scrolling.
  **Retest:** actual 400% desktop browser zoom, real-phone zoom/orientation, and
  the deployed page with live embeds.

## Related presentation changes

Keyboard focus now uses one shared style across site-owned links, buttons, inputs,
accordions, map controls, and Payment Plans Home: a 4px muted-teal (#448989) ring
flush with the element, with no shadow or white gap. Solid-background contrast
checks pass; video/map imagery still needs verification. This supersedes earlier
focus styles.
It supports WCAG 2.4.7 Focus Visible (AA) and 1.4.11 Non-text Contrast (AA), with the native-dialog repair now also removing hidden payment focus stops. Vendor frame contents retain
their own styles.

All three tables (Hours, Small Smiles Regular Cleanings, and Small Smiles Emergency
Appointments) share the pale header background, divider, and heading padding.
This is a visual consistency change; it does not close an additional report
finding. Pricing and office hours are unchanged.

December 7 linting followup: pricing tables now have explicit header rows and
column scopes, and stray closing tags are removed. Decorative gallery photos
retain empty alternatives with their conflicting title tooltips removed. These
support WCAG 1.3.1 and 1.1.1 alongside the earlier repairs; they do not add report
IDs. The map uses a native named section, deprecated iframe attributes are
replaced with equivalent CSS, and markup quoting/character references are
normalized. JavaScript and HTML lint checks are now available with
`npm run lint`. They supplement browser and assistive-technology verification.

Map attribution links are now underlined so their purpose does not depend on color
alone. This addresses a supplemental local scan observation under WCAG 1.4.1 Use
of Color (A), rather than an additional numbered report finding.

**Deferred local finding:** the title/tagline portion of local audit finding 06
remains open. Their design changes were reverted on December 6 at Ryan's request;
the contact-bar repair under ADA-013 is retained.

## Additional implemented payment repairs

- [x] **ADA-008 — Explain payment errors and focus the first invalid field.**
  Added field-specific text errors, aria-invalid, associated help/error text,
  a short alert summary, correction clearing, and first-error focus. Required-field
  and amount errors passed local browser checks. The format error now explains the retained 2–5 digit rule.
  **Requirements:** WCAG 3.3.1 Error Identification (A) and 3.3.3 Error Suggestion (AA).

- [x] **ADA-009 — Explain payment entry before submission.** Labels now identify
  Account number and Amount (USD), both fields are marked required, and help stays
  visible beside errors. Leading-zero and dollar/cents guidance is present.
  The instructions explain the existing 2–5 digit rule, retained at Ryan’s
  direction on December 7. Independent retesting remains pending.
  **Requirement:** WCAG 3.3.2 Labels or Instructions (A).

- [x] **Local finding 04 — Show a usable payment result.** Added visible,
  screen-reader status feedback for processing, confirmed success, decline,
  not-processed, and unconfirmed outcomes. A lost response does not say the
  payment failed. Further submissions are blocked while pending or uncertain,
  including reloads in the same tab, with an office contact link for assistance.
  Server responses distinguish verified paid/captured charges from uncertainty.
  **Requirement:** supports WCAG 4.1.3 Status Messages (AA) for the newly rendered
  feedback. This is a functional repair mentioned in both reviews, not another
  numbered external finding. **Verified:** 13 automated mocked tests; Chromium
  mocked frontend/function scenarios, narrow layout, and targeted axe scan.
  **Retest:** actual screen-reader announcements, isolated Stripe test-mode
  processing, office reconciliation, and the deployed release. See the
  [result repair record](accessibility-repairs-2026-12-06.md#payment-result-followup).

## Patient forms

- [ ] **ADA-018, ADA-019, ADA-020 — Office documents (WCAG 1.1.1, 1.3.1,
  2.4.2, 3.1.1):** Three repaired PDFs and their editable Word sources are
  available locally. All three passed automated PDF/UA-1 validation and received
  tag-order and visual review. Run PAC and a human screen-reader check, then
  upload the three approved replacements separately at their existing HostGator
  paths and verify the live downloads. See the
  [patient PDF verification and release record](site-update-plan.md#patient-pdfs).

## December 22 retest follow-up

- **ADA-028 — Back to top focus contrast (WCAG 1.4.11, AA).** The link has
  a white inner ring and a dark outer ring on keyboard focus. A Chromium
  keyboard test passed, and both rings were visible in local screenshots over
  loaded map tiles and the gallery. Repeat the check on the deployed Home page.
- **ADA-029 — Cancellation status (WCAG 4.1.3, AA).** A verified Stripe
  cancellation appears in the reopened dialog and is part of the focused
  Account number field's accessible description. Mocked Chromium tests verified
  the cancellation return, the field's focus and description, amount retention,
  and clearing the dialog message on a normal reopen. With Windows Narrator
  and Stripe in test mode, cancel from Checkout and confirm that the message is
  spoken on return.

## Remaining report findings

These items have not been implemented yet. Add a plain-language change summary,
the report's WCAG mapping, and retest evidence as each is completed. The
[remediation plan](site-update-plan.md) contains the detailed work scope.

- [ ] **ADA-011, ADA-016 — Cherry:** correct widget image descriptions/decorative
  treatment and invisible keyboard focus.
- [ ] **ADA-023 — OperaDDS:** correct rating, badge, and review-date contrast.

The checklist covers all 26 original report IDs and the 2 new retest IDs. There
is no ADA-005 in the initial assessment.
Legacy payment-result feedback is repaired locally as recorded above. Hosted
Checkout return/cancel handling is now implemented locally as described below;
manual hosted payment checks and deployment remain pending. These are not
additional numbered findings in this report.

## Before auditor retest

December 10 automated regression checks: `npm run test:a11y` now scans first-party
WCAG 2.1 A/AA rules through Playwright/axe and is included in `npm test`. See README
for coverage and offline/vendor exclusions; results are not assessor approval.

- [x] **Additional verification finding — keyboard scrolling of tables:** all
  three table wrappers are now named native sections. Overflowing tables enter
  the Tab order, use the existing teal focus ring, and scroll with native arrow
  keys; Tab leaves normally. Tab stops are removed when the tables fit and
  recalculated after resizing or font changes. HTML retains keyboard access
  without JavaScript. **Requirement:** WCAG 2.1.1 Keyboard. **Checked:** Chromium
  keyboard scrolling in both directions, focus styling, Tab entry/exit, desktop
  resizing, 200% root text sizing, no-JavaScript fallback, and axe scans.
  The two table keyboard tests also pass in Firefox.
  **Retest:** live release and screen-reader region/table navigation. This
  supplements ADA-007/027/local 11; it does not add an external report ID.

December 8 hosted Checkout followup: the account/amount dialog now includes a
review and Edit details step before redirecting to Stripe's hosted payment page.
Amounts such as `100`, `100.5`, and `100.50` are accepted. Result status is verified
server-side; open Sessions can be resumed or expired before starting again, and
pending/unknown results offer a recheck while retaining duplicate protection.
This supports the existing payment instructions, error, dialog and status-message
work (ADA-008/009/012/017 and local finding 04), with a review/correction step
supporting WCAG 3.3.4 Error Prevention (Financial). It is not another numbered
external finding. Source/build, mocked browser, and Stripe test-API verification
are recorded in the [current setup](deployment.md#hosted-checkout-current-setup).
Manual hosted card entry, screen-reader speech, mobile/zoom, office reconciliation,
deployment and independent assessor verification remain pending.

December 7 automated-testing followup: `npm test` now provides maintained payment
unit/configuration and mocked Chromium checks through Netlify Dev, including
dialog focus, validation, result feedback, duplicate protection, and reload
locks. `npm run test:stripe` is a separate opt-in test-API check. This adds
repeatable verification rather than a new report finding; it does not establish
screen-reader speech or actual Stripe popup accessibility. See the
[local test instructions](deployment.md#local-automated-payment-tests).

- [ ] Fill in the release commit, deployment date, and exact URLs to retest.
- [ ] Confirm the intended release is live and repeat checks on that version.
- [ ] Complete real-phone zoom and desktop enlargement/reflow checks.
- [ ] Complete screen-reader and keyboard checks, including open/closed panels,
  payment errors, closing/restoring focus, and payment results.
- [ ] Verify completed payment scenarios in an isolated Stripe test environment;
  record how the auditor can review that flow without making live payments.
- [ ] Finish PDF checks with PAC and manual reading/structure review.
- [ ] Retest the real Cherry, OperaDDS, and video content; record any remaining
  provider limitations or approved replacements.
- [ ] Confirm the auditor's result for each ID and record any remaining actions.

## Verification notes and supporting records

Current local checks used Chromium 157 and axe-core 4.14.1, browser keyboard
actions, accessibility-tree inspection, and visual review. Real-phone pinch zoom,
human screen-reader/voice-control checks, and independent retesting are pending.
Synthetic pinch gestures did not establish a pass; 2× DevTools page scaling is
not equivalent to real-phone pinch zoom.

Third-party frame contents were excluded from the local checks, and Cherry and
Stripe Checkout were blocked. Local scan results therefore do not verify vendor
accessibility or payment processing. No finding has auditor-confirmed closure.

- [First batch changes and detailed verification](accessibility-repairs-2026-12-06.md)
- [Complete remediation plan and responsibilities](site-update-plan.md)
- [Historical local accessibility audit](accessibility-audit-2026-11-20.md)

Node 24 and compatible build-dependency updates are recorded separately in the
[runtime verification record](node-24-verification.md). They support maintenance
and testing but do not close an accessibility finding or complete the Stripe
Checkout migration.
