(() => {
    const map = document.getElementById('mapid');
    const leaflet = 'https://unpkg.com/leaflet@1.7.1/dist/leaflet';
    const gestures = 'https://unpkg.com/leaflet-gesture-handling@1.2.2/dist/leaflet-gesture-handling.min';

    function load(url, integrity) {
        const isStyle = url.endsWith('.css');
        const element = document.createElement(isStyle ? 'link' : 'script');
        if (isStyle) {
            element.rel = 'stylesheet';
            element.href = url;
        } else {
            element.src = url;
        }
        if (integrity) {
            element.integrity = integrity;
            element.crossOrigin = 'anonymous';
        }
        return new Promise((resolve, reject) => {
            element.onload = resolve;
            element.onerror = reject;
            document.head.append(element);
        });
    }

    async function loadMap() {
        try {
            await Promise.all([
                load(leaflet + '.css', 'sha512-xodZBNTC5n17Xt2atTPuE1HxjVMSvLVW9ocqUKLsCC5CXdbqCmblAshOMAS6/keqq/sMZMZ19scR4PsZChSR7A=='),
                load(gestures + '.css'),
                load(leaflet + '.js', 'sha512-XQoYMqMTK8LvdxXYG3nZ448hOEQiglfqkJs1NOQV44cWnUrBc8PkAOcXy20w0vlaXaVUearIOBhiXZ5V3ynxwA==')
                    .then(() => load(gestures + '.js'))
            ]);
            await load('/assets/map.js');
        } catch {
            // The street address and Google Maps link also work without Leaflet.
        }
    }

    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                observer.disconnect();
                loadMap();
            }
        }, { rootMargin: '300px 0px' });
        observer.observe(map);
    } else {
        loadMap();
    }
})();
