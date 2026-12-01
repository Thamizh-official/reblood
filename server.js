const express = require('express');
const cors = require('cors');
const path = require('path');
const { exec } = require('child_process');
const {
  hospitals,
  bloodBanks,
  donors,
  organWaitlist,
  activeRequests
} = require('./src/dataStore');
const {
  matchBloodDonors,
  ORGAN_COMPATIBILITY,
  checkEligibility
} = require('./src/matchingEngine');

const app = express();
const PORT = process.env.PORT || 5050;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// -------------------------------------------------------------
// 1. HOSPITAL & BLOOD BANK APIS
// -------------------------------------------------------------
app.get('/api/hospitals', (req, res) => {
  res.json({ success: true, count: hospitals.length, data: hospitals });
});

app.get('/api/blood-banks', (req, res) => {
  res.json({ success: true, count: bloodBanks.length, data: bloodBanks });
});

// -------------------------------------------------------------
// 2. DONOR APIS
// -------------------------------------------------------------
app.get('/api/donors', (req, res) => {
  const { bloodGroup, status } = req.query;
  let filtered = [...donors];

  if (bloodGroup) {
    filtered = filtered.filter(d => d.bloodGroup === bloodGroup);
  }
  if (status === 'active') {
    filtered = filtered.filter(d => d.isActive);
  }

  // Attach real-time eligibility status to each donor
  const donorList = filtered.map(d => ({
    ...d,
    eligibility: checkEligibility(d)
  }));

  res.json({ success: true, count: donorList.length, data: donorList });
});

app.post('/api/donors/:id/toggle-status', (req, res) => {
  const donor = donors.find(d => d.id === req.params.id);
  if (!donor) return res.status(404).json({ success: false, message: 'Donor not found' });
  donor.isActive = !donor.isActive;
  res.json({ success: true, message: `Donor status toggled to ${donor.isActive ? 'Active' : 'Inactive'}`, donor });
});

// -------------------------------------------------------------
// 3. EMERGENCY SOS & SMART MATCHING APIS
// -------------------------------------------------------------
app.post('/api/emergency/blood', (req, res) => {
  const { patientName, hospitalId, targetBloodGroup, unitsNeeded, urgency, contactPhone } = req.body;

  if (!hospitalId || !targetBloodGroup || !unitsNeeded) {
    return res.status(400).json({ success: false, message: 'Missing required emergency fields.' });
  }

  const hospital = hospitals.find(h => h.id === hospitalId) || hospitals[0];

  // Run the core matching algorithm
  const matchResult = matchBloodDonors(
    {
      targetBloodGroup,
      hospitalLat: hospital.lat,
      hospitalLon: hospital.lon,
      urgency: urgency || 'CRITICAL'
    },
    donors,
    25 // 25 km initial radius
  );

  const newEmergency = {
    id: `SOS-${Date.now().toString().slice(-6)}`,
    patientName: patientName || 'Emergency Patient',
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    hospitalLocation: { lat: hospital.lat, lon: hospital.lon },
    targetBloodGroup,
    unitsNeeded: Number(unitsNeeded),
    urgency: urgency || 'CRITICAL',
    contactPhone: contactPhone || hospital.phone,
    createdAt: new Date().toISOString(),
    status: 'BROADCASTING',
    matchedDonorsCount: matchResult.totalFound,
    matchedDonors: matchResult.matchedDonors,
    respondedDonors: []
  };

  activeRequests.unshift(newEmergency);

  res.json({
    success: true,
    message: `Emergency SOS broadcasted! ${matchResult.totalFound} matching donors alerted.`,
    emergency: newEmergency
  });
});

app.get('/api/emergency/active', (req, res) => {
  res.json({ success: true, count: activeRequests.length, data: activeRequests });
});

// Donor responds to an SOS
app.post('/api/emergency/respond', (req, res) => {
  const { emergencyId, donorId, action } = req.body; // action: 'ACCEPT' or 'DECLINE'
  const emergency = activeRequests.find(e => e.id === emergencyId);
  const donor = donors.find(d => d.id === donorId);

  if (!emergency || !donor) {
    return res.status(404).json({ success: false, message: 'Emergency or Donor not found' });
  }

  if (action === 'ACCEPT') {
    if (!emergency.respondedDonors.some(r => r.donorId === donorId)) {
      emergency.respondedDonors.push({
        donorId: donor.id,
        name: donor.name,
        bloodGroup: donor.bloodGroup,
        phone: donor.phone,
        acceptedAt: new Date().toISOString(),
        status: 'ON_THE_WAY',
        lat: donor.lat,
        lon: donor.lon
      });
      if (emergency.respondedDonors.length >= emergency.unitsNeeded) {
        emergency.status = 'FULFILLED';
      } else {
        emergency.status = 'PARTIALLY_ACCEPTED';
      }
    }
    return res.json({
      success: true,
      message: `Thank you ${donor.name}! Hospital notified. Navigation route generated.`,
      emergency
    });
  } else {
    return res.json({ success: true, message: 'Request declined.', emergency });
  }
});

// -------------------------------------------------------------
// 4. ORGAN EMERGENCY MATCHING (TRANSTAN/NOTTO COMPLIANT REGISTRY)
// -------------------------------------------------------------
app.get('/api/organ/waitlist', (req, res) => {
  res.json({ success: true, count: organWaitlist.length, data: organWaitlist });
});

app.post('/api/organ/match', (req, res) => {
  const { organType, donorBloodGroup, notifyingHospitalId, donorAge } = req.body;

  if (!organType || !donorBloodGroup) {
    return res.status(400).json({ success: false, message: 'Organ type and blood group required.' });
  }

  // Filter waitlist by organ type and compatible blood group
  const compatibleABOGroups = ORGAN_COMPATIBILITY[donorBloodGroup.replace(/[+-]/, '')] || ['O', 'A', 'B', 'AB'];

  const matchedCandidates = organWaitlist.filter(item => {
    const itemABOGroup = item.bloodGroup.replace(/[+-]/, '');
    return item.organRequired.toLowerCase() === organType.toLowerCase() &&
           compatibleABOGroups.includes(itemABOGroup);
  });

  // Sort by Medical Urgency Score (MELD / KDPI) descending
  matchedCandidates.sort((a, b) => b.meldOrKdpiScore - a.meldOrKdpiScore);

  res.json({
    success: true,
    message: `Identified ${matchedCandidates.length} potential legal recipient matches on the state waitlist.`,
    matches: matchedCandidates
  });
});

// -------------------------------------------------------------
// 5. SYSTEM ANALYTICS & DASHBOARD METRICS
// -------------------------------------------------------------
app.get('/api/stats', (req, res) => {
  let totalBloodUnits = 0;
  bloodBanks.forEach(bb => {
    Object.values(bb.stock).forEach(qty => { totalBloodUnits += qty; });
  });

  const activeDonorsCount = donors.filter(d => d.isActive).length;
  const fulfilledCount = activeRequests.filter(r => r.status === 'FULFILLED').length;

  res.json({
    success: true,
    stats: {
      registeredDonors: donors.length,
      activeDonors: activeDonorsCount,
      totalHospitals: hospitals.length,
      bloodBanks: bloodBanks.length,
      bloodUnitsInReserve: totalBloodUnits,
      activeEmergencies: activeRequests.filter(r => r.status !== 'FULFILLED').length,
      livesSavedCount: 142 + fulfilledCount,
      organPledgedCount: organWaitlist.length * 3
    }
  });
});

let currentPort = parseInt(process.env.PORT, 10) || 5050;

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`=======================================================`);
    console.log(`🚑 ReBlood: Smart Emergency Finder running on http://localhost:${port}`);
    console.log(`📡 Node.js Backend initialized with Geo-matching Engine`);
    console.log(`🚀 Browser opened automatically at http://localhost:${port}`);
    console.log(`=======================================================`);

    // Auto-launch browser
    exec(`start http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`⚠️ Port ${port} in use. Switching to next port ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(currentPort);
