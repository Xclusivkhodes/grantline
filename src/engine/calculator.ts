import { FEDERAL_RATES_2026_2027 } from "../data/federalRates";
import type {
  AidCategory,
  AidOffer,
  LoanTrancheSummary,
  OfferMetrics,
  ScenarioOverrides,
  YearProjection,
} from "./types";

const LOAN_CATEGORIES = new Set<AidCategory>([
  "loan-subsidized",
  "loan-unsubsidized",
  "loan-plus",
  "loan-private",
]);

export function isLoanCategory(cat: AidCategory): boolean {
  return LOAN_CATEGORIES.has(cat);
}

export function isGiftCategory(cat: AidCategory): boolean {
  return cat === "grant" || cat === "scholarship";
}

export function getLoanTerms(
  category: "loan-subsidized" | "loan-unsubsidized" | "loan-plus" | "loan-private",
  customApr?: number
) {
  switch (category) {
    case "loan-subsidized":
      return {
        label: FEDERAL_RATES_2026_2027.undergradSubsidized.label,
        apr: FEDERAL_RATES_2026_2027.undergradSubsidized.apr,
        originationFeeRate: FEDERAL_RATES_2026_2027.undergradSubsidized.originationFee,
        accruesInSchool: false,
      };
    case "loan-unsubsidized":
      return {
        label: FEDERAL_RATES_2026_2027.undergradUnsubsidized.label,
        apr: FEDERAL_RATES_2026_2027.undergradUnsubsidized.apr,
        originationFeeRate: FEDERAL_RATES_2026_2027.undergradUnsubsidized.originationFee,
        accruesInSchool: true,
      };
    case "loan-plus":
      return {
        label: FEDERAL_RATES_2026_2027.parentPlus.label,
        apr: FEDERAL_RATES_2026_2027.parentPlus.apr,
        originationFeeRate: FEDERAL_RATES_2026_2027.parentPlus.originationFee,
        accruesInSchool: true,
      };
    case "loan-private":
      return {
        label: FEDERAL_RATES_2026_2027.defaultPrivateLoan.label,
        apr:
          typeof customApr === "number" && customApr >= 0 && customApr <= 0.35
            ? customApr
            : FEDERAL_RATES_2026_2027.defaultPrivateLoan.apr,
        originationFeeRate: FEDERAL_RATES_2026_2027.defaultPrivateLoan.originationFee,
        accruesInSchool: true,
      };
  }
}

/**
 * Standard fixed-rate monthly loan payment formula:
 * M = P * [r(1+r)^n] / [(1+r)^n - 1]
 */
export function calculateMonthlyPayment(
  principal: number,
  annualRate: number,
  termYears: number
): number {
  if (principal <= 0 || termYears <= 0) return 0;
  const n = termYears * 12;
  if (annualRate <= 0) return principal / n;
  const r = annualRate / 12;
  const factor = Math.pow(1 + r, n);
  return (principal * (r * factor)) / (factor - 1);
}

export function calculateOfferMetrics(
  offer: AidOffer,
  overrides?: ScenarioOverrides
): OfferMetrics {
  const degreeYears = Math.max(1, Math.min(6, Math.round(offer.degreeYears || 4)));
  const inflation =
    overrides?.annualInflationRate !== undefined
      ? Math.max(0, Math.min(0.15, overrides.annualInflationRate))
      : Math.max(0, Math.min(0.15, offer.annualInflationRate ?? FEDERAL_RATES_2026_2027.defaultTuitionInflation));

  const extraScholarship = Math.max(0, overrides?.extraAnnualScholarship ?? 0);
  const extraSavings = Math.max(0, overrides?.summerSavingsPerYear ?? 0);
  const annualFamily = Math.max(0, offer.annualFamilyContribution || 0) + extraSavings;

  const year1BilledCosts =
    Math.max(0, offer.costs.tuitionAndFees) + Math.max(0, offer.costs.housingAndMeals);
  const year1IndirectCosts =
    Math.max(0, offer.costs.booksAndSupplies) +
    Math.max(0, offer.costs.transportation) +
    Math.max(0, offer.costs.personalExpenses);
  const year1TotalCOA = year1BilledCosts + year1IndirectCosts;

  const years: YearProjection[] = [];

  // Track loan tranches across all degree years
  type TrancheKey = "loan-subsidized" | "loan-unsubsidized" | "loan-plus" | "loan-private";
  const trancheMap = new Map<
    TrancheKey,
    {
      label: string;
      apr: number;
      originationFeeRate: number;
      accruesInSchool: boolean;
      fourYearPrincipal: number;
      originationFeesPaid: number;
      inSchoolAccruedInterest: number;
    }
  >();

  let totalFourYearCOA = 0;
  let totalFourYearGiftAid = 0;
  let totalFourYearWorkStudy = 0;
  let totalFourYearNetPrice = 0;
  let totalFourYearOutOfPocket = 0;

  let year1GiftAid = 0;
  let year1WorkStudy = 0;
  let year1LoansFace = 0;
  let year1LoansNetDisbursed = 0;
  let year1OriginationFees = 0;

  for (let yr = 1; yr <= degreeYears; yr++) {
    const inflationMultiplier = Math.pow(1 + inflation, yr - 1);
    const coa = Math.round(year1TotalCOA * inflationMultiplier);

    let giftAid = extraScholarship;
    let workStudy = 0;
    let loansFace = 0;
    let loansNet = 0;
    let origFees = 0;

    // Years until repayment starts after disbursement (assuming disbursed at start of academic year + 6-mo grace)
    const yearsUntilRepayment = degreeYears - yr + 1 + FEDERAL_RATES_2026_2027.gracePeriodYears;

    for (const item of offer.aidItems) {
      const amt = Math.max(0, item.amount || 0);
      if (amt === 0) continue;
      if (yr > 1 && !item.renewable) continue;

      if (isGiftCategory(item.category)) {
        giftAid += amt;
      } else if (item.category === "work-study") {
        workStudy += amt;
      } else if (isLoanCategory(item.category)) {
        const cat = item.category as TrancheKey;
        const terms = getLoanTerms(cat, item.customApr);
        const fee = amt * terms.originationFeeRate;
        const netDisbursed = amt - fee;
        const accruedInterest = terms.accruesInSchool
          ? amt * terms.apr * yearsUntilRepayment
          : 0;

        loansFace += amt;
        loansNet += netDisbursed;
        origFees += fee;

        const existing = trancheMap.get(cat);
        if (existing) {
          existing.fourYearPrincipal += amt;
          existing.originationFeesPaid += fee;
          existing.inSchoolAccruedInterest += accruedInterest;
        } else {
          trancheMap.set(cat, {
            label: terms.label,
            apr: terms.apr,
            originationFeeRate: terms.originationFeeRate,
            accruesInSchool: terms.accruesInSchool,
            fourYearPrincipal: amt,
            originationFeesPaid: fee,
            inSchoolAccruedInterest: accruedInterest,
          });
        }
      }
    }

    const netPrice = Math.max(0, coa - giftAid);
    // Out-of-pocket gap is what must still be paid in cash after gift aid, net disbursed loans, and family/savings contribution.
    // Note: Work-Study is earned over the semester and NOT credited upfront, so we track it separately.
    const outOfPocketGap = Math.max(0, coa - giftAid - loansNet - annualFamily);

    if (yr === 1) {
      year1GiftAid = giftAid;
      year1WorkStudy = workStudy;
      year1LoansFace = loansFace;
      year1LoansNetDisbursed = loansNet;
      year1OriginationFees = origFees;
    }

    totalFourYearCOA += coa;
    totalFourYearGiftAid += giftAid;
    totalFourYearWorkStudy += workStudy;
    totalFourYearNetPrice += netPrice;
    totalFourYearOutOfPocket += outOfPocketGap;

    years.push({
      year: yr,
      costOfAttendance: coa,
      giftAid: Math.round(giftAid),
      workStudy: Math.round(workStudy),
      loansFaceValue: Math.round(loansFace),
      loansNetDisbursed: Math.round(loansNet),
      originationFees: Math.round(origFees),
      netPrice: Math.round(netPrice),
      outOfPocketGap: Math.round(outOfPocketGap),
    });
  }

  const loanTranches: LoanTrancheSummary[] = [];
  let totalPrincipalBorrowed = 0;
  let totalOriginationFees = 0;
  let totalInSchoolInterest = 0;
  let totalDebtAtGraduation = 0;
  let monthlyPayment10Yr = 0;
  let monthlyPayment15Yr = 0;
  let totalRepayment10Yr = 0;
  let totalRepayment15Yr = 0;

  for (const [category, t] of trancheMap.entries()) {
    const balanceAtRepayment = t.fourYearPrincipal + t.inSchoolAccruedInterest;
    const m10 = calculateMonthlyPayment(balanceAtRepayment, t.apr, 10);
    const m15 = calculateMonthlyPayment(balanceAtRepayment, t.apr, 15);
    const rep10 = m10 * 120;
    const rep15 = m15 * 180;

    loanTranches.push({
      category,
      label: t.label,
      apr: t.apr,
      originationFeeRate: t.originationFeeRate,
      fourYearPrincipal: Math.round(t.fourYearPrincipal),
      originationFeesPaid: Math.round(t.originationFeesPaid),
      inSchoolAccruedInterest: Math.round(t.inSchoolAccruedInterest),
      balanceAtRepayment: Math.round(balanceAtRepayment),
      monthlyPayment10Yr: Math.round(m10),
      monthlyPayment15Yr: Math.round(m15),
      totalInterest10Yr: Math.round(rep10 - t.fourYearPrincipal),
      totalInterest15Yr: Math.round(rep15 - t.fourYearPrincipal),
    });

    totalPrincipalBorrowed += t.fourYearPrincipal;
    totalOriginationFees += t.originationFeesPaid;
    totalInSchoolInterest += t.inSchoolAccruedInterest;
    totalDebtAtGraduation += balanceAtRepayment;
    monthlyPayment10Yr += m10;
    monthlyPayment15Yr += m15;
    totalRepayment10Yr += rep10;
    totalRepayment15Yr += rep15;
  }

  const totalCashPaidByFamily = annualFamily * degreeYears + totalFourYearOutOfPocket;
  const trueFourYearCost10Yr = totalCashPaidByFamily + totalRepayment10Yr;
  const trueFourYearCost15Yr = totalCashPaidByFamily + totalRepayment15Yr;

  const salary =
    offer.expectedSalary > 0
      ? offer.expectedSalary
      : offer.scorecardBenchmark?.medianEarnings10Yr ?? 0;

  const debtToEarningsRatio = salary > 0 ? totalDebtAtGraduation / salary : null;
  const monthlyPaymentToIncomeRatio =
    salary > 0 ? monthlyPayment10Yr / (salary / 12) : null;

  return {
    year1BilledCosts: Math.round(year1BilledCosts),
    year1IndirectCosts: Math.round(year1IndirectCosts),
    year1TotalCOA: Math.round(year1TotalCOA),
    year1GiftAid: Math.round(year1GiftAid),
    year1WorkStudy: Math.round(year1WorkStudy),
    year1LoansFace: Math.round(year1LoansFace),
    year1LoansNetDisbursed: Math.round(year1LoansNetDisbursed),
    year1OriginationFees: Math.round(year1OriginationFees),
    year1LetterClaimedAid: Math.round(year1GiftAid + year1WorkStudy + year1LoansFace),
    year1NetPrice: Math.round(Math.max(0, year1TotalCOA - year1GiftAid)),
    year1OutOfPocket: Math.round(
      Math.max(0, year1TotalCOA - year1GiftAid - year1LoansNetDisbursed - annualFamily)
    ),

    years,
    totalFourYearCOA: Math.round(totalFourYearCOA),
    totalFourYearGiftAid: Math.round(totalFourYearGiftAid),
    totalFourYearWorkStudy: Math.round(totalFourYearWorkStudy),
    totalFourYearNetPrice: Math.round(totalFourYearNetPrice),
    totalFourYearOutOfPocket: Math.round(totalFourYearOutOfPocket),
    totalPrincipalBorrowed: Math.round(totalPrincipalBorrowed),
    totalOriginationFees: Math.round(totalOriginationFees),
    totalInSchoolInterest: Math.round(totalInSchoolInterest),
    totalDebtAtGraduation: Math.round(totalDebtAtGraduation),
    monthlyPayment10Yr: Math.round(monthlyPayment10Yr),
    monthlyPayment15Yr: Math.round(monthlyPayment15Yr),
    totalRepayment10Yr: Math.round(totalRepayment10Yr),
    totalRepayment15Yr: Math.round(totalRepayment15Yr),
    totalLoanInterest10Yr: Math.round(totalRepayment10Yr - totalPrincipalBorrowed),
    totalLoanInterest15Yr: Math.round(totalRepayment15Yr - totalPrincipalBorrowed),
    trueFourYearCost10Yr: Math.round(trueFourYearCost10Yr),
    trueFourYearCost15Yr: Math.round(trueFourYearCost15Yr),
    loanTranches,
    debtToEarningsRatio,
    monthlyPaymentToIncomeRatio,
  };
}
