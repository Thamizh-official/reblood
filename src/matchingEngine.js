/**
 * ReBlood - Smart Matching Algorithm & Rules Engine
 * Implements:
 * 1. Haversine Geodesic Distance Calculation
 * 2. Medical Blood Compatibility Matrix
 * 3. 90-Day Cooldown & Medical Eligibility Checker
 * 4. Multi-Factor Smart Donor Ranking Algorithm
 */

// Blood Compatibility Table: Recipient -> Compatible Donor Groups
const BLOOD_COMPATIBILITY = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], // Universal Recipient
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'] // Universal Donor
};

// Organ Compatibility Matrix (ABO Blood Group compatibility for organs)
const ORGAN_COMPATIBILITY = {
  'O': ['O'],
  'A': ['A', 'O'],
  'B': ['B', 'O'],
  'AB': ['A', 'B', 'AB', 'O']
};

/**
 * Calculate Haversine Distance between two GPS points in Kilometers
 * Formula: a = sin²(Δφ/2) + cos φ1 ⋅ cos φ2 ⋅ sin²(Δλ/2)
 *          c = 2 ⋅ atan2( √a, √(1−a) )
 *          d = R ⋅ c
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's mean radius in km
  const toRad = (val) => (val * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const rLat1 = toRad(lat1);
  const rLat2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

/**
 * Check if donor satisfies medical eligibility:
 * 1. Minimum 90 days gap since last donation
 * 2. Age between 18 and 65
 * 3. Weight >= 50kg
 * 4. Active status
 */
function checkEligibility(donor) {
  if (!donor.isActive) {
    return { eligible: false, reason: 'Donor marked as inactive/offline' };
  }

  if (donor.age < 18 || donor.age > 65) {
    return { eligible: false, reason: `Age ${donor.age} outside safe bracket (18-65)` };
  }

  if (donor.weight < 50) {
    return { eligible: false, reason: `Weight ${donor.weight}kg below 50kg requirement` };
  }

  if (donor.lastDonationDate) {
    const lastDate = new Date(donor.lastDonationDate);
    const now = new Date();
    const diffDays = Math.floor((now - lastDate) / (1000 * 60 * 60 * 24));
    if (diffDays < 90) {
      return {
        eligible: false,
        reason: `Cool-down active: ${90 - diffDays} days remaining (90 days mandatory gap)`
      };
    }
  }

  return { eligible: true, reason: 'Eligible for donation' };
}

/**
 * Smart Multi-Factor Ranking Algorithm
 * Score = (Distance Penalty) + (Reliability Bonus) + (Exact Blood Match Bonus)
 * Higher score = higher priority
 */
function calculateDonorPriorityScore(distanceKm, donor, requestedBloodGroup) {
  // Max search radius baseline = 25km. Inverse distance score:
  const distanceScore = Math.max(0, 100 - (distanceKm * 3.5));

  // Response reliability score (0-100)
  const reliabilityScore = (donor.responseRate || 85) * 0.3;

  // Exact blood group match bonus (Preferred over universal substitutes)
  const exactMatchBonus = donor.bloodGroup === requestedBloodGroup ? 20 : 5;

  const totalScore = Math.round(distanceScore + reliabilityScore + exactMatchBonus);
  return totalScore;
}

/**
 * Main Blood Matching Function:
 * Finds and ranks donors based on location, compatibility, and availability
 */
function matchBloodDonors(request, allDonors, maxRadiusKm = 25) {
  const { targetBloodGroup, hospitalLat, hospitalLon, urgency } = request;

  // Expand radius if emergency is critical
  const effectiveRadius = urgency === 'CRITICAL' ? maxRadiusKm * 1.5 : maxRadiusKm;
  const compatibleGroups = BLOOD_COMPATIBILITY[targetBloodGroup] || [targetBloodGroup];

  const matchedDonors = [];

  for (const donor of allDonors) {
    // 1. Compatibility check
    if (!compatibleGroups.includes(donor.bloodGroup)) continue;

    // 2. Eligibility & cooldown check
    const eligibility = checkEligibility(donor);
    if (!eligibility.eligible) continue;

    // 3. Geodesic distance calculation
    const distance = calculateDistance(hospitalLat, hospitalLon, donor.lat, donor.lon);
    if (distance > effectiveRadius) continue;

    // 4. Calculate smart priority score
    const priorityScore = calculateDonorPriorityScore(distance, donor, targetBloodGroup);

    matchedDonors.push({
      ...donor,
      distanceKm: distance,
      priorityScore,
      isExactMatch: donor.bloodGroup === targetBloodGroup,
      estimatedArrivalMin: Math.max(10, Math.round(distance * 3.2)) // Approx urban drive time
    });
  }

  // Sort by priority score descending (highest priority first)
  matchedDonors.sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    requestedBloodGroup: targetBloodGroup,
    urgency,
    totalFound: matchedDonors.length,
    matchedDonors
  };
}

module.exports = {
  BLOOD_COMPATIBILITY,
  ORGAN_COMPATIBILITY,
  calculateDistance,
  checkEligibility,
  calculateDonorPriorityScore,
  matchBloodDonors
};
