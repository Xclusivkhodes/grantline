import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { AppealView } from "./components/AppealView";
import { CompareView } from "./components/CompareView";
import { DecoderView } from "./components/DecoderView";
import { LedgerView } from "./components/LedgerView";
import { ThemeToggle, type ThemePref } from "./components/ThemeToggle";
import { FEDERAL_RATES_2026_2027 } from "./data/federalRates";
import { buildSampleOffers } from "./data/sampleOffers";
import type { AidOffer } from "./engine/types";

type ActiveTab = "ledger" | "decode" | "compare" | "appeal";

const STORAGE_KEY = "grantline-offers-v1";
const THEME_KEY = "grantline-theme";

function loadInitialOffers(): AidOffer[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as AidOffer[];
    }
  } catch {
    // Ignore corrupt localStorage and fall back to sample data
  }
  return buildSampleOffers();
}

function loadInitialTheme(): ThemePref {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // ignore
  }
  return "system";
}

function createBlankOffer(index: number): AidOffer {
  return {
    id: `offer-${Date.now()}-${index}`,
    schoolName: `Untitled Offer ${index}`,
    location: "",
    academicYear: FEDERAL_RATES_2026_2027.academicYear,
    degreeYears: 4,
    annualInflationRate: FEDERAL_RATES_2026_2027.defaultTuitionInflation,
    costs: {
      tuitionAndFees: 0,
      housingAndMeals: 0,
      booksAndSupplies: 0,
      transportation: 0,
      personalExpenses: 0,
    },
    aidItems: [],
    annualFamilyContribution: 0,
    expectedSalary: 60000,
    isSample: false,
  };
}

export function App() {
  const [offers, setOffers] = useState<AidOffer[]>(loadInitialOffers);
  const [activeOfferId, setActiveOfferId] = useState<string | null>(() => {
    const initial = loadInitialOffers();
    return initial[0]?.id ?? null;
  });
  const [tab, setTab] = useState<ActiveTab>("ledger");
  const [themePref, setThemePref] = useState<ThemePref>(loadInitialTheme);
  const [importError, setImportError] = useState<string | null>(null);
  const jsonImportRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(offers));
    } catch {
      // ignore storage quota error
    }
  }, [offers]);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, themePref);
    } catch {
      // ignore
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = themePref === "dark" || (themePref === "system" && mq.matches);
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
      document.documentElement.setAttribute("data-theme-pref", themePref);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [themePref]);

  const activeOffer = offers.find((o) => o.id === activeOfferId) ?? offers[0] ?? null;
  const hasSampleData = offers.some((o) => o.isSample);

  function handleUpdateOffer(updated: AidOffer) {
    setOffers((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
  }

  function handleAddBlankOffer() {
    const next = createBlankOffer(offers.length + 1);
    setOffers((prev) => [...prev, next]);
    setActiveOfferId(next.id);
    setTab("ledger");
  }

  function handleDeleteOffer(id: string) {
    setOffers((prev) => {
      const next = prev.filter((o) => o.id !== id);
      if (activeOfferId === id) {
        setActiveOfferId(next[0]?.id ?? null);
      }
      return next;
    });
  }

  function handleClearAll() {
    setOffers([]);
    setActiveOfferId(null);
  }

  function handleLoadSample() {
    const sample = buildSampleOffers();
    setOffers(sample);
    setActiveOfferId(sample[0].id);
    setTab("ledger");
  }

  function handleImportDecoded(offer: AidOffer) {
    setOffers((prev) => [...prev, offer]);
    setActiveOfferId(offer.id);
    setTab("ledger");
  }

  function handleExportJson() {
    const payload = {
      app: "Grantline",
      exportedAt: new Date().toISOString(),
      offers,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grantline-offers-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportJsonFile(file: File) {
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { offers?: unknown };
      const list = Array.isArray(parsed) ? parsed : parsed.offers;
      if (!Array.isArray(list) || list.length === 0) {
        setImportError("Backup file contains no valid offers array.");
        return;
      }
      const valid = list.filter(
        (item): item is AidOffer =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as AidOffer).id === "string" &&
          typeof (item as AidOffer).schoolName === "string" &&
          typeof (item as AidOffer).costs === "object"
      );
      if (valid.length === 0) {
        setImportError("No valid Grantline offer objects found in JSON file.");
        return;
      }
      setOffers(valid);
      setActiveOfferId(valid[0].id);
      setTab("ledger");
    } catch {
      setImportError("Could not parse JSON backup file. Please choose a valid .json file.");
    }
  }

  return (
    <div>
      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="brand"
            onClick={() => setTab("ledger")}
            aria-label="Grantline home"
          >
            <svg
              className="brand-mark"
              width="20"
              height="20"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <rect width="32" height="32" rx="4" fill="var(--ink-primary)" />
              <rect x="6" y="8" width="20" height="2.2" fill="var(--bg-page)" />
              <rect x="6" y="15" width="13" height="2.2" fill="var(--bg-page)" />
              <rect x="21" y="15" width="5" height="2.2" fill="var(--accent)" />
              <rect x="6" y="22" width="20" height="2.2" fill="var(--bg-page)" />
            </svg>
            <span className="brand-name">Grantline</span>
          </button>

          <nav className="nav-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === "ledger" ? "page" : undefined}
              onClick={() => setTab("ledger")}
            >
              <span>Ledger</span>
              <span className="nav-count">{offers.length}</span>
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === "decode" ? "page" : undefined}
              onClick={() => setTab("decode")}
            >
              <span>Decode Letter</span>
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === "compare" ? "page" : undefined}
              onClick={() => setTab("compare")}
            >
              <span>Compare</span>
            </button>
            <button
              type="button"
              className="nav-tab"
              aria-current={tab === "appeal" ? "page" : undefined}
              onClick={() => setTab("appeal")}
            >
              <span>Appeal</span>
            </button>
          </nav>

          <div className="header-actions">
            <input
              ref={jsonImportRef}
              type="file"
              accept="application/json,.json"
              style={{ display: "none" }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportJsonFile(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              className="btn-ghost"
              onClick={() => jsonImportRef.current?.click()}
              title="Import saved JSON backup"
              aria-label="Import saved JSON backup"
            >
              <FileUp size={14} aria-hidden="true" />
              <span className="header-action-label">Import</span>
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleExportJson}
              disabled={offers.length === 0}
              title="Export offers as JSON backup"
              aria-label="Export offers as JSON backup"
            >
              <Download size={14} aria-hidden="true" />
              <span className="header-action-label">Export</span>
            </button>
            <ThemeToggle value={themePref} onChange={setThemePref} />
          </div>
        </div>
      </header>

      {hasSampleData && offers.length > 0 && (
        <div className="sample-strip no-print">
          <div className="sample-strip-inner">
            <span className="sample-strip-text">
              <span className="sample-dot" aria-hidden="true" />
              <span>
                <strong style={{ color: "var(--ink-primary)", fontWeight: 500 }}>Sample data</strong>{" "}
                · U.S. College Scorecard offers
                <span className="sample-strip-long">
                  {" "}— edit any figure or decode your own award letter
                </span>
              </span>
            </span>
            <button type="button" className="sample-clear-btn" onClick={handleClearAll}>
              <RotateCcw size={11} aria-hidden="true" />
              <span>Clear sample data</span>
            </button>
          </div>
        </div>
      )}

      <main className="main-container">
        {importError && <div className="error-bar">{importError}</div>}

        {tab === "ledger" && offers.length === 0 ? (
          <section className="empty-state">
            <h1>Decode what college actually costs.</h1>
            <p>
              University financial aid letters mix free grants with high-interest loans and unearned
              work-study under one “Total Aid” headline. Upload a PDF award letter, enter an offer
              manually, or inspect a sample comparison.
            </p>
            <div className="empty-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setTab("decode")}
              >
                Decode PDF / Text Letter
              </button>
              <button type="button" className="btn" onClick={handleAddBlankOffer}>
                <Plus size={14} aria-hidden="true" />
                <span>Create Blank Offer</span>
              </button>
              <button type="button" className="btn" onClick={handleLoadSample}>
                Load Sample Comparison (Sample Data)
              </button>
            </div>
          </section>
        ) : (
          <>
            {tab === "ledger" && activeOffer && (
              <>
                <div className="offer-rail no-print">
                  <div className="offer-tablist" role="tablist" aria-label="Saved offers">
                    {offers.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        role="tab"
                        aria-selected={o.id === activeOffer.id}
                        className={`offer-tab ${o.id === activeOffer.id ? "active" : ""}`}
                        onClick={(e) => { setActiveOfferId(o.id); e.currentTarget.scrollIntoView({ inline: "start", block: "nearest", behavior: "instant" }); }}
                      >
                        <span>{o.schoolName}</span>
                        {o.isSample && <span className="sample-tag">Sample</span>}
                      </button>
                    ))}
                  </div>
                  <div className="offer-rail-actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={handleAddBlankOffer}
                      title="Add new offer"
                    >
                      <Plus size={13} aria-hidden="true" />
                      <span className="btn-label">New offer</span>
                    </button>
                    <button
                      type="button"
                      className="btn-danger-ghost"
                      onClick={() => handleDeleteOffer(activeOffer.id)}
                      title="Delete current offer"
                      aria-label="Delete offer"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span className="btn-label">Delete</span>
                    </button>
                  </div>
                </div>

                <div className="page-intro page-intro--ledger">
                  <div>
                    <h1>{activeOffer.schoolName}</h1>
                    <div className="statement-meta">
                      {activeOffer.location && <span>{activeOffer.location}</span>}
                      {activeOffer.location && (
                        <span className="statement-meta-sep" aria-hidden="true">·</span>
                      )}
                      <span className="mono">{activeOffer.academicYear}</span>
                      <span className="statement-meta-sep" aria-hidden="true">·</span>
                      <span>
                        Federal rates{" "}
                        <span className="mono">
                          {(FEDERAL_RATES_2026_2027.undergradSubsidized.apr * 100).toFixed(2)}%
                        </span>{" "}
                        Direct /{" "}
                        <span className="mono">
                          {(FEDERAL_RATES_2026_2027.parentPlus.apr * 100).toFixed(2)}%
                        </span>{" "}
                        PLUS
                      </span>
                    </div>
                  </div>
                </div>

                <LedgerView offer={activeOffer} onChange={handleUpdateOffer} />
              </>
            )}

            {tab === "decode" && (
              <>
                <div className="page-intro">
                  <div>
                    <h1>Decode an Award Letter</h1>
                    <p className="subtitle">
                      Drop a university PDF or paste raw text. Everything is parsed locally in your
                      browser—no financial documents ever leave your computer.
                    </p>
                  </div>
                </div>
                <DecoderView onImportOffer={handleImportDecoded} />
              </>
            )}

            {tab === "compare" && (
              <>
                <div className="page-intro">
                  <div>
                    <h1>Compare Financial Aid Offers</h1>
                    <p className="subtitle">
                      Side-by-side comparison of true 4-year cost, graduation debt, and monthly
                      payments across all saved institutions.
                    </p>
                  </div>
                </div>
                <CompareView
                  offers={offers}
                  onSelectOffer={(id) => {
                    setActiveOfferId(id);
                    setTab("ledger");
                  }}
                />
              </>
            )}

            {tab === "appeal" && (
              <>
                <div className="page-intro">
                  <div>
                    <h1>Financial Aid Appeal Letter</h1>
                    <p className="subtitle">
                      Generate a clear, polite reconsideration request grounded in your exact net
                      price, loan burden, and competing offers.
                    </p>
                  </div>
                </div>
                <AppealView offers={offers} activeOfferId={activeOffer?.id ?? null} />
              </>
            )}
          </>
        )}
      </main>

      <footer className="site-footer">
        <div>
          Rates sourced from{" "}
          <a
            href={FEDERAL_RATES_2026_2027.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Federal Student Aid ({FEDERAL_RATES_2026_2027.academicYear})
          </a>{" "}
          · Institutional benchmarks from U.S. Dept. of Education College Scorecard.
        </div>
        <div>100% client-side · Data stays in your browser</div>
      </footer>
    </div>
  );
}
