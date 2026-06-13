/**
 * federal-tax-parameters.ts
 * Single source of truth for all federal tax brackets, caps, phase-outs,
 * and deduction limits used in the MFS mortgage calculator.
 *
 * Authoritative sources:
 *  2025 — IRS Rev. Proc. 2024-40 (IR-2024-273, Oct 22 2024):
 *      https://www.irs.gov/pub/irs-drop/rp-24-40.pdf
 *      https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2025
 *  2026 — IRS Rev. Proc. 2025-32 (IR-2025-103, Oct 9 2025):
 *      https://www.irs.gov/pub/irs-drop/rp-25-32.pdf
 *      https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill
 *  OBBBA — One Big Beautiful Bill Act, §§ 70201-70203 (signed into law 2025):
 *      SALT cap raised to $40k, 1% annual growth 2026-2029, reverts 2030
 *      PMI deduction reinstated effective 2026 (IRC § 163(h)(3)(E))
 *      AMT phaseout rate raised 25% → 50%; thresholds reset to 2018 levels
 *  IRC § 55–59 (AMT), § 163(h) (mortgage interest), § 164(b)(6) (SALT)
 *
 * To add a new tax year: add a new PARAMS block, register it in
 * TAX_PARAMS_REGISTRY, and bump CURRENT_TAX_YEAR if appropriate.
 * All formulas in calculations.ts call getTaxParams(year) and will
 * automatically pick up the new values.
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
// Brackets & std deduction: IRS Rev. Proc. 2024-40 (IR-2024-273, Oct 22 2024)
//   https://www.irs.gov/pub/irs-drop/rp-24-40.pdf
// SALT: OBBBA § 70201 — raises cap to $40k/$20k MFS for 2025, 30% phase-down
//   above $500k/$250k MAGI; floor $10k/$5k MFS; 1% annual growth; reverts 2030
// AMT:  IRS Rev. Proc. 2024-40 §§ 3.19–3.20; IRC § 55(d)
//   phaseout rate 25% (unchanged pre-OBBBA); threshold26 per § 55(b)(1)(B)
// PMI:  OBBBA § 70203 — deduction not available in 2025 (effective year 2026)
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
// Brackets & std deduction: IRS Rev. Proc. 2025-32 (IR-2025-103, Oct 9 2025)
//   https://www.irs.gov/pub/irs-drop/rp-25-32.pdf
//   OBBBA applied a 4% inflation adjustment to the 10%/12% brackets and 2.3%
//   to the 22%–37% brackets (Tax Foundation: taxfoundation.org/data/all/federal/2026-tax-brackets/)
//   MFS brackets are exactly half of MFJ per IRC § 1(d)
// SALT: OBBBA § 70201 — 1% growth from 2025 base ($40k → $40,400; $500k → $505k threshold)
// AMT:  Rev. Proc. 2025-32; OBBBA amended IRC § 55(d)(3):
//   - Phaseout thresholds reset to 2018-era levels ($500k single, $1M MFJ)
//   - Phaseout rate raised from 25% to 50% per dollar above threshold
//   - 28% rate threshold: $244,500 (all filers except MFS); MFS: $122,250
// PMI:  OBBBA § 70203 — reinstated effective 2026; AGI phase-out per IRC § 163(h)(3)(E):
//   full deduction ≤ $100k AGI ($50k MFS); zero deduction ≥ $110k ($55k MFS)
const PARAMS_2026: TaxParams = {
  year: 2026,
  brackets: {
    // Rev. Proc. 2025-32, Table 1 (single/MFJ/HoH published; MFS = half of MFJ per IRC § 1(d))
    single: [
      { upTo: 12_400,  rate: 0.10 },
      { upTo: 50_400,  rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_225, rate: 0.32 },
      { upTo: 640_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_separately: [
      // Exactly half of MFJ per IRC § 1(d); 35% breakpoint = $768,700 / 2
      { upTo: 12_400,  rate: 0.10 },
      { upTo: 50_400,  rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_225, rate: 0.32 },
      { upTo: 384_350, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    married_filing_jointly: [
      { upTo: 24_800,  rate: 0.10 },
      { upTo: 100_800, rate: 0.12 },
      { upTo: 211_400, rate: 0.22 },
      { upTo: 403_550, rate: 0.24 },
      { upTo: 512_450, rate: 0.32 },
      { upTo: 768_700, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    surviving_spouse: [
      // Same as MFJ per IRC § 1(a)
      { upTo: 24_800,  rate: 0.10 },
      { upTo: 100_800, rate: 0.12 },
      { upTo: 211_400, rate: 0.22 },
      { upTo: 403_550, rate: 0.24 },
      { upTo: 512_450, rate: 0.32 },
      { upTo: 768_700, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
    head_of_household: [
      { upTo: 17_700,  rate: 0.10 },
      { upTo: 67_450,  rate: 0.12 },
      { upTo: 105_700, rate: 0.22 },
      { upTo: 201_775, rate: 0.24 },
      { upTo: 256_200, rate: 0.32 },
      { upTo: 640_600, rate: 0.35 },
      { upTo: Infinity, rate: 0.37 },
    ],
  },
  standardDeduction: {
    // Rev. Proc. 2025-32
    single:                    16_100,
    married_filing_jointly:    32_200,
    surviving_spouse:          32_200,
    married_filing_separately: 16_100,
    head_of_household:         24_150,
  },
  salt: {
    // OBBBA § 70201: 1% annual growth from 2025 base ($40,000 → $40,400)
    // and threshold ($500,000 → $505,000); floor and phase-down rate unchanged
    baseCap:   { single: 40_400, head_of_household: 40_400, married_filing_jointly: 40_400, surviving_spouse: 40_400, married_filing_separately: 20_200 },
    floor:     { single: 10_000, head_of_household: 10_000, married_filing_jointly: 10_000, surviving_spouse: 10_000, married_filing_separately: 5_000 },
    threshold: { single: 505_000, head_of_household: 505_000, married_filing_jointly: 505_000, surviving_spouse: 505_000, married_filing_separately: 252_500 },
    phaseDownRate: 0.30,
    annualGrowthRate: 0.01,
    reversionYear: 2030,
  },
  amt: {
    // Rev. Proc. 2025-32; OBBBA amended IRC § 55(d)
    // Exemptions inflation-adjusted; phaseout thresholds reset to 2018 levels;
    // phaseout rate increased from 25% to 50% per dollar of excess AMTI
    exemption:    { single: 90_100, married_filing_jointly: 140_200, surviving_spouse: 140_200, married_filing_separately: 70_100, head_of_household: 90_100 },
    phaseOutStart:{ single: 500_000, married_filing_jointly: 1_000_000, surviving_spouse: 1_000_000, married_filing_separately: 500_000, head_of_household: 500_000 },
    phaseOutRate: 0.50,
    threshold26:  { single: 244_500, married_filing_jointly: 244_500, surviving_spouse: 244_500, married_filing_separately: 122_250, head_of_household: 244_500 },
    rates: { low: 0.26, high: 0.28 },
  },
  pmi: {
    // OBBBA § 70203 reinstated IRC § 163(h)(3)(E); Rev. Proc. 2025-32
    // These AGI thresholds are statutory (not inflation-indexed in OBBBA text)
    fullLimit:    { single: 100_000, head_of_household: 100_000, married_filing_jointly: 100_000, surviving_spouse: 100_000, married_filing_separately: 50_000 },
    phaseoutLimit:{ single: 110_000, head_of_household: 110_000, married_filing_jointly: 110_000, surviving_spouse: 110_000, married_filing_separately: 55_000 },
    effectiveYear: 2026,
  },
  mortgageInterest: { limit: 750_000, limitMFS: 375_000 },
  asOfLabel: "Tax parameters as of 2026 (IRS Rev. Proc. 2025-32; IR-2025-103, Oct 9 2025; OBBBA §§ 70201, 70203)",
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
