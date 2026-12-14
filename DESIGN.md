# DESIGN.md — Furusato Nozei 2026 Interactive Tutorial & Calculator

Design system specification extracted from `index.html` for the 2026 (Reiwa 8) Furusato Nozei interactive walkthrough and live deduction calculator.

---

## 1. Visual Philosophy & Atmosphere

- **Aesthetic Direction**: Monochrome editorial architecture paired with high-precision financial typography. The interface eliminates ornamental colors, drop shadows, gradients, and rounded pills so that formulas, live yen figures, and statutory tax rules carry the visual hierarchy.
- **Flat Hairline Structure**: Content regions, cards, tables, and controls are separated strictly by `1px` hairline rules and disciplined whitespace rather than elevation shadows or tinted surface layering.
- **Typography-Led Hierarchy**: Wide-tracked bold section headings (`+0.08em`), relaxed editorial body copy (`1.8` line-height, `+0.28px` tracking), tabular monospace figures, and proportional Japanese punctuation (`font-feature-settings: "palt"`) create calm, readable density across long-form explanations and live inputs.
- **Restrained Semantic Color**: Over 95% of the interface is achromatic (`#FFFFFF` / `#F5F5F5` / `#2C2C2C` in light mode; `#121212` / `#181818` / `#EAEAEA` in dark mode). Muted red (`#CC3333`) and muted green (`#3A8A4D`) appear only where semantic status requires immediate visual distinction (the ¥2,000 self-burden floor, over-donation loss warnings, and safe/correct verification states).

---

## 2. Color Tokens (Light & Dark Themes)

The application respects system `prefers-color-scheme` by default (`◐ Auto`) and supports explicit overrides via `:root[data-theme="light"]` and `:root[data-theme="dark"]`, persisted in `localStorage`.

### Surfaces & Borders

| Token | Light Mode | Dark Mode | Role |
|-------|------------|-----------|------|
| `--bg-paper` | `#FFFFFF` | `#121212` | Primary page canvas |
| `--bg-surface` | `#FFFFFF` | `#181818` | Cards, inspector, inputs, tables |
| `--bg-tinted` | `#F5F5F5` | `#222222` | Table headers, active rows, secondary panels |
| `--bg-topbar` | `#FFFFFF` | `#121212` | Sticky navigation header (opaque) |
| `--bg-input` | `#FFFFFF` | `#141414` | Number inputs and selects |
| `--light-surface` | `#EDEDED` | `#262626` | Inline variable chips, passed tax brackets |
| `--tag-bg` | `#707070` | `#545454` | Rectangular category & step tags (`#FFFFFF` text) |
| `--border` | `#DEDEDE` | `#303030` | Default `1px` structural hairline |
| `--border-strong` | `#AEAEAE` | `#545454` | Secondary dividers, bracket outlines, reset button |

### Ink & Interactive Hierarchy

| Token | Light Mode | Dark Mode | Role |
|-------|------------|-----------|------|
| `--ink-logo` | `#000000` | `#FFFFFF` | Topbar uppercase wordmark, active nav & table rows |
| `--ink-primary` | `#2C2C2C` | `#EAEAEA` | Body copy, headings, labels, focused borders |
| `--ink-secondary` | `#525252` | `#B8B8B8` | Supporting prose, inactive tabs, helper descriptions |
| `--ink-muted` | `#646464` | `#929292` | Captions, Japanese parentheticals, hints, footnotes |
| `--indigo-fill` | `#2C2C2C` | `#242424` | Solid dark blocks (topbar limit badge, inspector hero, active segmented toggle, primary action button) |
| `--indigo-on-fill` | `#FFFFFF` | `#FFFFFF` | Foreground text on `--indigo-fill` |

### Muted Semantic Accents

| Token | Light Mode | Dark Mode | Role |
|-------|------------|-----------|------|
| `--vermilion` / `--vermilion-dark` | `#CC3333` / `#B02424` | `#E57373` / `#EF9A9A` | ¥2,000 self-burden, over-donation cliff, wrong quiz state |
| `--bg-vermilion-tint` / `--border-vermilion` | `#FDF6F6` / `#E5C2C2` | `#2A1A1A` / `#5E3434` | Warning callout and over-limit metric surface |
| `--sage` / `--sage-light` | `#3A8A4D` / `#2D703E` | `#81C784` / `#A5D6A7` | Safe donation target, correct quiz state, tax savings |
| `--bg-sage-tint` / `--border-sage` | `#F4F9F5` / `#C6DFCC` | `#18281B` / `#315438` | Positive callout and safe metric surface |

### 4-Bucket SVG Chart Scale

| Bucket | Fill (Light / Dark) | Inner Label (Light / Dark) | Meaning |
|--------|---------------------|----------------------------|---------|
| `--svg-self` | `#CC3333` / `#CC4B4B` | `#FFFFFF` / `#FFFFFF` | Self-Burden (¥2,000 floor) |
| `--svg-b1` | `#2C2C2C` / `#EAEAEA` | `#FFFFFF` / `#121212` | Bucket ① Income Tax / One-Stop Equivalent |
| `--svg-b2` | `#707070` / `#8A8A8A` | `#FFFFFF` / `#FFFFFF` | Bucket ② Resident Tax Basic (10%) |
| `--svg-b3` | `#D6D6D6` / `#424242` | `#2C2C2C` / `#EAEAEA` | Bucket ③ Resident Tax Special (20% Cap) |

---

## 3. Typography System

### Font Families

```css
--font-sans: 'Google Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif;
--font-serif: 'Google Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', sans-serif;
--font-mono: 'Google Sans Code', ui-monospace, SFMono-Regular, Menlo, monospace;
```

- **OpenType & Wrapping**:
  - `font-feature-settings: "palt";` is applied globally (`*, *::before, *::after`) for proportional kerning of Japanese parenthetical tax terms such as `(給与所得)` and `(国外居住親族)`.
  - `word-break: normal; overflow-wrap: break-word;` governs body line wrapping.
  - `h2 .jp { display: inline-block; white-space: nowrap; letter-spacing: 0.03em; }` prevents Japanese parenthetical clauses inside section headings from breaking mid-word.
- **Numeric Tabular Alignment**: All currency figures, percentages, table numbers, equation values, and steppers use `.mono` / `.num` (`Google Sans Code` + `font-variant-numeric: tabular-nums`).

### Type Scale & Tracking

| Element | Size | Weight | Line Height | Letter Spacing | Notes |
|---------|------|--------|-------------|----------------|-------|
| Topbar Brand (`.brand-title`) | `0.96rem` | `700` | `1.2` | `+0.14em` | Uppercase, `--ink-logo` |
| Hero `h1` | `clamp(1.85rem, 3.1vw, 2.5rem)` | `700` | `1.3` | `+0.05em` | Primary page headline |
| Chapter `h2` | `clamp(1.375rem, 2.3vw, 1.875rem)` (`30px` desktop / `22px` mobile) | `700` | `1.3` | `+0.08em` | Wide-tracked architectural heading |
| Subsection `h3` | `1.08rem` | `700` | `1.45` | `+0.05em` | Sub-topic headers |
| Body Copy (`body`, `p`) | `14.5px` | `400` | `1.8` | `+0.28px` | Charcoal `--ink-primary` |
| Chapter Nav (`.chapter-nav a`) | `13.5px` | `400` (`700` active) | `1.4` | `+0.28px` | `2px` bottom rule when active |
| Square Tag Badges (`.hero-kicker`, `.chapter-num`, `.brand-year`, `.quiz-tag`) | `11px–12px` | `400` | `1.6–1.8` | `+0.06em–0.08em` | `#FFFFFF` on `--tag-bg`, `0px` radius |
| Inspector Limit Readout | `1.95rem` | `700` | `1.1` | `+0.02em` | `Google Sans Code`, tabular |

---

## 4. Layout & Spacing Architecture

- **Container Width**: `max-width: 1240px`, centered, with `32px` horizontal desktop padding (`16px` on mobile).
- **Primary Grid (`.page-shell`)**: Asymmetric 2-column desktop layout: `grid-template-columns: minmax(0, 1fr) 368px; gap: 44px; padding: 44px 32px 88px;`.
  - Left column (`main.tutorial-column`): Long-form interactive chapters separated by `1px solid var(--border)` rules and `48px` vertical padding.
  - Right column (`aside.inspector`): Sticky live calculator anchored at `top: calc(var(--topbar-h) + 20px)` with independent internal vertical scroll (`max-height: calc(100vh - var(--topbar-h) - 36px)`).
- **Sticky Topbar (`.topbar`)**: Fixed `66px` height, `1px solid var(--border)` bottom divider, containing Brand + Year Tag (left), 6-chapter inline navigation (center), and Theme Toggle + Live Limit Block + Mobile Drawer Button (right).

---

## 5. Elevation, Borders & Radius Discipline

- **Shadows**: Strictly `none` across every component (`--shadow-sm`, `--shadow-md`, `--shadow-lg` are all `none`).
- **Border Radius**: Strictly `0px` (`--radius-sm`, `--radius-md`, `--radius-lg` are all `0px`), including SVG bars, legend swatches, inputs, selects, buttons, tags, and segmented controls.
  - **Single Circular Exception**: `.gensen-cell-badge` (`18×18px`, `border-radius: 50%`) for numbered form markers `①–④`.
- **Interactive Hover & Active Feedback**:
  - Hover states shift `border-color` to `--ink-primary` and/or apply `opacity: 0.72–0.82`—no upward lift transforms (`translateY`) or shadow blooms.
  - Active cards (`.preset-btn.active`, `.compare-card.highlight`) use `border-color: var(--ink-primary)` plus `box-shadow: inset 0 0 0 1px var(--ink-primary)` for a crisp double-weight hairline without layout shift.

---

## 6. Component Specifications

- **Persona Preset Grid (`.preset-grid`)**: 4-column desktop (`2×2` mobile) flat cards with `01`–`04` monospace indices, bold `13.5px` title, and `12px` muted subtitle.
- **Live Formula Box (`.formula-box`)**: Pure surface container with uppercase `12px` caption, flexed `.term` blocks (`1px solid var(--border)`), monospace operators (`.op`), highlighted `.term.result` output block, and `1px solid` top-ruled explanatory note.
- **Callouts (`.callout`)**: Flat card with `1px solid var(--border)` perimeter and a `3px solid` left accent bar (`--ink-primary` default/info, `--vermilion` warn, `--sage` good).
- **Data Tables (`.table-wrap`)**: Full-width collapsed-border tables (`1px solid var(--border)`), `--bg-tinted` uppercase `12px` headers, right-aligned tabular numeric columns (`.num`), and bold `--bg-tinted` active tier rows.
- **Interactive Gensen Choshuhyo (`.gensen-card`)**: 4-column (`2×2` mobile) bordered grid mimicking Japan's withholding slip (`源泉徴収票`) with circular `①–④` badges and a live detail panel underneath.
- **Live 6-Step Calculation Pipeline (`.pipeline-grid`)**: 6-column (`3×2` ≤ 900px) bordered jump-navigation strip in the Hero displaying live figures from Step 01 through the final solid `--indigo-fill` result block.
- **Parallel Tax-World Split Visual (`.split-card`)**: Dual horizontal SVG bars (`#s2-parallel-svg`) comparing Income Tax deductions/taxable base against Resident Tax deductions/taxable base on a shared scale, with a left-ruled gap summary banner.
- **Progressive Tax-Slice Stack (`.slice-card`)**: Dynamic row stack in Step 4 breaking down the user's Income Tax Taxable Income across progressive brackets (`5%`–`45%`), highlighting the active `TOP SLICE` marginal rate and comparing marginal vs. average effective tax rate.
- **Interactive What-If Bracket Explorer (`.whatif-card`)**: Clickable progressive bracket buttons (`.bracket-seg`) paired with a 100% proportional refund-split bar (`.whatif-prop-bar`), live 3-column Per-¥10,000 Deductible Donation breakdown (`.per10k-grid`), and side-by-side actual vs. preview limit comparison.
- **Live 2026–2028 Cash-Flow Timeline (`.timeline-card`)**: 4-column (`2×2` ≤ 900px, stacked ≤ 720px) chronological schedule with an embedded One-Stop vs. Tax Return switcher showing exact upfront payment, April bank refund, and 12 monthly payslip reductions.
- **Interactive Year-End Checklist (`.checklist.interactive`)**: Clickable checkbox rows with strikethrough completion styling, `3px` progress bar, and `localStorage` persistence.
- **Two-Part Resident Tax Bill Card (`.rt-parts-card`)**: 2-column hairline breakdown in Step 3 contrasting the excluded flat Per-Capita Fee (`均等割`, ~¥5,000/yr) against the active inset-bordered Income-Based Levy (`所得割額`), with live 20% Special Cap calculation.
- **Inline Click-to-Unfold Technical Terms (`.term-trigger` / `.unfold-drawer`)**: Dotted-underlined inline buttons (`+` / `−`) embedded directly inside tutorial prose that smoothly unfold a `1px` left-ruled explanation drawer (`grid-template-rows: 0fr → 1fr`) immediately beneath the parent paragraph, displaying plain-English definitions and live user-specific yen numbers without navigating away from context.
- **Sticky Calculator Inspector (`.inspector`)**:
  - Top summary banner (`.inspector-hero`) in `--indigo-fill` showing live upper limit, safe target, and marginal tax bracket.
  - 2-tab switcher (`Quick Inputs` / `Detailed & Mortgage`) with bottom `2px` `--ink-logo` indicator.
  - Sharp `0px` inputs, sliders (`accent-color: var(--ink-primary)`), `2×3` Dependents grid (including Non-Resident 30–69 and 70+ steppers), segmented `One-Stop` / `Tax Return` switcher, and a footer with live 4-line tax waterfall plus solid `Copy Summary` and hairline `Reset` actions.

---

## 7. Responsive & Accessibility Behavior

| Breakpoint | Adaptations |
|------------|-------------|
| `> 1060px` | Full 2-column layout (`1fr` + `368px` sticky inspector) and horizontal 6-chapter topbar navigation. |
| `≤ 1060px` | Single-column tutorial; `.chapter-nav` hidden; `Edit Inputs` button opens `.inspector` as a bottom slide-up drawer (`max-height: 85vh`, `0px` corners) over a dimmed backdrop. |
| `≤ 720px` | Compact `12px` topbar padding, `.brand-year` and `"2026 Limit"` prefix label hidden to prevent horizontal overflow on `375px` viewports; `h2` scales to `22px` (maintaining `+0.08em` tracking); presets, Gensen grid, and simulator metrics collapse to `2×2`; comparison cards stack to 1 column. |
| `@media print` | Hides topbar, inspector, presets, quizzes, and backdrop; resets canvas to `#FFFFFF`; prevents page breaks inside diagrams and formula cards. |

- **Accessibility**: High-contrast `:focus-visible` `2px solid var(--ink-primary)` outlines on all interactive controls; `aria-live="polite"` on live limit outputs; `role="img"` + descriptive `aria-label` on inline SVGs; semantic `<header>`, `<nav>`, `<main>`, `<aside>`, and `<footer>` landmarks.

---

## 8. Guardrails (Do's & Don'ts)

### Do
- Keep light surfaces pure `#FFFFFF` with `#2C2C2C` body copy and `1px solid #DEDEDE` hairlines.
- Maintain `0px` border radius and `box-shadow: none` across all cards, controls, tags, and SVG bars.
- Use `Google Sans` with global `font-feature-settings: "palt"` and `Google Sans Code` (`tabular-nums`) for all numeric figures.
- Preserve wide heading tracking (`+0.08em` on `h2`) and generous body rhythm (`1.8` line-height, `+0.28px` tracking).
- Test both Light and Dark modes whenever adding a new chart series, badge, or callout.

### Don't
- Do not introduce bright decorative brand colors, rainbow ribbons, or gradient fills.
- Do not use pure `#000000` for long-form body prose (reserve `#000000` for the wordmark and active indicators).
- Do not add rounded pills (`border-radius > 0`) to buttons, cards, or inputs.
- Do not add drop shadows or hover bounce transforms (`translateY`).
