/* exported toggleAccordion -- called by the accordion buttons in index.html */
function toggleAccordion(button) {
    const shouldOpen = button.getAttribute("aria-expanded") !== "true";

    // Preserve the existing behavior: only one panel is open across both groups.
    document.querySelectorAll(".accordion-btn").forEach(control => {
        const expanded = control === button && shouldOpen;
        const panel = document.getElementById(control.getAttribute("aria-controls"));

        control.setAttribute("aria-expanded", String(expanded));
        panel.hidden = !expanded;
    });
}
