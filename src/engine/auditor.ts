import { FEDERAL_RATES_2026_2027 } from "../data/federalRates";
import { isGiftCategory } from "./calculator";
import type { AidOffer, OfferMetrics, RedFlag } from "./types";

function fmt(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

/**
 * Audits a financial aid offer for common misleading or high-cost patterns
 * found in university award letters.
 */
export function auditOffer(offer: AidOffer, metrics: OfferMetrics): RedFlag[] {
  const flags: RedFlag[] = [];

  // 1. Parent PLUS Loan bundled as "aid"
  const plusTranche = metrics.loanTranches.find((t) => t.category === "loan-plus");
  if (plusTranche && plusTranche.fourYearPrincipal > 0) {
    flags.push({
      id: "parent-plus",
      severity: "high",
      title: "Parent PLUS loan packaged as aid",
      detail: `Includes ${fmt(plusTranche.fourYearPrincipal)} in Parent PLUS borrowing over ${offer.degreeYears} years at ${(
        FEDERAL_RATES_2026_2027.parentPlus.apr * 100
      ).toFixed(2)}% APR plus a 4.228% origination fee (${fmt(plusTranche.originationFeesPaid)} deducted before disbursement). Over 10 years, interest adds ${fmt(plusTranche.totalInterest10Yr)}.`,
      dollarImpact: plusTranche.totalInterest10Yr + plusTranche.originationFeesPaid,
    });
  }

  // 2. Non-renewable / front-loaded grants or scholarships
  const nonRenewableGifts = offer.aidItems.filter(
    (item) => isGiftCategory(item.category) && !item.renewable && item.amount > 0
  );
  if (nonRenewableGifts.length > 0 && offer.degreeYears > 1) {
    const yr1Total = nonRenewableGifts.reduce((sum, i) => sum + i.amount, 0);
    const lostOverRemaining = yr1Total * (offer.degreeYears - 1);
    const names = nonRenewableGifts.map((i) => i.name).join(", ");
    flags.push({
      id: "front-loaded-grant",
      severity: "high",
      title: "Front-loaded Year-1-only grant",
      detail: `${names} (${fmt(yr1Total)}) is marked non-renewable. Your net price jumps by ${fmt(yr1Total)} starting in Year 2, adding ${fmt(lostOverRemaining)} across remaining years.`,
      dollarImpact: lostOverRemaining,
    });
  }

  // 3. Debt-to-earnings ratio warning
  if (metrics.debtToEarningsRatio !== null && metrics.totalDebtAtGraduation > 0) {
    if (metrics.debtToEarningsRatio >= 1.0) {
      flags.push({
        id: "debt-to-earnings-high",
        severity: "high",
        title: "Graduation debt exceeds expected annual earnings",
        detail: `Projected balance at repayment (${fmt(metrics.totalDebtAtGraduation)}) is ${metrics.debtToEarningsRatio.toFixed(
          2
        )}× your expected earnings benchmark. Standard 10-year payments (${fmt(metrics.monthlyPayment10Yr)}/mo) exceed recommended affordability guidelines.`,
        dollarImpact: metrics.totalDebtAtGraduation,
      });
    } else if (metrics.debtToEarningsRatio >= 0.75) {
      flags.push({
        id: "debt-to-earnings-med",
        severity: "medium",
        title: "Elevated debt-to-earnings ratio",
        detail: `Projected balance at repayment (${fmt(metrics.totalDebtAtGraduation)}) is ${metrics.debtToEarningsRatio.toFixed(
          2
        )}× your earnings benchmark (${fmt(metrics.monthlyPayment10Yr)}/mo on a 10-year schedule).`,
        dollarImpact: metrics.totalDebtAtGraduation,
      });
    }
  }

  // 4. Work-Study counted as aid
  if (metrics.year1WorkStudy > 0) {
    flags.push({
      id: "work-study-not-upfront",
      severity: "medium",
      title: "Work-Study is not deducted from your tuition bill",
      detail: `${fmt(metrics.year1WorkStudy)}/yr in Federal Work-Study must be earned via campus paychecks over the semester. It is not guaranteed and cannot pay upfront Fall registration charges.`,
      dollarImpact: metrics.year1WorkStudy,
    });
  }

  // 5. Missing indirect costs (books, transport, personal)
  if (metrics.year1IndirectCosts === 0 && metrics.year1BilledCosts > 0) {
    flags.push({
      id: "missing-indirect-costs",
      severity: "medium",
      title: "Indirect costs omitted from letter",
      detail:
        "Books, supplies, transportation, and personal expenses are all $0. Many award letters list only billed tuition and housing, understating real annual expenses by $2,500–$4,500.",
    });
  }

  // 6. Origination fee shortfall
  if (metrics.year1OriginationFees >= 100) {
    flags.push({
      id: "origination-fee-gap",
      severity: "info",
      title: "Loan origination fees reduce actual disbursement",
      detail: `Federal loan fees deduct ${fmt(metrics.year1OriginationFees)} in Year 1 (${fmt(
        metrics.totalOriginationFees
      )} over ${offer.degreeYears} years) before funds reach your student account, while you still repay the full face amount.`,
      dollarImpact: metrics.totalOriginationFees,
    });
  }

  // 7. Unmet Year-1 cash gap
  if (metrics.year1OutOfPocket >= 5000) {
    flags.push({
      id: "unmet-gap",
      severity: "medium",
      title: "Substantial unmet cash gap in Year 1",
      detail: `Even after grants, net loan disbursements, and family contribution, ${fmt(
        metrics.year1OutOfPocket
      )} remains unfunded in Year 1. Ask the financial aid office for a reconsideration review or check payment plans.`,
      dollarImpact: metrics.year1OutOfPocket,
    });
  }

  // 8. Private loan exposure
  const privateTranche = metrics.loanTranches.find((t) => t.category === "loan-private");
  if (privateTranche && privateTranche.fourYearPrincipal > 0) {
    flags.push({
      id: "private-loan",
      severity: "medium",
      title: "Private loan lacks federal protections",
      detail: `${fmt(privateTranche.fourYearPrincipal)} in private/institutional borrowing is not eligible for federal income-driven repayment, deferment, or Public Service Loan Forgiveness.`,
      dollarImpact: privateTranche.totalInterest10Yr,
    });
  }

  return flags;
}
