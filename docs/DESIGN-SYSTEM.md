# Grantline Design System

## Direction
Grantline is modeled after a **printed financial aid statement and university bursar ledger** rather than a boxed SaaS dashboard. Every figure sits directly on a pure neutral canvas, structured by crisp hairline rules, tabular monospace numerals, and clear editorial hierarchy.

## Color Tokens (`src/styles/tokens.css`)
- **Light Mode (Pure Neutral White)**:
  - Page canvas: `#ffffff`
  - Subtle surface: `#f6f6f7`
  - Hairline / strong borders: `#e4e4e7` / `#c4c4cc`
  - Primary / secondary / muted ink: `#111113` / `#52525b` / `#71717a`
- **Dark Mode (Pure Neutral Near-Black)**:
  - Page canvas: `#0a0a0b`
  - Elevated / subtle surface: `#111113` / `#151518`
  - Hairline / strong borders: `#232327` / `#383840`
  - Primary / secondary / muted ink: `#f4f4f5` / `#a1a1aa` / `#71717a`
- **Accent (Deep Botanical Pine — accent only, never page tint)**:
  - Light: `#14533c` (hover `#0e3d2c`)
  - Dark: `#4ca97f` (hover `#5ebc91`)
- **Semantic**:
  - High-risk / debt crimson: `#b91c1c` (light) / `#f87171` (dark)
  - Warning / loan ochre: `#9a5b0c` (light) / `#e5a93c` (dark)
- **Theme Preference**: Follows OS `prefers-color-scheme` by default with an explicit **System / Light / Dark** toggle persisted in `localStorage`.

## Typography
- **Editorial Serif**: `Newsreader` for institution headings, page titles, section headers, and the generated formal appeal letter.
- **Interface Sans**: `DM Sans` for labels, navigation, controls, and audit explanations.
- **Tabular Monospace**: `IBM Plex Mono` with `font-variant-numeric: tabular-nums` on every dollar figure, APR, ratio, and accounting column.

## Layout & Components
- **Open Ledger Sheet**: No stacked card boxes. Sections are separated by 1px hairline rules and vertical column dividers.
- **Statement Verdict Strip**: Full-width 3-column accounting summary (`4-Year True Cost`, `Year 1 True Net Price`, `Debt at Repayment`) anchored by a 1.5px top rule.
- **Editorial Audit Rows**: Hairline-separated findings with a 2px left severity rule and right-aligned dollar impact — no pastel alert boxes.
- **Mobile-First Hierarchy (`390×844`)**: Compact 2-row header (84px total), single-line neutral sample-data rail, horizontally scrollable offer tabs, and reversed column order so headline numbers, the funding bar, and red-flag audit items appear above the fold.
