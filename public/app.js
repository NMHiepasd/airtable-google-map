const map = L.map("map");
const markers = L.markerClusterGroup({
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
    disableClusteringAtZoom: 17
});

L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors"
    }
).addTo(map);

fetch("locations.json")
.then(res => res.json())
.then(locations => {

    const bounds = [];

    locations.forEach(location => {

        const marker = L.marker([
            location.lat,
            location.lng
        ]);

        markers.addLayer(marker);

        marker.bindPopup(`
            <b>${location.supplier_name}</b>
            <br><br>

            ${location.address}
            <br>

            ${location.city}

            <br><br>

            <a href="${location.google_pin}"
               target="_blank">
               rel="noopener noreferrer"

               Mở Google Maps

            </a>
        `);

        bounds.push([
            location.lat,
            location.lng
        ]);

    });

    map.fitBounds(bounds, {
        padding: [60, 60],
        maxZoom: 14
    });

    map.addLayer(markers);

});

autoPan: true