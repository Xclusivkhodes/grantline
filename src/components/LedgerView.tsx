import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Plus, Trash2 } from "lucide-react";
import { FEDERAL_RATES_2026_2027 } from "../data/federalRates";
import { auditOffer } from "../engine/auditor";
import { calculateOfferMetrics } from "../engine/calculator";
import type { AidCategory, AidLineItem, AidOffer, ScenarioOverrides, ScorecardSchool } from "../engine/types";
import { ScorecardSearch } from "./ScorecardSearch";
import { StackedCostBar } from "./StackedCostBar";

interface LedgerViewProps {
  offer: AidOffer;
  onChange: (updated: AidOffer) => void;
}

const CATEGORY_OPTIONS: { value: AidCategory; label: string }[] = [
  { value: "grant", label: "Grant (free money)" },
  { value: "scholarship", label: "Scholarship (free money)" },
  { value: "work-study", label: "Work-Study (earned wages)" },
  { value: "loan-subsidized", label: "Direct Subsidized Loan (6.52%)" },
  { value: "loan-unsubsidized", label: "Direct Unsubsidized Loan (6.52%)" },
  { value: "loan-plus", label: "Parent PLUS Loan (9.07%)" },
  { value: "loan-private", label: "Private / Institutional Loan" },
];

function fmt(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

function parseNum(raw: string): number {
  const n = Number(raw.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 500000) : 0;
}

export function LedgerView({ offer, onChange }: LedgerViewProps) {
  const [scenario, setScenario] = useState<ScenarioOverrides>({
    extraAnnualScholarship: 0,
    summerSavingsPerYear: 0,
    annualInflationRate: offer.annualInflationRate,
    repaymentYears: 10,
  });

  const activeScenario: ScenarioOverrides = {
    ...scenario,
    annualInflationRate: scenario.annualInflationRate ?? offer.annualInflationRate,
  };

  const metrics = calculateOfferMetrics(offer, activeScenario);
  const flags = auditOffer(offer, metrics);

  const monthlyPayment =
    activeScenario.repaymentYears === 15 ? metrics.monthlyPayment15Yr : metrics.monthlyPayment10Yr;
  const trueFourYearCost =
    activeScenario.repaymentYears === 15
      ? metrics.trueFourYearCost15Yr
      : metrics.trueFourYearCost10Yr;
  const totalInterest =
    activeScenario.repaymentYears === 15
      ? metrics.totalLoanInterest15Yr
      : metrics.totalLoanInterest10Yr;

  function updateCost(key: keyof AidOffer["costs"], val: number) {
    onChange({
      ...offer,
      isSample: false,
      costs: { ...offer.costs, [key]: val },
    });
  }

  function updateAidItem(id: string, patch: Partial<AidLineItem>) {
    onChange({
      ...offer,
      isSample: false,
      aidItems: offer.aidItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  }

  function addAidItem() {
    const newItem: AidLineItem = {
      id: `aid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: "New Scholarship or Loan",
      category: "scholarship",
      amount: 0,
      renewable: true,
    };
    onChange({
      ...offer,
      isSample: false,
      aidItems: [...offer.aidItems, newItem],
    });
  }

  function removeAidItem(id: string) {
    onChange({
      ...offer,
      isSample: false,
      aidItems: offer.aidItems.filter((it) => it.id !== id),
    });
  }

  function handleSelectScorecard(school: ScorecardSchool) {
    onChange({
      ...offer,
      isSample: false,
      schoolName: offer.schoolName.startsWith("Untitled") ? school.name : offer.schoolName,
      location: `${school.city}, ${school.state}`,
      expectedSalary: school.medianEarnings10Yr ?? offer.expectedSalary,
      scorecardBenchmark: school,
    });
  }

  return (
    <div className="ledger-grid">
      {/* LEFT COLUMN: Structured Offer Editor */}
      <div className="ledger-panel">
        <div className="panel-section">
          <div className="section-head">
            <h2>Institution &amp; Baseline</h2>
            <span className="section-note">Edits recalculate live</span>
          </div>

          <div className="field-grid">
            <div className="field">
              <label htmlFor="school-name">University or college name</label>
              <input
                id="school-name"
                type="text"
                className="input"
                value={offer.schoolName}
                onChange={(e) => onChange({ ...offer, isSample: false, schoolName: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="school-location">City, State</label>
              <input
                id="school-location"
                type="text"
                className="input"
                value={offer.location}
                onChange={(e) => onChange({ ...offer, isSample: false, location: e.target.value })}
              />
            </div>
          </div>

          <div className="field-grid-3" style={{ marginTop: "14px" }}>
            <div className="field">
              <label htmlFor="degree-years">Degree length (yrs)</label>
              <select
                id="degree-years"
                className="select"
                value={offer.degreeYears}
                onChange={(e) =>
                  onChange({ ...offer, isSample: false, degreeYears: Number(e.target.value) })
                }
              >
                <option value={2}>2 years (Transfer / Assoc.)</option>
                <option value={3}>3 years</option>
                <option value={4}>4 years (Standard)</option>
                <option value={5}>5 years</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="family-contrib">Family / savings ($/yr)</label>
              <input
                id="family-contrib"
                type="number"
                min={0}
                step={250}
                className="input input-money"
                value={offer.annualFamilyContribution}
                onChange={(e) =>
                  onChange({
                    ...offer,
                    isSample: false,
                    annualFamilyContribution: parseNum(e.target.value),
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="expected-salary">Expected earnings ($/yr)</label>
              <input
                id="expected-salary"
                type="number"
                min={0}
                step={1000}
                className="input input-money"
                value={offer.expectedSalary}
                onChange={(e) =>
                  onChange({
                    ...offer,
                    isSample: false,
                    expectedSalary: parseNum(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <div style={{ marginTop: "16px" }}>
            <label
              style={{
                display: "block",
                fontSize: "var(--text-xs)",
                fontWeight: 500,
                color: "var(--ink-secondary)",
                marginBottom: "6px",
              }}
            >
              Benchmark against U.S. Dept. of Education College Scorecard
            </label>
            <ScorecardSearch
              linked={offer.scorecardBenchmark}
              onSelect={handleSelectScorecard}
              onClear={() => onChange({ ...offer, scorecardBenchmark: undefined })}
            />
          </div>
        </div>

        <div className="panel-section">
          <div className="section-head">
            <h2>Annual Cost of Attendance (Year 1)</h2>
            <span className="section-note mono">
              Billed {fmt(metrics.year1BilledCosts)} · Indirect {fmt(metrics.year1IndirectCosts)}
            </span>
          </div>

          <div className="field-grid">
            <div className="field">
              <label htmlFor="cost-tuition">Tuition &amp; mandatory fees ($)</label>
              <input
                id="cost-tuition"
                type="number"
                min={0}
                step={100}
                className="input input-money"
                value={offer.costs.tuitionAndFees}
                onChange={(e) => updateCost("tuitionAndFees", parseNum(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="cost-housing">Housing &amp; meals ($)</label>
              <input
                id="cost-housing"
                type="number"
                min={0}
                step={100}
                className="input input-money"
                value={offer.costs.housingAndMeals}
                onChange={(e) => updateCost("housingAndMeals", parseNum(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="cost-books">Books &amp; supplies ($)</label>
              <input
                id="cost-books"
                type="number"
                min={0}
                step={50}
                className="input input-money"
                value={offer.costs.booksAndSupplies}
                onChange={(e) => updateCost("booksAndSupplies", parseNum(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="cost-transport">Transportation ($)</label>
              <input
                id="cost-transport"
                type="number"
                min={0}
                step={50}
                className="input input-money"
                value={offer.costs.transportation}
                onChange={(e) => updateCost("transportation", parseNum(e.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="cost-personal">Personal &amp; misc. ($)</label>
              <input
                id="cost-personal"
                type="number"
                min={0}
                step={50}
                className="input input-money"
                value={offer.costs.personalExpenses}
                onChange={(e) => updateCost("personalExpenses", parseNum(e.target.value))}
              />
            </div>
            <div className="field" style={{ justifyContent: "flex-end" }}>
              <div
                style={{
                  padding: "8px 10px",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "var(--radius-xs)",
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "var(--text-sm)",
                }}
              >
                <span style={{ color: "var(--ink-secondary)" }}>Total Year 1 COA</span>
                <strong className="mono">{fmt(metrics.year1TotalCOA)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="panel-section">
          <div className="section-head">
            <h2>Financial Aid Line Items</h2>
            <button type="button" className="btn btn-sm" onClick={addAidItem}>
              <Plus size={13} aria-hidden="true" />
              <span>Add line item</span>
            </button>
          </div>

          {offer.aidItems.length === 0 ? (
            <div style={{ padding: "16px 0", fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
              No grants, scholarships, work-study, or loans entered yet. Click “Add line item” to add
              items from your award letter.
            </div>
          ) : (
            <div>
              {offer.aidItems.map((item) => (
                <div key={item.id} className="aid-row">
                  <input
                    type="text"
                    className="input"
                    aria-label="Aid item name"
                    value={item.name}
                    onChange={(e) => updateAidItem(item.id, { name: e.target.value })}
                  />
                  <select
                    className="select"
                    aria-label="Aid category"
                    value={item.category}
                    onChange={(e) =>
                      updateAidItem(item.id, { category: e.target.value as AidCategory })
                    }
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    className="input input-money"
                    aria-label="Annual amount in dollars"
                    value={item.amount}
                    onChange={(e) => updateAidItem(item.id, { amount: parseNum(e.target.value) })}
                  />
                  <label className="renew-toggle" title="Check if this aid renews every year">
                    <input
                      type="checkbox"
                      checked={item.renewable}
                      onChange={(e) => updateAidItem(item.id, { renewable: e.target.checked })}
                    />
                    <span>Renews</span>
                  </label>
                  <button
                    type="button"
                    className="btn-danger-ghost"
                    onClick={() => removeAidItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              marginTop: "14px",
              paddingTop: "12px",
              borderTop: "1px solid var(--border-hairline)",
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              fontSize: "var(--text-xs)",
              color: "var(--ink-secondary)",
            }}
          >
            <span>
              Letter “Total Aid” headline:{" "}
              <strong className="mono">{fmt(metrics.year1LetterClaimedAid)}</strong>
            </span>
            <span>
              Actual free gift aid:{" "}
              <strong className="mono" style={{ color: "var(--accent)" }}>
                {fmt(metrics.year1GiftAid)}
              </strong>
            </span>
            <span>
              Borrowed loans:{" "}
              <strong className="mono" style={{ color: "var(--warning)" }}>
                {fmt(metrics.year1LoansFace)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Live Financial Audit & 4-Year Ledger */}
      <div className="ledger-panel">
        <div className="metrics-strip">
          <div className="metric-cell">
            <div className="metric-label">Year 1 true net price</div>
            <div className="metric-value accent">{fmt(metrics.year1NetPrice)}</div>
            <div className="metric-sub">
              COA minus {fmt(metrics.year1GiftAid)} gift aid
            </div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">{offer.degreeYears}-year true cost</div>
            <div className="metric-value">{fmt(trueFourYearCost)}</div>
            <div className="metric-sub">
              Cash + {activeScenario.repaymentYears}-yr loan payoff
            </div>
          </div>
          <div className="metric-cell">
            <div className="metric-label">Debt at repayment</div>
            <div
              className={`metric-value ${
                metrics.debtToEarningsRatio !== null && metrics.debtToEarningsRatio >= 1
                  ? "danger"
                  : ""
              }`}
            >
              {fmt(metrics.totalDebtAtGraduation)}
            </div>
            <div className="metric-sub">
              {fmt(monthlyPayment)}/mo ·{" "}
              {metrics.debtToEarningsRatio !== null
                ? `${metrics.debtToEarningsRatio.toFixed(2)}× earnings`
                : "Set earnings"}
            </div>
          </div>
        </div>

        <div className="panel-section">
          <StackedCostBar
            metrics={metrics}
            annualFamilyContribution={
              offer.annualFamilyContribution + activeScenario.summerSavingsPerYear
            }
          />
        </div>

        <div className="panel-section">
          <div className="section-head">
            <h2>Award Letter Audit ({flags.length})</h2>
            <span className="section-note">Deterministic checks · no AI guessing</span>
          </div>

          {flags.length === 0 ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 12px",
                background: "var(--accent-subtle)",
                border: "1px solid var(--accent-border)",
                borderRadius: "var(--radius-sm)",
                fontSize: "var(--text-sm)",
                color: "var(--accent)",
              }}
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>No major red flags detected in this financial aid package.</span>
            </div>
          ) : (
            <div className="flag-list">
              {flags.map((flag) => (
                <div key={flag.id} className={`flag-item ${flag.severity}`}>
                  <div className="flag-title">
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      {flag.severity === "info" ? (
                        <Info size={14} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={14} aria-hidden="true" />
                      )}
                      {flag.title}
                    </span>
                    {flag.dollarImpact ? (
                      <span className="mono" style={{ fontSize: "var(--text-xs)" }}>
                        {fmt(flag.dollarImpact)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flag-detail">{flag.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel-section">
          <div className="section-head">
            <h2>What-If Scenarios</h2>
            <div className="segmented" role="group" aria-label="Loan repayment term">
              <button
                type="button"
                aria-pressed={activeScenario.repaymentYears === 10}
                onClick={() => setScenario((s) => ({ ...s, repaymentYears: 10 }))}
              >
                10-yr std
              </button>
              <button
                type="button"
                aria-pressed={activeScenario.repaymentYears === 15}
                onClick={() => setScenario((s) => ({ ...s, repaymentYears: 15 }))}
              >
                15-yr ext
              </button>
            </div>
          </div>

          <div className="slider-row">
            <label htmlFor="slider-scholarship" style={{ fontSize: "var(--text-xs)", color: "var(--ink-secondary)" }}>
              Outside scholarships added per year
            </label>
            <span className="mono" style={{ fontSize: "var(--text-xs)" }}>
              +{fmt(activeScenario.extraAnnualScholarship)}/yr
            </span>
            <input
              id="slider-scholarship"
              type="range"
              min={0}
              max={15000}
              step={500}
              value={activeScenario.extraAnnualScholarship}
              onChange={(e) =>
                setScenario((s) => ({ ...s, extraAnnualScholarship: Number(e.target.value) }))
              }
            />
          </div>

          <div className="slider-row">
            <label htmlFor="slider-savings" style={{ fontSize: "var(--text-xs)", color: "var(--ink-secondary)" }}>
              Summer job / internship savings per year
            </label>
            <span className="mono" style={{ fontSize: "var(--text-xs)" }}>
              +{fmt(activeScenario.summerSavingsPerYear)}/yr
            </span>
            <input
              id="slider-savings"
              type="range"
              min={0}
              max={10000}
              step={500}
              value={activeScenario.summerSavingsPerYear}
              onChange={(e) =>
                setScenario((s) => ({ ...s, summerSavingsPerYear: Number(e.target.value) }))
              }
            />
          </div>

          <div className="slider-row" style={{ marginBottom: 0 }}>
            <label htmlFor="slider-inflation" style={{ fontSize: "var(--text-xs)", color: "var(--ink-secondary)" }}>
              Annual tuition &amp; housing inflation
            </label>
            <span className="mono" style={{ fontSize: "var(--text-xs)" }}>
              {((activeScenario.annualInflationRate ?? 0.04) * 100).toFixed(1)}%/yr
            </span>
            <input
              id="slider-inflation"
              type="range"
              min={0}
              max={8}
              step={0.5}
              value={(activeScenario.annualInflationRate ?? 0.04) * 100}
              onChange={(e) =>
                setScenario((s) => ({
                  ...s,
                  annualInflationRate: Number(e.target.value) / 100,
                }))
              }
            />
          </div>
        </div>

        <div className="panel-section">
          <div className="section-head">
            <h2>{offer.degreeYears}-Year Cost Projection</h2>
            <span className="section-note">Includes inflation &amp; non-renewable drop-offs</span>
          </div>

          <div className="table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Year</th>
                  <th className="right">COA</th>
                  <th className="right">Gift Aid</th>
                  <th className="right">Net Loans</th>
                  <th className="right">Cash Gap</th>
                </tr>
              </thead>
              <tbody>
                {metrics.years.map((y) => (
                  <tr key={y.year}>
                    <td>Year {y.year}</td>
                    <td className="right mono">{fmt(y.costOfAttendance)}</td>
                    <td className="right mono" style={{ color: "var(--accent)" }}>
                      {fmt(y.giftAid)}
                    </td>
                    <td className="right mono">{fmt(y.loansNetDisbursed)}</td>
                    <td
                      className="right mono"
                      style={{ color: y.outOfPocketGap > 0 ? "var(--danger)" : "var(--ink-secondary)" }}
                    >
                      {fmt(y.outOfPocketGap)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="right mono">{fmt(metrics.totalFourYearCOA)}</td>
                  <td className="right mono">{fmt(metrics.totalFourYearGiftAid)}</td>
                  <td className="right mono">
                    {fmt(metrics.totalPrincipalBorrowed - metrics.totalOriginationFees)}
                  </td>
                  <td className="right mono">{fmt(metrics.totalFourYearOutOfPocket)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {metrics.loanTranches.length > 0 && (
          <div className="panel-section">
            <div className="section-head">
              <h2>Loan Tranches ({FEDERAL_RATES_2026_2027.academicYear} Rates)</h2>
              <span className="section-note mono">
                Total interest ({activeScenario.repaymentYears} yr): {fmt(totalInterest)}
              </span>
            </div>

            <div className="table-wrap">
              <table className="ledger-table">
                <thead>
                  <tr>
                    <th>Loan Type</th>
                    <th className="right">APR</th>
                    <th className="right">Principal</th>
                    <th className="right">In-School Int.</th>
                    <th className="right">Monthly</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.loanTranches.map((t) => (
                    <tr key={t.category}>
                      <td>{t.label}</td>
                      <td className="right mono">{(t.apr * 100).toFixed(2)}%</td>
                      <td className="right mono">{fmt(t.fourYearPrincipal)}</td>
                      <td className="right mono">{fmt(t.inSchoolAccruedInterest)}</td>
                      <td className="right mono">
                        {fmt(
                          activeScenario.repaymentYears === 15
                            ? t.monthlyPayment15Yr
                            : t.monthlyPayment10Yr
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
