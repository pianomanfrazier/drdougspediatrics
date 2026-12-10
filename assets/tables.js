(() => {
    const wrappers = document.querySelectorAll('.table-wrapper');

    function updateTabStops() {
        wrappers.forEach(wrapper => {
            // Keep native arrow-key scrolling available when content overflows,
            // without adding unnecessary Tab stops when the whole table fits.
            wrapper.tabIndex = wrapper.scrollWidth > wrapper.clientWidth ? 0 : -1;
        });
    }

    const observer = new ResizeObserver(updateTabStops);
    wrappers.forEach(wrapper => {
        observer.observe(wrapper);
        observer.observe(wrapper.querySelector('table'));
    });
    updateTabStops();
    document.fonts.ready.then(updateTabStops);
})();
