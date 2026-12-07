(() => {
    const container = document.querySelector('#bgvid');
    const button = document.querySelector('#video-toggle');
    const label = button.querySelector('.video-label');
    const contactBar = document.querySelector('.top-bar');
    const template = container.querySelector('iframe');
    const source = template.dataset.src;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = null;

    template.remove();

    function stop() {
        // Removing the player stops playback even if its API or network fails.
        if (frame) frame.remove();
        frame = null;
        label.textContent = 'Play background video';
        button.dataset.playing = 'false';
        button.title = 'Play background video from the beginning';
    }

    function play() {
        frame = template.cloneNode(false);
        frame.removeAttribute('data-src');
        frame.hidden = false;
        frame.src = source;
        container.append(frame);
        label.textContent = 'Pause background video';
        button.dataset.playing = 'true';
        button.title = 'Pause background video and show the office photo';
    }

    button.addEventListener('click', () => {
        if (frame) stop();
        else play();
    });

    // A new reduced-motion request stops playback; changing back never
    // overrides a visitor's explicit pause.
    motion.addEventListener('change', event => {
        if (event.matches) stop();
    });

    contactBar.append(button);
    stop();
    button.hidden = false;
    if (!motion.matches) play();
})();
