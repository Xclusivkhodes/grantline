import { useState } from "react";
import { Globe, Search, X } from "lucide-react";
import {
  SCORECARD_METADATA,
  searchLiveScorecard,
  searchLocalScorecard,
} from "../engine/scorecard";
import type { ScorecardSchool } from "../engine/types";

interface ScorecardSearchProps {
  linked?: ScorecardSchool;
  onSelect: (school: ScorecardSchool) => void;
  onClear: () => void;
}

function fmt(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—";
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function ScorecardSearch({ linked, onSelect, onClear }: ScorecardSearchProps) {
  const [query, setQuery] = useState("");
  const [liveResults, setLiveResults] = useState<ScorecardSchool[] | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);

  const localMatches = query.trim().length >= 2 ? searchLocalScorecard(query, 8) : [];
  const displayed = liveResults ?? localMatches;

  async function handleLiveSearch() {
    if (query.trim().length < 2) return;
    setLoadingLive(true);
    setLiveError(null);
    try {
      const results = await searchLiveScorecard(query);
      setLiveResults(results);
      if (results.length === 0) {
        setLiveError("No matching four-year institutions found in the U.S. College Scorecard.");
      }
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? `Live Scorecard lookup unavailable (${err.message}). Showing local 198-school snapshot.`
          : "Live Scorecard lookup failed."
      );
      setLiveResults(null);
    } finally {
      setLoadingLive(false);
    }
  }

  return (
    <div className="scorecard-box">
      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
        <div style={{ position: "relative", flex: 1 }}>
          <Search
            size={14}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "10px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--ink-muted)",
            }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: "30px" }}
            placeholder="Search U.S. Dept. of Education College Scorecard (e.g. Texas A&M, Purdue)..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLiveResults(null);
              setLiveError(null);
            }}
            aria-label="Search U.S. College Scorecard universities"
          />
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={handleLiveSearch}
          disabled={loadingLive || query.trim().length < 2}
          title="Query live api.data.gov College Scorecard API for any U.S. four-year school"
        >
          <Globe size={13} aria-hidden="true" />
          <span>{loadingLive ? "Searching..." : "Search all 1,946"}</span>
        </button>
      </div>

      {liveError && <div className="error-bar">{liveError}</div>}

      {displayed.length > 0 && (
        <div className="scorecard-results" role="listbox" aria-label="Matching universities">
          {displayed.map((school) => (
            <button
              key={school.id}
              type="button"
              className="scorecard-option"
              onClick={() => {
                onSelect(school);
                setQuery("");
                setLiveResults(null);
              }}
            >
              <div>
                <div style={{ fontWeight: 500, fontSize: "var(--text-sm)" }}>{school.name}</div>
                <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                  {school.city}, {school.state} · {school.ownership.replace("-", " ")}
                </div>
              </div>
              <div className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--ink-secondary)", textAlign: "right" }}>
                <div>COA {fmt(school.costOfAttendance)}</div>
                <div>10-yr earn {fmt(school.medianEarnings10Yr)}</div>
              </div>
            </button>
          ))}
        </div>
      )}

      {linked && (
        <div className="benchmark-card">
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
              <X size={13} aria-hidden="true" /> Unlink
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
