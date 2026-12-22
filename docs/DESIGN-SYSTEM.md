# Grantline Design System

Grantline is designed as an **editorial financial ledger**—prioritizing numerical legibility, calm visual hierarchy, and zero decorative clutter.

## 1. Color Tokens (`src/styles/tokens.css`)

- **Neutral canvases only** (no brand-tinted backgrounds, no decorative patterns):
  - Light mode: `--bg-page: #faf9f7`, `--bg-surface: #ffffff`, `--bg-subtle: #f3f2ee`, `--border-hairline: #e4e2dc`
  - Dark mode: `--bg-page: #0c0c0d`, `--bg-surface: #141416`, `--bg-subtle: #1b1b1e`, `--border-hairline: #27272b`
- **Single restrained brand accent:**
  - Light mode: Deep Forest Pine (`#1b4332`)
  - Dark mode: Sage Pine (`#52b788`)
- **Semantic warning tokens:**
  - High-severity red flags & unfunded cash gaps: Oxblood (`#9b2c2c` light / `#f87171` dark)
  - Medium warnings & borrowed debt bars: Ochre (`#8f4f0e` light / `#fbbf24` dark)
- **Theme modes:** Follows `prefers-color-scheme` by default with an explicit `System / Light / Dark` segmented toggle persisted in `localStorage`.

## 2. Typography

- **Display & Headings:** `Newsreader` (editorial serif, optical size, tight `-0.015em` tracking)
- **Body & Controls:** `DM Sans` (clean geometric sans)
- **Financial Figures & Tables:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` so currency columns align vertically across every table and metric cell.

## 3. Components & Layout Grammar

- **Hairline Ledger Panels (`.ledger-panel`):** Crisp `1px` borders, `7px` corners, no heavy drop shadows, no identical rounded-card grids.
- **Metrics Strip (`.metrics-strip`):** Flat 3-column headline summary separated by vertical hairline dividers.
- **Stacked Cost Bar (`StackedCostBar`):** Custom inline SVG bar separating Free Gift Aid, Net Loans, Family Savings, and Unfunded Cash Gap.
- **Red-Flag Audit List (`.flag-item`):** Left-bordered editorial callouts ranked by severity (`high`, `medium`, `info`) with exact dollar impact.
- **Print Stylesheet:** `@media print` hides chrome and outputs a clean black-on-white comparison ledger.
