const LAT = 41.754280
const LONG = -111.828950
const LAT_LONG = [LAT, LONG]
const touchMap = L.Browser.mobile || window.matchMedia('(any-pointer: coarse)').matches;
var mymap = L.map('mapid', {
    dragging: !touchMap,
    gestureHandling: !touchMap,
    scrollWheelZoom: !touchMap,
    touchZoom: false,
    tap: false
}).setView(LAT_LONG, 13);
const locationName = "Dr. Doug's Pediatric Dentistry location";
var marker = L.marker(LAT_LONG, { alt: locationName, title: locationName }).addTo(mymap);
const markerIcon = marker.getElement();
markerIcon.setAttribute('role', 'button');
markerIcon.setAttribute('aria-label', locationName);
markerIcon.setAttribute('aria-expanded', 'false');

// Leaflet 1.7.1 already supports Enter; add Space without scrolling the page.
markerIcon.addEventListener('keydown', event => {
    if (event.key === ' ') event.preventDefault();
});
markerIcon.addEventListener('keyup', event => {
    if (event.key === ' ') marker.togglePopup();
});

const popupContent = L.DomUtil.create('div');
popupContent.innerHTML = "<b>Dr. Doug's Pediatric Dentistry</b><br>1250 N 211 E, Suite 110<br>Logan, UT 84341";
const closeButton = L.DomUtil.create('button', 'map-popup-close', popupContent);
closeButton.type = 'button';
closeButton.setAttribute('aria-label', 'Close map popup');
closeButton.title = 'Close map popup';
closeButton.textContent = '×';

function closeMapPopup() {
    marker.closePopup();
    markerIcon.focus({ preventScroll: true });
}

closeButton.addEventListener('click', closeMapPopup);
closeButton.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        event.stopPropagation();
        closeMapPopup();
    }
});
marker.on('popupopen', event => {
    markerIcon.setAttribute('aria-expanded', 'true');
    closeButton.hidden = false;
    event.popup.getElement().setAttribute('aria-hidden', 'false');
});
marker.on('popupclose', event => {
    markerIcon.setAttribute('aria-expanded', 'false');
    closeButton.hidden = true;
    event.popup.getElement().setAttribute('aria-hidden', 'true');
});
marker.bindPopup(popupContent, { closeButton: false }).openPopup();

L.tileLayer('https://api.mapbox.com/styles/v1/{id}/tiles/{z}/{x}/{y}?access_token={accessToken}', {
    attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Imagery © <a href="https://www.mapbox.com/">Mapbox</a>',
    maxZoom: 18,
    id: 'mapbox/streets-v11',
    tileSize: 512,
    zoomOffset: -1,
    accessToken: 'pk.eyJ1IjoicGlhbm9tYW5mcmF6aWVyIiwiYSI6ImNra3VlenJmcTBxNmYzMW15a3hpcjl5dnEifQ.5rc5XjsjHEUAZn5uXVVZkg'
}).addTo(mymap);
