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

    function fitVideo() {
        if (!frame) return;
        // Wrapped content can make the hero taller than the viewport. Round
        // outward to keep fractional layout pixels from revealing the photo.
        const width = Math.ceil(Math.max(container.clientWidth, container.clientHeight * 16 / 9)) + 2;
        frame.style.width = `${width}px`;
        frame.style.height = `${width * 9 / 16}px`;
    }

    new ResizeObserver(fitVideo).observe(document.querySelector('#video-container'));
    window.addEventListener('resize', fitVideo);

    function stop() {
        // Removing the player stops playback even if its API or network fails.
        if (frame) frame.remove();
        frame = null;
        label.textContent = 'Play background video';
        button.dataset.playing = 'false';
        button.title = 'Play background video from the beginning';
    }

    function play() {
        const url = new URL(source);
        if (window.matchMedia('(max-width: 768px)').matches) {
            url.searchParams.set('initial_quality', '540p');
            url.searchParams.set('max_quality', '540p');
        } else {
            url.searchParams.set('quality', '720p');
        }
        frame = template.cloneNode(false);
        frame.removeAttribute('data-src');
        frame.hidden = false;
        frame.src = url.href;
        fitVideo();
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
