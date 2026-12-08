# First accessibility repair batch

December 6, 2026. **Implemented locally; independent retest and deployment of this
batch remain pending.** Based on the external assessment crosswalk in the
[site update plan](site-update-plan.md) and the [historical local audit](accessibility-audit-2026-11-20.md).

## Changes and evidence

| Report IDs | Change | Verification |
| --- | --- | --- |
| ADA-001, ADA-002 | Remove zoom-limiting viewport parameters on both pages. | Neither page is flagged by axe's viewport rule. 2× page scaling works through Chromium emulation. Actual mobile pinch zoom/enlarged-layout checks remain pending. |
| ADA-021 | Remove the Home link's overriding name; hide its decorative SVG. | Browser exposes link named Home. Tab focuses it and Enter navigates to Home. |
| ADA-025 | Replace translucent blue focus outline with solid `#1a1a1a`, 3px wide and offset 2px. | Keyboard focus is visible at desktop and 320px; computed style and screenshot reviewed. Against the rendered white background, outline contrast is approximately 17.4:1. |
| ADA-004, partial | Name Facebook/Instagram links and hide decorative SVGs. | Browser exposes the expected names; Tab moves from Facebook to Instagram. Axe no longer flags these links. Payment close remains unnamed. |
| ADA-010 | Describe award, office-building, and family images; remove incorrect family tooltip. | Actual images inspected, including the award's year/category. Nonempty alternatives appear in the browser; other decorative gallery photos remain unchanged. |
| ADA-003 | Title all 10 parent frames. Mark decorative background frame hidden from assistive technology and remove it from Tab navigation. | Four initially exposed informational/reviews frame names appear in Chromium's accessibility tree; five more appear when panels are opened using Enter. Background frame is absent from the exposed tree. |
| ADA-007 | Add Day/Morning/Afternoon column headers and seven scoped day row headers. Show CLOSED for both time periods on closed days. Give the header a pale teal-gray background and a subtle divider. | Native columnheader/rowheader roles appear in the browser. Reviewed desktop and narrow layout, plus the later header-style preview. Screen-reader cell navigation remains pending. |
| ADA-015, partial | Use `visibility: hidden` with the back-to-top link's existing hidden class; add explicit link name/decorative SVG treatment. | Hidden link rejects focus and is skipped during fresh-page Tab navigation. It becomes visible/focusable after scrolling; Enter returns to the top, hides it, and leaves focus on the top body target. Hidden payment controls remain focusable. |

The same header background, divider, and padding also apply to both Small Smiles
pricing tables. This presentation update does not close an additional finding.

The initial batch was limited to `index.html`, `payment-plans/index.html`, and
`assets/style.css`; followups below also change `assets/accordion.js` and
`assets/map.js`.
No payment JavaScript/backend changes, dependencies, PDFs,
vendor configuration, or deployments were included. No new maintained test suite
was added for these small markup/style repairs.

## Verification environment and limits

- Used Chromium **157.0.8103.78**, Playwright **1.65.1**, and axe-core **4.14.1**
  against local source. Temporary tooling/evidence lives under
  `/tmp/drdoug-accessibility-check`; this written record is the durable evidence.
- Browser actions exercised Tab/Enter navigation, focused controls, opened all five
  video panels, and inspected the accessibility tree and screenshots. No human
  screen-reader speech, voice-control, Safari/Firefox, or physical-device test was
  completed in this batch.
- Loaded public styles/fonts/Leaflet resources. Third-party frame contents were
  replaced with empty documents, Cherry's widget and Stripe Checkout were blocked,
  and non-GET/HEAD requests were blocked. This validates parent markup and local
  interactions, not vendor content, payment processing, or video playback/captions.
- Synthetic pinch gestures did not change scale in the automation harness.
  Separate DevTools page scaling reached 2× on both pages; this is not proof of
  real-phone pinch zoom. Keep phone zoom and enlarged-layout checks pending.
- At 320px, the initial batch left contact/menu reflow issues; the document measured
  348px wide. The hours table retains its existing horizontal scroll container for
  two-dimensional content. The reflow followup below subsequently repairs ADA-027
  and local finding 11.
- In the initial batch, axe no longer reported the repaired parent-frame titles, social-link names,
  viewport restrictions, or Home label mismatch. Remaining first-party scan
  findings included the payment close link and map-attribution links; contrast and
  other incomplete results still require review. An initial map contrast result
  occurred during Leaflet's fade-in and is not evidence that contrast was repaired.
  The map followup below subsequently repairs the attribution links and close icon.
- Payment Plans has no WCAG-tagged violations in this limited first-party scan;
  **Cherry was excluded**, so this says nothing about its two open issues.

No patient data, real account references, payment submissions, or confidential
assessment pages were included in committed evidence. Keep ADA-004 and ADA-015
open for their remaining payment work; all full-assessment closures require the
separate acceptance/retest steps in the plan.

## Accordion followup

December 6, 2026. **ADA-006 implemented and verified locally; deployment, human
screen-reader speech, and assessor confirmation remain pending.** Requirements:
WCAG 1.3.1 Info and Relationships (A) and 4.1.2 Name, Role, Value (A).

All 13 native buttons now sit inside their headings, identify their controlled
panels with `aria-controls`, and expose `aria-expanded`. Panels use the native
`hidden` attribute. The smaller script updates expanded state and visibility
together, preserving the existing behavior of one open panel across both groups.
Closing a panel keeps focus on its controlling button. Native Enter/Space
activation and Tab navigation are retained without custom keyboard handlers.

Headers use the same pale background as the tables, with stronger hover and open
states, a 3px dark focus outline inside the button, and CSS chevrons whose direction
matches expanded state. Chevrons contain no text or additional focus stop. Long
labels wrap within the header at narrow widths.

The current baseline reproduced all 13 missing expanded states and panel
relationships. Chromium 157 did expose the original nested headings in its
accessibility tree; heading exposure can differ from the report's observation.
The markup was still corrected to put the button inside the heading rather than
relying on that browser's handling of headings inside buttons.

Verification used the same isolated Chromium/Playwright/axe setup described above:

- Activated each of the 13 controls with Enter; checked the browser's expanded
  state, visible panel, focus retention, and closure of the previous panel,
  including moving between Services and FAQ.
- Checked Space opening/closing, repeated mouse clicks, and forward/reverse Tab
  navigation between collapsed headers. A video frame inside a closed panel could
  not receive focus and was absent from the exposed accessibility tree.
- Confirmed all 13 headings and associated button names in the browser tree.
- Targeted WCAG 2.1 A/AA scans of both accordion groups returned no violations or
  incomplete results in the collapsed state and four representative expanded
  states. These are component checks, not a whole-site conformance result.
- Checked all header widths at 320px, 375px, and 1280px and reviewed desktop and
  narrow screenshots. No header overflow was observed. Contact/menu reflow
  remained open at that point and is addressed in the later followup below.
- Text contrast is approximately 10.97:1 collapsed, 10.11:1 hovered, and 9.30:1
  expanded. The dark focus outline exceeds 13:1 against these backgrounds.
- JavaScript syntax and whitespace checks passed. No new dependency or maintained
  test suite was added; temporary evidence is in
  `/tmp/drdoug-accessibility-check/accordion-after.json` and related screenshots.

Actual screen-reader announcements, real video-player keyboard behavior,
additional browser/device combinations, and independent retesting remain pending.
No payment requests, vendor changes, or deployments were performed.

## Map followup

December 6, 2026. **ADA-024 and ADA-026 implemented and verified locally; deployment,
actual phone/screen-reader use, and assessor confirmation remain pending.** The
report maps ADA-024 to WCAG 4.1.2 Name, Role, Value (A) and 2.4.4 Link Purpose
(In Context) (A), and ADA-026 to 2.5.1 Pointer Gestures (A). The map close icon also
addresses the local 1.4.11 Non-text Contrast (AA) observation.

The current baseline reproduced an unnamed interactive marker and a popup close
link named only by its × symbol. The repair adds a named map region, names and
button semantics for the marker, and exposes its expanded state. A native close
button replaces the library's close link. Enter/Space operate the controls; Escape
on the close button closes the popup, and closing restores focus to the marker.
Closed popup content is excluded from assistive navigation, including during
Leaflet's fade-out. The existing textual address remains available independently
in the footer.

On phones and devices with a coarse pointer, the map previews the office without
dragging, gesture handling, or Leaflet's touch-zoom/tap interception. The existing
zoom buttons remain, and ordinary page scrolling is preserved. Desktop mouse
dragging remains available. Device selection uses Leaflet's mobile flag and the
coarse-pointer media query; Leaflet 1.7.1's generic touch-event-support flag would
also match ordinary desktop browsers and is not used for this decision.

This follows the assessment's suggested phone-map approach rather than adding
custom direction controls. A standard Open in Google Maps link below the map uses
[the exact office-provided URL](https://maps.app.goo.gl/53iWzE54BhJ6w88b8), opens a
separate tab with a visible notice, and includes `noopener noreferrer`. The link
is ordinary HTML and remains available if map scripts fail to load. There is no
new API integration or project dependency.

The close icon is dark on an opaque white surface. Keyboard outlines have a white
backing; a scoped `:focus-visible` override takes precedence over Leaflet 1.7.1's
inline suppression of outlines. Attribution links are underlined, addressing the
supplemental local scan observation under 1.4.1 Use of Color (A), not a new numbered
report issue.

Verification used Chromium 157, Playwright 1.65.1, axe-core 4.14.1, and the site's
existing Leaflet 1.7.1/gesture assets cached under `/tmp`. Mapbox tiles were stubbed
to avoid external tile requests; third-party frames and payment requests were
blocked. The external Maps destination was also stubbed during new-tab checks.

- Checked map/marker/close names in the browser accessibility tree.
- Exercised Enter/Space opening/closing, Escape closing, marker focus restoration,
  and Tab navigation from the map to marker and popup close button. Confirmed the
  marker and close button retain visible 3px keyboard outlines after pointer use.
- Verified desktop mouse dragging changes the actual Leaflet center, with existing
  zoom in/out controls working on desktop and through touch-emulated taps.
- Confirmed dragging, gesture handling, touch zoom, and legacy tap handling are
  disabled in touch emulation. A one-finger swipe scrolled the page (84px in the
  recorded check) without changing the map center.
- Checked the Google Maps link's keyboard focus/name, exact URL, separate-tab
  behavior, and null opener, plus touch activation. The test validates the link
  behavior, not the external listing, redirects, or installed Maps app behavior.
- Reviewed desktop, 320px, and 390px layouts. The link and new-tab notice fit the
  narrow viewport; no custom direction buttons remain. The popup close target is
  32px square.
- The close foreground `#303636` has approximately 12.3:1 contrast on white and
  11.0:1 on hover. The dark keyboard outlines have white backing.
- The targeted map WCAG scan returned no violations, with five contrast and three
  label-in-name instances requiring manual review. Reviewed symbol controls for
  meaningful functional names and checked the new control contrast/styles and
  screenshots; these results do not establish conformance of live map imagery.
- JavaScript syntax and whitespace checks passed. Temporary evidence is in
  `/tmp/drdoug-accessibility-check/map-service-after.json` and associated screenshots.

The tile URL, public token, initial map coordinates, zoom range, address, and
existing dependency versions are unchanged. Live tile availability, actual
physical-device gestures, human screen-reader speech, the Google Maps destination,
and independent retesting remain unverified. No payments, vendor-account changes,
or deployments were performed.

## Reflow followup

December 6, 2026. **ADA-027 and local finding 11 implemented and verified locally;
deployment, actual browser/device zoom, and assessor confirmation remain pending.**
Requirement: WCAG 1.4.10 Reflow (AA).

The current baseline reproduced a 600px-wide menu inside a 320px viewport, plus
email text extending beyond the screen in both the header and footer. The document
measured 348px wide despite the existing page-wide horizontal overflow hiding.

The section menu now uses a wrapping flex list with centered rows. Contact links
and their flex containers can shrink; email text wraps with a preferred break
after the @ character and a fallback for unusually narrow space. The text and
mailto destinations are unchanged, and contact icons retain their size.

Removed the body's global overflow hiding. Hero children use their container's
width instead of viewport width. Decorative photo/video tilts are disabled in the
single-column layout, and desktop media receive enough padding to keep their
rotation within the page. These changes address the actual overflow instead of
cropping content. Data tables retain their own horizontal scroll containers.

Verification used Chromium 157.0.8103.78 and Playwright 1.65.1 against local source,
with cached public fonts/normalize/Leaflet assets. Third-party frames and map tiles
were stubbed; Cherry, Checkout, and non-GET/HEAD requests were blocked.

- Document and menu widths equal the viewport at **320, 375, 768, 1000, 1001,
  1280, and 1600 CSS pixels**. All menu links and both email addresses' rendered
  text fit. Checked both sides of the single-column breakpoint.
- Tab reached all five menu links in order; Enter on FAQ navigated to its section.
  Desktop and 320px header/menu/footer screenshots were reviewed.
- Reserved a transparent 2px bottom border for menu links so hover/active only
  changes its color. Checked all five links at 320px and 1280px: menu, link, and
  following-content bounds remain identical during hover and pointer press.
- Opening the long orthodontics accordion at 320px did not introduce overflow.
- At 320px, the Hours table still scrolls locally to its afternoon column
  (714px scroll width within a 320px container); it does not widen the document.
- At a 1280px viewport with the root font size set to 200%, the document, menu,
  and contact text fit. This checks text enlargement, not actual browser zoom.
- At 320px, increased line height (1.5), letter spacing (0.12em), word spacing
  (0.16em), and paragraph bottom margin (2em) did not introduce overflow.
- Payment Plans' first-party layout also fits at 320px after the shared CSS
  changes. The Cherry widget was excluded and remains unverified.

Temporary evidence is in `/tmp/drdoug-accessibility-check/reflow-after.json` and
associated screenshots; this record preserves the results beyond those temporary
files. No new dependency or maintained test suite was added. This change used
focused layout/keyboard assertions and visual review; no new axe scan was run.
Actual 400% desktop browser zoom, phone pinch zoom/orientation, live embedded
content, additional browsers, and independent retest remain pending. A 320 CSS
pixel viewport tests the equivalent reflow width, not the browser's zoom control.

## Contrast followup

December 6, 2026. **ADA-013 contact-bar repair implemented and verified locally;
deployment and independent retest remain pending.** Requirement: WCAG 1.4.3
Contrast (Minimum) (AA). Local finding 06 remains partially open for title/tagline
and payment-control contrast.

The contact bar uses a translucent white backing, `rgba(255,255,255,0.65)`, with
bottom padding matching the existing top padding. Contact-link hover underlines
do not affect layout. Keyboard focus has a 3px `#1a1a1a` outline with 3px offset.

The contact backing alone provides at least **5.05:1** contrast for `#303636` text,
even over a black frame, exceeding the 4.5:1 normal-text minimum. With the existing
gray video overlay, rendered pixel checks measured **7.66:1** over black and
**10.80:1** over white. The dark focus outline provides at least **7.15:1** against
the contact backing alone.

Verification used Chromium 157.0.8103.78, Playwright 1.65.1, and axe-core 4.14.1
against local source with cached public fonts/styles/Leaflet assets. Third-party
frames and map tiles were stubbed, Cherry/Checkout and non-GET/HEAD requests were
blocked, and actual video playback was excluded.

- Contact colors, keyboard focus/navigation, hover feedback, narrow layouts,
  increased text spacing, and root text sizing at 200% were checked locally.
- Tab reached all four contact links in order; Enter on Hours navigated to Hours.
- Simulated black, white, and patterned video backgrounds were checked. Matching
  foreground/hidden-text screenshots supported the manual pixel review.
- Targeted contrast scans reported incomplete results for the video background;
  the compositing calculation and rendered pixel checks supplied manual review.
  These checks do not establish whole-page conformance.

**Title/tagline work deferred:** at Ryan's request, all title/tagline design
changes were reverted on December 6. The original markup, typography, spacing,
video overlay, and video layout are restored; no masthead, extra brand icon,
text panel, mask, blur, or glow remains. Their original contrast concern remains
open in local finding 06 and is not closed by the contact-bar fix. Resume only
when requested.

After restoration, browser checks at 320px and 1280px confirmed the original
heading/tagline, transparent title backing, original video overlay/layout,
retained contact backing and keyboard outlines, and no document overflow.
Source comparison confirms `index.html` matches the pre-contrast revision and
only contact-bar rules remain changed in the stylesheet.

Temporary evidence is under `/tmp/drdoug-accessibility-check`, including
`title-restored.cjs` and the earlier contact contrast checks. This written record
preserves the results. Retest the deployed contact bar with actual video,
additional browsers/devices, and actual zoom. Video pause/resume and reduced-motion
support remain open under ADA-014/local finding 07. No payment, dependency, PDF,
vendor setting, or deployment was changed.

## Background-video followup

December 6, 2026. **ADA-014 implemented locally; live-playback, device, and
independent retests remain pending.** Requirement: WCAG 2.2.2 Pause, Stop, Hide (A).

A small icon-only native button sits just beneath the contact bar at
the video's top right. CSS positioning follows contact text wrapping without
covering it. The title/tagline design remains deferred and unchanged.
The office-provided Lucide play/pause SVGs switch with the action. They are
decorative to assistive technology; visually hidden text supplies the button name.
The 40px circular target uses a subtle translucent white backing, with stronger
hover and keyboard-focus states.

Pause removes the iframe entirely, stopping motion without depending on Vimeo's
API or a successful network response. The existing office photo remains visible.
Play recreates the background player and starts from the beginning; its tooltip
explains this behavior. The native button keeps focus and changes its screen-reader
name to describe its next action. No new dependency was added.

The initial iframe has no src and is hidden. Reduced-motion visitors and visitors
without JavaScript see the static photo without automatic video loading. A new
reduced-motion preference stops playback. Changing the preference back does not
override a pause; an explicit Play remains available.

Local Chromium 157/Playwright checks covered Enter and Space, focus retention,
player removal/recreation, 320px and 1280px placement, initial reduced motion,
preference changes, and explicit playback/retained pause. Icon visibility was
checked in both states. External video frames, Cherry, and payment requests were
blocked. These checks establish control and
loading behavior, not successful Vimeo streaming or actual video playback.
The dark icon retains over 4.5:1 contrast against its translucent backing over
the existing overlay's darkest possible frame; keyboard focus uses an opaque
light backing and dark outline.
JavaScript syntax and whitespace checks passed. Temporary tooling/screenshots are
under /tmp/drdoug-accessibility-check. No maintained test suite was added.

Before closure, check the live player, the fallback photo, physical devices,
screen-reader button names, actual zoom/text spacing, and the deployed version.
The historical motion finding is retained above; this followup records the repair.

## Uniform keyboard focus followup

December 6, 2026. Replaced separate contact, accordion, map-link, map-control,
video-control, and Payment Plans Home outline rules with a shared keyboard style:
3px solid #1a1a1a, 2px offset, and a 5px white backing. The dark ring contrasts
approximately 17.4:1 against its white backing; the backing remains visible on
dark surfaces. Focus indicators appear immediately without transitions. Leaflet's
inline outline suppression retains a scoped override. Video focus still gives
the subtle control an opaque light surface.

This supports WCAG 2.4.7 Focus Visible (AA) and 1.4.11 Non-text Contrast (AA).
It supersedes component-specific offsets described in earlier dated checks.
At that point hidden-payment controls and vendor internals remained open; the
payment-dialog followup below subsequently repairs the hidden-payment controls.

Local Chromium/Playwright checks verified matching computed focus color, width,
offset, and backing on contact links, video control, quick links, section menu,
accordion, external map link, footer/social links, map zoom/marker/popup close,
and Payment Plans Home at 320px and 1280px. Narrow/desktop accordion screenshots
were reviewed. Cached public assets and stubbed external frames were used;
no vendor/payment interactions were verified. Temporary evidence is under
/tmp/drdoug-accessibility-check/uniform-focus.cjs and related screenshots.
Real-device, additional-browser, assistive-technology, and deployed retests remain
pending. Whitespace checks passed; no dependency or maintained test suite added.

## Payment-dialog followup

December 6, 2026. **ADA-017 and the remaining portions of ADA-004/ADA-015
implemented and verified locally; independent retest and deployment pending.**
Supports WCAG 2.4.3 Focus Order (A), 2.4.7 Focus Visible (AA), and 4.1.2 Name,
Role, Value (A). ADA-022 is partially addressed by the new close control;
input/error boundaries remain open.

Replaced the opacity-hidden overlay with a native dialog named by a visible
Make a Payment heading. Make a Payment is now a native button, supporting Enter
and Space without fragment navigation. The named Close payment dialog button
has a dark × glyph and a 32px target. Decorative control icons are hidden from
assistive technology. Closed dialog controls are absent from navigation.

The account reference receives initial focus. Native modal behavior makes the
background inert and restores trigger focus when closing via Escape or Close.
A small Tab/Shift+Tab boundary handler keeps traversal inside the dialog rather
than visiting browser chrome between the last and first controls. The dialog
has a bounded width/height and internal scrolling for narrow/enlarged layouts.
No asynchronous focus-restoration handler competes with the legacy Stripe popup.

At Ryan's request, shared focus styling was softened to a **2px muted-teal
#448989 ring with zero offset**. It touches the element border, with a 1px white
outer edge for contrasting backgrounds, and no white inner gap. Field labels
have 0.35rem bottom spacing. This supersedes the earlier black-ring styles.
Teal-to-white contrast is approximately 4.05:1. All 23 component/viewport focus
checks passed again, including map controls and Payment Plans Home.

Verification used local Chromium 157, Playwright 1.65.1, and axe-core 4.14.1 with
cached public assets, stubbed third-party content, and blocked non-GET/HEAD traffic:

- At 320px and 1280px, verified named native dialog, initial account focus,
  rejected background focus, repeated forward/reverse Tab containment, Enter/Space
  opening, Escape/Close restoration, and closed controls rejecting focus.
- Targeted aria-dialog-name, button-name, label, and aria-hidden-focus checks
  returned no violations while open at both widths. This is not a full scan or
  a pass for the remaining payment validation/contrast findings.
- Reviewed normal desktop and enlarged narrow screenshots. At 320px with root
  text sizing at 200%, the dialog remains within the viewport, has no horizontal
  overflow, and scrolls vertically. This is not actual browser zoom verification.
- Mocked legacy Checkout using a synthetic leading-zero reference and amount;
  verified the unchanged 1234-cent conversion and reference description, dialog
  closure, and no delayed focus theft from mocked Checkout. No token callback,
  payment endpoint, live payment, or financing application was invoked.
- JavaScript syntax and whitespace checks passed. No backend, SDK, dependency,
  credentials, or payment validation/result handling changed. No maintained test
  suite added; temporary checks/screenshots are under
  /tmp/drdoug-accessibility-check/payment-dialog.cjs and uniform-focus.cjs.

The existing Stripe integration, color-only errors, input-boundary contrast,
format instructions, and broken result handling remain migration work. The title
and tagline remain unchanged and deferred. Actual browser zoom/software keyboards,
real screen-reader speech, additional browsers/devices, actual Stripe test-mode
handoff, and independent retesting remain pending.

### Final focus color adjustment

Ryan selected #448989 with a 4px outline, zero offset, and no box shadow.
This supersedes the 2px ring/white-edge treatment above. The lighter #7ac6c6
was rejected after contrast checks. The selected teal measures 4.05:1 on white,
3.72:1 on the dialog, 3.06:1 on expanded accordion headers, and 3.04:1 on the
footer. Video/map imagery requires separate verification without the backing.

## Payment validation followup

December 6, 2026. **Frontend error handling and contrast prepared locally;
account-format confirmation still required before ADA-008/ADA-009 completion.**
ADA-012 and ADA-022 repairs are implemented locally, awaiting independent retest.

Added a real form with custom submit handling, required labels/fields, persistent
USD/leading-zero help, field-specific Error text, associated descriptions,
aria-invalid, a short alert summary, and first-invalid-field focus. Errors clear
when corrected; reopening clears old validation feedback while retaining entries.
Enter submits from either input. Instructions/errors are left aligned.

The existing account check still accepts 2–5 digits, pending Ryan's requested
confirmation. Account instructions/error guidance remain generic until its actual
format is confirmed; do not mark ADA-008/009 closed. The amount still requires
two decimals, now stated before entry. Zero, negative, malformed, and unsafe
integer-cent amounts are rejected with correction guidance. Values are read at
submission, trimmed, and converted to safe positive integer cents without floating
point multiplication. Leading zeros in the account reference remain strings.
No office-approved amount maximum has been established by this change.

Normal input borders #737e7e measure 4.19:1 on white and 3.85:1 against the dialog.
Error text/borders #9f2834 measure 7.43:1 on white and 6.82:1 on the dialog.
Text explicitly identifies errors independently of red color; old red glow removed.
These support WCAG 1.4.1, 1.4.3, and 1.4.11. Field instructions, error descriptions,
and focus support 3.3.1, 3.3.2, and 3.3.3, subject to account-format completion.

Local Chromium 157/Playwright checks at 320px and 1280px verified empty-field
errors, persistent help, aria-invalid, first-error focus, correction clearing,
Enter submission, and rejection of zero/negative/malformed/excess-precision/unsafe
amounts. Mocked Checkout received the synthetic reference with its leading zeros
and 10000 cents for 100.00. No token callback or payment endpoint was invoked.
Targeted label/ARIA/dialog-name/contrast checks returned no violations; contrast
had incomplete results requiring the stated manual color calculations. Reviewed
narrow error-state screenshots. JavaScript syntax and whitespace checks passed.
Temporary evidence is under /tmp/drdoug-accessibility-check/payment-validation.cjs.

This is frontend accessibility work, not server-side payment security validation.
The existing backend, Stripe SDK/API, Checkout flow, and broken result handling
remain unchanged. Server validation, office-approved account/amount policies,
convenient amount normalization, verified payment results, and duplicate handling
remain migration work. Confirm account format, test actual screen-reader error
announcements, software keyboards/zoom, other browsers, deployed markup, and
isolated Stripe test-mode behavior before auditor closure.

## Payment-result followup

December 7, 2026. **Local finding 04 implemented and verified with mocks; real
Stripe test-mode, screen-reader, deployed, and independent retests pending.**
This fixes the missing result element described in both reviews. It does not add
an external report ID or complete the separately deferred Checkout/API upgrade.

Added a persistent, initially empty `role="status"` region outside the account
dialog. It displays processing, confirmed success and amount, declined,
not-processed, pending, or unconfirmed results. The last two include an office
phone link and advise against another payment. Unknown results do not claim a
failure. Account entry clears only after confirmed success.

The existing Charges integration now validates the 2–5 digit reference, UUID,
token shape, and integer USD cents on the server before calling Stripe. It
preserves leading zeros in the existing description and adds account metadata
to the charge for staff reconciliation. Both sides enforce the technical USD
range $0.50–$999,999.99; office-specific limits remain unconfirmed. Success
requires a matching amount/currency/mode and a succeeded, paid, captured charge.
Card declines, pre-execution authentication/permission failures, and uncertain
API/network outcomes return distinct results without exposing provider details.

A stable idempotency key is created for each attempt. The browser blocks another
submission during Checkout/processing and ignores a duplicate token callback.
Before posting, it saves only an opaque attempt ID and timestamp in session
storage. A pending or uncertain response retains the lock across reloads in that
tab. Unavailable storage stops the request before payment. Cancellation before a
token permits another attempt and restores trigger focus. A 30-second browser
timeout reports uncertainty; it does not imply the server stopped processing.

There is no automatic recovery/status query. The office must check Stripe
before advising another payment. The tab lock cannot prevent duplicates across
other browsers/devices or new visits. See the [release and recovery notes](deployment.md#payment-result-repair-release-order).
The updated function must precede the updated frontend; old function responses
are treated as unconfirmed by the new browser code.

Verification used Node 24.18.1, Chromium 157, and axe-core 4.14.1:

- `npm run test:payments`: 13 passing tests, covering server validation,
  reference/idempotency propagation, charge verification, error classification,
  malformed/old responses, lost responses, duplicate callbacks, reload locks,
  cancellation, storage failure, and timeout. The maintained tests use mocks and
  do not read `.env` or access Stripe.
- Browser checks connected the actual frontend to the function source with a
  mocked Stripe SDK and intercepted payment requests. Confirmed success,
  decline/retry, cancellation/focus restoration, server-processed/lost response,
  pending, old server responses, duplicate suppression, and reload locking
  passed. Visible feedback fit 320px and 1280px layouts without overflow.
  The targeted feedback scan reported no violations or incomplete checks.
- `npm run lambda-build`, JavaScript syntax checks, and `git diff --check` passed.
  The tracked `lambda/payment.js` was regenerated by the existing build.

Temporary browser evidence is in
`/tmp/drdoug-accessibility-check/payment-results-browser.cjs` and
`payment-result-320.png` / `payment-result-1280.png` in that directory. It is not a
maintained browser test suite. No actual Stripe request or live charge was sent;
there was no deployment, dependency/API upgrade, custom test server, credential
change, or PDF upload. Real assistive-technology speech and provider behavior
remain unverified. The original historical observations above remain unchanged.

### December 7 account-format completion

Ryan directed retention of the existing 2–5 digit account rule, based on the
original implementation. Instructions and format errors now state that rule
explicitly; numeric input mode is provided and leading zeros remain strings.
This completes the implementation portions of ADA-008/009; the confirmation
pending above records the earlier December 6 state. Office provenance was not
independently verified. Independent/assistive-technology retesting remains pending.

## Title and tagline followup

December 8, 2026. **Local finding 06 title/tagline contrast implemented and
verified locally; deployment, real-device/live-video checks, and assessor retest
remain pending.** This resumes the work deferred on December 6 at Ryan's request.
Requirements: WCAG 1.4.3 Contrast (Minimum), 1.4.4 Resize Text, 1.4.10 Reflow,
and 1.4.12 Text Spacing for the changed text.

The existing gray video overlay is now `rgba(182,182,182,0.75)` rather than 0.6,
and the title/tagline use near-black `#111`. Only the backing has transparency;
the text stays fully opaque. Mobile sizes increase from 1.7em/1em to
**2.2em/1.5em** (38.72px/26.4px at default settings). At the existing 830px
breakpoint, the title/tagline use **5em/3em** (88px/52.8px). Unitless line heights
of 1.15/1.3 scale with the fonts. The title area has horizontal padding and an
emergency word-wrap opportunity for very large text.

Verification used Chromium 157.0.8103.78, Playwright 1.65.1, and axe-core 4.14.1
with cached public styles/fonts/Leaflet resources. Third-party documents and map
tiles were stubbed; uncached external requests and non-GET/HEAD requests were
blocked. No live video or payment provider was exercised.

- Normal layouts fit without document overflow at 320, 375, 390, 768, 829, 830,
  1000, 1001, 1280, 1600, and 1920 CSS pixels. Heading and tagline text fragments
  stay within their container and the two elements do not overlap. Reviewed
  screenshots at 320, 390, 830, and 1920px.
- At 320 and 1280px, black, white, and striped simulated video frames were
  captured with the title/tagline hidden while retaining layout. Background
  pixels under the text reached a minimum of RGB(136,136,136), yielding
  **5.33:1** against `#111`. White frames yielded **11.29:1**. The theoretical
  darkest composite is 136.5 per channel; conservative rendered rounding was
  used for the reported minimum. This exceeds the 3:1 large-text threshold and
  4.5:1 normal-text threshold across any underlying video color.
- Both text elements fit at 200% root font sizing at 320 and 1280px. At 1280px
  the document also fits. At 320px plus 200% root sizing, unrelated page content
  causes a 522px document width; restoring the original hero styles reproduced
  the same 522px width. This additional combined stress check is a remaining
  whole-page limitation, not a clean whole-page pass. Root font sizing and a
  320px viewport do not constitute actual browser-zoom or phone-pinch testing.
- Increased line height (1.5), letter spacing (0.12em), word spacing (0.16em),
  and paragraph bottom margin (2em) fit at 320 and 1280px without overflow or
  heading/tagline overlap. All four contact links retain keyboard focus and
  Enter on Hours navigates correctly at both widths. Payment Plans retains its
  previous desktop h1 size and fits at 1280px.
- Focused WCAG A/AA axe scans of the title area at 320 and 1280px reported no
  violations; contrast remained incomplete because of the background image.
  The compositing calculation and rendered-pixel checks provide the manual
  contrast evidence. `npm run lint` passed under Node 24.18.1.

Temporary evidence is `/tmp/drdoug-accessibility-check/hero-2026-12-08.cjs`,
`hero-2026-12-08.json`, `hero-2026-12-08-pixels.json`, and related screenshots.
No maintained tests or dependencies were added for this CSS change. These
component checks do not establish whole-page conformance. Actual browser zoom,
physical devices, live playback, additional browsers, and independent retest
remain pending. Historical findings and the earlier deferral above remain as
dated evidence.

### Same-day color and desktop-width refinement

Ryan requested softer text and a less wide desktop title. The current color is
the site's original charcoal `#303636` (`var(--text-dark)`), with the 0.75 gray
overlay retained. Desktop title/tagline sizes are now **4em/2.5em** (70.4px/44px).
The title's measured single-line width at 1920px decreased from 1222.8px to
978.1px, about 20%. Mobile remains **2.2em/1.5em** (38.72px/26.4px); both exceed
the 24px threshold for large text, even without relying on bold weight.

Repeated the same focused browser checks with the refined styles. Normal
layouts fit at all 11 widths, title/tagline fit with 200% root text sizing and
increased text spacing, and contact keyboard checks pass. Whole-page overflow
at 320px plus 200% root sizing still measures 522px with both current and original
hero styles. Twelve rendered-pixel checks of black, white, and patterned
backgrounds at 320 and 1280px give a **3.47:1** minimum and **7.35:1** over white,
meeting the 3:1 large-text AA requirement for these sizes. This supersedes the
initial iteration's color, desktop sizes, and contrast figures above. This color
does not guarantee the 4.5:1 normal-text threshold and should remain scoped to
the large hero text. Targeted axe scans have no violations and retain the two
contrast-incomplete nodes, addressed by the rendered-pixel checks. Full lint
passes under Node 24.18.1.

Temporary evidence: `/tmp/drdoug-accessibility-check/hero-softened-2026-12-08.cjs`,
its JSON/screenshots, and `hero-softened-2026-12-08-pixels.json`. Deployment,
actual browser zoom/devices/live-video checks, and assessor confirmation remain
pending; these are component results, not whole-page conformance.

## Transparent top-bar followup

December 8, 2026. Ryan requested a less prominent contact-bar background. Removed
the separate translucent white background from `.top-bar` and darkened only its
links to `#1a1a1a`. The hero title/tagline retain their softer charcoal. The bar
now relies on the shared `rgba(182,182,182,0.75)` video overlay for its contrast;
reducing that overlay needs a new contrast check. A scoped `:focus-visible`
outline-color override uses the contact text color, preserving the shared 4px
flush ring's width and placement while ensuring contrast against the video.

This supersedes the December 6 white-backing design under ADA-013/local finding
06. Local contrast and layout verification passed; deployment, actual video,
real-device/browser zoom, and independent retesting remain pending.

- Chromium 157.0.8103.78/Playwright 1.65.1 checks fit all contact links at 320,
  375, 390, 768, 829, 830, 1000, 1001, 1280, 1600, and 1920 CSS pixels. Reviewed
  mobile and desktop screenshots. The bar's computed background is transparent.
- At 320 and 1280px, 24 rendered-pixel checks under the four links across black,
  white, and patterned backgrounds give at least **4.91:1** for `#1a1a1a` text,
  exceeding its 4.5:1 normal-text requirement. White frames give **10.40:1**.
  The same dark focus-ring color exceeds the 3:1 non-text threshold.
- Tab reaches all four links with a visible dark ring; hover underlines remain,
  and Enter on Hours navigates correctly. At 1280px with 200% root text sizing
  the document/contact links fit; increased text spacing fits at 320px.
- The focused WCAG A/AA scan reports no violations and four contrast-incomplete
  nodes; compositing and rendered pixels supply the contrast evidence. Full
  lint passed under Node 24.18.1, with CSS lint repeated after the focus change.

The isolated browser harness uses cached fonts/styles/Leaflet resources, stubbed
third-party frames/map tiles, and blocks uncached external resources and
non-GET/HEAD requests. It does not verify actual video playback or vendor
content. Temporary evidence is under `/tmp/drdoug-accessibility-check/` in
`topbar-transparent-2026-12-08.cjs`, its JSON/screenshots, and
`topbar-transparent-2026-12-08-pixels.json`. No dependencies or maintained tests
were added. These are component checks, not whole-page conformance.

## Right-aligned video-control followup

December 8, 2026. At Ryan's request, the circular play/pause button now sits at
the far right of the contact row instead of beneath it. The existing script
already places it inside the contact bar. CSS now uses that flex layout, lets
the contact group shrink/wrap in its own space, and keeps the button at 40px
with a 1rem right margin. A dark focus-ring color maintains contrast over the
video while preserving the shared 4px ring width and flush placement.

Focused Chromium 157.0.8103.78/Playwright 1.65.1 checks passed at 11 widths from
320–1920px: the button stays inside the header, to the right of all contact
content, without overlap or document overflow. Mobile and desktop screenshots
were reviewed. At 1280px with 200% root text sizing and at 320px with increased
text spacing, links and button fit. Tab reaches the control after the four
contact links; Enter pauses, Space plays, focus is retained, and the button
does not shift between states. Reduced-motion initial load/preference changes,
explicit play, and retained pause also pass. Full lint passed under Node 24.18.1.

Evidence is `/tmp/drdoug-accessibility-check/video-right-2026-12-08.cjs`, its JSON,
and screenshots. The harness uses cached public assets, stubs third-party frames
and tiles, and blocks external playback/payment requests. Actual playback,
physical-device/browser zoom, deployment, and independent checks remain pending
under ADA-014/local finding 07. No JavaScript, markup, dependencies, or maintained
tests were changed for this positioning adjustment.
