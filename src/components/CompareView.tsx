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
      <section className="ledger-section">
        <p style={{ color: "var(--ink-secondary)", margin: 0 }}>
          Add or decode at least one financial aid offer in the Ledger to compare 4-year costs.
        </p>
      </section>
    );
  }

  const rows = offers.map((offer) => {
    const metrics = calculateOfferMetrics(offer);
    const flags = auditOffer(offer, metrics);
    const highFlags = flags.filter((f) => f.severity === "high").length;
    return { offer, metrics, flags, highFlags };
  });

  const sortedByTrueCost = [...rows].sort(
    (a, b) => a.metrics.trueFourYearCost10Yr - b.metrics.trueFourYearCost10Yr
  );
  const best = sortedByTrueCost[0];
  const worst = sortedByTrueCost[sortedByTrueCost.length - 1];
  const spread = worst.metrics.trueFourYearCost10Yr - best.metrics.trueFourYearCost10Yr;
  const maxTrueCost = Math.max(1, ...rows.map((r) => r.metrics.trueFourYearCost10Yr));

  return (
    <div>
      <section className="ledger-section">
        <div className="section-head">
          <div>
            <h2>Side-by-Side 4-Year Financial Comparison</h2>
            {rows.length > 1 && (
              <p style={{ margin: "6px 0 0", fontSize: "var(--text-sm)", color: "var(--ink-secondary)" }}>
                Lowest true 4-year cost is{" "}
                <strong style={{ color: "var(--ink-primary)" }}>{best.offer.schoolName}</strong> —{" "}
                <strong className="mono" style={{ color: "var(--accent)" }}>
                  {fmt(spread)}
                </strong>{" "}
                less than the highest-cost offer when accounting for 2026–2027 loan interest and
                non-renewable grant drop-offs.
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn btn-sm no-print"
            onClick={() => window.print()}
          >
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
                const isBest = offer.id === best.offer.id && rows.length > 1;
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
                          cursor: "pointer",
                          textAlign: "left",
                          fontWeight: 500,
                          color: "var(--ink-primary)",
                          textDecoration: "underline",
                          textUnderlineOffset: "3px",
                          textDecorationColor: "var(--border-strong)",
                        }}
                      >
                        {offer.schoolName}
                      </button>
                      {isBest && <span className="compare-best-tag">Lowest 4-yr cost</span>}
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
                    <td className="right mono">
                      {highFlags > 0 ? (
                        <span style={{ color: "var(--danger)", fontWeight: 500 }}>
                          {highFlags} high
                        </span>
                      ) : (
                        <span style={{ color: "var(--ink-secondary)" }}>{flags.length} total</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ledger-section">
        <div className="section-head">
          <h2>True 4-Year Cost Visual Scale (Cash + 10-Year Loan Payoff)</h2>
          <span className="section-note">Includes in-school interest &amp; origination fees</span>
        </div>

        <div className="compare-scale-list">
          {sortedByTrueCost.map(({ offer, metrics }) => {
            const pct = Math.max(4, (metrics.trueFourYearCost10Yr / maxTrueCost) * 100);
            const isBest = offer.id === best.offer.id;
            return (
              <div key={offer.id}>
                <div className="compare-scale-row-head">
                  <span style={{ fontWeight: isBest ? 600 : 450 }}>{offer.schoolName}</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {fmt(metrics.trueFourYearCost10Yr)}
                  </span>
                </div>
                <div className="compare-scale-track">
                  <div
                    className="compare-scale-fill"
                    style={{
                      width: `${pct}%`,
                      background: isBest ? "var(--accent)" : "var(--bar-loan)",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
