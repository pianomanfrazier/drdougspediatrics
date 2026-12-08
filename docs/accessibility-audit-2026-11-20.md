# Dr. Doug's Pediatric Dentistry accessibility audit

November 20, 2026. **Historical baseline: preserve the dated observations and statuses below.** The external report has now been reconciled and the first repair batch implemented locally. See the [December 6 progress addendum](#december-6-progress-addendum) and [current remediation plan](site-update-plan.md) for subsequent verification and remaining work.

See the [site update plan](site-update-plan.md) for reconciliation with the external report, the Stripe migration, and the requirement to keep the site lean and framework-free.

The site has confirmed accessibility barriers in payment entry, keyboard focus, zoom, contrast, navigation, and content markup. Address the payment dialog and its feedback first, then zoom, contrast, motion, and content semantics. This is an engineering audit against WCAG 2.2 A and AA, not a completed conformance certification.

## Scope and evidence

Reviewed the Home page and Payment Plans page at repository revision e9f8fbe, including all first-party HTML, CSS, and JavaScript. Compared the deployed Netlify index.html, payment-plans/index.html, assets/style.css, and assets/payment.js byte-for-byte with the repository; all four matched. Examined the live Netlify pages as well as a locally served copy.

Ran axe-core 4.14.1 in Chromium 157.0.8103.78; tested keyboard interactions, inspected the browser accessibility tree, checked desktop layouts and a 320 CSS pixel viewport, simulated prefers-reduced-motion, sampled contrast behind text in a paused live video frame, and inspected the linked PDFs using pdfinfo and pdftotext. A 320 CSS pixel viewport checks the layout width used for reflow at a 1280px desktop viewport enlarged to 400%; it is not a separate claim that every browser zoom behavior was tested. All non-GET/HEAD browser requests were blocked. No payment or financing application was submitted.

The baseline Home scan reported five rule groups and 21 node findings; Payment Plans reported four groups and five node findings. Those totals include best-practice warnings and are not counts of distinct WCAG failures. Manual interaction and source inspection exposed additional issues that axe did not report. Priorities below reflect user impact, rather than copying automated severity labels.

## Confirmed findings

### Finding 01 Hidden controls still receive keyboard focus

**Priority:** High. **Status:** Open.

**Location:** assets/style.css:135 and :156; assets/btt-btn.js; index.html:101 and :191.

**Evidence:** From a fresh Home load, Tab reaches the invisible close link, account input, amount input, and payment button immediately after the Hours link. The closed dialog is opacity:0 with z-index:-1, but remains displayed and focusable. Closing the dialog also leaves focus on its now invisible close link. The back-to-top link can receive focus with opacity:0 at the top of the page.

**Impact:** Sighted keyboard users lose track of focus; screen-reader users encounter controls belonging to an apparently closed dialog.

**Fix:** Use hidden/display:none or an inactive native dialog for the closed state, and remove hidden controls from interaction and the accessibility tree. Restore focus on close. Hide the back-to-top link in a way that removes it from tab order, or make it visible on focus.

**Relevant criteria:** 2.4.3 Focus Order; 2.4.7 Focus Visible; 2.4.11 Focus Not Obscured where focus remains behind the active overlay.

**Retest:** No hidden control occurs in the tab order; closing payment returns focus to Make a Payment; focusing back-to-top always produces a visible control and indicator.

### Finding 02 The payment modal lacks dialog semantics and focus management

**Priority:** High. **Status:** Open.

**Location:** index.html:101; assets/payment.js:71 and :84.

**Evidence:** Activating Make a Payment with Enter opens the overlay but leaves focus on the obscured trigger. Tab from the final payment control exits to the underlying page. Escape leaves the dialog open. No dialog role, accessible dialog title, aria-modal, focus containment, or inert background is implemented.

**Impact:** Keyboard and assistive-technology users cannot reliably perceive and operate the modal context.

**Fix:** Prefer a native dialog opened with showModal(), give it a visible accessible heading, place initial focus inside it, provide a named close button and Escape behavior, and restore focus to the trigger. If retaining a custom modal, implement equivalent modal behavior with background interaction disabled.

**Relevant criteria:** 2.4.3, 2.4.11, and 4.1.2 Name, Role, Value. Escape and focus containment are modal-pattern recommendations supporting usable behavior; their absence is not being counted as separate WCAG failures.

**Retest:** Open using Enter and Space on a native trigger button, navigate in both tab directions, close using Escape and the close button, and verify focus restoration.

### Finding 03 Payment validation is communicated only through color

**Priority:** High. **Status:** Open.

**Location:** assets/payment.js:31 and :88; assets/style.css:198; index.html:104.

**Evidence:** Submitting empty fields adds only the error CSS class. There is no error text, aria-invalid, aria-describedby, or error announcement. Inputs have no format instructions even though the code requires a two-to-five-digit account reference and an amount with exactly two decimal places. An entry such as 100 is rejected without an explanation.

**Impact:** Users cannot determine what failed or how to correct it; red borders alone do not convey errors to everyone.

**Fix:** Describe required formats before submission. Add field-specific error text, associate it with each input, update aria-invalid, and provide a usable focus/error-summary strategy. Keep account references as strings and explain amounts in dollars. Use a form and submit handling so Enter works consistently.

**Relevant criteria:** 1.4.1 Use of Color; 3.3.1 Error Identification; 3.3.2 Labels or Instructions; 3.3.3 Error Suggestion.

**Retest:** Empty, malformed, and corrected entries produce clear visible and programmatically associated feedback.

### Finding 04 Payment result handling is broken

**Priority:** High. **Status:** Open.

**Location:** assets/payment.js:20 and :59–67; no message-box element exists in index.html.

**Evidence:** Successful and failed mocked charge responses both throw when querySelector is called on null. A mocked network error only produces a console message. These controlled mocks were performed earlier in this investigation against the same source; no real charge was attempted.

**Impact:** A customer may have been charged successfully without receiving a result on the page, or may fail to receive actionable failure feedback.

**Fix:** Add a persistent visible status region outside the closed account-entry modal; expose updates using role=status and aria-atomic=true. Handle confirmed success, confirmed failure, and an unknown outcome after connection loss distinctly. Do not tell the customer that a payment failed solely because the response was lost. Prevent duplicate submissions during processing.

**Relevant criteria:** Functional defect with accessibility impact; 4.1.3 Status Messages applies to the repaired result feedback, and failed input/payment errors also need accessible identification. The absence of any rendered status is not being presented as an independent proof of a 4.1.3 failure.

**Retest:** Stub success, decline, malformed response, and lost response; confirm visible and announced outcomes. Validate the real payment path separately in Stripe test mode.

**December 7 repair:** visible status feedback and server-verified result handling
are implemented locally on the existing legacy integration. Maintained mocked
tests and focused Chromium checks cover success, decline, pending/uncertain
outcomes, duplicate suppression, and reload protection. Actual Stripe test-mode,
screen-reader announcements, deployed behavior, and assessor review remain
pending. See the [repair record](accessibility-repairs-2026-12-06.md#payment-result-followup).

### Finding 05 Both pages disable mobile zoom

**Priority:** High. **Status:** Open.

**Location:** index.html:11; payment-plans/index.html:9.

**Evidence:** Both viewport declarations specify maximum-scale=1.0 and user-scalable=no. axe flags both. Some browsers override these restrictions, but that does not make the markup appropriate across devices.

**Impact:** Low-vision users can be prevented from enlarging content.

**Fix:** Use width=device-width, initial-scale=1 and allow browser zoom.

**Relevant criterion:** 1.4.4 Resize Text.

**Retest:** Confirm pinch zoom and text enlargement on actual mobile browsers; check that enlargement does not obscure controls or content.

### Finding 06 Text and control contrast need improvement

**Priority:** High. **Status:** Open.

**Location:** assets/style.css:145, :191, :198, and :255; index.html:94; Leaflet-generated popup close control.

**Evidence:** Paused the live background video and captured the same frame with and without foreground text, preserving layout. Using the CSS foreground #303636 and background pixels underneath solid text glyphs, the Home title reached approximately 2.38:1; large text requires 3:1. At 320px, the phone text reached about 2.81:1, email 2.96:1, and Location 2.92:1; this 17.6px bold text requires 4.5:1. Measurements are examples from one video frame, not an assertion that every frame fails.

**Additional evidence:** Payment input border #cececf is about 1.44:1 against the modal background and 1.57:1 against white. Its white fill differs only slightly from the modal, making the low-contrast boundary the primary visual identifier. Error border #ff7076 is about 2.68:1 against white. Leaflet's popup close glyph #c3c3c3 is about 1.76:1 against white. Author-styled visual cues needed to identify controls should reach 3:1.

**Fix:** Give header text a reliably contrasting backing or change the overlay/text scheme to meet contrast across the entire video. Strengthen input boundaries and error indicators, plus the popup close icon. Do not rely on one visually favorable video frame.

**Relevant criteria:** 1.4.3 Contrast Minimum; 1.4.11 Non-text Contrast.

**Retest:** Measure normal and hover/focus/error states; check the video at multiple times and screen sizes. Recheck form boundaries after any design changes.

### Finding 07 Autoplay background motion has no user pause control

**Priority:** Medium. **Status:** Open.

**Location:** index.html:167; assets/style.css:269.

**Evidence:** The hero uses Vimeo background=1. The live player reports a duration of 53 seconds; motion runs behind other content without an exposed pause/stop/hide control. Simulating prefers-reduced-motion leaves the video displayed and the source unchanged. There is no application code that responds to that preference.

**Impact:** Persistent motion can distract users and make reading difficult.

**Fix:** Provide a clearly named keyboard-accessible pause/resume control or use a static image. Also honor reduced-motion preferences with a static alternative.

**Relevant criterion:** 2.2.2 Pause, Stop, Hide. Reduced-motion preference support is an additional recommendation, not a separate AA failure asserted here.

**Retest:** A user can stop motion without losing other content; the setting stays effective while using the page.

### Finding 08 Several interactive controls have no accessible name

**Priority:** Medium. **Status:** Open.

**Location:** index.html:103, :659, and :665; assets/map.js:5.

**Evidence:** axe flags the payment close link and Facebook/Instagram links as unnamed. The accessibility tree confirms empty link names. The Leaflet marker is also rendered as an interactive, focusable image with empty alt and no name.

**Impact:** Users of screen readers or voice control cannot reliably identify those controls.

**Fix:** Use a native Close payment dialog button with an accessible name. Add names to the social links. Give the map marker an appropriate name and interactive semantics, or remove redundant interaction if the address remains available in text. Mark decorative icon SVGs aria-hidden=true.

**Relevant criteria:** 1.1.1 Non-text Content; 2.4.4 Link Purpose; 4.1.2 Name, Role, Value as applicable to each control.

**Retest:** Inspect accessible names and operate each control by keyboard. Confirm the popup address remains available without requiring map interaction.

### Finding 09 Accordion expansion state is not exposed

**Priority:** Medium. **Status:** Open.

**Location:** index.html:409 and :475; assets/accordion.js:2.

**Evidence:** All 13 accordion buttons lack aria-expanded and aria-controls. Enter opens a tested panel and Space closes it, but no expanded/collapsed state is exposed. The script only updates CSS classes.

**Impact:** A screen-reader user hears a button without learning whether its content is expanded.

**Fix:** Give every button aria-expanded and aria-controls and update states whenever any panel opens or closes. Keep hidden panels out of the accessibility tree. Use headings containing buttons, following the accordion pattern.

**Relevant criterion:** 4.1.2 Name, Role, Value.

**Retest:** Keyboard activation still works and accessible state always matches visibility, including when opening another accordion closes the previous one.

### Finding 10 Embedded frames have no accessible names

**Priority:** Medium. **Status:** Open.

**Location:** index.html:168, :201, :263, :376, :387, :414, :422, :481, :492, and :501.

**Evidence:** All 10 homepage frames lack title or other accessible naming. Five currently exposed frames are flagged by axe; the other five occur in initially collapsed panels and are confirmed in the source.

**Impact:** Users cannot distinguish the review embed and informational videos when navigating by frame.

**Fix:** Add specific titles describing each informational video and the reviews frame. Treat the purely decorative background separately: remove it from keyboard navigation and the accessibility tree if it conveys no information, while retaining an accessible pause control when motion remains.

**Relevant criterion:** 4.1.2 Name, Role, Value.

**Retest:** Open each video panel and inspect frame navigation; every exposed frame has a useful, distinct name.

### Finding 11 Homepage text does not fully reflow at 320 CSS pixels

**Priority:** Medium. **Status:** Open.

**Location:** assets/style.css:36, :145, and footer rules; index.html:51 and :600.

**Evidence:** At 320px the document scroll width is 348px. The header email extends to about x=325px and the footer email to x=348px. overflow-x:hidden clips the excess. Screenshot evidence shows the header email cut off. Payment Plans remained 320px wide in the tested state.

**Impact:** Magnification and narrow-screen users lose visible contact text.

**Fix:** Allow long email text to wrap, constrain flex children with min-width:0 where needed, and remove the overflow cause rather than masking it globally. Review the horizontally scrolling section navigation too.

**Relevant criterion:** 1.4.10 Reflow.

**Retest:** Contact text and controls fit without loss at 320 CSS pixels. The separate horizontal scrolling inside data tables is not automatically a failure: genuine two-dimensional tables have a reflow exception.

### Finding 12 The Home link accessible name omits its visible label

**Priority:** Medium. **Status:** Open.

**Location:** payment-plans/index.html:49.

**Evidence:** Visible text is Home; aria-label overrides it with Back to main site. axe flags the mismatch locally and on the live page.

**Impact:** A voice-control user saying Click Home may not activate the visible control.

**Fix:** Remove the redundant aria-label or change it to include Home, such as Home — back to main site.

**Relevant criterion:** 2.5.3 Label in Name.

**Retest:** The accessible name contains the visible text Home and navigation still returns to the homepage.

### Finding 13 The opening hours table has no programmatic headers

**Priority:** Medium. **Status:** Open.

**Location:** index.html:218.

**Evidence:** Every hours-table cell is td. There are zero th cells and no explicit header associations, despite the visual day/AM/PM relationships.

**Impact:** Screen-reader table navigation does not identify row and column relationships as clearly as the visual layout.

**Fix:** Add appropriate column headers and day row headers using th and scope, or present the schedule as a semantic list with explicit day/time text. Give tables descriptive captions when useful; a caption is not independently required in every case.

**Relevant criterion:** 1.3.1 Info and Relationships.

**Retest:** Navigate cells with a screen reader and confirm that the day and time period remain clear. The pricing tables already have th cells; their missing explicit scope alone is not treated as a separate failure for these simple tables.

### Finding 14 The award photo conveys information without a text alternative

**Priority:** Medium. **Status:** Open.

**Location:** index.html:559; assets/images/gallery/DrDougJuly-40.jpg.

**Evidence:** The photo visibly announces the 2020 Herald Journal Readers Choice Best Pediatric Dentist award for Dr. Doug's Pediatric Dentistry. The image has alt="" and only a title attribute. Its accessible image name is empty in the inspected browser tree, and the award is not provided as surrounding page text.

**Impact:** The award information is unavailable to users relying on text alternatives.

**Fix:** Add an accurate concise alt or adjacent equivalent text. Review other photos individually: purely decorative atmosphere photos may correctly retain empty alt, and not every gallery photograph needs a description.

**Relevant criterion:** 1.1.1 Non-text Content.

**Retest:** The award information is available in the accessibility tree without depending on the image tooltip.

## Additional improvements and manual review

A. Improve page landmarks and bypass navigation. The Home page's hero, contact links, and quick links are outside a header landmark; Payment Plans has no main landmark. axe flags these as best practices. Add appropriate header/nav/main structure and a visible-on-focus skip link. Missing a skip link or main landmark by itself is not being counted here as an automatic WCAG failure; evaluate available bypass mechanisms and repeated blocks.

B. Review captions, transcripts, and audio description for all eight informational Vimeo videos. Most player API requests timed out and several video frames encountered Cloudflare challenges in this automated browser. That is an audit limitation, not proof of missing captions or a customer-facing outage. The background player returned an English auto-generated caption track, but the existence of that track says nothing about caption accuracy or the other videos. Verify captions by watching with audio off; verify meaningful visual information is described where required. Related criteria: 1.2.2, 1.2.3, and 1.2.5. A transcript alone does not satisfy captions for synchronized video, and does not necessarily replace the AA audio-description requirement.

C. Review the linked PDFs as documents. Small Smiles Club sign up sheet.pdf is untagged. Medical History.pdf and New Patient Registration and policies.pdf are tagged, but tagging alone does not prove correct reading order or structure. All three contain extractable text; none contains interactive PDF form fields. Inspect reading order, headings, lists, and usable instructions with assistive technology. If digital completion is intended, provide accessible fillable fields or an HTML form; print-only forms do not automatically fail merely because they have no interactive fields. The inactive breach-notice PDF was inspected for metadata only and is not part of the active-page findings.

D. Complete third-party testing. The Cherry widget rendered on local and live pages and its initial state was included in axe scanning, but language changes, all calculator states, external application pages, and account management were not fully audited. No financing application was started. The reviews provider redirected to opera.vynetrellis.com and its complete internal experience was not verified. The Stripe card-entry popup and actual success/decline paths need testing in Stripe test mode, plus a screen-reader pass; no live checkout was submitted.

E. Complete assistive-technology and browser testing. Browser keyboard checks and accessibility-tree inspection were performed, but NVDA/Firefox, VoiceOver/Safari, mobile screen readers, real speech input, forced-colors mode, 200% text-only enlargement, and user text-spacing overrides were not tested end to end. Do not interpret unlisted criteria as passing. In particular, input target dimensions below 24px alone do not prove a 2.5.8 failure because spacing exceptions must be evaluated.

## Positive observations

Both pages set lang=en, have distinct page titles and a visible h1. Payment inputs already have associated label elements. Native accordion buttons respond to Enter and Space. The office address is available as footer text independent of the map. Standard dark buttons have strong text contrast (about 7.68:1 for #eaeaea on #414949). Payment Plans fit the 320px viewport in the initial state. These are limited observations, not whole-page passes.

## Original remediation priorities

1. Repair hidden focus targets, modal behavior, validation feedback, and payment-result feedback together. Test the complete payment flow with Stripe test-mode credentials.
2. Restore zoom, fix the moving-header contrast and motion control, and repair mobile contact-text wrapping.
3. Name controls/frames, expose accordion state, repair the Home link name, add hours-table headers, and provide the award text alternative.
4. Improve landmarks and complete video, PDF, third-party, and assistive-technology verification before claiming conformance.

## Evidence retention

The reproduction steps and key measurements above are the durable audit record. Raw scans, accessibility trees, screenshots, and tooling were generated under `/tmp/drdoug-accessibility-audit` during the investigation; those temporary files and the ZIP shared in the conversation may not remain available. They are not required to use this findings list. Recollect current browser evidence when implementing and verifying repairs.

## Standards and implementation references

WCAG 2.2 quick reference: https://www.w3.org/WAI/WCAG22/quickref/
Modal dialog pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
Accordion pattern: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
Status messages: https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22
Non-text contrast: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
Label in name: https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html
Pause, stop, hide: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
Reflow and table exceptions: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html

The November 20 audit did not change website behavior or dependencies. This repository copy preserves its findings for later work. Findings describe revision `e9f8fbe`; line numbers may move as repairs are made.

## December 6 progress addendum

The [first repair batch](accessibility-repairs-2026-12-06.md) was checked against
current source and a locally rendered copy in Chromium 157 with axe-core 4.14.1.
The original measurements and open statuses above describe the November baseline;
the following records subsequent implementation without rewriting that evidence.

| Local finding | Current repair progress |
| --- | --- |
| 01, 02 | Native payment dialog now hides closed controls, names its context, focuses the account field, makes the background inert, contains forward/reverse Tab navigation, and restores trigger focus on Escape/Close. Verified locally alongside the earlier back-to-top repair; real assistive-technology/device and Stripe test-mode checks pending. |
| 03 | Partial: text errors, associations, invalid state, first-error focus, Enter submission, and persistent USD/help text implemented locally. December 7: existing 2–5 digit account rule retained at Ryan’s direction, with explicit instructions and error guidance. Independent retest remains pending. |
| 05 | Both viewport restrictions removed; 2× page scaling checked through browser emulation. Actual phone pinch zoom and full enlarged-layout checks remain pending. |
| 06 | Partial: map close icon and contact-bar contrast repaired locally. The contact backing alone provides at least 5.05:1 text contrast; darkest rendered test measured 7.66:1. Title/tagline changes reverted and their contrast repair deferred at Ryan's request. Input/error boundaries now have verified local contrast; live-video and independent retests remain open. |
| 07 | Background-video control implemented locally: Pause stops/removes the player, Play restarts it, and reduced-motion/no-JavaScript visitors get the static photo. Keyboard, focus, narrow placement, and preference checks passed with playback stubbed. Live Vimeo/device and independent retests remain pending. |
| 08 | Social/map names and operation retained; native payment close button now named and verified with keyboard and targeted scans. Independent/assistive-technology retests pending. |
| 09 | Accordion followup: all 13 buttons now sit inside headings with panel relationships and synchronized expanded/hidden states. Keyboard operation, mutual closing, browser states, narrow layouts, and targeted scans verified locally; human screen-reader speech and assessor retest remain pending. |
| 10 | Distinct parent-frame names verified in the accessibility tree, including five panels opened using the keyboard. Decorative background omitted from that tree. Player/widget internals and full screen-reader frame navigation remain unverified. |
| 11 | Reflow followup: header/footer emails wrap with the full address visible; menu wraps into rows for external ADA-027. No document/menu overflow at seven widths from 320–1600 CSS pixels; keyboard, enlarged-text, and text-spacing checks pass locally. Actual browser zoom, phone, and live-embed retests remain pending. |
| 12 | Home name now matches visible text; Tab focus and Enter navigation verified locally. |
| 13 | Three column headers and seven day row headers are exposed by the browser; closed days are explicit in both time periods. Actual screen-reader table navigation remains pending. |
| 14 | Award alternative verified against the actual photograph and browser name; external ADA-010's additional office/family alternatives also implemented and checked. |

External ADA-025's stronger Home focus outline was also checked visually and in
computed styles. No external finding has an assessor-confirmed closure. Live motion retesting,
title/tagline contrast, payment processing/account-format confirmation, document, and vendor barriers remain open. The
first batch's narrow-view check still measured a 348px document at a 320px viewport. The later
[reflow followup](accessibility-repairs-2026-12-06.md#reflow-followup) now measures
320px at that width, with the full contact text visible and all menu links fitting.

The [map followup](accessibility-repairs-2026-12-06.md#map-followup) also addresses
external ADA-026 using the report's suggested phone preview: touch dragging and
map gesture handling are disabled, while zoom controls and page scrolling remain
available. An office-provided Google Maps link opens separately for exploration;
desktop mouse dragging is retained. The current Leaflet integration was verified
locally with cached library assets, stubbed tiles, and a stubbed external
destination. Actual phone/screen-reader, live-map, and external-service retesting
remain pending.

The [contrast followup](accessibility-repairs-2026-12-06.md#contrast-followup)
addresses external ADA-013 with a translucent contact-bar backing. The original
title, tagline, and video layout have been restored; title/tagline contrast work
is deferred at Ryan's request.
Simulated video extremes and local keyboard/layout checks passed. Targeted
contrast scans reported incomplete results, which received rendered-pixel review;
actual video playback was excluded from those checks.

## December 8 title/tagline addendum

Ryan requested resuming the deferred title/tagline work. The gray overlay now
uses 0.75 opacity, and mobile/desktop fonts are larger with scalable line spacing
and wrapping. A same-day refinement softened `#111` to `#303636` and reduced
desktop title/tagline sizes to 4em/2.5em; mobile retains 2.2em/1.5em. All qualify
as large text. Rendered black/white/patterned background checks establish at
least **3.47:1** contrast for the refined color, exceeding the 3:1 large-text
requirement for this portion of local finding 06. Normal layouts fit from
320–1920px; enlarged text and spacing checks pass for the title/tagline.
Combining a 320px viewport with 200% root font sizing still gives a 522px
document due to other content; the original hero styles reproduce it. This
does not establish whole-page conformance or close the full finding. Deployment,
actual zoom/devices/live-video checks, and independent retest remain pending.
See the [December 8 verification record](accessibility-repairs-2026-12-06.md#title-and-tagline-followup).

December 8 contact-bar refinement: the separate white backing was removed at
Ryan's request. Contact links and their keyboard focus-ring color now use
`#1a1a1a` over the shared 0.75 gray video overlay. Rendered black/white/patterned
background checks establish at least **4.91:1** text contrast, exceeding 4.5:1.
Responsive layouts, text enlargement/spacing, and keyboard checks pass locally.
This supersedes the earlier white-backing design for ADA-013/local 06 and depends
on the retained shared overlay. Deployment, real-device/live-video, and assessor
checks remain pending; see the [transparent-bar record](accessibility-repairs-2026-12-06.md#transparent-top-bar-followup).
