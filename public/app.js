// ReBlood Frontend Controller

let map = null;
let hospitalMarkers = [];
let donorMarkers = [];
let geofenceCircle = null;
let currentEmergency = null;
let currentHospital = null;
let stateHospitals = [];
let stateDonors = [];

// Initialize application on page load
document.addEventListener('DOMContentLoaded', async () => {
  initMap();
  await loadHospitals();
  await loadDonors();
  await loadStats();
  await loadBloodBanks();
  await loadOrganWaitlist();
});

// -------------------------------------------------------------
// 1. LEAFLET MAP INITIALIZATION & HELPERS
// -------------------------------------------------------------
function initMap() {
  // Center at Chennai coordinates
  map = L.map('map').setView([13.0600, 80.2500], 12);

  // OpenStreetMap with Dark-Mode filter (100% Free, Zero API Keys, No Watermark)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" class="text-slate-400">OpenStreetMap</a> contributors',
    className: 'dark-tiles',
    maxZoom: 19
  }).addTo(map);
}

function createHospitalIcon() {
  return L.divIcon({
    className: 'custom-hospital-icon',
    html: `<div style="background-color: #ef4444; width: 24px; height: 24px; border-radius: 50%; border: 3px solid #ffffff; box-shadow: 0 0 12px #ef4444; display: flex; align-items: center; justify-content: center; color: white; font-size: 11px; font-weight: bold;"><i class="fa-solid fa-hospital"></i></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
}

function createDonorIcon(bloodGroup, isEnRoute = false, isOnCooldown = false) {
  let bgColor = '#10b981'; // Green (Available)
  let icon = 'droplet';

  if (isEnRoute) {
    bgColor = '#3b82f6'; // Blue (Accepted / On the way)
    icon = 'person-running';
  } else if (isOnCooldown) {
    bgColor = '#f59e0b'; // Amber (Cooldown / Inactive)
    icon = 'clock';
  }

  return L.divIcon({
    className: 'custom-donor-icon',
    html: `<div style="background-color: ${bgColor}; padding: 2px 6px; border-radius: 12px; border: 2px solid #ffffff; color: white; font-size: 10px; font-weight: 800; box-shadow: 0 2px 6px rgba(0,0,0,0.5); display: flex; align-items: center; gap: 3px;">
      <i class="fa-solid fa-${icon}"></i> ${bloodGroup}
    </div>`,
    iconSize: [42, 22],
    iconAnchor: [21, 11]
  });
}

function renderMapMarkers() {
  // Clear existing markers
  hospitalMarkers.forEach(m => map.removeLayer(m));
  donorMarkers.forEach(m => map.removeLayer(m));
  hospitalMarkers = [];
  donorMarkers = [];

  // Plot Hospitals
  stateHospitals.forEach(h => {
    const marker = L.marker([h.lat, h.lon], { icon: createHospitalIcon() }).addTo(map);
    marker.bindPopup(`
      <div style="font-family: sans-serif; color: #1e293b;">
        <b style="color: #e11d48;">🏥 ${h.name}</b><br/>
        <span style="font-size: 11px; color: #64748b;">${h.emergencyLevel}</span><br/>
        <span style="font-size: 12px;">📞 ${h.phone}</span>
      </div>
    `);
    hospitalMarkers.push(marker);
  });

  // Plot Donors
  stateDonors.forEach(d => {
    const isEnRoute = currentEmergency && currentEmergency.respondedDonors &&
      currentEmergency.respondedDonors.some(r => r.donorId === d.id);
    const isOnCooldown = !d.eligibility.eligible;

    const marker = L.marker([d.lat, d.lon], {
      icon: createDonorIcon(d.bloodGroup, isEnRoute, isOnCooldown)
    }).addTo(map);

    marker.bindPopup(`
      <div style="font-family: sans-serif; color: #1e293b;">
        <b style="color: #0f172a;">🩸 ${d.name} (${d.bloodGroup})</b><br/>
        <span style="font-size: 11px; color: #64748b;">📍 ${d.city}</span><br/>
        <span style="font-size: 11px;">Status: <b>${d.eligibility.reason}</b></span><br/>
        <span style="font-size: 11px;">Reliability: <b>${d.responseRate}%</b></span>
      </div>
    `);
    donorMarkers.push(marker);
  });
}

// -------------------------------------------------------------
// 2. DATA LOADERS (API CALLS)
// -------------------------------------------------------------
async function loadHospitals() {
  try {
    const res = await fetch('/api/hospitals');
    const json = await res.json();
    if (json.success) {
      stateHospitals = json.data;
      const select = document.getElementById('sosHospital');
      const organSelect = document.getElementById('organHospital');
      
      select.innerHTML = stateHospitals.map(h => `<option value="${h.id}">${h.name} (${h.city})</option>`).join('');
      organSelect.innerHTML = select.innerHTML;

      currentHospital = stateHospitals[0];
      renderMapMarkers();
    }
  } catch (err) {
    console.error('Error loading hospitals:', err);
  }
}

async function loadDonors() {
  try {
    const res = await fetch('/api/donors');
    const json = await res.json();
    if (json.success) {
      stateDonors = json.data;
      renderMapMarkers();
      renderAllDonorsTable();
    }
  } catch (err) {
    console.error('Error loading donors:', err);
  }
}

async function loadStats() {
  try {
    const res = await fetch('/api/stats');
    const json = await res.json();
    if (json.success) {
      document.getElementById('statActiveDonors').innerText = json.stats.activeDonors;
      document.getElementById('statLivesSaved').innerText = json.stats.livesSavedCount;
      document.getElementById('statActiveEmergencies').innerText = json.stats.activeEmergencies;
    }
  } catch (err) {
    console.error('Error loading stats:', err);
  }
}

async function loadBloodBanks() {
  try {
    const res = await fetch('/api/blood-banks');
    const json = await res.json();
    if (json.success) {
      const container = document.getElementById('bloodBanksContainer');
      container.innerHTML = json.data.map(bb => {
        return `
          <div class="bg-slate-800/80 rounded-2xl p-5 border border-slate-700/60 shadow-xl">
            <div class="flex items-center justify-between mb-2">
              <h3 class="font-bold text-white text-base">${bb.name}</h3>
              <span class="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded">📞 ${bb.phone}</span>
            </div>
            <p class="text-xs text-slate-400 mb-4"><i class="fa-solid fa-location-dot text-rose-500 mr-1"></i> ${bb.city}</p>
            
            <h4 class="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Real-time Reserve Units</h4>
            <div class="grid grid-cols-4 gap-2">
              ${Object.entries(bb.stock).map(([grp, qty]) => {
                const isCritical = qty <= 3;
                return `
                  <div class="bg-slate-900/80 p-2.5 rounded-xl border ${isCritical ? 'border-red-500/50 bg-red-950/20' : 'border-slate-800'} text-center">
                    <span class="text-xs font-bold ${isCritical ? 'text-rose-400' : 'text-slate-300'} block">${grp}</span>
                    <span class="text-base font-extrabold ${isCritical ? 'text-red-400 animate-pulse' : 'text-white'}">${qty} <span class="text-[10px] font-normal text-slate-500">bags</span></span>
                    ${isCritical ? '<span class="text-[9px] text-red-400 block font-bold uppercase">Low Stock</span>' : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Error loading blood banks:', err);
  }
}

async function loadOrganWaitlist() {
  try {
    const res = await fetch('/api/organ/waitlist');
    const json = await res.json();
    if (json.success) {
      const tbody = document.getElementById('organWaitlistTableBody');
      tbody.innerHTML = json.data.map(row => {
        const tierBadge = row.urgencyTier === 'CRITICAL'
          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30';

        return `
          <tr class="hover:bg-slate-800/40">
            <td class="p-2.5 font-mono text-slate-400">${row.recipientId}</td>
            <td class="p-2.5 font-bold text-white">${row.patientName} (${row.age}y)</td>
            <td class="p-2.5"><span class="bg-indigo-500/20 text-indigo-300 font-bold px-2 py-0.5 rounded">${row.organRequired}</span></td>
            <td class="p-2.5 font-bold text-rose-400">${row.bloodGroup}</td>
            <td class="p-2.5 text-slate-300">${row.hospitalName}</td>
            <td class="p-2.5 font-extrabold text-amber-400">${row.meldOrKdpiScore} pts</td>
            <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${tierBadge}">${row.urgencyTier}</span></td>
            <td class="p-2.5 text-slate-400 text-[11px]">${row.verifiedByDoctor}</td>
          </tr>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Error loading organ waitlist:', err);
  }
}

function renderAllDonorsTable() {
  const tbody = document.getElementById('allDonorsTableBody');
  tbody.innerHTML = stateDonors.map(d => {
    const eligBadge = d.eligibility.eligible
      ? '<span class="text-emerald-400 font-semibold"><i class="fa-solid fa-circle-check"></i> Eligible</span>'
      : `<span class="text-amber-400 text-[11px]"><i class="fa-solid fa-clock"></i> ${d.eligibility.reason}</span>`;

    const statusBadge = d.isActive
      ? '<span class="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-bold">Online</span>'
      : '<span class="bg-slate-700 text-slate-400 px-2 py-0.5 rounded font-bold">Offline</span>';

    return `
      <tr class="hover:bg-slate-800/40">
        <td class="p-2.5 font-bold text-white">${d.name}</td>
        <td class="p-2.5 font-extrabold text-rose-400">${d.bloodGroup}</td>
        <td class="p-2.5 text-slate-400">${d.city}</td>
        <td class="p-2.5">${statusBadge}</td>
        <td class="p-2.5 text-slate-400">${d.lastDonationDate || 'First time'}</td>
        <td class="p-2.5">${eligBadge}</td>
        <td class="p-2.5 font-bold text-slate-200">${d.responseRate}%</td>
      </tr>
    `;
  }).join('');
}

// -------------------------------------------------------------
// 3. EMERGENCY SOS TRIGGER & BROADCAST LOGIC
// -------------------------------------------------------------
async function triggerEmergencySOS(e) {
  e.preventDefault();

  const hospitalId = document.getElementById('sosHospital').value;
  const targetBloodGroup = document.getElementById('sosBloodGroup').value;
  const unitsNeeded = document.getElementById('sosUnits').value;
  const urgency = document.getElementById('sosUrgency').value;
  const patientName = document.getElementById('sosPatientName').value;
  const contactPhone = document.getElementById('sosContactPhone').value;

  const btn = document.getElementById('btnBroadcast');
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Calculating Geofence & Ranking Donors...`;

  try {
    const res = await fetch('/api/emergency/blood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        hospitalId,
        targetBloodGroup,
        unitsNeeded,
        urgency,
        patientName,
        contactPhone
      })
    });

    const json = await res.json();
    if (json.success) {
      currentEmergency = json.emergency;

      // Play emergency alert chime audio
      try {
        const audio = document.getElementById('sosAudio');
        audio.currentTime = 0;
        audio.play().catch(e => console.log('Audio autoplay blocked by browser policy:', e));
      } catch (err) {}

      // Update UI Banner
      const banner = document.getElementById('sosAlertBanner');
      const bannerText = document.getElementById('sosAlertText');
      banner.classList.remove('hidden');
      bannerText.innerText = `Requested: ${unitsNeeded} Units of ${targetBloodGroup} at ${currentEmergency.hospitalName}. Broadcasted to ${currentEmergency.matchedDonorsCount} nearest verified donors.`;

      // Draw geofence circle on map around hospital
      if (geofenceCircle) map.removeLayer(geofenceCircle);
      geofenceCircle = L.circle([currentEmergency.hospitalLocation.lat, currentEmergency.hospitalLocation.lon], {
        color: '#ef4444',
        fillColor: '#f43f5e',
        fillOpacity: 0.15,
        radius: 25000 // 25 km
      }).addTo(map);

      map.setView([currentEmergency.hospitalLocation.lat, currentEmergency.hospitalLocation.lon], 11);

      // Render matched donors list with scores & distance
      renderMatchedDonorsList(currentEmergency.matchedDonors);

      // Simulate notification on Donor Screen (Tab 2)
      renderDonorIncomingAlert(currentEmergency);

      await loadStats();
    }
  } catch (err) {
    console.error('SOS trigger error:', err);
    alert('Failed to broadcast SOS. Check server console.');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-solid fa-satellite-dish"></i> <span>Broadcast Smart Emergency SOS</span>`;
  }
}

function renderMatchedDonorsList(matchedList) {
  const container = document.getElementById('matchedDonorsList');
  const countBadge = document.getElementById('matchedCountBadge');
  countBadge.innerText = `${matchedList.length} verified within 25km`;

  if (!matchedList || matchedList.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-amber-400 bg-amber-950/20 border border-amber-800/40 rounded-xl p-3 text-xs">
        <i class="fa-solid fa-triangle-exclamation text-2xl mb-1 block"></i>
        No active eligible donors within 25km. Escalating to regional Blood Banks immediately!
      </div>
    `;
    return;
  }

  container.innerHTML = matchedList.map((donor, idx) => {
    return `
      <div class="bg-slate-900/90 p-3 rounded-xl border border-slate-700/80 flex items-center justify-between hover:border-rose-500/50 transition-all">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 font-extrabold flex items-center justify-center text-xs">
            #${idx + 1}
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="font-bold text-white text-xs">${donor.name}</span>
              <span class="bg-rose-600 text-white font-black text-[10px] px-1.5 py-0.2 rounded">${donor.bloodGroup}</span>
              ${donor.isExactMatch ? '<span class="text-[10px] text-emerald-400 font-semibold"><i class="fa-solid fa-check"></i> Exact Match</span>' : '<span class="text-[10px] text-amber-400 font-semibold">Universal Compatible</span>'}
            </div>
            <p class="text-[11px] text-slate-400">
              <i class="fa-solid fa-route text-rose-400 mr-0.5"></i> <b>${donor.distanceKm} km away</b> • Est. Arrival: <b>${donor.estimatedArrivalMin} mins</b>
            </p>
          </div>
        </div>

        <div class="text-right">
          <div class="text-[11px] font-bold text-amber-400">Score: ${donor.priorityScore} pts</div>
          <span class="text-[10px] text-emerald-400 font-mono">Alert Sent 🚀</span>
        </div>
      </div>
    `;
  }).join('');
}

function dismissSosBanner() {
  document.getElementById('sosAlertBanner').classList.add('hidden');
}

// -------------------------------------------------------------
// 4. DONOR SIMULATOR & ACCEPTANCE WORKFLOW
// -------------------------------------------------------------
function renderDonorIncomingAlert(emergency) {
  const container = document.getElementById('donorIncomingAlertContainer');
  if (!emergency) return;

  container.innerHTML = `
    <div class="bg-gradient-to-br from-rose-950/80 to-slate-900 border-2 border-rose-500 rounded-xl p-5 shadow-2xl space-y-4 animate-pulse">
      <div class="flex items-center justify-between">
        <span class="bg-red-600 text-white font-extrabold text-xs px-2.5 py-1 rounded-full uppercase tracking-wider">
          🔴 Emergency SOS Dispatch
        </span>
        <span class="text-xs text-rose-300 font-mono">Just Now</span>
      </div>

      <div>
        <h4 class="text-lg font-extrabold text-white mb-1">Blood Request: ${emergency.targetBloodGroup} Needed</h4>
        <p class="text-xs text-slate-300">
          <b>Hospital:</b> ${emergency.hospitalName}<br/>
          <b>Patient:</b> ${emergency.patientName} (${emergency.unitsNeeded} Units Required)<br/>
          <b>Urgency:</b> <span class="text-red-400 font-bold">${emergency.urgency}</span>
        </p>
      </div>

      <div class="bg-black/30 p-3 rounded-lg text-xs space-y-1 text-slate-300">
        <p>🚗 <b>Est. Distance to Hospital:</b> 2.4 km (~8 mins by car)</p>
        <p>🛡️ <b>Hospital Doctor Contact:</b> ${emergency.contactPhone}</p>
      </div>

      <div class="grid grid-cols-2 gap-3 pt-1">
        <button onclick="respondToEmergency('${emergency.id}', 'DNR-101', 'ACCEPT')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 transition-all">
          <i class="fa-solid fa-check"></i> Accept & Navigate
        </button>
        <button onclick="respondToEmergency('${emergency.id}', 'DNR-101', 'DECLINE')" class="bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all">
          <i class="fa-solid fa-xmark"></i> Decline
        </button>
      </div>
    </div>
  `;
}

async function respondToEmergency(emergencyId, donorId, action) {
  try {
    const res = await fetch('/api/emergency/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emergencyId, donorId, action })
    });
    const json = await res.json();
    if (json.success) {
      alert(json.message);
      currentEmergency = json.emergency;
      await loadDonors();
      await loadStats();

      // Update donor screen to accepted status
      const container = document.getElementById('donorIncomingAlertContainer');
      if (action === 'ACCEPT') {
        container.innerHTML = `
          <div class="bg-emerald-950/40 border border-emerald-500/50 rounded-xl p-6 text-center space-y-3">
            <i class="fa-solid fa-circle-check text-4xl text-emerald-400 block"></i>
            <h4 class="font-bold text-white text-base">You are officially En Route!</h4>
            <p class="text-xs text-slate-300">The hospital trauma team has been notified. Map marker updated to blue.</p>
            <div class="p-3 bg-slate-900 rounded-lg text-xs font-mono text-emerald-400">
              GPS Navigation Active 📍 -> Destination: ${currentEmergency.hospitalName}
            </div>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="p-6 text-center text-slate-500 text-xs">
            Request declined. Auto-forwarding alert to next ranked donor.
          </div>
        `;
      }
    }
  } catch (err) {
    console.error('Error responding:', err);
  }
}

async function toggleDonorDuty(toggle) {
  try {
    const res = await fetch('/api/donors/DNR-101/toggle-status', { method: 'POST' });
    const json = await res.json();
    if (json.success) {
      alert(json.message);
      await loadDonors();
      await loadStats();
    }
  } catch (err) {
    console.error('Toggle error:', err);
  }
}

// -------------------------------------------------------------
// 5. ORGAN WAITLIST MATCHING (REGULATORY COMPLIANT)
// -------------------------------------------------------------
async function matchOrganWaitlist(e) {
  e.preventDefault();
  const organType = document.getElementById('organType').value;
  const donorBloodGroup = document.getElementById('organDonorBloodGroup').value;
  const donorAge = document.getElementById('organDonorAge').value;
  const notifyingHospitalId = document.getElementById('organHospital').value;

  try {
    const res = await fetch('/api/organ/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organType,
        donorBloodGroup,
        donorAge,
        notifyingHospitalId
      })
    });

    const json = await res.json();
    if (json.success) {
      const container = document.getElementById('organResultsContainer');
      const countBadge = document.getElementById('organMatchCount');
      countBadge.innerText = `${json.matches.length} Legal Matches Found`;

      if (json.matches.length === 0) {
        container.innerHTML = `
          <div class="p-6 text-center text-slate-400 text-xs bg-slate-900 rounded-xl">
            No compatible recipients found on state waitlist for ${organType} with blood group ${donorBloodGroup}.
          </div>
        `;
        return;
      }

      container.innerHTML = json.matches.map((item, idx) => {
        return `
          <div class="bg-slate-900 p-4 rounded-xl border border-slate-700/80 hover:border-amber-500/50 transition-all flex items-center justify-between">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span class="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold flex items-center justify-center">#${idx + 1}</span>
                <span class="font-bold text-white text-sm">${item.patientName} (${item.age} yrs)</span>
                <span class="text-xs bg-rose-500/20 text-rose-300 font-bold px-2 py-0.5 rounded">${item.bloodGroup}</span>
                <span class="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded font-mono">${item.recipientId}</span>
              </div>
              <p class="text-xs text-slate-400">
                🏥 <b>Transplant Center:</b> ${item.hospitalName}<br/>
                🩺 <b>Doctor:</b> ${item.verifiedByDoctor} • Registered: ${item.registrationDate}
              </p>
            </div>

            <div class="text-right">
              <div class="text-xs font-extrabold text-amber-400">MELD/KDPI: ${item.meldOrKdpiScore}</div>
              <span class="text-[10px] bg-rose-600/30 text-rose-300 px-2 py-0.5 rounded font-bold uppercase">${item.urgencyTier}</span>
              <button onclick="alert('TRANSTAN Organ Transit Protocol Initiated for ${item.patientName} at ${item.hospitalName}. Green corridor request logged.')" class="mt-2 block w-full text-[10px] bg-amber-600 hover:bg-amber-500 text-white font-bold py-1 px-2.5 rounded transition">
                Initiate Transit
              </button>
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (err) {
    console.error('Organ match error:', err);
  }
}

// -------------------------------------------------------------
// 6. UI TABS SWITCHING
// -------------------------------------------------------------
function switchTab(tab) {
  const tabs = ['sos', 'donor', 'organ', 'banks'];
  tabs.forEach(t => {
    document.getElementById(`view-${t}`).classList.add('hidden');
    document.getElementById(`tab-${t}`).classList.remove('active-tab');
  });

  document.getElementById(`view-${tab}`).classList.remove('hidden');
  document.getElementById(`tab-${tab}`).classList.add('active-tab');

  // Trigger leaflet redraw if switching back to map
  if (tab === 'sos' && map) {
    setTimeout(() => map.invalidateSize(), 200);
  }
}
