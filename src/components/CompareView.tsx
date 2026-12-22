import { Printer } from "lucide-react";
import { auditOffer } from "../engine/auditor";
import { calculateOfferMetrics } from "../engine/calculator";
import type { AidOffer } from "../engine/types";

interface CompareViewProps {
  offers: AidOffer[];
  onSelectOffer: (id: string) => void;
}

function fmt(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function CompareView({ offers, onSelectOffer }: CompareViewProps) {
  if (offers.length === 0) {
    return (
      <div className="ledger-panel">
        <div className="panel-section">
          <p style={{ color: "var(--ink-secondary)" }}>
            Add at least one financial aid offer to compare four-year true costs and graduation debt.
          </p>
        </div>
      </div>
    );
  }

  const rows = offers.map((offer) => {
    const metrics = calculateOfferMetrics(offer);
    const flags = auditOffer(offer, metrics);
    const highFlags = flags.filter((f) => f.severity === "high").length;
    return { offer, metrics, flags, highFlags };
  });

  const sortedByCost = [...rows].sort(
    (a, b) => a.metrics.trueFourYearCost10Yr - b.metrics.trueFourYearCost10Yr
  );
  const lowestCostId = sortedByCost[0].offer.id;
  const maxCost = Math.max(1, ...rows.map((r) => r.metrics.trueFourYearCost10Yr));
  const spread =
    sortedByCost.length > 1
      ? sortedByCost[sortedByCost.length - 1].metrics.trueFourYearCost10Yr -
        sortedByCost[0].metrics.trueFourYearCost10Yr
      : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div className="ledger-panel">
        <div className="panel-section">
          <div className="section-head">
            <div>
              <h2>Side-by-Side 4-Year Financial Comparison</h2>
              {spread > 0 && (
                <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-secondary)", marginTop: "4px" }}>
                  Lowest true 4-year cost is <strong>{sortedByCost[0].offer.schoolName}</strong> —{" "}
                  <strong className="mono" style={{ color: "var(--accent)" }}>
                    {fmt(spread)}
                  </strong>{" "}
                  less than the highest-cost offer when accounting for 2026–2027 loan interest and
                  non-renewable grant drop-offs.
                </p>
              )}
            </div>
            <button type="button" className="btn btn-sm no-print" onClick={() => window.print()}>
              <Printer size={13} aria-hidden="true" />
              <span>Print ledger</span>
            </button>
          </div>

          <div className="table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Institution</th>
                  <th className="right">Yr 1 COA</th>
                  <th className="right">Yr 1 Gift Aid</th>
                  <th className="right">Yr 1 Net Price</th>
                  <th className="right">4-Yr True Cost</th>
                  <th className="right">Debt at Grad</th>
                  <th className="right">10-Yr Monthly</th>
                  <th className="right">Red Flags</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ offer, metrics, flags, highFlags }) => {
                  const isBest = offer.id === lowestCostId && rows.length > 1;
                  return (
                    <tr key={offer.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => onSelectOffer(offer.id)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            textAlign: "left",
                            cursor: "pointer",
                            fontWeight: 500,
                            color: "var(--ink-primary)",
                            textDecoration: "underline",
                            textDecorationColor: "var(--border-strong)",
                            textUnderlineOffset: "3px",
                          }}
                        >
                          {offer.schoolName}
                        </button>
                        {isBest && (
                          <span
                            style={{
                              marginLeft: "8px",
                              fontSize: "var(--text-xs)",
                              color: "var(--accent)",
                              fontWeight: 500,
                            }}
                          >
                            Lowest 4-yr cost
                          </span>
                        )}
                      </td>
                      <td className="right mono">{fmt(metrics.year1TotalCOA)}</td>
                      <td className="right mono" style={{ color: "var(--accent)" }}>
                        {fmt(metrics.year1GiftAid)}
                      </td>
                      <td className="right mono">{fmt(metrics.year1NetPrice)}</td>
                      <td className="right mono" style={{ fontWeight: 600 }}>
                        {fmt(metrics.trueFourYearCost10Yr)}
                      </td>
                      <td className="right mono">{fmt(metrics.totalDebtAtGraduation)}</td>
                      <td className="right mono">{fmt(metrics.monthlyPayment10Yr)}/mo</td>
                      <td
                        className="right mono"
                        style={{
                          color: highFlags > 0 ? "var(--danger)" : "var(--ink-secondary)",
                        }}
                      >
                        {highFlags > 0 ? `${highFlags} high` : `${flags.length} total`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel-section">
          <div className="section-head">
            <h2>True 4-Year Cost Visual Scale (Cash + 10-Year Loan Payoff)</h2>
            <span className="section-note">Includes in-school interest &amp; origination fees</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {sortedByCost.map(({ offer, metrics }) => {
              const pct = Math.max(4, (metrics.trueFourYearCost10Yr / maxCost) * 100);
              const isBest = offer.id === lowestCostId && rows.length > 1;
              return (
                <div key={offer.id}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "var(--text-sm)",
                      marginBottom: "5px",
                    }}
                  >
                    <span>{offer.schoolName}</span>
                    <span className="mono" style={{ fontWeight: 500 }}>
                      {fmt(metrics.trueFourYearCost10Yr)}
                    </span>
                  </div>
                  <div
                    style={{
                      height: "12px",
                      background: "var(--bg-subtle)",
                      borderRadius: "3px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: isBest ? "var(--bar-gift)" : "var(--bar-loan)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
