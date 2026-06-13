/**
 * federal-tax-parameters.ts
 * Single source of truth for all federal tax brackets, caps, phase-outs,
 * and deduction limits used in the MFS mortgage calculator.
 *
 * Sources:
 *  - IRS Rev. Proc. 2024-40 (2025 inflation adjustments)
 *  - IRS Rev. Proc. 2025-32 (2026 inflation adjustments)
 *  - One Big Beautiful Bill Act (OBBBA) – SALT, PMI, AMT restructure, and
 *      standard deduction increases (enrolled text, §§ 70201-70203, signed 2025-07-04)
 *  - IRC § 55–59 (AMT), § 163(h) (mortgage interest), § 164(b)(6) (SALT),
 *    § 163(h)(3)(E) (PMI deduction)
 *
 * To add a new tax year: duplicate the most recent block, update values, and
 * bump CURRENT_TAX_YEAR. All formulas in calculations.ts call getTaxParams(year)
 * and will automatically pick up the new values.
 */

import type { FilingStatus } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BracketEntry {
  upTo: number; // upper bound of bracket (Infinity for top bracket)
  rate: number; // marginal rate, e.g. 0.22
}

export interface TaxParams {
  year: number;

  // Federal income tax brackets by filing status
  // Array is ordered low→high; upTo = Infinity for the top bracket
  brackets: Record<FilingStatus, BracketEntry[]>;

  // Standard deduction amounts (IRC § 63(c))
  standardDeduction: Record<FilingStatus, number>;

  // SALT cap parameters (OBBBA § 70201; pre-OBBBA = $10k floor)
  salt: {
    baseCap: Record<FilingStatus, number>; // 2025 base cap
    floor: Record<FilingStatus, number>; // floor (reverts 2030+)
    threshold: Record<FilingStatus, number>; // MAGI phase-down starts here
    phaseDownRate: number; // 30% reduction per $ above threshold
    annualGrowthRate: number; // 1% cap & threshold growth 2026-2029
    reversionYear: number; // year cap reverts to floor
  };

  // AMT parameters (IRC § 55; IRS Rev. Proc. 2024-40)
  amt: {
    exemption: Record<FilingStatus, number>;
    phaseOutStart: Record<FilingStatus, number>;
    phaseOutRate: number; // 25% standard
    threshold26: Record<FilingStatus, number>; // income at which 28% rate kicks in
    rates: { low: number; high: number };
  };

  // PMI deduction parameters (OBBBA § 70203; IRC § 163(h)(3)(E))
  // fullLimit = AGI at or below which full deduction is allowed
  // phaseoutLimit = AGI at or above which no deduction is allowed
  pmi: {
    fullLimit: Record<FilingStatus, number>;
    phaseoutLimit: Record<FilingStatus, number>;
    effectiveYear: number; // deduction applies for years >= effectiveYear
  };

  // Mortgage interest deduction limits (IRC § 163(h)(3)(B))
  mortgageInterest: {
    limit: number; // $750k for all except married_filing_separately
    limitMFS: number; // $375k for married_filing_separately
  };

  // Human-readable label for UI display
  asOfLabel: string;
}

// ─── 2024 Parameters ──────────────────────────────────────────────────────────
// (2024 parameters removed — registry exposes only supported years)

// ─── 2025 Parameters ──────────────────────────────────────────────────────────
// Sources:
//   Brackets:     IRS Rev. Proc. 2024-40
//   Std deduction: OBBBA (signed 2025-07-04) retroactively raised 2025 amounts
//                  above the original Rev. Proc. 2024-40 baseline
//   SALT:         OBBBA § 70201 (raises cap to $40k w/ phase-down)
//   AMT:          IRS Rev. Proc. 2024-40 (phaseout rate unchanged for 2025)
//   PMI:          OBBBA § 70203 (effective 2026; 2025 = $0)
const PARAMS_2025: TaxParams = {
  year: 2025,
  brackets: {
    single: [
      { upTo: 11_925, rate: 0.10 },
      { upTo: 48_475, rate: 0.12 },
      { upTo: 103_350, rate: 0.22 },
      { upTo: 197_300, rate: 0.24 },
      { upTo: 250_525, rate: 0.32 },
      { upTo: 626_350, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_separately: [
      { upTo: 11_925, rate: 0.10 },
      { upTo: 48_475, rate: 0.12 },
      { upTo: 103_350, rate: 0.22 },
      { upTo: 197_300, rate: 0.24 },
      { upTo: 250_525, rate: 0.32 },
      { upTo: 375_800, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_jointly: [
      { upTo: 23_850, rate: 0.10 },
      { upTo: 96_950, rate: 0.12 },
      { upTo: 206_700, rate: 0.22 },
      { upTo: 394_600, rate: 0.24 },
      { upTo: 501_050, rate: 0.32 },
      { upTo: 751_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    surviving_spouse: [
      { upTo: 23_850, rate: 0.10 },
      { upTo: 96_950, rate: 0.12 },
      { upTo: 206_700, rate: 0.22 },
      { upTo: 394_600, rate: 0.24 },
      { upTo: 501_050, rate: 0.32 },
      { upTo: 751_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    head_of_household: [
      { upTo: 17_000, rate: 0.10 },
      { upTo: 64_850, rate: 0.12 },
      { upTo: 103_350, rate: 0.22 },
      { upTo: 197_300, rate: 0.24 },
      { upTo: 250_500, rate: 0.32 },
      { upTo: 626_350, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
  },
  // OBBBA retroactively raised 2025 standard deductions above Rev. Proc. 2024-40 baseline
  standardDeduction: {
    single: 15_750,
    married_filing_jointly: 31_500,
    surviving_spouse: 31_500,
    married_filing_separately: 15_750,
    head_of_household: 23_625,
  },
  salt: {
    // OBBBA § 70201: raises cap to $40k/$20k MFS for 2025, with 30% phase-down
    // above $500k/$250k MAGI; floor remains $10k/$5k; reverts 2030
    baseCap:   { single: 40_000, head_of_household: 40_000, married_filing_jointly: 40_000, surviving_spouse: 40_000, married_filing_separately: 20_000 },
    floor:     { single: 10_000, head_of_household: 10_000, married_filing_jointly: 10_000, surviving_spouse: 10_000, married_filing_separately: 5_000 },
    threshold: { single: 500_000, head_of_household: 500_000, married_filing_jointly: 500_000, surviving_spouse: 500_000, married_filing_separately: 250_000 },
    phaseDownRate: 0.30,
    annualGrowthRate: 0.01, // 1% growth applied for 2026-2029
    reversionYear: 2030,
  },
  amt: {
    // IRS Rev. Proc. 2024-40
    exemption:    { single: 88_100, married_filing_jointly: 137_000, surviving_spouse: 137_000, married_filing_separately: 68_500, head_of_household: 88_100 },
    phaseOutStart:{ single: 626_350, married_filing_jointly: 1_252_700, surviving_spouse: 1_252_700, married_filing_separately: 626_350, head_of_household: 626_350 },
    phaseOutRate: 0.25,
    threshold26:  { single: 239_100, married_filing_jointly: 239_100, surviving_spouse: 239_100, married_filing_separately: 119_550, head_of_household: 239_100 },
    rates: { low: 0.26, high: 0.28 },
  },
  pmi: {
    // OBBBA § 70203: PMI deduction NOT available in 2025 (effective 2026+)
    fullLimit:    { single: 0, head_of_household: 0, married_filing_jointly: 0, surviving_spouse: 0, married_filing_separately: 0 },
    phaseoutLimit:{ single: 0, head_of_household: 0, married_filing_jointly: 0, surviving_spouse: 0, married_filing_separately: 0 },
    effectiveYear: 2026,
  },
  mortgageInterest: { limit: 750_000, limitMFS: 375_000 },
  asOfLabel: "Tax parameters as of 2025 (IRS Rev. Proc. 2024-40; OBBBA §§ 70201, 70203 — std deductions retroactively amended)",
};

// ─── 2026 Parameters ──────────────────────────────────────────────────────────
// Sources:
//   Brackets & std deduction: IRS Rev. Proc. 2025-32 (finalized inflation adjustments)
//   SALT:         OBBBA § 70201 — 1% annual growth from 2025 base ($40,400 / $20,200 MFS)
//   AMT:          IRS Rev. Proc. 2025-32 + OBBBA restructure — exemptions raised,
//                 phaseout thresholds compressed ($500k single / $1M MFJ), rate doubled to 50%
//   PMI:          OBBBA § 70203 — deduction reinstated; $100k/$50k MFS full limit,
//                 $110k/$55k MFS phase-out limit
const PARAMS_2026: TaxParams = {
  year: 2026,
  brackets: {
    single: [
      { upTo: 12_400, rate: 0.10 },
      { upTo: 50_400, rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_225, rate: 0.32 },
      { upTo: 640_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_separately: [
      { upTo: 12_400, rate: 0.10 },
      { upTo: 50_400, rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_225, rate: 0.32 },
      { upTo: 384_350, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_jointly: [
      { upTo: 24_800, rate: 0.10 },
      { upTo: 100_800, rate: 0.12 },
      { upTo: 211_400, rate: 0.22 },
      { upTo: 403_550, rate: 0.24 },
      { upTo: 512_450, rate: 0.32 },
      { upTo: 768_700, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    surviving_spouse: [
      { upTo: 24_800, rate: 0.10 },
      { upTo: 100_800, rate: 0.12 },
      { upTo: 211_400, rate: 0.22 },
      { upTo: 403_550, rate: 0.24 },
      { upTo: 512_450, rate: 0.32 },
      { upTo: 768_700, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    head_of_household: [
      { upTo: 17_700, rate: 0.10 },
      { upTo: 67_450, rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_750, rate: 0.24 },
      { upTo: 256_200, rate: 0.32 },
      { upTo: 640_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
  },
  // IRS Rev. Proc. 2025-32
  standardDeduction: {
    single: 16_100,
    married_filing_jointly: 32_200,
    surviving_spouse: 32_200,
    married_filing_separately: 16_100,
    head_of_household: 24_150,
  },
  salt: {
    // OBBBA § 70201: 1% annual growth from 2025 base
    baseCap:   { single: 40_400, head_of_household: 40_400, married_filing_jointly: 40_400, surviving_spouse: 40_400, married_filing_separately: 20_200 },
    floor:     { single: 10_000, head_of_household: 10_000, married_filing_jointly: 10_000, surviving_spouse: 10_000, married_filing_separately: 5_000 },
    threshold: { single: 505_000, head_of_household: 505_000, married_filing_jointly: 505_000, surviving_spouse: 505_000, married_filing_separately: 252_500 },
    phaseDownRate: 0.30,
    annualGrowthRate: 0.01,
    reversionYear: 2030,
  },
  amt: {
    // IRS Rev. Proc. 2025-32 exemptions + OBBBA-restructured phaseout mechanics
    // Critical change: phaseOutStart compressed and phaseOutRate doubled (0.25 → 0.50)
    exemption:    { single: 90_100, married_filing_jointly: 140_200, surviving_spouse: 140_200, married_filing_separately: 70_100, head_of_household: 90_100 },
    phaseOutStart:{ single: 500_000, married_filing_jointly: 1_000_000, surviving_spouse: 1_000_000, married_filing_separately: 500_000, head_of_household: 500_000 },
    phaseOutRate: 0.50, // OBBBA doubled from 0.25; exemption phases out twice as fast
    threshold26:  { single: 244_500, married_filing_jointly: 244_500, surviving_spouse: 244_500, married_filing_separately: 122_250, head_of_household: 244_500 },
    rates: { low: 0.26, high: 0.28 },
  },
  pmi: {
    // OBBBA § 70203: deduction reinstated for 2026+
    fullLimit:    { single: 100_000, head_of_household: 100_000, married_filing_jointly: 100_000, surviving_spouse: 100_000, married_filing_separately: 50_000 },
    phaseoutLimit:{ single: 110_000, head_of_household: 110_000, married_filing_jointly: 110_000, surviving_spouse: 110_000, married_filing_separately: 55_000 },
    effectiveYear: 2026,
  },
  mortgageInterest: { limit: 750_000, limitMFS: 375_000 },
  asOfLabel: "Tax parameters as of 2026 (IRS Rev. Proc. 2025-32; OBBBA §§ 70201, 70203)",
};

// ─── Registry & accessor ─────────────────────────────────────────────────────

const TAX_PARAMS_REGISTRY: Record<number, TaxParams> = {
  2025: PARAMS_2025,
  2026: PARAMS_2026,
};

export const SUPPORTED_TAX_YEARS = Object.keys(TAX_PARAMS_REGISTRY).map(Number).sort();
export const CURRENT_TAX_YEAR = 2025;

/**
 * Returns the full tax parameters for a given year.
 * Falls back to the most recent year in the registry if the requested year
 * is not yet defined.
 */
export function getTaxParams(year: number): TaxParams {
  if (TAX_PARAMS_REGISTRY[year]) return TAX_PARAMS_REGISTRY[year];
  // Fallback: use latest available year
  const latest = SUPPORTED_TAX_YEARS[SUPPORTED_TAX_YEARS.length - 1];
  return TAX_PARAMS_REGISTRY[latest];
}
