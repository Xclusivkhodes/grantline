import type { OfferMetrics } from "../engine/types";

interface StackedCostBarProps {
  metrics: OfferMetrics;
  annualFamilyContribution: number;
}

function fmt(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function StackedCostBar({ metrics, annualFamilyContribution }: StackedCostBarProps) {
  const total = Math.max(1, metrics.year1TotalCOA);
  const gift = Math.min(metrics.year1GiftAid, total);
  const remainingAfterGift = Math.max(0, total - gift);
  const loans = Math.min(metrics.year1LoansNetDisbursed, remainingAfterGift);
  const remainingAfterLoans = Math.max(0, remainingAfterGift - loans);
  const family = Math.min(annualFamilyContribution, remainingAfterLoans);
  const gap = Math.max(0, remainingAfterLoans - family);

  const segments = [
    { key: "gift", label: "Free gift aid", value: gift, color: "var(--bar-gift)" },
    { key: "loans", label: "Net loans (debt)", value: loans, color: "var(--bar-loan)" },
    { key: "family", label: "Savings / family", value: family, color: "var(--bar-family)" },
    { key: "gap", label: "Unfunded cash gap", value: gap, color: "var(--bar-gap)" },
  ].filter((s) => s.value > 0);

  let offset = 0;

  return (
    <div className="funding-band">
      <div className="funding-head">
        <span>
          Year 1 Cost of Attendance{" "}
          <strong className="mono">{fmt(metrics.year1TotalCOA)}</strong>
        </span>
        {metrics.year1WorkStudy > 0 && (
          <span className="mono">
            + {fmt(metrics.year1WorkStudy)} Work-Study (earned later)
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 600 10"
        width="100%"
        height="10"
        preserveAspectRatio="none"
        role="img"
        aria-label="Year 1 cost of attendance funding breakdown"
        style={{ display: "block", borderRadius: "2px", overflow: "hidden" }}
      >
        <rect x="0" y="0" width="600" height="10" fill="var(--bg-subtle)" />
        {segments.map((seg, idx) => {
          const width = (seg.value / total) * 600;
          const x = offset;
          offset += width;
          const gapPx = idx < segments.length - 1 ? 1.5 : 0;
          return (
            <rect
              key={seg.key}
              x={x}
              y="0"
              width={Math.max(2, width - gapPx)}
              height="10"
              fill={seg.color}
            >
              <title>
                {seg.label}: {fmt(seg.value)}
              </title>
            </rect>
          );
        })}
      </svg>

      <div className="funding-legend">
        {segments.map((seg) => (
          <span key={seg.key} className="funding-legend-item">
            <span className="funding-swatch" style={{ background: seg.color }} />
            <span>{seg.label}</span>
            <strong className="mono" style={{ color: "var(--ink-primary)", fontWeight: 500 }}>
              {fmt(seg.value)}
            </strong>
          </span>
        ))}
      </div>
    </div>
  );
}
