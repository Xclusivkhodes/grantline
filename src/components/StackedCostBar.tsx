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
  const gift = Math.min(total, metrics.year1GiftAid);
  const loans = Math.min(total - gift, metrics.year1LoansNetDisbursed);
  const family = Math.min(total - gift - loans, Math.max(0, annualFamilyContribution));
  const gap = Math.max(0, total - gift - loans - family);

  const segments = [
    { key: "gift", label: "Free gift aid", value: gift, color: "var(--bar-gift)" },
    { key: "loans", label: "Net loans (debt)", value: loans, color: "var(--bar-loan)" },
    { key: "family", label: "Savings / family", value: family, color: "var(--bar-family)" },
    { key: "gap", label: "Unfunded cash gap", value: gap, color: "var(--bar-gap)" },
  ].filter((s) => s.value > 0);

  let offset = 0;

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "var(--text-xs)",
          color: "var(--ink-secondary)",
          marginBottom: "8px",
        }}
      >
        <span>How Year 1 Cost of Attendance ({fmt(metrics.year1TotalCOA)}) is funded</span>
        {metrics.year1WorkStudy > 0 && (
          <span className="mono">+ {fmt(metrics.year1WorkStudy)} Work-Study (earned later)</span>
        )}
      </div>

      <svg
        viewBox="0 0 600 22"
        width="100%"
        height="22"
        role="img"
        aria-label="Year 1 cost of attendance funding breakdown"
        style={{ display: "block", borderRadius: "4px", overflow: "hidden" }}
      >
        <rect x="0" y="0" width="600" height="22" fill="var(--bg-subtle)" />
        {segments.map((seg) => {
          const width = (seg.value / total) * 600;
          const x = offset;
          offset += width;
          return (
            <rect
              key={seg.key}
              x={x}
              y="0"
              width={Math.max(2, width)}
              height="22"
              fill={seg.color}
            >
              <title>{seg.label}: {fmt(seg.value)}</title>
            </rect>
          );
        })}
      </svg>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "14px",
          marginTop: "10px",
          fontSize: "var(--text-xs)",
          color: "var(--ink-secondary)",
        }}
      >
        {segments.map((seg) => (
          <span key={seg.key} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                width: "9px",
                height: "9px",
                borderRadius: "2px",
                background: seg.color,
                display: "inline-block",
              }}
            />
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
