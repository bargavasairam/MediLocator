document.getElementById("search-btn").addEventListener("click", searchMedicine);
document.getElementById("locate-btn").addEventListener("click", detectUserLocation);

let map;
let userLocation;
let directionsService;
let directionsRenderer;

// Initialize Google Map
window.initMap = function () {
    map = new google.maps.Map(document.getElementById("map"), {
        center: { lat: 28.6139, lng: 77.2090 },
        zoom: 12
    });

    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer();
    directionsRenderer.setMap(map);

    detectUserLocation();
};

// Detect User's Location
function detectUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            position => {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };

                map.setCenter(userLocation);
                new google.maps.Marker({
                    position: userLocation,
                    map: map,
                    title: "Your Location",
                    icon: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png"
                });
                console.log("📍 Location detected:", userLocation);
            },
            error => console.error("Error getting location", error),
            { enableHighAccuracy: true }
        );
    } else {
        alert("Geolocation is not supported by this browser.");
    }
}

// Search Medicine Function
async function searchMedicine() {
    if (!map) {
        console.log("🗺 Map not initialized. Initializing now...");
        initMap();
    }

    const medicine = document.getElementById('search').value.trim();
    const resultsDiv = document.getElementById("results");

    if (!medicine) {
        alert("Please enter a medicine name!");
        return;
    }

    resultsDiv.innerHTML = `<h3>Searching for ${medicine}...</h3>`;

    try {
        const pharmaciesRef = window.collection(window.db, "pharmacies");
        const querySnapshot = await window.getDocs(pharmaciesRef);
        let foundPharmacies = [];

        querySnapshot.forEach(doc => {
            const data = doc.data();
            if (data.stock && data.stock[medicine] && data.stock[medicine].Available) {
                foundPharmacies.push({
                    name: data.name,
                    address: data.address,
                    phone: data.phone || "No phone available",
                    opening_hours: data.opening_hours || "No hours available",
                    lat: data.lat,
                    lng: data.lng,
                    quantity: data.stock[medicine].Quantity || 0
                });
            }
        });

        if (userLocation) {
            foundPharmacies = foundPharmacies.sort((a, b) => {
                const distA = getDistance(userLocation.lat, userLocation.lng, a.lat, a.lng);
                const distB = getDistance(userLocation.lat, userLocation.lng, b.lat, b.lng);
                return distA - distB;
            });
        }

        displayResults(foundPharmacies, medicine);
    } catch (error) {
        console.error("Error fetching data: ", error);
        resultsDiv.innerHTML = "<p>Error loading pharmacy data.</p>";
    }
}

// Calculate Distance (Haversine Formula)
function getDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Display Results Function
function displayResults(pharmacies, medicine) {
    const resultsDiv = document.getElementById("results");
    resultsDiv.innerHTML = `<h3>Pharmacies with ${medicine} (Sorted by Distance):</h3>`;

    if (!pharmacies.length) {
        resultsDiv.innerHTML += "<p>No pharmacy has this medicine in stock.</p>";
        return;
    }

    pharmacies.forEach(pharmacy => {
        const pharmacyInfo = document.createElement("div");
        pharmacyInfo.innerHTML = `
            <p><strong>${pharmacy.name}</strong><br>
            📍 ${pharmacy.address} <br>
            ☎️ ${pharmacy.phone} <br>
            ⏰ Open: ${pharmacy.opening_hours} <br>
            🏥 Stock: ${pharmacy.quantity} units available</p>
            <button onclick="getDirections(${pharmacy.lat}, ${pharmacy.lng}, '${medicine}', '${pharmacy.name}')">🛣 Get Directions</button>
            <hr>
        `;
        resultsDiv.appendChild(pharmacyInfo);

        new google.maps.Marker({
            position: { lat: pharmacy.lat, lng: pharmacy.lng },
            map: map,
            title: pharmacy.name
        });
    });

    if (pharmacies.length > 0) {
        map.setCenter({ lat: pharmacies[0].lat, lng: pharmacies[0].lng });
        map.setZoom(14);
    }
}

// Get Directions to Pharmacy
function getDirections(destLat, destLng, medicine, pharmacy) {
    if (!userLocation) {
        alert("User location not detected! Please enable location access.");
        return;
    }

    const request = {
        origin: userLocation,
        destination: { lat: destLat, lng: destLng },
        travelMode: google.maps.TravelMode.DRIVING
    };

    directionsService.route(request, function (result, status) {
        if (status === google.maps.DirectionsStatus.OK) {
            directionsRenderer.setDirections(result);
            saveRecentSearch(medicine, pharmacy);
        } else {
            alert("Could not find directions. Try again.");
        }
    });
}

// Save Recent Search
function saveRecentSearch(medicine, pharmacy) {
    let searches = JSON.parse(localStorage.getItem("recentSearches")) || [];
    searches.unshift({ medicine, pharmacy });
    localStorage.setItem("recentSearches", JSON.stringify(searches));
}
