export type SchoolOwnership = "public" | "private-nonprofit" | "private-for-profit";

export interface ScorecardSchool {
  id: number;
  name: string;
  city: string;
  state: string;
  ownership: SchoolOwnership;
  size: number | null;
  tuitionInState: number | null;
  tuitionOutOfState: number | null;
  costOfAttendance: number | null;
  avgNetPrice: number | null;
  pellRate: number | null;
  medianDebt: number | null;
  medianEarnings10Yr: number | null;
}

export type AidCategory =
  | "grant"
  | "scholarship"
  | "work-study"
  | "loan-subsidized"
  | "loan-unsubsidized"
  | "loan-plus"
  | "loan-private";

export interface AidLineItem {
  id: string;
  name: string;
  category: AidCategory;
  amount: number;
  /** Whether this aid renews across all 4 years (true) or is Year-1 only (false). */
  renewable: boolean;
  /** Optional custom APR (decimal, e.g. 0.085 for 8.5%) for private loans. */
  customApr?: number;
}

export interface CostBreakdown {
  tuitionAndFees: number;
  housingAndMeals: number;
  booksAndSupplies: number;
  transportation: number;
  personalExpenses: number;
}

export interface AidOffer {
  id: string;
  schoolName: string;
  location: string;
  academicYear: string;
  degreeYears: number;
  annualInflationRate: number;
  costs: CostBreakdown;
  aidItems: AidLineItem[];
  /** Student/family annual cash contribution (savings, 529, family support). */
  annualFamilyContribution: number;
  /** Expected starting salary after graduation, or linked Scorecard 10-yr median earnings. */
  expectedSalary: number;
  /** Optional linked U.S. College Scorecard benchmark record. */
  scorecardBenchmark?: ScorecardSchool;
  /** Clearly flags whether this offer was loaded from sample data. */
  isSample?: boolean;
  notes?: string;
}

export interface ScenarioOverrides {
  extraAnnualScholarship: number;
  summerSavingsPerYear: number;
  annualInflationRate?: number;
  repaymentYears: 10 | 15;
}

export interface YearProjection {
  year: number;
  costOfAttendance: number;
  giftAid: number;
  workStudy: number;
  loansFaceValue: number;
  loansNetDisbursed: number;
  originationFees: number;
  netPrice: number;
  outOfPocketGap: number;
}

export interface LoanTrancheSummary {
  category: "loan-subsidized" | "loan-unsubsidized" | "loan-plus" | "loan-private";
  label: string;
  apr: number;
  originationFeeRate: number;
  fourYearPrincipal: number;
  originationFeesPaid: number;
  inSchoolAccruedInterest: number;
  balanceAtRepayment: number;
  monthlyPayment10Yr: number;
  monthlyPayment15Yr: number;
  totalInterest10Yr: number;
  totalInterest15Yr: number;
}

export interface OfferMetrics {
  // Year 1 summary
  year1BilledCosts: number;
  year1IndirectCosts: number;
  year1TotalCOA: number;
  year1GiftAid: number;
  year1WorkStudy: number;
  year1LoansFace: number;
  year1LoansNetDisbursed: number;
  year1OriginationFees: number;
  year1LetterClaimedAid: number;
  year1NetPrice: number;
  year1OutOfPocket: number;

  // 4-year summary
  years: YearProjection[];
  totalFourYearCOA: number;
  totalFourYearGiftAid: number;
  totalFourYearWorkStudy: number;
  totalFourYearNetPrice: number;
  totalFourYearOutOfPocket: number;
  totalPrincipalBorrowed: number;
  totalOriginationFees: number;
  totalInSchoolInterest: number;
  totalDebtAtGraduation: number;
  monthlyPayment10Yr: number;
  monthlyPayment15Yr: number;
  totalRepayment10Yr: number;
  totalRepayment15Yr: number;
  totalLoanInterest10Yr: number;
  totalLoanInterest15Yr: number;
  /** Total 4-year out-of-pocket + total 10-year loan repayment (excluding work-study wages). */
  trueFourYearCost10Yr: number;
  trueFourYearCost15Yr: number;
  loanTranches: LoanTrancheSummary[];
  debtToEarningsRatio: number | null;
  monthlyPaymentToIncomeRatio: number | null;
}

export type RedFlagSeverity = "high" | "medium" | "info";

export interface RedFlag {
  id: string;
  severity: RedFlagSeverity;
  title: string;
  detail: string;
  dollarImpact?: number;
}

export interface ParsedLineMatch {
  rawLine: string;
  assignedTo: string;
  amount: number;
  category: "cost" | AidCategory;
}

export interface ParsedOfferResult {
  schoolName: string;
  academicYear: string;
  costs: CostBreakdown;
  aidItems: AidLineItem[];
  matchedLines: ParsedLineMatch[];
  unmatchedDollarLines: string[];
  confidence: "high" | "medium" | "low";
}
