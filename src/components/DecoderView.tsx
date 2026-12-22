import { useRef, useState } from "react";
import { ArrowRight, FileText, Upload } from "lucide-react";
import { SAMPLE_AWARD_LETTER_TEXT } from "../data/sampleOffers";
import { extractTextFromPdf, parseAwardLetterText } from "../engine/parser";
import type { AidOffer, ParsedOfferResult } from "../engine/types";

interface DecoderViewProps {
  onImportOffer: (offer: AidOffer) => void;
}

function fmt(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

export function DecoderView({ onImportOffer }: DecoderViewProps) {
  const [rawText, setRawText] = useState("");
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsed: ParsedOfferResult | null = rawText.trim().length > 10 ? parseAwardLetterText(rawText) : null;

  async function handlePdfFile(file: File) {
    setPdfError(null);
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setPdfError("Please upload a PDF file (.pdf), or paste your award letter text directly below.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setPdfError("File exceeds 15 MB limit. Please upload a smaller PDF.");
      return;
    }
    setLoadingPdf(true);
    setFileName(file.name);
    try {
      const text = await extractTextFromPdf(file);
      if (!text.trim()) {
        setPdfError(
          "No selectable text was found in this PDF (it may be a scanned image). Please copy and paste the award letter lines below."
        );
      } else {
        setRawText(text);
      }
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? `Could not read PDF: ${err.message}. Try pasting the text directly.`
          : "Could not read PDF file."
      );
    } finally {
      setLoadingPdf(false);
    }
  }

  function handleAddToLedger() {
    if (!parsed) return;
    const newOffer: AidOffer = {
      id: `offer-${Date.now()}`,
      schoolName: parsed.schoolName,
      location: "United States",
      academicYear: parsed.academicYear,
      degreeYears: 4,
      annualInflationRate: 0.04,
      costs: parsed.costs,
      aidItems: parsed.aidItems,
      annualFamilyContribution: 0,
      expectedSalary: 60000,
      isSample: rawText === SAMPLE_AWARD_LETTER_TEXT,
    };
    onImportOffer(newOffer);
  }

  return (
    <div className="ledger-grid">
      <div className="ledger-panel">
        <div className="panel-section">
          <div className="section-head">
            <h2>1. Upload PDF or Paste Award Letter</h2>
            <span className="section-note">100% local · files never leave your browser</span>
          </div>

          <div
            className={`dropzone ${dragging ? "dragging" : ""}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) void handlePdfFile(file);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Upload financial aid award letter PDF"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handlePdfFile(file);
              }}
            />
            <Upload size={20} style={{ color: "var(--accent)", marginBottom: "8px" }} aria-hidden="true" />
            <div style={{ fontWeight: 500, fontSize: "var(--text-sm)" }}>
              {loadingPdf
                ? `Reading ${fileName ?? "PDF"} locally...`
                : fileName
                ? `Loaded: ${fileName} (click to replace)`
                : "Drop a university financial aid PDF here, or click to browse"}
            </div>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginTop: "4px" }}>
              Parsed client-side with pdf.js — no student records are uploaded to any server.
            </div>
          </div>

          {pdfError && <div className="error-bar">{pdfError}</div>}

          <div style={{ marginTop: "18px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "6px",
              }}
            >
              <label
                htmlFor="raw-letter-text"
                style={{ fontSize: "var(--text-xs)", fontWeight: 500, color: "var(--ink-secondary)" }}
              >
                Or paste award letter text directly
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setPdfError(null);
                    setFileName(null);
                    setRawText(SAMPLE_AWARD_LETTER_TEXT);
                  }}
                >
                  <FileText size={13} aria-hidden="true" />
                  <span>Load sample letter (Sample Data)</span>
                </button>
                {rawText && (
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    onClick={() => {
                      setRawText("");
                      setFileName(null);
                      setPdfError(null);
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="raw-letter-text"
              className="textarea mono"
              rows={13}
              placeholder={"Paste lines from your university portal or PDF, e.g.:\nTuition & Fees: $28,400\nFederal Pell Grant: $5,400\nFederal Direct Subsidized Loan: $3,500\nParent PLUS Loan: $12,500"}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="ledger-panel">
        <div className="panel-section">
          <div className="section-head">
            <h2>2. Decoded Line Items</h2>
            {parsed && (
              <span className="section-note mono">
                {parsed.matchedLines.length} lines matched · {parsed.confidence} confidence
              </span>
            )}
          </div>

          {!parsed ? (
            <div style={{ padding: "24px 0", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
              Upload a PDF or paste your award letter on the left to automatically separate billed
              costs, indirect costs, free gift aid, work-study, and federal or PLUS loans.
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  background: "var(--bg-subtle)",
                  border: "1px solid var(--border-hairline)",
                  borderRadius: "var(--radius-sm)",
                  marginBottom: "16px",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>{parsed.schoolName}</div>
                  <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
                    Academic Year {parsed.academicYear}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAddToLedger}
                  disabled={parsed.matchedLines.length === 0}
                >
                  <span>Open in Ledger &amp; Audit</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>

              {parsed.matchedLines.length === 0 ? (
                <div className="error-bar">
                  No recognizable cost or financial aid lines with dollar amounts were found. Check
                  that each line includes both a label (e.g. “Tuition” or “Pell Grant”) and a dollar
                  figure.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="ledger-table">
                    <thead>
                      <tr>
                        <th>Detected Line</th>
                        <th>Classification</th>
                        <th className="right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.matchedLines.map((m, idx) => (
                        <tr key={idx}>
                          <td>{m.assignedTo}</td>
                          <td style={{ color: "var(--ink-secondary)", fontSize: "var(--text-xs)" }}>
                            {m.category}
                          </td>
                          <td className="right mono">{fmt(m.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {parsed.unmatchedDollarLines.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                  <div
                    style={{
                      fontSize: "var(--text-xs)",
                      fontWeight: 500,
                      color: "var(--warning)",
                      marginBottom: "6px",
                    }}
                  >
                    Unclassified lines containing dollar amounts ({parsed.unmatchedDollarLines.length}) — review after importing:
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: "18px",
                      fontSize: "var(--text-xs)",
                      color: "var(--ink-secondary)",
                    }}
                  >
                    {parsed.unmatchedDollarLines.map((line, i) => (
                      <li key={i} className="mono">
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
