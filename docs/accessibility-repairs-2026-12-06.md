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
`assets/style.css`; the accordion followup below also changes `assets/accordion.js`.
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
- At 320px, existing contact/menu reflow issues remain; the document still measures
  348px wide. The hours table retains its existing horizontal scroll container for
  two-dimensional content. This batch does not close ADA-027 or local finding 11.
- Axe no longer reports the repaired parent-frame titles, social-link names,
  viewport restrictions, or Home label mismatch. Remaining first-party scan
  findings include the payment close link and map-attribution links; contrast and
  other incomplete results still require review. An initial map contrast result
  occurred during Leaflet's fade-in and is not evidence that contrast was repaired.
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
  narrow screenshots. No header overflow was observed. Existing contact/menu
  reflow issues elsewhere remain open.
- Text contrast is approximately 10.97:1 collapsed, 10.11:1 hovered, and 9.30:1
  expanded. The dark focus outline exceeds 13:1 against these backgrounds.
- JavaScript syntax and whitespace checks passed. No new dependency or maintained
  test suite was added; temporary evidence is in
  `/tmp/drdoug-accessibility-check/accordion-after.json` and related screenshots.

Actual screen-reader announcements, real video-player keyboard behavior,
additional browser/device combinations, and independent retesting remain pending.
No payment requests, vendor changes, or deployments were performed.
