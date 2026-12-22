/**
 * Official U.S. Federal Student Aid Direct Loan interest rates and origination fees
 * for loans first disbursed on or after July 1, 2026 and before July 1, 2027.
 * Source: https://studentaid.gov/understand-aid/types/loans/interest-rates
 * Verified: December 22, 2026.
 */
export const FEDERAL_RATES_2026_2027 = {
  academicYear: "2026–2027",
  sourceUrl: "https://studentaid.gov/understand-aid/types/loans/interest-rates",
  verifiedDate: "2026-12-22",
  undergradSubsidized: {
    label: "Direct Subsidized Loan",
    apr: 0.0652,
    originationFee: 0.01057,
    accruesInSchool: false,
  },
  undergradUnsubsidized: {
    label: "Direct Unsubsidized Loan",
    apr: 0.0652,
    originationFee: 0.01057,
    accruesInSchool: true,
  },
  parentPlus: {
    label: "Direct Parent PLUS Loan",
    apr: 0.0907,
    originationFee: 0.04228,
    accruesInSchool: true,
  },
  defaultPrivateLoan: {
    label: "Private / Institutional Loan",
    apr: 0.085,
    originationFee: 0,
    accruesInSchool: true,
  },
  defaultTuitionInflation: 0.04,
  gracePeriodYears: 0.5,
} as const;
