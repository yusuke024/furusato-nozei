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

  assert.equal(atHalf.outOfPocket, 2000, `Expected exact ¥2,000 OOP at half limit, got ${atHalf.outOfPocket}`);
  assert.equal(atLimit.outOfPocket, 2000, `Expected exact ¥2,000 OOP at limit, got ${atLimit.outOfPocket}`);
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

// 10. Reference Case 7: Mandatory Final Tax Return (> ¥20M gross salary or RSUs)
{
  const at20m = Engine.calculateYear({ salary: 20000000, socialInsurance: Engine.estimateSocialInsurance(20000000), filingMethod: 'onestop' }, 2026);
  assert.equal(at20m.taxReturnReq.required, false, '¥20,000,000 exactly should still allow One-Stop');
  assert.equal(at20m.activeFiling, 'onestop');

  const over20m = Engine.calculateYear({ salary: 20100000, socialInsurance: Engine.estimateSocialInsurance(20100000), filingMethod: 'onestop' }, 2026);
  assert.equal(over20m.taxReturnReq.required, true, '> ¥20,000,000 must auto-require Final Tax Return');
  assert.equal(over20m.activeFiling, 'taxreturn');

  const withRsu = Engine.calculateYear({ salary: 12000000, socialInsurance: Engine.estimateSocialInsurance(12000000), hasRsu: true, filingMethod: 'onestop' }, 2026);
  assert.equal(withRsu.taxReturnReq.required, true, 'RSU flag must auto-require Final Tax Return');
  assert.equal(withRsu.activeFiling, 'taxreturn');
  console.log(`✓ Case 7 passed: > ¥20M (¥20.1M) and RSU flag auto-select Final Tax Return`);
}

// 11. Reference Case 8: Declared Stock Capital Gains (Separate Taxation 15.315% IT + 5% RT)
{
  // 8a: Capital gains only (¥0 salary, ¥5.0M stock capital gains) -> flat 15% separate rate (74.685% special ratio)
  const capOnly = Engine.calculateYear({ salary: 0, capitalGain: 5000000, socialInsurance: 0, filingMethod: 'onestop' }, 2026);
  assert.equal(capOnly.taxReturnReq.required, true);
  assert.equal(capOnly.activeFiling, 'taxreturn');
  assert.equal(capOnly.isSeparateOnlyRate, true);
  assert.equal(capOnly.marginalRate, 0.15);
  assert.ok(Math.abs(capOnly.specialRatio - 0.74685) < 1e-9);
  // RT taxable cap gain = 5M - 430k = 4,570,000 -> 5% = 228,500 - 2,500 adj = 226,000 -> 20% = 45,200 -> / 0.74685 + 2000 = 62,520
  assert.equal(capOnly.residentTaxLevy, 226000);
  assert.equal(capOnly.formulaLimit, 62520);

  // 8b: Combined Salary (¥15M) + Declared Capital Gains (¥5M) -> adds +¥250k RT levy (5%) and uses 33% salary bracket
  const base15m = Engine.calculateYear({ salary: 15000000, socialInsurance: Engine.estimateSocialInsurance(15000000) }, 2026);
  const combined = Engine.calculateYear({ salary: 15000000, capitalGain: 5000000, socialInsurance: Engine.estimateSocialInsurance(15000000) }, 2026);
  assert.equal(combined.taxReturnReq.required, true);
  assert.equal(combined.activeFiling, 'taxreturn');
  assert.equal(combined.isSeparateOnlyRate, false);
  assert.equal(combined.marginalRate, 0.33);
  assert.equal(combined.rtCapGainLevy, 250000);
  assert.equal(combined.residentTaxLevy - base15m.residentTaxLevy, 250000);
  assert.ok(combined.effectiveLimit - base15m.effectiveLimit > 88000, 'Expected ~¥88.8k limit boost at 33% bracket');

  // 8c: Total Income > ¥25M (¥22M salary + ¥6M capital gains -> ¥26.05M totalIncome) phases out Basic & Adjustment deductions
  const highCombined = Engine.calculateYear({ salary: 22000000, capitalGain: 6000000, socialInsurance: Engine.estimateSocialInsurance(22000000) }, 2026);
  assert.equal(highCombined.totalIncome, 26050000);
  assert.equal(highCombined.basic.it, 0);
  assert.equal(highCombined.basic.rt, 0);
  assert.equal(highCombined.adjustmentDeduction, 0);
  console.log(`✓ Case 8 passed: Stock capital gains verified (cap-only ¥5M = ¥62,520; ¥15M+¥5M = ¥${combined.effectiveLimit.toLocaleString('en-US')}; >¥25M phaseout verified)`);
}

// 12. Reference Case 9: Declared Stock Dividends (Separate 5% RT vs Comprehensive 10% RT)
{
  const base15m = Engine.calculateYear({ salary: 15000000, socialInsurance: Engine.estimateSocialInsurance(15000000) }, 2026);
  const sepDiv = Engine.calculateYear({
    salary: 15000000,
    dividend: 2000000,
    dividendMode: 'separate',
    socialInsurance: Engine.estimateSocialInsurance(15000000),
    filingMethod: 'onestop'
  }, 2026);
  assert.equal(sepDiv.taxReturnReq.required, true);
  assert.equal(sepDiv.activeFiling, 'taxreturn');
  assert.equal(sepDiv.residentTaxLevy - base15m.residentTaxLevy, 100000, 'Separate dividend ¥2M should add ¥100k (5%) to Resident Tax levy');

  const compDiv = Engine.calculateYear({
    salary: 15000000,
    dividend: 2000000,
    dividendMode: 'comprehensive',
    socialInsurance: Engine.estimateSocialInsurance(15000000),
    filingMethod: 'onestop'
  }, 2026);
  assert.equal(compDiv.taxReturnReq.required, true);
  assert.equal(compDiv.residentTaxLevy - base15m.residentTaxLevy, 200000, 'Comprehensive dividend ¥2M should add ¥200k (10%) to Resident Tax levy');
  assert.ok(compDiv.effectiveLimit > sepDiv.effectiveLimit, 'Comprehensive 10% RT yields higher Furusato Nozei limit than Separate 5% RT');

  const allThree = Engine.calculateYear({
    salary: 15000000,
    capitalGain: 3000000,
    dividend: 2000000,
    dividendMode: 'separate',
    socialInsurance: Engine.estimateSocialInsurance(15000000)
  }, 2026);
  assert.equal(allThree.sepIncome, 5000000);
  assert.equal(allThree.rtCapGainLevy, 250000);
  assert.equal(allThree.totalIncome, 18050000);
  console.log(`✓ Case 9 passed: Dividends verified (¥15M + ¥2M sep div = ¥${sepDiv.effectiveLimit.toLocaleString('en-US')}, comp div = ¥${compDiv.effectiveLimit.toLocaleString('en-US')})`);
}

// =========================================================================
// Case 10: Non-Resident Dependents (国外居住親族, 30–69 w/ ¥380k remit & 70+ abroad)
// =========================================================================
{
  const base10m = Engine.calculateYear({
    salary: 10000000,
    socialInsurance: Engine.estimateSocialInsurance(10000000)
  }, 2026);
  const withNonRes = Engine.calculateYear({
    salary: 10000000,
    socialInsurance: Engine.estimateSocialInsurance(10000000),
    depNonResGeneral: 1,
    depNonResElderly: 1
  }, 2026);
  const nonResRow = withNonRes.deductionItems.find((x) => x.name === 'Non-Resident Dependents');
  assert.ok(nonResRow, 'Non-Resident Dependents row should exist in deductionItems');
  assert.equal(nonResRow.it, 380000 + 480000, 'IT deduction should be ¥380k (30–69) + ¥480k (70+ abroad)');
  assert.equal(nonResRow.rt, 330000 + 380000, 'RT deduction should be ¥330k (30–69) + ¥380k (70+ abroad)');
  assert.equal(nonResRow.diff, 50000 + 100000, 'Personal diff should be ¥50k + ¥100k = ¥150k');
  assert.equal(withNonRes.taxReturnReq.required, false, 'Non-resident dependents can be claimed via Year-End Adjustment without forcing Tax Return');
  assert.equal(
    withNonRes.totalItDeductions - base10m.totalItDeductions,
    860000,
    'Total IT deductions should increase by ¥860,000'
  );
  assert.equal(
    withNonRes.totalRtDeductions - base10m.totalRtDeductions,
    710000,
    'Total RT deductions should increase by ¥710,000'
  );
  assert.equal(
    withNonRes.personalDiffSum - base10m.personalDiffSum,
    150000,
    'Personal deduction diff sum should increase by ¥150,000'
  );
  // Matches domestic living-apart equivalents exactly
  const domesticEquiv = Engine.calculateYear({
    salary: 10000000,
    socialInsurance: Engine.estimateSocialInsurance(10000000),
    depGeneral: 1,
    depElderlySep: 1
  }, 2026);
  assert.equal(withNonRes.residentTaxLevy, domesticEquiv.residentTaxLevy, 'Non-resident RT levy should match living-apart domestic equivalent');
  assert.equal(withNonRes.effectiveLimit, domesticEquiv.effectiveLimit, 'Non-resident Furusato Nozei limit should match living-apart domestic equivalent');
  assert.ok(withNonRes.effectiveLimit < base10m.effectiveLimit, 'Adding non-resident dependents lowers RT levy and Furusato Nozei limit');
  console.log(`✓ Case 10 passed: Non-Resident Dependents verified (¥10M base = ¥${base10m.effectiveLimit.toLocaleString('en-US')} → w/ 1×30–69 + 1×70+ abroad = ¥${withNonRes.effectiveLimit.toLocaleString('en-US')})`);
}

console.log('\nAll automated tax-math and static-integrity checks passed!');
