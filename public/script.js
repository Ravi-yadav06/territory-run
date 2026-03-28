const socket = io();

// Map Setup
const map = L.map('map').setView([0, 0], 13);
L.tileLayer('https://{s}.google.com/vt/lyrs=s,h&x={x}&y={y}&z={z}', {
    maxZoom: 20,
    subdomains:['mt0','mt1','mt2','mt3']
}).addTo(map);

// Ensure map fills container
setTimeout(() => map.invalidateSize(), 100);
window.addEventListener('resize', () => map.invalidateSize());

// State
let myId = null;
let isRunning = false;
let watchId = null;
const markers = {};
const paths = {};
const territories = {};

// UI Elements
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const myPointsDisplay = document.getElementById('myPoints');
const myAreaDisplay = document.getElementById('myArea');

// Helper: Toast Notifications
function showToast(message, type = 'success') {
    const container = document.getElementById('notifications');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

// Socket: Initial Data
socket.on('me', (user) => {
    myId = user.userId;
    myPointsDisplay.innerText = Math.round(user.points);
});

socket.on('load-territories', (data) => {
    renderTerritories(data);
});

socket.on('territory-updated', (data) => {
    renderTerritories(data);
    showToast("Global territories updated!");
});

function renderTerritories(data) {
    // Clear old
    Object.values(territories).forEach(layer => map.removeLayer(layer));
    
    data.forEach(t => {
        const isMine = t.user_id === myId;
        const layer = L.geoJSON(t.polygon, {
            style: {
                color: isMine ? '#4ade80' : '#f87171',
                fillColor: isMine ? '#4ade80' : '#f87171',
                fillOpacity: 0.3,
                weight: 2
            }
        }).addTo(map).bindPopup(`Owner: ${t.username}`);
        territories[t.id] = layer;
        
        if (isMine) {
            myAreaDisplay.innerText = Math.round(t.area);
        }
    });
}

// Socket: Live Movement
socket.on('rec-location', (data) => {
    const { id, username, lat, lng, dbUserId } = data;
    
    if (!markers[id]) {
        markers[id] = L.marker([lat, lng]).addTo(map).bindPopup(username).openPopup();
        paths[id] = L.polyline([], { color: dbUserId === myId ? '#4ade80' : '#64748b', weight: 3 }).addTo(map);
    } else {
        markers[id].setLatLng([lat, lng]);
    }
    paths[id].addLatLng([lat, lng]);

    if (dbUserId === myId) {
        map.setView([lat, lng]);
    }
});

socket.on('user-disconnected', (id) => {
    if (markers[id]) map.removeLayer(markers[id]);
    if (paths[id]) map.removeLayer(paths[id]);
    delete markers[id];
    delete paths[id];
});

// Socket: Conflicts
socket.on('territory-won', (data) => showToast(`🏆 YOU CAPTURED TERRITORY from ${data.from}!`));
socket.on('territory-lost', (data) => showToast(`⚠️ YOUR TERRITORY WAS CAPTURED by ${data.by}!`, 'error'));
socket.on('capture-failed', (data) => showToast(`❌ Capture failed: ${data.reason}`, 'error'));

// Game Logic: Start Run
startBtn.addEventListener('click', () => {
    isRunning = true;
    startBtn.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    
    socket.emit('start-run');
    showToast("Race started! Stay active.");

    if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
            (pos) => {
                const { latitude, longitude } = pos.coords;
                socket.emit('sent-location', { lat: latitude, lng: longitude });
            },
            (err) => showToast("GPS Error: " + err.message, 'error'),
            { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
    }
});

// Game Logic: Stop Run
stopBtn.addEventListener('click', () => {
    isRunning = false;
    stopBtn.classList.add('hidden');
    startBtn.classList.remove('hidden');
    
    if (watchId) navigator.geolocation.clearWatch(watchId);
    socket.emit('stop-run');
    showToast("Processing your run, please wait...");
});

// Auth: Logout
document.getElementById('logoutBtn').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
});
