import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { generateAppealLetter } from "../engine/appealGenerator";
import { calculateOfferMetrics } from "../engine/calculator";
import type { AidOffer } from "../engine/types";

interface AppealViewProps {
  offers: AidOffer[];
  activeOfferId: string | null;
}

export function AppealView({ offers, activeOfferId }: AppealViewProps) {
  const [targetId, setTargetId] = useState<string>(activeOfferId ?? offers[0]?.id ?? "");
  const [competingId, setCompetingId] = useState<string>("");
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [circumstanceNote, setCircumstanceNote] = useState("");
  const [copied, setCopied] = useState(false);

  if (offers.length === 0) {
    return (
      <div className="ledger-panel">
        <div className="panel-section">
          <p style={{ color: "var(--ink-secondary)" }}>
            Add at least one financial aid offer in the Ledger before drafting a reconsideration
            letter.
          </p>
        </div>
      </div>
    );
  }

  const targetOffer = offers.find((o) => o.id === targetId) ?? offers[0];
  const competingOffer = offers.find((o) => o.id === competingId && o.id !== targetOffer.id);

  const targetMetrics = calculateOfferMetrics(targetOffer);
  const competingMetrics = competingOffer ? calculateOfferMetrics(competingOffer) : undefined;

  const letterText = generateAppealLetter({
    studentName,
    studentId,
    targetOffer,
    targetMetrics,
    competingOffer,
    competingMetrics,
    circumstanceNote,
  });

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(letterText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function handleDownload() {
    const blob = new Blob([letterText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `financial-aid-appeal-${targetOffer.schoolName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="ledger-grid">
      <div className="ledger-panel">
        <div className="panel-section">
          <div className="section-head">
            <h2>Financial Aid Appeal Builder</h2>
            <span className="section-note">Uses your exact net-price numbers</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="field">
              <label htmlFor="appeal-target">University to request reconsideration from</label>
              <select
                id="appeal-target"
                className="select"
                value={targetOffer.id}
                onChange={(e) => setTargetId(e.target.value)}
              >
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.schoolName}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="appeal-competing">Competing lower-cost offer to reference (optional)</label>
              <select
                id="appeal-competing"
                className="select"
                value={competingId}
                onChange={(e) => setCompetingId(e.target.value)}
              >
                <option value="">None</option>
                {offers
                  .filter((o) => o.id !== targetOffer.id)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.schoolName}
                    </option>
                  ))}
              </select>
            </div>

            <div className="field-grid">
              <div className="field">
                <label htmlFor="appeal-student-name">Your full name</label>
                <input
                  id="appeal-student-name"
                  type="text"
                  className="input"
                  placeholder="Jordan Mensah"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="appeal-student-id">Applicant / Student ID (optional)</label>
                <input
                  id="appeal-student-id"
                  type="text"
                  className="input mono"
                  placeholder="APP-2026-8419"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="appeal-note">Additional financial circumstances (optional)</label>
              <textarea
                id="appeal-note"
                className="textarea"
                rows={4}
                placeholder="e.g., My household had an unexpected income reduction this year, or a sibling is also enrolled full-time in college."
                value={circumstanceNote}
                onChange={(e) => setCircumstanceNote(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="ledger-panel">
        <div className="panel-section">
          <div className="section-head">
            <h2>Generated Appeal Letter</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="button" className="btn btn-sm" onClick={handleCopy}>
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleDownload}>
                <Download size={13} aria-hidden="true" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>

          <pre
            style={{
              margin: 0,
              whiteSpace: "pre-wrap",
              fontFamily: "var(--font-sans)",
              fontSize: "var(--text-sm)",
              lineHeight: 1.65,
              padding: "16px",
              background: "var(--bg-page)",
              border: "1px solid var(--border-hairline)",
              borderRadius: "var(--radius-sm)",
              color: "var(--ink-primary)",
            }}
          >
            {letterText}
          </pre>
        </div>
      </div>
    </div>
  );
}
