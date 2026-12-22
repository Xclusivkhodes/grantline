import { describe, expect, it } from "vitest";
import { FEDERAL_RATES_2026_2027 } from "../src/data/federalRates";
import { buildSampleOffers, SAMPLE_AWARD_LETTER_TEXT } from "../src/data/sampleOffers";
import { generateAppealLetter } from "../src/engine/appealGenerator";
import { auditOffer } from "../src/engine/auditor";
import { calculateMonthlyPayment, calculateOfferMetrics } from "../src/engine/calculator";
import { parseAwardLetterText } from "../src/engine/parser";
import { searchLocalScorecard } from "../src/engine/scorecard";
import type { AidOffer } from "../src/engine/types";

describe("Grantline financial calculation engine", () => {
  it("computes standard fixed-rate monthly amortization accurately", () => {
    // $20,000 at 6.52% over 10 years (120 months) => ~$227.30/mo
    const payment = calculateMonthlyPayment(20000, 0.0652, 10);
    expect(payment).toBeGreaterThan(227);
    expect(payment).toBeLessThan(228);
    expect(calculateMonthlyPayment(0, 0.0652, 10)).toBe(0);
  });

  it("separates gift aid from loans, work-study, and origination fees", () => {
    const offer: AidOffer = {
      id: "test-1",
      schoolName: "Test University",
      location: "Boston, MA",
      academicYear: "2026–2027",
      degreeYears: 4,
      annualInflationRate: 0.04,
      costs: {
        tuitionAndFees: 30000,
        housingAndMeals: 14000,
        booksAndSupplies: 1200,
        transportation: 800,
        personalExpenses: 1000,
      },
      aidItems: [
        { id: "g1", name: "Pell Grant", category: "grant", amount: 5000, renewable: true },
        { id: "s1", name: "Year-1 Grant", category: "scholarship", amount: 4000, renewable: false },
        { id: "w1", name: "Work-Study", category: "work-study", amount: 2500, renewable: true },
        { id: "l1", name: "Direct Sub", category: "loan-subsidized", amount: 3500, renewable: true },
        { id: "l2", name: "Direct Unsub", category: "loan-unsubsidized", amount: 2000, renewable: true },
        { id: "l3", name: "Parent PLUS", category: "loan-plus", amount: 10000, renewable: true },
      ],
      annualFamilyContribution: 3000,
      expectedSalary: 60000,
    };

    const m = calculateOfferMetrics(offer);

    expect(m.year1TotalCOA).toBe(47000);
    expect(m.year1GiftAid).toBe(9000); // Pell + Year-1 Grant only (NOT work-study or loans)
    expect(m.year1NetPrice).toBe(38000);
    expect(m.year1LetterClaimedAid).toBe(27000); // 9000 + 2500 + 15500

    // Year 2 gift aid drops by $4,000 because Year-1 Grant is non-renewable
    expect(m.years[0].giftAid).toBe(9000);
    expect(m.years[1].giftAid).toBe(5000);

    // Origination fees: (3500+2000)*1.057% + 10000*4.228% = 58.135 + 422.80 = ~$481/yr
    expect(m.year1OriginationFees).toBeCloseTo(481, 0);

    // Subsidized loan accrues $0 in-school interest; unsubsidized & PLUS accrue interest
    const subTranche = m.loanTranches.find((t) => t.category === "loan-subsidized");
    const plusTranche = m.loanTranches.find((t) => t.category === "loan-plus");
    expect(subTranche?.inSchoolAccruedInterest).toBe(0);
    expect(plusTranche?.apr).toBe(FEDERAL_RATES_2026_2027.parentPlus.apr);
    expect(plusTranche?.inSchoolAccruedInterest).toBeGreaterThan(10000);
  });

  it("applies what-if scenario overrides without mutating the base offer", () => {
    const sample = buildSampleOffers()[1];
    const base = calculateOfferMetrics(sample);
    const improved = calculateOfferMetrics(sample, {
      extraAnnualScholarship: 5000,
      summerSavingsPerYear: 2000,
      annualInflationRate: 0.02,
      repaymentYears: 10,
    });
    expect(improved.year1NetPrice).toBe(base.year1NetPrice - 5000);
    expect(improved.totalFourYearOutOfPocket).toBeLessThan(base.totalFourYearOutOfPocket);
  });
});

describe("Award letter auditor", () => {
  it("flags Parent PLUS, non-renewable grants, work-study, and missing indirect costs", () => {
    const offers = buildSampleOffers();
    const ub = offers[1]; // has Parent PLUS, Year-1 grant, Work-Study
    const ubMetrics = calculateOfferMetrics(ub);
    const ubFlags = auditOffer(ub, ubMetrics).map((f) => f.id);

    expect(ubFlags).toContain("parent-plus");
    expect(ubFlags).toContain("front-loaded-grant");
    expect(ubFlags).toContain("work-study-not-upfront");

    const priv = offers[2]; // has $0 indirect costs and private loan
    const privFlags = auditOffer(priv, calculateOfferMetrics(priv)).map((f) => f.id);
    expect(privFlags).toContain("missing-indirect-costs");
    expect(privFlags).toContain("private-loan");
  });
});

describe("Award letter text parser", () => {
  it("extracts costs, gift aid, non-renewable hint, work-study, and loans from raw letter text", () => {
    const parsed = parseAwardLetterText(SAMPLE_AWARD_LETTER_TEXT);
    expect(parsed.schoolName).toContain("NORTHWOOD STATE UNIVERSITY");
    expect(parsed.academicYear).toBe("2026–2027");
    expect(parsed.costs.tuitionAndFees).toBe(28400);
    expect(parsed.costs.housingAndMeals).toBe(14600);
    expect(parsed.costs.booksAndSupplies).toBe(1250);
    expect(parsed.confidence).toBe("high");

    const nonRenewable = parsed.aidItems.find((i) => !i.renewable);
    expect(nonRenewable?.amount).toBe(4000);

    const plus = parsed.aidItems.find((i) => i.category === "loan-plus");
    expect(plus?.amount).toBe(12500);
  });
});

describe("College Scorecard snapshot & appeal letter generator", () => {
  it("searches real bundled College Scorecard universities", () => {
    const results = searchLocalScorecard("Texas A&M");
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].state).toBe("TX");
    expect(results[0].costOfAttendance).toBeGreaterThan(10000);
  });

  it("generates an appeal letter referencing competing offer net price", () => {
    const [asu, ub] = buildSampleOffers();
    const letter = generateAppealLetter({
      studentName: "Jordan Mensah",
      studentId: "APP-2026-1042",
      targetOffer: ub,
      targetMetrics: calculateOfferMetrics(ub),
      competingOffer: asu,
      competingMetrics: calculateOfferMetrics(asu),
      circumstanceNote: "My family had a change in household income this spring.",
    });
    expect(letter).toContain("Jordan Mensah");
    expect(letter).toContain("University at Buffalo");
    expect(letter).toContain("Arizona State University");
    expect(letter).toContain("Parent PLUS");
  });
});
