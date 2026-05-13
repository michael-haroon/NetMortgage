/**
 * federal-tax-parameters.ts
 * Single source of truth for all federal tax brackets, caps, phase-outs,
 * and deduction limits used in the Net Mortgage calculator.
 *
 * Sources:
 *  - IRS Rev. Proc. 2024-40 (2025 inflation adjustments):
 *      https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
 *  - Tax Foundation 2025 brackets:
 *      https://taxfoundation.org/data/all/federal/2025-tax-brackets/
 *  - One Big Beautiful Bill Act (OBBBA) – SALT, PMI, and related provisions
 *      (enrolled text, §§ 70201-70203, signed into law 2025)
 *  - IRC § 55–59 (AMT), § 163(h) (mortgage interest), § 164(b)(6) (SALT),
 *    § 163(h)(3)(E) (PMI deduction)
 *
 * To add a new tax year: duplicate the 2025 block, update values, and bump
 * CURRENT_TAX_YEAR. All formulas in calculations.ts call getTaxParams(year)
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
// Source: IRS Rev. Proc. 2023-34
const PARAMS_2024: TaxParams = {
  year: 2024,
  brackets: {
    single: [
      { upTo: 11_600, rate: 0.10 },
      { upTo: 47_150, rate: 0.12 },
      { upTo: 100_525, rate: 0.22 },
      { upTo: 191_950, rate: 0.24 },
      { upTo: 243_725, rate: 0.32 },
      { upTo: 609_350, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_separately: [
      { upTo: 11_600, rate: 0.10 },
      { upTo: 47_150, rate: 0.12 },
      { upTo: 100_525, rate: 0.22 },
      { upTo: 191_950, rate: 0.24 },
      { upTo: 243_725, rate: 0.32 },
      { upTo: 365_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_jointly: [
      { upTo: 23_200, rate: 0.10 },
      { upTo: 94_300, rate: 0.12 },
      { upTo: 201_050, rate: 0.22 },
      { upTo: 383_900, rate: 0.24 },
      { upTo: 487_450, rate: 0.32 },
      { upTo: 730_200, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    surviving_spouse: [
      { upTo: 23_200, rate: 0.10 },
      { upTo: 94_300, rate: 0.12 },
      { upTo: 201_050, rate: 0.22 },
      { upTo: 383_900, rate: 0.24 },
      { upTo: 487_450, rate: 0.32 },
      { upTo: 731_200, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    head_of_household: [
      { upTo: 16_550, rate: 0.10 },
      { upTo: 63_100, rate: 0.12 },
      { upTo: 100_500, rate: 0.22 },
      { upTo: 191_950, rate: 0.24 },
      { upTo: 243_700, rate: 0.32 },
      { upTo: 609_350, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
  },
  standardDeduction: {
    single: 14_600,
    married_filing_jointly: 29_200,
    surviving_spouse: 29_200,
    married_filing_separately: 14_600,
    head_of_household: 21_900,
  },
  salt: {
    // Pre-OBBBA: flat $10k / $5k cap (TCJA 2017 § 11042)
    baseCap: { single: 10_000, head_of_household: 10_000, married_filing_jointly: 10_000, surviving_spouse: 10_000, married_filing_separately: 5_000 },
    floor:   { single: 10_000, head_of_household: 10_000, married_filing_jointly: 10_000, surviving_spouse: 10_000, married_filing_separately: 5_000 },
    threshold: { single: Infinity, head_of_household: Infinity, married_filing_jointly: Infinity, surviving_spouse: Infinity, married_filing_separately: Infinity },
    phaseDownRate: 0,
    annualGrowthRate: 0,
    reversionYear: 9999,
  },
  amt: {
    exemption: { single: 85_700, married_filing_jointly: 133_300, surviving_spouse: 133_300, married_filing_separately: 66_650, head_of_household: 85_700 },
    phaseOutStart: { single: 609_350, married_filing_jointly: 1_218_700, surviving_spouse: 1_218_700, married_filing_separately: 609_350, head_of_household: 609_350 },
    phaseOutRate: 0.25,
    threshold26: { single: 232_600, married_filing_jointly: 232_600, surviving_spouse: 232_600, married_filing_separately: 116_300, head_of_household: 232_600 },
    rates: { low: 0.26, high: 0.28 },
  },
  pmi: {
    fullLimit:    { single: 0, head_of_household: 0, married_filing_jointly: 0, surviving_spouse: 0, married_filing_separately: 0 },
    phaseoutLimit:{ single: 0, head_of_household: 0, married_filing_jointly: 0, surviving_spouse: 0, married_filing_separately: 0 },
    effectiveYear: 2026,
  },
  mortgageInterest: { limit: 750_000, limitMFS: 375_000 },
  asOfLabel: "Tax parameters as of January 2024 (IRS 2024 inflation adjustments, Rev. Proc. 2023-34)",
};

// ─── 2025 Parameters ──────────────────────────────────────────────────────────
// Sources:
//   Brackets & std deduction: IRS Rev. Proc. 2024-40
//   SALT: One Big Beautiful Bill Act (OBBBA) § 70201 (raises cap to $40k w/ phase-down)
//   AMT:  IRS Rev. Proc. 2024-40
//   PMI:  OBBBA § 70203 (effective 2026; 2025 = $0)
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
  standardDeduction: {
    single: 15_000,
    married_filing_jointly: 30_000,
    surviving_spouse: 30_000,
    married_filing_separately: 15_000,
    head_of_household: 22_500,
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
  asOfLabel: "Tax parameters as of January 2025 (IRS Rev. Proc. 2024-40; OBBBA §§ 70201, 70203)",
};

// ─── 2026 Parameters ──────────────────────────────────────────────────────────
// SALT: OBBBA § 70201 — 1% growth applied to 2025 base caps and thresholds
// PMI:  OBBBA § 70203 — deduction reinstated; $100k/$50k MFS full limit,
//       $110k/$55k MFS phase-out limit (linear phase-down between limits)
// Brackets/std deduction: carry 2025 values as placeholder until IRS publishes
//   Rev. Proc. for 2026 (update when available)
const PARAMS_2026: TaxParams = {
  year: 2026,
  brackets: PARAMS_2025.brackets, // update when IRS publishes 2026 adjustments
  standardDeduction: PARAMS_2025.standardDeduction,
  salt: {
    baseCap:   { single: 40_400, head_of_household: 40_400, married_filing_jointly: 40_400, surviving_spouse: 40_400, married_filing_separately: 20_200 },
    floor:     { single: 10_000, head_of_household: 10_000, married_filing_jointly: 10_000, surviving_spouse: 10_000, married_filing_separately: 5_000 },
    threshold: { single: 505_000, head_of_household: 505_000, married_filing_jointly: 505_000, surviving_spouse: 505_000, married_filing_separately: 252_500 },
    phaseDownRate: 0.30,
    annualGrowthRate: 0.01,
    reversionYear: 2030,
  },
  amt: PARAMS_2025.amt, // update when IRS publishes 2026 adjustments
  pmi: {
    fullLimit:    { single: 100_000, head_of_household: 100_000, married_filing_jointly: 100_000, surviving_spouse: 100_000, married_filing_separately: 50_000 },
    phaseoutLimit:{ single: 110_000, head_of_household: 110_000, married_filing_jointly: 110_000, surviving_spouse: 110_000, married_filing_separately: 55_000 },
    effectiveYear: 2026,
  },
  mortgageInterest: { limit: 750_000, limitMFS: 375_000 },
  asOfLabel: "Tax parameters as of 2026 (OBBBA §§ 70201, 70203; IRS 2026 adjustments pending)",
};

// ─── Registry & accessor ─────────────────────────────────────────────────────

const TAX_PARAMS_REGISTRY: Record<number, TaxParams> = {
  2024: PARAMS_2024,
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
