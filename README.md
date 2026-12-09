# Furusato Nozei Upper Limit — Interactive 2026 Calculation Tutorial

A self-contained, static one-page HTML interactive tutorial and calculator explaining how Japan's **Furusato Nozei (ふるさと納税)** deduction upper limit (*控除上限額*) is calculated under the **2026 (Reiwa 8 / 令和8年分) tax reform**.

**Live Site:** https://yusuke024.github.io/furusato-nozei/

## What's Inside

- **Single static HTML file** (`index.html`) — zero build step and zero runtime JS/CSS framework dependencies.
- **6-step interactive walkthrough** where every formula updates live with your numbers:
  1. Gross Salary to Salary Income (*給与収入 → 給与所得*) with 2026 ¥740,000 minimum guarantee
  2. Parallel Income Tax vs. Resident Tax deductions (*所得控除*) + interactive *Gensen Choshuhyo (源泉徴収票)* reading guide
  3. Resident Tax Income Levy (*住民税所得割額*) & Adjustment Deduction (*調整控除*)
  4. Marginal Income Tax Rate & 2.1% Reconstruction Surtax (*所得税率 × 1.021*)
  5. The 3-bucket deduction mechanism, the 20% Special Deduction cap, and an interactive **Over-Donation Cliff Simulator**
  6. **2025 vs. 2026 Tax Reform comparison**, **Housing Loan Deduction (*住宅ローン控除*)** interaction, and **One-Stop Exception vs. Final Tax Return** comparison

- **Design System** (`DESIGN.md`) — monochrome editorial tokens, Light & Dark themes, Google Sans / Google Sans Code typography, and flat hairline component specifications.

## Local Preview & Verification

Open `index.html` directly in any modern browser, or serve locally:

```bash
python3 -m http.server 8000
```

Run the automated tax-math and static-integrity verification suite (requires Node.js 18+):

```bash
node tests/verify-math.mjs
```
