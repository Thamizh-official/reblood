/**
 * Organ Compatibility & Emergency Allocation Subsystem
 * Implements HLA (Human Leukocyte Antigen) tissue matching, ABO blood cross-matching,
 * MELD (Model for End-Stage Liver Disease) clinical urgency scoring,
 * and maximum Cold Ischemia Time (CIT) preservation countdown tracking.
 */

class OrganCompatibilityEngine {
    constructor() {
        // Maximum Cold Ischemia Preservation Windows (in hours)
        this.coldIschemiaLimitsHours = {
            HEART: 4.0,
            LUNG: 6.0,
            LIVER: 12.0,
            KIDNEY: 24.0,
            PANCREAS: 12.0
        };

        // Standard Blood Group Compatibility Matrix for Organ Transplants
        this.organAboCompatibility = {
            'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], // Universal donor
            'O+': ['O+', 'A+', 'B+', 'AB+'],
            'A-': ['A-', 'A+', 'AB-', 'AB+'],
            'A+': ['A+', 'AB+'],
            'B-': ['B-', 'B+', 'AB-', 'AB+'],
            'B+': ['B+', 'AB+'],
            'AB-': ['AB-', 'AB+'],
            'AB+': ['AB+'] // Universal recipient
        };
    }

    /**
     * Compute HLA Antigen Mismatch Score (0 = Perfect 6/6 Match, 6 = Total Mismatch)
     * Matches across HLA-A, HLA-B, and HLA-DR loci
     */
    calculateHlaMismatch(donorHla, recipientHla) {
        let mismatches = 0;
        const loci = ['A', 'B', 'DR'];

        loci.forEach(locus => {
            const donorAntigens = donorHla[locus] || [];
            const recipientAntigens = recipientHla[locus] || [];

            donorAntigens.forEach(antigen => {
                if (!recipientAntigens.includes(antigen)) {
                    mismatches++;
                }
            });
        });

        return Math.min(6, mismatches);
    }

    /**
     * Calculate Composite Organ Allocation Priority Score
     * Priority = (UrgencyScore * 0.45) + (HlaMatchScore * 0.35) + (ProximityBonus * 0.20)
     */
    computeOrganAllocationScore(recipient, donor, travelTimeHours) {
        // Check ABO compatibility
        const compatibleRecipients = this.organAboCompatibility[donor.bloodGroup] || [];
        if (!compatibleRecipients.includes(recipient.bloodGroup)) {
            return { isEligible: false, reason: 'ABO Incompatible' };
        }

        // Check Cold Ischemia Time violation
        const maxCit = this.coldIschemiaLimitsHours[donor.organType.toUpperCase()] || 12.0;
        if (travelTimeHours > maxCit) {
            return { isEligible: false, reason: `Travel time (${travelTimeHours}h) exceeds safe Cold Ischemia Limit (${maxCit}h)` };
        }

        // HLA Match score (Inverse of mismatches: 6/6 match gives 100 points)
        const mismatches = this.calculateHlaMismatch(donor.hla, recipient.hla);
        const hlaMatchScore = Math.max(0, ((6 - mismatches) / 6.0) * 100);

        // Clinical urgency score (Normalized MELD / Medical Priority from 0 to 100)
        const urgencyScore = Math.min(100, Math.max(0, recipient.urgencyScore || 50));

        // Proximity score (Faster transport preserves organ viability)
        const proximityScore = Math.max(0, 100 - (travelTimeHours / maxCit) * 100);

        const compositeScore = (urgencyScore * 0.45) + (hlaMatchScore * 0.35) + (proximityScore * 0.20);

        return {
            isEligible: true,
            compositeScore: roundTo(compositeScore, 2),
            hlaMismatches: mismatches,
            hlaMatchPercent: roundTo(hlaMatchScore, 1),
            urgencyScore: urgencyScore,
            estimatedCitHours: roundTo(travelTimeHours, 1),
            maxSafeCitHours: maxCit
        };
    }
}

function roundTo(num, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round(num * factor) / factor;
}

module.exports = OrganCompatibilityEngine;
