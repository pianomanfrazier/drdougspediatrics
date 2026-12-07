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

Changes are limited to `index.html`, `payment-plans/index.html`, and
`assets/style.css`. No payment JavaScript/backend changes, dependencies, PDFs,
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
