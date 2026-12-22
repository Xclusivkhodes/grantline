# Grantline

**Decode college financial aid award letters. See what four years actually cost.**

Built for **Cosmo Hacks 2026** (College+ Division · Theme: *Tech for Student & Community Life*).

---

## The Problem

University financial aid award letters have no standard format. Colleges routinely bundle **free grants** together with **high-interest loans** and **unearned Federal Work-Study wages** under a single “Total Financial Aid” headline, omit indirect costs like books and travel, hide federal loan origination fees (1.057% on Direct Loans, 4.228% on Parent PLUS), and never show what four years of tuition inflation and in-school interest accrual actually cost after graduation.

## Who It Helps

College undergraduates (entering, renewing, or transferring), first-generation students, and families comparing university offers without paying for a private financial advisor.

## What Makes Grantline Different

1. **100% Client-Side PDF & Text Award Letter Decoder:** Drop a university PDF award letter (parsed locally in the browser with `pdfjs-dist`, never uploaded to any server) or paste raw text. Grantline extracts billed costs, indirect costs, free gift aid, work-study, and every loan tier—flagging non-renewable 1-year grants automatically.
2. **Deterministic 8-Point Red-Flag Auditor:** Flags Parent PLUS loans packaged as “aid,” Work-Study counted toward upfront bills, front-loaded 1-year grants, origination fee shortfalls, omitted indirect costs, private loan exposure, unmet cash gaps, and high debt-to-earnings ratios.
3. **Exact 2026–2027 Federal Loan Amortization & 4-Year Projection:** Uses official `studentaid.gov` 2026–2027 fixed rates (6.52% Undergraduate Direct, 9.07% Direct PLUS) and origination fees (1.057% / 4.228%), computes daily in-school interest accrual on unsubsidized and PLUS loans through graduation + 6-month grace period, and models 10-year vs 15-year repayment alongside interactive what-if sliders.
4. **Real U.S. Department of Education College Scorecard Benchmarks:** Ships with 198 real four-year U.S. universities from the College Scorecard API (tuition, COA, average net price, median completer debt, 10-year median earnings) plus live lookup across all ~1,946 four-year institutions via `api.data.gov`.
5. **Side-by-Side Comparison & Financial Aid Appeal Builder:** Compare saved offers in a printable financial ledger and generate a factual reconsideration email referencing competing net-price figures.

## Data Sources & Sample Data Disclosure

- **Federal Student Loan Rates & Fees (2026–2027):** Official U.S. Federal Student Aid (`https://studentaid.gov/understand-aid/types/loans/interest-rates`), verified December 22, 2026.
- **Institutional Benchmarks:** U.S. Department of Education College Scorecard API (`api.data.gov/ed/collegescorecard/v1/schools`), snapshot fetched December 22, 2026 (198 four-year institutions bundled locally + live API lookup).
- **Sample Offers:** First-visit example offers are clearly labeled **Sample Data** in the UI and can be cleared with one click to start from a blank ledger or decoded PDF.

## Running Locally

```bash
npm install
npm run dev
```

## Verification & Checks

```bash
npm run check   # TypeScript strict check + Vitest unit tests + production Vite build
```

## Architecture

- `src/engine/calculator.ts` — 4-year projection, origination fees, in-school interest accrual, and fixed-rate amortization
- `src/engine/auditor.ts` — 8 deterministic award-letter red-flag rules
- `src/engine/parser.ts` — Client-side PDF (`pdfjs-dist`) and text award letter parser
- `src/engine/scorecard.ts` — Bundled 198-school College Scorecard search + live API lookup
- `src/engine/appealGenerator.ts` — Factual financial aid appeal letter builder
- `docs/DESIGN-SYSTEM.md` — Design tokens, typography, and component documentation

## License

MIT — see `LICENSE`.
