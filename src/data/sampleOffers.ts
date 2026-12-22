import { searchLocalScorecard } from "../engine/scorecard";
import type { AidOffer } from "../engine/types";

/**
 * Sample award offers for demonstration and testing.
 * Clearly marked isSample: true so users always know sample data vs. their own offers.
 * Institutional cost & earnings benchmarks come from the real U.S. Dept. of Education College Scorecard.
 */
export function buildSampleOffers(): AidOffer[] {
  const asu = searchLocalScorecard("Arizona State University Campus Immersion", 1)[0];
  const ub = searchLocalScorecard("University at Buffalo", 1)[0];
  const gcu = searchLocalScorecard("Grand Canyon University", 1)[0];

  return [
    {
      id: "sample-asu-instate",
      schoolName: "Arizona State University (Sample In-State)",
      location: "Tempe, AZ",
      academicYear: "2026–2027",
      degreeYears: 4,
      annualInflationRate: 0.04,
      costs: {
        tuitionAndFees: 12051,
        housingAndMeals: 14800,
        booksAndSupplies: 1300,
        transportation: 1450,
        personalExpenses: 1222,
      },
      aidItems: [
        { id: "asu-pell", name: "Federal Pell Grant", category: "grant", amount: 5200, renewable: true },
        { id: "asu-namu", name: "New American University Scholarship", category: "scholarship", amount: 8000, renewable: true },
        { id: "asu-fws", name: "Federal Work-Study", category: "work-study", amount: 2500, renewable: true },
        { id: "asu-sub", name: "Direct Subsidized Loan", category: "loan-subsidized", amount: 3500, renewable: true },
        { id: "asu-unsub", name: "Direct Unsubsidized Loan", category: "loan-unsubsidized", amount: 2000, renewable: true },
      ],
      annualFamilyContribution: 3500,
      expectedSalary: asu?.medianEarnings10Yr ?? 62000,
      scorecardBenchmark: asu,
      isSample: true,
      notes: "Sample in-state public offer anchored to real College Scorecard COA ($30,823).",
    },
    {
      id: "sample-ub-oos",
      schoolName: "University at Buffalo (Sample Out-of-State)",
      location: "Buffalo, NY",
      academicYear: "2026–2027",
      degreeYears: 4,
      annualInflationRate: 0.04,
      costs: {
        tuitionAndFees: 32466,
        housingAndMeals: 16200,
        booksAndSupplies: 1200,
        transportation: 1600,
        personalExpenses: 1500,
      },
      aidItems: [
        { id: "ub-pell", name: "Federal Pell Grant", category: "grant", amount: 5200, renewable: true },
        { id: "ub-provost", name: "Provost Merit Scholarship", category: "scholarship", amount: 12000, renewable: true },
        { id: "ub-firstyr", name: "First-Year Transition Grant (Year 1 only)", category: "grant", amount: 4500, renewable: false },
        { id: "ub-fws", name: "Federal Work-Study", category: "work-study", amount: 3000, renewable: true },
        { id: "ub-sub", name: "Direct Subsidized Loan", category: "loan-subsidized", amount: 3500, renewable: true },
        { id: "ub-unsub", name: "Direct Unsubsidized Loan", category: "loan-unsubsidized", amount: 2000, renewable: true },
        { id: "ub-plus", name: "Federal Direct Parent PLUS Loan", category: "loan-plus", amount: 14500, renewable: true },
      ],
      annualFamilyContribution: 3500,
      expectedSalary: ub?.medianEarnings10Yr ?? 75679,
      scorecardBenchmark: ub,
      isSample: true,
      notes: "Sample out-of-state offer illustrating a front-loaded Year-1 grant and Parent PLUS loan packaged as aid.",
    },
    {
      id: "sample-private",
      schoolName: "Grand Canyon University (Sample Private)",
      location: "Phoenix, AZ",
      academicYear: "2026–2027",
      degreeYears: 4,
      annualInflationRate: 0.04,
      costs: {
        tuitionAndFees: 17800,
        housingAndMeals: 11800,
        booksAndSupplies: 0,
        transportation: 0,
        personalExpenses: 0,
      },
      aidItems: [
        { id: "gcu-pell", name: "Federal Pell Grant", category: "grant", amount: 5200, renewable: true },
        { id: "gcu-deans", name: "Dean's Institutional Scholarship", category: "scholarship", amount: 6500, renewable: true },
        { id: "gcu-sub", name: "Direct Subsidized Loan", category: "loan-subsidized", amount: 3500, renewable: true },
        { id: "gcu-unsub", name: "Direct Unsubsidized Loan", category: "loan-unsubsidized", amount: 2000, renewable: true },
        { id: "gcu-priv", name: "Alternative Student Loan", category: "loan-private", amount: 8500, renewable: true, customApr: 0.092 },
      ],
      annualFamilyContribution: 3500,
      expectedSalary: gcu?.medianEarnings10Yr ?? 54000,
      scorecardBenchmark: gcu,
      isSample: true,
      notes: "Sample private offer illustrating omitted indirect costs and private loan exposure.",
    },
  ];
}

export const SAMPLE_AWARD_LETTER_TEXT = `NORTHWOOD STATE UNIVERSITY
Office of Student Financial Aid — 2026-2027 Financial Aid Offer (Sample Letter)

Estimated Cost of Attendance
Tuition & Mandatory Fees: $28,400
Housing and Meals (On-Campus): $14,600
Books and Supplies: $1,250
Transportation: $1,400
Personal Expenses: $1,350
Total Estimated Cost of Attendance: $47,000

Financial Aid Awards
Federal Pell Grant: $5,400
Presidential Merit Scholarship: $11,000
First-Year Welcome Grant (1-year non-renewable): $4,000
Federal Work-Study: $2,800
Federal Direct Subsidized Loan: $3,500
Federal Direct Unsubsidized Loan: $2,000
Federal Direct Parent PLUS Loan: $12,500
Total Financial Aid: $41,200
`;
