import { useState } from "react";
import { Globe, Search, X } from "lucide-react";
import { SCORECARD_METADATA, searchLocalScorecard, searchLiveScorecard } from "../engine/scorecard";
import type { ScorecardSchool } from "../engine/types";

interface ScorecardSearchProps {
  linked?: ScorecardSchool;
  onSelect: (school: ScorecardSchool) => void;
  onClear: () => void;
}

function fmt(n: number | null): string {
  return n === null ? "N/A" : "$" + Math.round(n).toLocaleString("en-US");
}

export function ScorecardSearch({ linked, onSelect, onClear }: ScorecardSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ScorecardSchool[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  function handleChange(val: string) {
    setQuery(val);
    setLiveError(null);
    if (val.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    const local = searchLocalScorecard(val, 8);
    setResults(local);
    setOpen(true);
  }

  async function handleLiveLookup() {
    if (query.trim().length < 2) return;
    setLoadingLive(true);
    setLiveError(null);
    try {
      const live = await searchLiveScorecard(query);
      setResults(live);
      setOpen(true);
      if (live.length === 0) {
        setLiveError("No matching U.S. institutions found in College Scorecard.");
      }
    } catch {
      setLiveError("Live api.data.gov lookup unavailable right now; showing local snapshot.");
    } finally {
      setLoadingLive(false);
    }
  }

  return (
    <div className="scorecard-box">
      <div className="scorecard-search-row" style={{ display: "flex", gap: "8px" }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search
            size={14}
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ink-muted)",
              pointerEvents: "none",
            }}
            aria-hidden="true"
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: "30px" }}
            placeholder="Search U.S. College Scorecard (e.g. Texas A&M, Purdue, UCLA)..."
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => results.length > 0 && setOpen(true)}
            aria-label="Search U.S. College Scorecard universities"
          />
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={handleLiveLookup}
          disabled={loadingLive || query.trim().length < 2}
          title="Query live U.S. Department of Education College Scorecard API (all 1,946 four-year institutions)"
        >
          <Globe size={13} aria-hidden="true" />
          <span>{loadingLive ? "Searching..." : "Search all 1,946"}</span>
        </button>
      </div>

      {liveError && (
        <div style={{ fontSize: "var(--text-xs)", color: "var(--warning)", marginTop: "6px" }}>
          {liveError}
        </div>
      )}

      {open && results.length > 0 && (
        <div className="scorecard-results" role="listbox" aria-label="Matching universities">
          {results.map((school) => (
            <button
              key={school.id}
              type="button"
              className="scorecard-option"
              onClick={() => {
                onSelect(school);
                setQuery("");
                setOpen(false);
              }}
            >
              <div>
                <div style={{ fontWeight: 500, color: "var(--ink-primary)" }}>{school.name}</div>
                <div style={{ color: "var(--ink-muted)" }}>
                  {school.city}, {school.state} · {school.ownership}
                </div>
              </div>
              <div style={{ textAlign: "right" }} className="mono">
                <div>COA {fmt(school.costOfAttendance)}</div>
                <div style={{ color: "var(--ink-muted)" }}>
                  Earn {fmt(school.medianEarnings10Yr)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {linked && (
        <div className="benchmark-inset">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
            <div>
              <strong style={{ color: "var(--ink-primary)" }}>{linked.name}</strong>{" "}
              <span style={{ color: "var(--ink-muted)" }}>
                ({linked.city}, {linked.state} · U.S. College Scorecard)
              </span>
            </div>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={onClear}
              aria-label="Unlink College Scorecard benchmark"
            >
              <X size={13} aria-hidden="true" />
              <span>Unlink</span>
            </button>
          </div>
          <div className="benchmark-stats">
            <div>
              <div style={{ color: "var(--ink-muted)" }}>Avg. COA</div>
              <div className="mono" style={{ fontWeight: 500 }}>{fmt(linked.costOfAttendance)}</div>
            </div>
            <div>
              <div style={{ color: "var(--ink-muted)" }}>Avg. Net Price</div>
              <div className="mono" style={{ fontWeight: 500 }}>{fmt(linked.avgNetPrice)}</div>
            </div>
            <div>
              <div style={{ color: "var(--ink-muted)" }}>Median Debt</div>
              <div className="mono" style={{ fontWeight: 500 }}>{fmt(linked.medianDebt)}</div>
            </div>
            <div>
              <div style={{ color: "var(--ink-muted)" }}>10-Yr Median Earnings</div>
              <div className="mono" style={{ fontWeight: 500 }}>{fmt(linked.medianEarnings10Yr)}</div>
            </div>
          </div>
          <div style={{ marginTop: "8px", color: "var(--ink-muted)" }}>
            Snapshot verified {SCORECARD_METADATA.fetchedAt} · {SCORECARD_METADATA.count} local institutions + live api.data.gov lookup.
          </div>
        </div>
      )}
    </div>
  );
}
