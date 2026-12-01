/**
 * In-memory Mock Data Store for ReBlood
 * Seeded with realistic Hospitals, Blood Banks, Donors and Organ Waitlist in Tamil Nadu
 */

const hospitals = [
  {
    id: 'HOSP-01',
    name: 'Rajiv Gandhi Government General Hospital (RGGGH)',
    city: 'Chennai',
    lat: 13.0805,
    lon: 80.2785,
    phone: '+91 44 2530 5000',
    emergencyLevel: 'Level 1 Trauma'
  },
  {
    id: 'HOSP-02',
    name: 'Apollo Hospitals Greams Road',
    city: 'Chennai',
    lat: 13.0604,
    lon: 80.2520,
    phone: '+91 44 2829 0200',
    emergencyLevel: 'Super Specialty & Organ Center'
  },
  {
    id: 'HOSP-03',
    name: 'MIOT International',
    city: 'Chennai',
    lat: 13.0205,
    lon: 80.1772,
    phone: '+91 44 4200 2288',
    emergencyLevel: 'Level 1 Trauma'
  },
  {
    id: 'HOSP-04',
    name: 'Ganga Hospital',
    city: 'Coimbatore',
    lat: 11.0267,
    lon: 76.9538,
    phone: '+91 422 248 5000',
    emergencyLevel: 'Trauma & Ortho'
  }
];

const bloodBanks = [
  {
    id: 'BB-01',
    name: 'Rotary Central TTK Blood Bank',
    hospitalId: 'HOSP-02',
    city: 'Chennai',
    lat: 13.0520,
    lon: 80.2580,
    phone: '+91 44 2811 5000',
    stock: {
      'O+': 24,
      'O-': 3, // Low
      'A+': 18,
      'A-': 5,
      'B+': 22,
      'B-': 4,
      'AB+': 12,
      'AB-': 2 // Critical
    }
  },
  {
    id: 'BB-02',
    name: 'Government Kilpauk Blood Bank',
    hospitalId: 'HOSP-01',
    city: 'Chennai',
    lat: 13.0801,
    lon: 80.2435,
    phone: '+91 44 2836 4950',
    stock: {
      'O+': 35,
      'O-': 6,
      'A+': 28,
      'A-': 8,
      'B+': 30,
      'B-': 7,
      'AB+': 15,
      'AB-': 4
    }
  }
];

const donors = [
  {
    id: 'DNR-101',
    name: 'Karthik Raja',
    phone: '+91 98401 23456',
    bloodGroup: 'O-',
    age: 26,
    weight: 68,
    city: 'Chennai (Egmore)',
    lat: 13.0780,
    lon: 80.2600,
    lastDonationDate: '2026-05-10', // > 90 days ago -> Eligible
    responseRate: 98,
    isActive: true,
    totalDonations: 6
  },
  {
    id: 'DNR-102',
    name: 'Priya Sundaram',
    phone: '+91 98402 34567',
    bloodGroup: 'O+',
    age: 24,
    weight: 56,
    city: 'Chennai (Nungambakkam)',
    lat: 13.0590,
    lon: 80.2440,
    lastDonationDate: '2026-06-01',
    responseRate: 92,
    isActive: true,
    totalDonations: 4
  },
  {
    id: 'DNR-103',
    name: 'Vigneshwaran M',
    phone: '+91 98403 45678',
    bloodGroup: 'A+',
    age: 29,
    weight: 72,
    city: 'Chennai (T. Nagar)',
    lat: 13.0418,
    lon: 80.2341,
    lastDonationDate: '2026-04-15',
    responseRate: 88,
    isActive: true,
    totalDonations: 8
  },
  {
    id: 'DNR-104',
    name: 'Aishwarya Ramesh',
    phone: '+91 98404 56789',
    bloodGroup: 'B+',
    age: 27,
    weight: 60,
    city: 'Chennai (Mylapore)',
    lat: 13.0368,
    lon: 80.2676,
    lastDonationDate: '2026-09-10', // < 90 days ago -> On cooldown!
    responseRate: 95,
    isActive: true,
    totalDonations: 3
  },
  {
    id: 'DNR-105',
    name: 'Dinesh Kumar',
    phone: '+91 98405 67890',
    bloodGroup: 'AB+',
    age: 31,
    weight: 78,
    city: 'Chennai (Guindy)',
    lat: 13.0067,
    lon: 80.2025,
    lastDonationDate: '2026-03-20',
    responseRate: 90,
    isActive: true,
    totalDonations: 10
  },
  {
    id: 'DNR-106',
    name: 'Suresh Babu',
    phone: '+91 98406 78901',
    bloodGroup: 'A-',
    age: 33,
    weight: 70,
    city: 'Chennai (Royapettah)',
    lat: 13.0540,
    lon: 80.2620,
    lastDonationDate: '2026-05-18',
    responseRate: 85,
    isActive: true,
    totalDonations: 5
  },
  {
    id: 'DNR-107',
    name: 'Ananya Sridhar',
    phone: '+91 98407 89012',
    bloodGroup: 'B-',
    age: 23,
    weight: 52,
    city: 'Chennai (Adyar)',
    lat: 13.0012,
    lon: 80.2565,
    lastDonationDate: '2026-04-12',
    responseRate: 96,
    isActive: true,
    totalDonations: 4
  },
  {
    id: 'DNR-108',
    name: 'Mohamed Farook',
    phone: '+91 98408 90123',
    bloodGroup: 'O-',
    age: 28,
    weight: 65,
    city: 'Chennai (Anna Nagar)',
    lat: 13.0850,
    lon: 80.2100,
    lastDonationDate: '2026-05-22',
    responseRate: 94,
    isActive: true,
    totalDonations: 7
  },
  {
    id: 'DNR-109',
    name: 'Deepak V',
    phone: '+91 98409 01234',
    bloodGroup: 'AB-',
    age: 30,
    weight: 74,
    city: 'Chennai (Saidapet)',
    lat: 13.0210,
    lon: 80.2230,
    lastDonationDate: '2026-05-01',
    responseRate: 89,
    isActive: true,
    totalDonations: 3
  }
];

// Organ Recipient Waitlist (Hospital-to-Hospital Verified Registry conforming to TRANSTAN/NOTTO standards)
const organWaitlist = [
  {
    recipientId: 'REC-ORG-01',
    patientName: 'R. Balasubramanian',
    age: 48,
    organRequired: 'Kidney',
    bloodGroup: 'O',
    hospitalId: 'HOSP-02',
    hospitalName: 'Apollo Hospitals Greams Road',
    urgencyTier: 'URGENT',
    meldOrKdpiScore: 28, // Medical urgency score
    registrationDate: '2026-01-14',
    verifiedByDoctor: 'Dr. C. Venkatesh (MCh Nephrology)'
  },
  {
    recipientId: 'REC-ORG-02',
    patientName: 'Meenakshi Sundari',
    age: 35,
    organRequired: 'Liver',
    bloodGroup: 'B',
    hospitalId: 'HOSP-03',
    hospitalName: 'MIOT International',
    urgencyTier: 'CRITICAL',
    meldOrKdpiScore: 34,
    registrationDate: '2026-02-03',
    verifiedByDoctor: 'Dr. S. Radhakrishnan (Liver Transplant)'
  },
  {
    recipientId: 'REC-ORG-03',
    patientName: 'G. Kannan',
    age: 52,
    organRequired: 'Heart',
    bloodGroup: 'A',
    hospitalId: 'HOSP-01',
    hospitalName: 'Rajiv Gandhi Govt General Hospital',
    urgencyTier: 'CRITICAL',
    meldOrKdpiScore: 36,
    registrationDate: '2026-03-11',
    verifiedByDoctor: 'Dr. K. Jayaraman (Cardiothoracic)'
  },
  {
    recipientId: 'REC-ORG-04',
    patientName: 'S. Nithya',
    age: 29,
    organRequired: 'Cornea',
    bloodGroup: 'AB',
    hospitalId: 'HOSP-01',
    hospitalName: 'Rajiv Gandhi Govt General Hospital',
    urgencyTier: 'ELECTIVE',
    meldOrKdpiScore: 12,
    registrationDate: '2026-04-05',
    verifiedByDoctor: 'Dr. P. Sharmila (Ophthalmology)'
  }
];

// Active Emergency Blood Requests log
const activeRequests = [];

module.exports = {
  hospitals,
  bloodBanks,
  donors,
  organWaitlist,
  activeRequests
};
