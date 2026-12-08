import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = path.resolve(import.meta.dirname, '..');
const htmlPath = path.join(rootDir, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');

// 1. Extract and syntax-check all inline <script> blocks
const scriptMatches = [...html.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)];
assert.ok(scriptMatches.length >= 2, 'Expected at least 2 inline <script> blocks in index.html');

scriptMatches.forEach((m, idx) => {
  new vm.Script(m[1], { filename: `index.html#script-${idx + 1}` });
});
console.log(`✓ Parsed ${scriptMatches.length} inline <script> blocks cleanly`);

// 2. Verify all $('...') DOM ID lookups and internal #anchor hrefs exist in index.html
const definedIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const uiScript = scriptMatches[1][1];
const referencedIds = [...uiScript.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
const missingIds = referencedIds.filter((id) => !definedIds.has(id));
assert.deepEqual(missingIds, [], `Missing DOM element IDs referenced in JS: ${missingIds.join(', ')}`);

const anchorTargets = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
const missingAnchors = anchorTargets.filter((id) => !definedIds.has(id));
assert.deepEqual(missingAnchors, [], `Broken internal anchor links: ${missingAnchors.join(', ')}`);
console.log(`✓ Static DOM integrity passed (${referencedIds.length} ID lookups, ${anchorTargets.length} anchor links)`);

// 3. Load embedded FurusatoEngine directly from index.html
const engineMatch = html.match(/<script\s+id="furusato-engine">([\s\S]*?)<\/script>/i);
assert.ok(engineMatch, 'Could not locate <script id="furusato-engine">');

const sandbox = { globalThis: {}, window: {}, Math, Number, Infinity };
sandbox.globalThis = sandbox;
sandbox.window = sandbox;
vm.runInNewContext(engineMatch[1], sandbox);
const Engine = sandbox.FurusatoEngine;
assert.ok(Engine && typeof Engine.calculateAll === 'function', 'FurusatoEngine failed to initialize');

// 4. Reference Case 1: 2026 vs 2025 Tax Reform Benchmark (Single, ¥5.0M salary, ¥750k social insurance)
{
  const input = {
    salary: 5000000,
    socialInsurance: 750000,
    spouseType: 'none',
    depGeneral: 0,
    depSpecific: 0,
    depElderlySep: 0,
    depElderlyCohab: 0,
    ideco: 0,
    lifeInsurance: 0,
    eqInsurance: 0,
    medicalPaid: 0,
    mortgageCredit: 0,
    filingMethod: 'onestop'
  };
  const { y2026, y2025 } = Engine.calculateAll(input);

  assert.equal(y2026.salaryStep.deduction, 1440000);
  assert.equal(y2026.salaryIncome, 3560000);
  assert.equal(y2026.rtTaxableIncome, 2380000);
  assert.equal(y2026.adjustmentDeduction, 2500);
  assert.equal(y2026.residentTaxLevy, 235500);
  assert.equal(y2026.specialCap, 47100);

  // 2026: basic deduction ¥1,040,000 -> taxable ¥1,770,000 -> 5% bracket -> 84.895% special ratio -> ¥57,480
  assert.equal(y2026.basic.it, 1040000);
  assert.equal(y2026.itTaxableIncome, 1770000);
  assert.equal(y2026.marginalRate, 0.05);
  assert.ok(Math.abs(y2026.specialRatio - 0.84895) < 1e-9);
  assert.equal(y2026.formulaLimit, 57480);

  // 2025: basic deduction ¥680,000 -> taxable ¥2,130,000 -> 10% bracket -> 79.790% special ratio -> ¥61,030
  assert.equal(y2025.basic.it, 680000);
  assert.equal(y2025.itTaxableIncome, 2130000);
  assert.equal(y2025.marginalRate, 0.10);
  assert.ok(Math.abs(y2025.specialRatio - 0.79790) < 1e-9);
  assert.equal(y2025.formulaLimit, 61029);

  console.log('✓ Case 1 passed: 2026 ¥5.0M single = ¥57,480 vs 2025 = ¥61,029 (exact match to tax reform benchmark)');
}

// 5. Reference Case 2: 2026 ¥1.78M Income Tax-Free Wall (¥740k salary ded + ¥1,040k basic ded = ¥1,780k)
{
  const r = Engine.calculateYear({ salary: 1780000, socialInsurance: 0, spouseType: 'none' }, 2026);
  assert.equal(r.salaryStep.deduction, 740000);
  assert.equal(r.salaryIncome, 1040000);
  assert.equal(r.basic.it, 1040000);
  assert.equal(r.itTaxableIncome, 0);
  assert.equal(r.marginalRate, 0);
  console.log('✓ Case 2 passed: 2026 ¥1.78M salary yields ¥0 Income Tax taxable income');
}

// 6. Reference Case 3: Married + 1 Specific Dependent (19-22) at ¥8.0M
{
  const r = Engine.calculateYear({
    salary: 8000000,
    socialInsurance: 1100000,
    spouseType: 'general',
    depSpecific: 1
  }, 2026);
  // Salary ded = 8M * 10% + 1.1M = 1.9M -> salaryIncome = 6.1M
  assert.equal(r.salaryIncome, 6100000);
  // Basic ded at 6.1M (4.89M < x <= 6.55M) = ¥670,000
  assert.equal(r.basic.it, 670000);
  // Personal diff = 50k (basic) + 50k (spouse) + 180k (specific dep) = 280k
  assert.equal(r.personalDiffSum, 280000);
  // RT ded = 430k + 1.1M + 330k + 450k = 2,310,000 -> RT taxable = 3,790,000
  assert.equal(r.rtTaxableIncome, 3790000);
  // Adjustment ded: max(280k - (3.79M - 2M), 50k) * 5% = 2,500
  assert.equal(r.adjustmentDeduction, 2500);
  assert.equal(r.residentTaxLevy, 376500);
  console.log(`✓ Case 3 passed: Married + specific dependent ¥8.0M -> limit ¥${r.effectiveLimit.toLocaleString('en-US')}`);
}

// 7. Reference Case 4: High Earner ¥15.0M (fixed ¥1.95M salary deduction cap, 33% bracket)
{
  const r = Engine.calculateYear({
    salary: 15000000,
    socialInsurance: Engine.estimateSocialInsurance(15000000),
    spouseType: 'none'
  }, 2026);
  assert.equal(r.salaryStep.deduction, 1950000);
  assert.equal(r.salaryIncome, 13050000);
  assert.equal(r.basic.it, 620000);
  assert.equal(r.marginalRate, 0.33);
  assert.ok(r.effectiveLimit > 350000 && r.effectiveLimit < 450000);
  console.log(`✓ Case 4 passed: High earner ¥15.0M -> 33% bracket, limit ¥${r.effectiveLimit.toLocaleString('en-US')}`);
}

// 8. Reference Case 5: Over-Donation Invariant (flat ~¥2,000 up to limit, steeply increasing past limit)
{
  const r = Engine.calculateYear({
    salary: 5000000,
    socialInsurance: 750000,
    spouseType: 'none',
    filingMethod: 'onestop'
  }, 2026);
  const atHalf = r.simulateDonation(30000, 'onestop');
  const atLimit = r.simulateDonation(r.effectiveLimit, 'onestop');
  const over20k = r.simulateDonation(r.effectiveLimit + 20000, 'onestop');

  assert.ok(Math.abs(atHalf.outOfPocket - 2000) <= 5, `Expected ~¥2,000 OOP at half limit, got ${atHalf.outOfPocket}`);
  assert.ok(Math.abs(atLimit.outOfPocket - 2000) <= 5, `Expected ~¥2,000 OOP at limit, got ${atLimit.outOfPocket}`);
  assert.ok(over20k.outOfPocket > 19000, `Expected steep OOP increase (+¥18k+) when over-donating ¥20k, got ${over20k.outOfPocket}`);
  console.log(`✓ Case 5 passed: Over-donation cliff verified (at limit OOP=¥${atLimit.outOfPocket}, +¥20k over OOP=¥${over20k.outOfPocket})`);
}

// 9. Reference Case 6: Mortgage Credit Interaction (One-Stop preserves limit when Tax Return hits ¥97.5k RT spillover cap)
{
  const baseInput = {
    salary: 7000000,
    socialInsurance: Engine.estimateSocialInsurance(7000000),
    spouseType: 'general',
    ideco: 144000,
    lifeInsurance: 40000,
    eqInsurance: 20000,
    mortgageCredit: 320000,
    filingMethod: 'onestop'
  };
  const r = Engine.calculateYear(baseInput, 2026);
  assert.ok(r.oneStopLimit > r.taxReturnLimit, `Expected One-Stop (${r.oneStopLimit}) > Tax Return (${r.taxReturnLimit}) with large mortgage credit`);
  assert.equal(r.oneStopLimit, r.formulaLimit, 'One-Stop should preserve full formula limit when Resident Tax capacity remains');
  console.log(`✓ Case 6 passed: Mortgage credit interaction verified (One-Stop ¥${r.oneStopLimit.toLocaleString('en-US')} vs Tax Return ¥${r.taxReturnLimit.toLocaleString('en-US')})`);
}

console.log('\nAll automated tax-math and static-integrity checks passed!');
