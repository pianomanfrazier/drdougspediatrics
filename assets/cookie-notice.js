(() => {
    const notice = document.querySelector('.cookie-notice');
    const dismiss = notice.querySelector('button');
    const key = 'drdoug.cookieNoticeDismissed';
    const root = document.documentElement;

    try {
        if (localStorage.getItem(key) === 'true') {
            notice.hidden = true;
            return;
        }
    } catch {
        // The notice still works for this page if browser storage is blocked.
    }

    dismiss.hidden = false;
    root.classList.add('cookie-notice-visible');
    const size = new ResizeObserver(() => {
        root.style.setProperty('--cookie-notice-height', `${notice.offsetHeight}px`);
    });
    size.observe(notice);

    dismiss.addEventListener('click', event => {
        try {
            localStorage.setItem(key, 'true');
        } catch {
            // Keep dismissal available even when it cannot be saved.
        }
        notice.hidden = true;
        size.disconnect();
        root.classList.remove('cookie-notice-visible');
        root.style.removeProperty('--cookie-notice-height');
        if (event.detail === 0) document.querySelector('[data-cookie-notice-next]').focus();
    });
})();
