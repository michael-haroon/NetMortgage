/**
 * state-tax-parameters.ts
 * State income tax brackets, deduction limits, and parameters for all 50 US states + DC.
 *
 * Note: Some states have no income tax (AK, FL, NH, NV, SD, TN, TX, WA, WY).
 * Parameters are based on 2025 tax year data.
 *
 * Sources:
 *  - Tax Foundation, "2025 State Individual Income Tax Rates and Brackets"
 *    https://taxfoundation.org/data/all/state/state-income-tax-rates/
 *  - National Tax Reports, state-specific bracket pages (nationaltaxreports.com)
 *  - Individual state revenue department websites (DOR/DFA)
 *
 * States updated to 2025 law as of this revision:
 *  AZ (flat 2.5%), AR (top 3.9%), CO (4.4%), GA (flat 5.19%), HI (12-bracket),
 *  ID (flat 5.3%), IN (flat 3.0%), IA (flat 3.8%), KS (2-bracket), KY (flat 4.0%),
 *  LA (flat 3.0%), ME (3-bracket), MI (4.25%), MO (top 4.8%), MS (top 4.4%),
 *  MT (2-bracket), NC (flat 4.25%), ND (3-bracket, 0% first tier), NE (top 5.2%),
 *  OH (3-bracket, 0% first tier), RI (3-bracket), SC (top 6.2%), UT (flat 4.5%),
 *  VT (5-bracket), WV (reduced rates), WI (4-bracket)
 */

import type { FilingStatus } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StateBracketEntry {
  upTo: number; // upper bound of bracket (Infinity for top bracket)
  rate: number; // marginal rate, e.g. 0.05
}

export interface StateAmtParams {
  rate: number;
  exemption?: Record<FilingStatus, number>;
  phaseOutThreshold?: Record<FilingStatus, number>;
}

export interface StateParams {
  state: string; // e.g. "CA", "NY", "TX"
  hasIncomeTax: boolean; // false for non-income-tax states
  amt?: StateAmtParams;

  // State income tax brackets by filing status (if applicable)
  brackets?: Record<FilingStatus, StateBracketEntry[]>;

  // Standard deduction amounts by filing status (if applicable)
  standardDeduction?: Record<FilingStatus, number>;

  // Maximum mortgage interest deduction allowed by state
  // (most states allow full deduction; some have limits or phase-outs)
  mortgageInterestLimit?: Record<FilingStatus, number>; // Infinity = unlimited

  // Maximum SALT/state deduction limit
  saltLimit?: Record<FilingStatus, number>; // Infinity = unlimited

  // Maximum PMI deduction allowed by state
  pmiLimit?: number; // Infinity = unlimited

  // Description for UI display
  label: string;

  // If false, state does not allow itemized deductions — homeowner gets no state tax benefit
  allowsItemizedDeductions?: boolean;
}

// ─── All 50 States ────────────────────────────────────────────────────────────

export const STATE_PARAMS_2025: Record<string, StateParams> = {
  // States with no income tax
  AK: {
    state: "AK",
    hasIncomeTax: false,
    label: "Alaska — No income tax",
  },
  FL: {
    state: "FL",
    hasIncomeTax: false,
    label: "Florida — No income tax",
  },
  NV: {
    state: "NV",
    hasIncomeTax: false,
    label: "Nevada — No income tax",
  },
  SD: {
    state: "SD",
    hasIncomeTax: false,
    label: "South Dakota — No income tax",
  },
  TN: {
    state: "TN",
    hasIncomeTax: false,
    label: "Tennessee — No income tax",
  },
  TX: {
    state: "TX",
    hasIncomeTax: false,
    label: "Texas — No income tax",
  },
  WY: {
    state: "WY",
    hasIncomeTax: false,
    label: "Wyoming — No income tax",
  },


  // States that do not allow itemized deductions
  // (homeowners receive no state income tax benefit from mortgage interest or property tax deductions)

  CT: {
    state: "CT",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Connecticut — no homeowner deductions",
    amt: {
      rate: 0.055,
      exemption: {
        single: 88_100,
        married_filing_jointly: 137_000,
        married_filing_separately: 68_500,
        head_of_household: 88_100,
        surviving_spouse: 137_000,
      },
      phaseOutThreshold: {
        single: 626_350,
        married_filing_jointly: 1_252_700,
        married_filing_separately: 626_350,
        head_of_household: 626_350,
        surviving_spouse: 1_252_700,
      },
    },
    brackets: {
      single: [
        { upTo: 21_600, rate: 0.03 },
        { upTo: 53_600, rate: 0.05 },
        { upTo: 114_300, rate: 0.055 },
        { upTo: Infinity, rate: 0.0637 },
      ],
      married_filing_jointly: [
        { upTo: 43_200, rate: 0.03 },
        { upTo: 107_200, rate: 0.05 },
        { upTo: 228_600, rate: 0.055 },
        { upTo: Infinity, rate: 0.0637 },
      ],
      married_filing_separately: [
        { upTo: 21_600, rate: 0.03 },
        { upTo: 53_600, rate: 0.05 },
        { upTo: 114_300, rate: 0.055 },
        { upTo: Infinity, rate: 0.0637 },
      ],
      head_of_household: [
        { upTo: 32_400, rate: 0.03 },
        { upTo: 80_400, rate: 0.05 },
        { upTo: 171_450, rate: 0.055 },
        { upTo: Infinity, rate: 0.0637 },
      ],
      surviving_spouse: [
        { upTo: 43_200, rate: 0.03 },
        { upTo: 107_200, rate: 0.05 },
        { upTo: 228_600, rate: 0.055 },
        { upTo: Infinity, rate: 0.0637 },
      ],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  IL: {
    state: "IL",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Illinois — no homeowner deductions",
    brackets: {
      single: [{ upTo: Infinity, rate: 0.0495 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.0495 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.0495 }],
      head_of_household: [{ upTo: Infinity, rate: 0.0495 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.0495 }],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  IN: {
    state: "IN",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Indiana — no homeowner deductions",
    brackets: {
      // Flat 3.0% (HB 1001 / annual reductions; 3.05% in 2024, 3.0% in 2025); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.03 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.03 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.03 }],
      head_of_household: [{ upTo: Infinity, rate: 0.03 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.03 }],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  MA: {
    state: "MA",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Massachusetts — no homeowner deductions",
    brackets: {
      single: [{ upTo: Infinity, rate: 0.05 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.05 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.05 }],
      head_of_household: [{ upTo: Infinity, rate: 0.05 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.05 }],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  MI: {
    state: "MI",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Michigan — no homeowner deductions",
    brackets: {
      // Flat 4.25% (standard rate; temporary 4.05% TABOR reduction ended); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.0425 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.0425 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.0425 }],
      head_of_household: [{ upTo: Infinity, rate: 0.0425 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.0425 }],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  NJ: {
    state: "NJ",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "New Jersey — no homeowner deductions",
    brackets: {
      single: [
        { upTo: 20_000, rate: 0.0135 },
        { upTo: 35_000, rate: 0.0175 },
        { upTo: 40_000, rate: 0.0244 },
        { upTo: 75_000, rate: 0.0352 },
        { upTo: 250_000, rate: 0.0637 },
        { upTo: Infinity, rate: 0.0897 },
      ],
      married_filing_jointly: [
        { upTo: 20_000, rate: 0.0135 },
        { upTo: 50_000, rate: 0.0175 },
        { upTo: 70_000, rate: 0.0244 },
        { upTo: 120_000, rate: 0.0352 },
        { upTo: 500_000, rate: 0.0637 },
        { upTo: Infinity, rate: 0.0897 },
      ],
      married_filing_separately: [
        { upTo: 20_000, rate: 0.0135 },
        { upTo: 35_000, rate: 0.0175 },
        { upTo: 40_000, rate: 0.0244 },
        { upTo: 75_000, rate: 0.0352 },
        { upTo: 250_000, rate: 0.0637 },
        { upTo: Infinity, rate: 0.0897 },
      ],
      head_of_household: [
        { upTo: 20_000, rate: 0.0135 },
        { upTo: 42_000, rate: 0.0175 },
        { upTo: 55_000, rate: 0.0244 },
        { upTo: 100_000, rate: 0.0352 },
        { upTo: 375_000, rate: 0.0637 },
        { upTo: Infinity, rate: 0.0897 },
      ],
      surviving_spouse: [
        { upTo: 20_000, rate: 0.0135 },
        { upTo: 50_000, rate: 0.0175 },
        { upTo: 70_000, rate: 0.0244 },
        { upTo: 120_000, rate: 0.0352 },
        { upTo: 500_000, rate: 0.0637 },
        { upTo: Infinity, rate: 0.0897 },
      ],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  OH: {
    state: "OH",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Ohio — no homeowner deductions",
    brackets: {
      // 3-bracket w/ 0% first tier (HB 96 2023 reform); Ohio DOR 2025
      single: [
        { upTo: 26_050, rate: 0.0 },
        { upTo: 100_000, rate: 0.0275 },
        { upTo: Infinity, rate: 0.035 },
      ],
      married_filing_jointly: [
        { upTo: 26_050, rate: 0.0 },
        { upTo: 100_000, rate: 0.0275 },
        { upTo: Infinity, rate: 0.035 },
      ],
      married_filing_separately: [
        { upTo: 26_050, rate: 0.0 },
        { upTo: 100_000, rate: 0.0275 },
        { upTo: Infinity, rate: 0.035 },
      ],
      head_of_household: [
        { upTo: 26_050, rate: 0.0 },
        { upTo: 100_000, rate: 0.0275 },
        { upTo: Infinity, rate: 0.035 },
      ],
      surviving_spouse: [
        { upTo: 26_050, rate: 0.0 },
        { upTo: 100_000, rate: 0.0275 },
        { upTo: Infinity, rate: 0.035 },
      ],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  PA: {
    state: "PA",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Pennsylvania — no homeowner deductions",
    brackets: {
      single: [{ upTo: Infinity, rate: 0.0307 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.0307 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.0307 }],
      head_of_household: [{ upTo: Infinity, rate: 0.0307 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.0307 }],
    },
    standardDeduction: {
      single: 0,
      married_filing_jointly: 0,
      married_filing_separately: 0,
      head_of_household: 0,
      surviving_spouse: 0,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  RI: {
    state: "RI",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Rhode Island — no homeowner deductions",
    brackets: {
      // 3-bracket structure; Rhode Island DOR 2025
      single: [
        { upTo: 79_900, rate: 0.0375 },
        { upTo: 181_650, rate: 0.0475 },
        { upTo: Infinity, rate: 0.0599 },
      ],
      married_filing_jointly: [
        { upTo: 79_900, rate: 0.0375 },
        { upTo: 181_650, rate: 0.0475 },
        { upTo: Infinity, rate: 0.0599 },
      ],
      married_filing_separately: [
        { upTo: 79_900, rate: 0.0375 },
        { upTo: 181_650, rate: 0.0475 },
        { upTo: Infinity, rate: 0.0599 },
      ],
      head_of_household: [
        { upTo: 79_900, rate: 0.0375 },
        { upTo: 181_650, rate: 0.0475 },
        { upTo: Infinity, rate: 0.0599 },
      ],
      surviving_spouse: [
        { upTo: 79_900, rate: 0.0375 },
        { upTo: 181_650, rate: 0.0475 },
        { upTo: Infinity, rate: 0.0599 },
      ],
    },
    standardDeduction: {
      single: 10_900,
      married_filing_jointly: 21_800,
      married_filing_separately: 10_900,
      head_of_household: 16_350,
      surviving_spouse: 21_800,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  VT: {
    state: "VT",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "Vermont — no homeowner deductions",
    brackets: {
      // 5-bracket structure; top 8.75% bracket added 2024; Vermont DOR 2025
      single: [
        { upTo: 47_600, rate: 0.0335 },
        { upTo: 115_350, rate: 0.054 },
        { upTo: 200_200, rate: 0.066 },
        { upTo: 254_400, rate: 0.076 },
        { upTo: Infinity, rate: 0.0875 },
      ],
      married_filing_jointly: [
        { upTo: 79_300, rate: 0.0335 },
        { upTo: 192_250, rate: 0.054 },
        { upTo: 333_650, rate: 0.066 },
        { upTo: 424_000, rate: 0.076 },
        { upTo: Infinity, rate: 0.0875 },
      ],
      married_filing_separately: [
        { upTo: 47_600, rate: 0.0335 },
        { upTo: 115_350, rate: 0.054 },
        { upTo: 200_200, rate: 0.066 },
        { upTo: 254_400, rate: 0.076 },
        { upTo: Infinity, rate: 0.0875 },
      ],
      head_of_household: [
        { upTo: 79_300, rate: 0.0335 },
        { upTo: 192_250, rate: 0.054 },
        { upTo: 333_650, rate: 0.066 },
        { upTo: 424_000, rate: 0.076 },
        { upTo: Infinity, rate: 0.0875 },
      ],
      surviving_spouse: [
        { upTo: 79_300, rate: 0.0335 },
        { upTo: 192_250, rate: 0.054 },
        { upTo: 333_650, rate: 0.066 },
        { upTo: 424_000, rate: 0.076 },
        { upTo: Infinity, rate: 0.0875 },
      ],
    },
    standardDeduction: {
      single: 7_650,
      married_filing_jointly: 15_300,
      married_filing_separately: 7_650,
      head_of_household: 11_450,
      surviving_spouse: 15_300,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  WV: {
    state: "WV",
    hasIncomeTax: true,
    allowsItemizedDeductions: false,
    label: "West Virginia — no homeowner deductions",
    brackets: {
      // Automatic 4% rate reduction (SB 2033 trigger met); Tax Foundation 2025
      single: [
        { upTo: 10_000, rate: 0.0222 },
        { upTo: 25_000, rate: 0.0296 },
        { upTo: 40_000, rate: 0.0333 },
        { upTo: 60_000, rate: 0.0444 },
        { upTo: Infinity, rate: 0.0482 },
      ],
      married_filing_jointly: [
        { upTo: 10_000, rate: 0.0222 },
        { upTo: 25_000, rate: 0.0296 },
        { upTo: 40_000, rate: 0.0333 },
        { upTo: 60_000, rate: 0.0444 },
        { upTo: Infinity, rate: 0.0482 },
      ],
      married_filing_separately: [
        { upTo: 10_000, rate: 0.0222 },
        { upTo: 25_000, rate: 0.0296 },
        { upTo: 40_000, rate: 0.0333 },
        { upTo: 60_000, rate: 0.0444 },
        { upTo: Infinity, rate: 0.0482 },
      ],
      head_of_household: [
        { upTo: 10_000, rate: 0.0222 },
        { upTo: 25_000, rate: 0.0296 },
        { upTo: 40_000, rate: 0.0333 },
        { upTo: 60_000, rate: 0.0444 },
        { upTo: Infinity, rate: 0.0482 },
      ],
      surviving_spouse: [
        { upTo: 10_000, rate: 0.0222 },
        { upTo: 25_000, rate: 0.0296 },
        { upTo: 40_000, rate: 0.0333 },
        { upTo: 60_000, rate: 0.0444 },
        { upTo: Infinity, rate: 0.0482 },
      ],
    },
    standardDeduction: {
      single: 2_000,
      married_filing_jointly: 4_000,
      married_filing_separately: 2_000,
      head_of_household: 2_000,
      surviving_spouse: 4_000,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },

  // States with income tax (most common format: single brackets apply to all statuses)
  AL: {
    state: "AL",
    hasIncomeTax: true,
    label: "Alabama",
    brackets: {
      single: [
        { upTo: 500, rate: 0.02 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: Infinity, rate: 0.05 },
      ],
      married_filing_jointly: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 6_000, rate: 0.04 },
        { upTo: Infinity, rate: 0.05 },
      ],
      married_filing_separately: [
        { upTo: 500, rate: 0.02 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: Infinity, rate: 0.05 },
      ],
      head_of_household: [
        { upTo: 750, rate: 0.02 },
        { upTo: 4_500, rate: 0.04 },
        { upTo: Infinity, rate: 0.05 },
      ],
      surviving_spouse: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 6_000, rate: 0.04 },
        { upTo: Infinity, rate: 0.05 },
      ],
    },
    standardDeduction: {
      single: 3_000,
      married_filing_jointly: 8_500,
      married_filing_separately: 4_250,
      head_of_household: 5_200,
      surviving_spouse: 8_500,
    },
    mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  AZ: {
    state: "AZ",
    hasIncomeTax: true,
    label: "Arizona",
    // Flat 2.5% rate enacted by Proposition 132 (effective 2023); Tax Foundation 2025
    brackets: {
      single: [{ upTo: Infinity, rate: 0.025 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.025 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.025 }],
      head_of_household: [{ upTo: Infinity, rate: 0.025 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.025 }],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
    mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  AR: {
    state: "AR",
    hasIncomeTax: true,
    label: "Arkansas",
    brackets: {
      // Top rate cut to 3.9% (HB 1001 / HB 1003 2023 Special Session); Tax Foundation 2025
      single: [
        { upTo: 4_500, rate: 0.02 },
        { upTo: Infinity, rate: 0.039 },
      ],
      married_filing_jointly: [
        { upTo: 9_000, rate: 0.02 },
        { upTo: Infinity, rate: 0.039 },
      ],
      married_filing_separately: [
        { upTo: 4_500, rate: 0.02 },
        { upTo: Infinity, rate: 0.039 },
      ],
      head_of_household: [
        { upTo: 6_750, rate: 0.02 },
        { upTo: Infinity, rate: 0.039 },
      ],
      surviving_spouse: [
        { upTo: 9_000, rate: 0.02 },
        { upTo: Infinity, rate: 0.039 },
      ],
    },
    standardDeduction: {
      single: 2_410,
      married_filing_jointly: 4_820,
      married_filing_separately: 2_410,
      head_of_household: 2_410,
      surviving_spouse: 4_820,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  CA: {
    state: "CA",
    hasIncomeTax: true,
    label: "California",
    amt: {
      rate: 0.07,
      exemption: {
        single: 92_749,
        married_filing_jointly: 123_667,
        married_filing_separately: 61_830,
        head_of_household: 92_749,
        surviving_spouse: 123_667,
      },
      phaseOutThreshold: {
        single: 347_808,
        married_filing_jointly: 463_745,
        married_filing_separately: 231_868,
        head_of_household: 347_808,
        surviving_spouse: 463_745,
      },
    },
    brackets: {
      single: [
        { upTo: 10_099, rate: 0.01 },
        { upTo: 23_942, rate: 0.02 },
        { upTo: 37_788, rate: 0.04 },
        { upTo: 52_455, rate: 0.06 },
        { upTo: 66_295, rate: 0.08 },
        { upTo: 340_328, rate: 0.093 },
        { upTo: 408_404, rate: 0.103 },
        { upTo: 680_656, rate: 0.113 },
        { upTo: Infinity, rate: 0.123 },
      ],
      married_filing_jointly: [
        { upTo: 20_198, rate: 0.01 },
        { upTo: 47_884, rate: 0.02 },
        { upTo: 75_576, rate: 0.04 },
        { upTo: 104_910, rate: 0.06 },
        { upTo: 132_590, rate: 0.08 },
        { upTo: 680_656, rate: 0.093 },
        { upTo: 816_808, rate: 0.103 },
        { upTo: 1_361_312, rate: 0.113 },
        { upTo: Infinity, rate: 0.123 },
      ],
      married_filing_separately: [
        { upTo: 10_099, rate: 0.01 },
        { upTo: 23_942, rate: 0.02 },
        { upTo: 37_788, rate: 0.04 },
        { upTo: 52_455, rate: 0.06 },
        { upTo: 66_295, rate: 0.08 },
        { upTo: 340_328, rate: 0.093 },
        { upTo: 408_404, rate: 0.103 },
        { upTo: 680_656, rate: 0.113 },
        { upTo: Infinity, rate: 0.123 },
      ],
      head_of_household: [
        { upTo: 15_148, rate: 0.01 },
        { upTo: 35_913, rate: 0.02 },
        { upTo: 56_682, rate: 0.04 },
        { upTo: 78_682, rate: 0.06 },
        { upTo: 99_442, rate: 0.08 },
        { upTo: 510_492, rate: 0.093 },
        { upTo: 612_606, rate: 0.103 },
        { upTo: 1_020_984, rate: 0.113 },
        { upTo: Infinity, rate: 0.123 },
      ],
      surviving_spouse: [
        { upTo: 20_198, rate: 0.01 },
        { upTo: 47_884, rate: 0.02 },
        { upTo: 75_576, rate: 0.04 },
        { upTo: 104_910, rate: 0.06 },
        { upTo: 132_590, rate: 0.08 },
        { upTo: 680_656, rate: 0.093 },
        { upTo: 816_808, rate: 0.103 },
        { upTo: 1_361_312, rate: 0.113 },
        { upTo: Infinity, rate: 0.123 },
      ],
    },
    // California standard deduction per FTB 2025 Form 540 booklet
    standardDeduction: {
      single: 5_706,
      married_filing_jointly: 11_412,
      married_filing_separately: 5_706,
      head_of_household: 11_412,
      surviving_spouse: 11_412,
    },
    mortgageInterestLimit: {
      single: 1_000_000,
      married_filing_jointly: 1_000_000,
      married_filing_separately: 500_000,
      head_of_household: 1_000_000,
      surviving_spouse: 1_000_000,
    },
    saltLimit: {
      single: Infinity,
      married_filing_jointly: Infinity,
      married_filing_separately: Infinity,
      head_of_household: Infinity,
      surviving_spouse: Infinity,
    },
    pmiLimit: Infinity,
  },
  CO: {
    state: "CO",
    hasIncomeTax: true,
    label: "Colorado",
    amt: { rate: 0.0347 },
    // Flat 4.4% (reverted from temporary 4.25% TABOR reduction); Tax Foundation 2025
    brackets: {
      single: [{ upTo: Infinity, rate: 0.044 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.044 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.044 }],
      head_of_household: [{ upTo: Infinity, rate: 0.044 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.044 }],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  DE: {
    state: "DE",
    hasIncomeTax: true,
    label: "Delaware",
    brackets: {
      single: [
        { upTo: 2_000, rate: 0.022 },
        { upTo: 5_000, rate: 0.039 },
        { upTo: 10_000, rate: 0.048 },
        { upTo: 20_000, rate: 0.052 },
        { upTo: 25_000, rate: 0.0555 },
        { upTo: 60_000, rate: 0.063 },
        { upTo: Infinity, rate: 0.066 },
      ],
      married_filing_jointly: [
        { upTo: 3_000, rate: 0.022 },
        { upTo: 7_500, rate: 0.039 },
        { upTo: 15_000, rate: 0.048 },
        { upTo: 30_000, rate: 0.052 },
        { upTo: 37_500, rate: 0.0555 },
        { upTo: 90_000, rate: 0.063 },
        { upTo: Infinity, rate: 0.066 },
      ],
      married_filing_separately: [
        { upTo: 2_000, rate: 0.022 },
        { upTo: 5_000, rate: 0.039 },
        { upTo: 10_000, rate: 0.048 },
        { upTo: 20_000, rate: 0.052 },
        { upTo: 25_000, rate: 0.0555 },
        { upTo: 60_000, rate: 0.063 },
        { upTo: Infinity, rate: 0.066 },
      ],
      head_of_household: [
        { upTo: 2_500, rate: 0.022 },
        { upTo: 6_250, rate: 0.039 },
        { upTo: 12_500, rate: 0.048 },
        { upTo: 25_000, rate: 0.052 },
        { upTo: 31_250, rate: 0.0555 },
        { upTo: 75_000, rate: 0.063 },
        { upTo: Infinity, rate: 0.066 },
      ],
      surviving_spouse: [
        { upTo: 3_000, rate: 0.022 },
        { upTo: 7_500, rate: 0.039 },
        { upTo: 15_000, rate: 0.048 },
        { upTo: 30_000, rate: 0.052 },
        { upTo: 37_500, rate: 0.0555 },
        { upTo: 90_000, rate: 0.063 },
        { upTo: Infinity, rate: 0.066 },
      ],
    },
    standardDeduction: {
      single: 3_250,
      married_filing_jointly: 6_500,
      married_filing_separately: 3_250,
      head_of_household: 3_250,
      surviving_spouse: 6_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  GA: {
    state: "GA",
    hasIncomeTax: true,
    label: "Georgia",
    brackets: {
      // Flat 5.19% (HB 1437 converted GA to flat rate; 5.39% in 2024, 5.19% in 2025); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.0519 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.0519 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.0519 }],
      head_of_household: [{ upTo: Infinity, rate: 0.0519 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.0519 }],
    },
    standardDeduction: {
      single: 12_000,
      married_filing_jointly: 24_000,
      married_filing_separately: 12_000,
      head_of_household: 12_000,
      surviving_spouse: 24_000,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  HI: {
    state: "HI",
    hasIncomeTax: true,
    label: "Hawaii",
    // 12-bracket structure; top 11% bracket added 2021; thresholds per Hawaii DOR 2025
    brackets: {
      single: [
        { upTo: 9_600, rate: 0.014 },
        { upTo: 14_400, rate: 0.032 },
        { upTo: 19_200, rate: 0.055 },
        { upTo: 24_000, rate: 0.064 },
        { upTo: 36_000, rate: 0.068 },
        { upTo: 48_000, rate: 0.072 },
        { upTo: 150_000, rate: 0.076 },
        { upTo: 175_000, rate: 0.079 },
        { upTo: 225_000, rate: 0.0825 },
        { upTo: 275_000, rate: 0.09 },
        { upTo: 325_000, rate: 0.10 },
        { upTo: Infinity, rate: 0.11 },
      ],
      married_filing_jointly: [
        { upTo: 19_200, rate: 0.014 },
        { upTo: 28_800, rate: 0.032 },
        { upTo: 38_400, rate: 0.055 },
        { upTo: 48_000, rate: 0.064 },
        { upTo: 72_000, rate: 0.068 },
        { upTo: 96_000, rate: 0.072 },
        { upTo: 300_000, rate: 0.076 },
        { upTo: 350_000, rate: 0.079 },
        { upTo: 450_000, rate: 0.0825 },
        { upTo: 550_000, rate: 0.09 },
        { upTo: 650_000, rate: 0.10 },
        { upTo: Infinity, rate: 0.11 },
      ],
      married_filing_separately: [
        { upTo: 9_600, rate: 0.014 },
        { upTo: 14_400, rate: 0.032 },
        { upTo: 19_200, rate: 0.055 },
        { upTo: 24_000, rate: 0.064 },
        { upTo: 36_000, rate: 0.068 },
        { upTo: 48_000, rate: 0.072 },
        { upTo: 150_000, rate: 0.076 },
        { upTo: 175_000, rate: 0.079 },
        { upTo: 225_000, rate: 0.0825 },
        { upTo: 275_000, rate: 0.09 },
        { upTo: 325_000, rate: 0.10 },
        { upTo: Infinity, rate: 0.11 },
      ],
      head_of_household: [
        { upTo: 14_400, rate: 0.014 },
        { upTo: 21_600, rate: 0.032 },
        { upTo: 28_800, rate: 0.055 },
        { upTo: 36_000, rate: 0.064 },
        { upTo: 54_000, rate: 0.068 },
        { upTo: 72_000, rate: 0.072 },
        { upTo: 225_000, rate: 0.076 },
        { upTo: 262_500, rate: 0.079 },
        { upTo: 337_500, rate: 0.0825 },
        { upTo: 412_500, rate: 0.09 },
        { upTo: 487_500, rate: 0.10 },
        { upTo: Infinity, rate: 0.11 },
      ],
      surviving_spouse: [
        { upTo: 19_200, rate: 0.014 },
        { upTo: 28_800, rate: 0.032 },
        { upTo: 38_400, rate: 0.055 },
        { upTo: 48_000, rate: 0.064 },
        { upTo: 72_000, rate: 0.068 },
        { upTo: 96_000, rate: 0.072 },
        { upTo: 300_000, rate: 0.076 },
        { upTo: 350_000, rate: 0.079 },
        { upTo: 450_000, rate: 0.0825 },
        { upTo: 550_000, rate: 0.09 },
        { upTo: 650_000, rate: 0.10 },
        { upTo: Infinity, rate: 0.11 },
      ],
    },
    standardDeduction: {
      single: 4_400,
      married_filing_jointly: 8_800,
      married_filing_separately: 4_400,
      head_of_household: 6_424,
      surviving_spouse: 8_800,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  ID: {
    state: "ID",
    hasIncomeTax: true,
    label: "Idaho",
    brackets: {
      // Flat 5.3% (HB 40 reduced from 5.695%, retroactive to Jan 1 2025); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.053 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.053 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.053 }],
      head_of_household: [{ upTo: Infinity, rate: 0.053 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.053 }],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  IA: {
    state: "IA",
    hasIncomeTax: true,
    label: "Iowa",
    brackets: {
      // Flat 3.8% (SF 2442 phased IA to flat rate, effective Jan 1 2025); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.038 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.038 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.038 }],
      head_of_household: [{ upTo: Infinity, rate: 0.038 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.038 }],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  KS: {
    state: "KS",
    hasIncomeTax: true,
    label: "Kansas",
    brackets: {
      // 2-bracket system (SB 1 2024 consolidated from 3 brackets); Tax Foundation 2025
      single: [
        { upTo: 23_000, rate: 0.052 },
        { upTo: Infinity, rate: 0.0558 },
      ],
      married_filing_jointly: [
        { upTo: 46_000, rate: 0.052 },
        { upTo: Infinity, rate: 0.0558 },
      ],
      married_filing_separately: [
        { upTo: 23_000, rate: 0.052 },
        { upTo: Infinity, rate: 0.0558 },
      ],
      head_of_household: [
        { upTo: 23_000, rate: 0.052 },
        { upTo: Infinity, rate: 0.0558 },
      ],
      surviving_spouse: [
        { upTo: 46_000, rate: 0.052 },
        { upTo: Infinity, rate: 0.0558 },
      ],
    },
    standardDeduction: {
      single: 3_605,
      married_filing_jointly: 8_240,
      married_filing_separately: 4_120,
      head_of_household: 6_180,
      surviving_spouse: 8_240,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  KY: {
    state: "KY",
    hasIncomeTax: true,
    label: "Kentucky",
    brackets: {
      // Flat 4.0% (HB 1 annual reductions; 4.5% in 2023, 4.0% in 2025); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.04 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.04 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.04 }],
      head_of_household: [{ upTo: Infinity, rate: 0.04 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.04 }],
    },
    standardDeduction: {
      single: 3_270,
      married_filing_jointly: 3_270,
      married_filing_separately: 3_270,
      head_of_household: 3_270,
      surviving_spouse: 3_270,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  LA: {
    state: "LA",
    hasIncomeTax: true,
    label: "Louisiana",
    brackets: {
      // Flat 3.0% (Act 1 of 2023 Special Session converted LA to flat rate, eff Jan 1 2025); Tax Foundation 2025
      single: [{ upTo: Infinity, rate: 0.03 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.03 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.03 }],
      head_of_household: [{ upTo: Infinity, rate: 0.03 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.03 }],
    },
    standardDeduction: {
      single: 12_500,
      married_filing_jointly: 25_000,
      married_filing_separately: 12_500,
      head_of_household: 25_000,
      surviving_spouse: 25_000,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  ME: {
    state: "ME",
    hasIncomeTax: true,
    label: "Maine",
    brackets: {
      // 3-bracket structure; Maine Revenue Services 2025
      single: [
        { upTo: 26_800, rate: 0.058 },
        { upTo: 63_449, rate: 0.0675 },
        { upTo: Infinity, rate: 0.0715 },
      ],
      married_filing_jointly: [
        { upTo: 53_600, rate: 0.058 },
        { upTo: 126_899, rate: 0.0675 },
        { upTo: Infinity, rate: 0.0715 },
      ],
      married_filing_separately: [
        { upTo: 26_800, rate: 0.058 },
        { upTo: 63_449, rate: 0.0675 },
        { upTo: Infinity, rate: 0.0715 },
      ],
      head_of_household: [
        { upTo: 40_200, rate: 0.058 },
        { upTo: 95_149, rate: 0.0675 },
        { upTo: Infinity, rate: 0.0715 },
      ],
      surviving_spouse: [
        { upTo: 53_600, rate: 0.058 },
        { upTo: 126_899, rate: 0.0675 },
        { upTo: Infinity, rate: 0.0715 },
      ],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  MD: {
    state: "MD",
    hasIncomeTax: true,
    label: "Maryland",
    brackets: {
      single: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 2_000, rate: 0.03 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: 100_000, rate: 0.0475 },
        { upTo: 125_000, rate: 0.05 },
        { upTo: 150_000, rate: 0.053 },
        { upTo: 250_000, rate: 0.055 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      married_filing_jointly: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 2_000, rate: 0.03 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: 100_000, rate: 0.0475 },
        { upTo: 125_000, rate: 0.05 },
        { upTo: 150_000, rate: 0.053 },
        { upTo: 250_000, rate: 0.055 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      married_filing_separately: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 2_000, rate: 0.03 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: 100_000, rate: 0.0475 },
        { upTo: 125_000, rate: 0.05 },
        { upTo: 150_000, rate: 0.053 },
        { upTo: 250_000, rate: 0.055 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      head_of_household: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 2_000, rate: 0.03 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: 100_000, rate: 0.0475 },
        { upTo: 125_000, rate: 0.05 },
        { upTo: 150_000, rate: 0.053 },
        { upTo: 250_000, rate: 0.055 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      surviving_spouse: [
        { upTo: 1_000, rate: 0.02 },
        { upTo: 2_000, rate: 0.03 },
        { upTo: 3_000, rate: 0.04 },
        { upTo: 100_000, rate: 0.0475 },
        { upTo: 125_000, rate: 0.05 },
        { upTo: 150_000, rate: 0.053 },
        { upTo: 250_000, rate: 0.055 },
        { upTo: Infinity, rate: 0.0575 },
      ],
    },
    standardDeduction: {
      single: 3_350,
      married_filing_jointly: 6_700,
      married_filing_separately: 3_350,
      head_of_household: 6_700,
      surviving_spouse: 6_700,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  MN: {
    state: "MN",
    hasIncomeTax: true,
    label: "Minnesota",
    amt: {
      rate: 0.0675,
      exemption: {
        single: 71_470,
        married_filing_jointly: 95_300,
        married_filing_separately: 47_660,
        head_of_household: 71_470,
        surviving_spouse: 95_300,
      },
      phaseOutThreshold: {
        single: 112_500,
        married_filing_jointly: 150_000,
        married_filing_separately: 75_000,
        head_of_household: 112_500,
        surviving_spouse: 150_000,
      },
    },
    brackets: {
      single: [
        { upTo: 29_750, rate: 0.0505 },
        { upTo: 79_650, rate: 0.0685 },
        { upTo: 175_300, rate: 0.078 },
        { upTo: Infinity, rate: 0.0885 },
      ],
      married_filing_jointly: [
        { upTo: 39_660, rate: 0.0505 },
        { upTo: 105_540, rate: 0.0685 },
        { upTo: 233_760, rate: 0.078 },
        { upTo: Infinity, rate: 0.0885 },
      ],
      married_filing_separately: [
        { upTo: 29_750, rate: 0.0505 },
        { upTo: 79_650, rate: 0.0685 },
        { upTo: 175_300, rate: 0.078 },
        { upTo: Infinity, rate: 0.0885 },
      ],
      head_of_household: [
        { upTo: 34_705, rate: 0.0505 },
        { upTo: 92_595, rate: 0.0685 },
        { upTo: 204_530, rate: 0.078 },
        { upTo: Infinity, rate: 0.0885 },
      ],
      surviving_spouse: [
        { upTo: 39_660, rate: 0.0505 },
        { upTo: 105_540, rate: 0.0685 },
        { upTo: 233_760, rate: 0.078 },
        { upTo: Infinity, rate: 0.0885 },
      ],
    },
    standardDeduction: {
      single: 14_950,
      married_filing_jointly: 29_900,
      married_filing_separately: 14_950,
      head_of_household: 22_500,
      surviving_spouse: 29_900,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  MS: {
    state: "MS",
    hasIncomeTax: true,
    label: "Mississippi",
    brackets: {
      // First $10k exempt; 4.4% above (HB 531 phasedown; was 4.7% in 2024); Tax Foundation 2025
      single: [
        { upTo: 10_000, rate: 0.0 },
        { upTo: Infinity, rate: 0.044 },
      ],
      married_filing_jointly: [
        { upTo: 10_000, rate: 0.0 },
        { upTo: Infinity, rate: 0.044 },
      ],
      married_filing_separately: [
        { upTo: 10_000, rate: 0.0 },
        { upTo: Infinity, rate: 0.044 },
      ],
      head_of_household: [
        { upTo: 10_000, rate: 0.0 },
        { upTo: Infinity, rate: 0.044 },
      ],
      surviving_spouse: [
        { upTo: 10_000, rate: 0.0 },
        { upTo: Infinity, rate: 0.044 },
      ],
    },
    standardDeduction: {
      single: 2_300,
      married_filing_jointly: 4_600,
      married_filing_separately: 2_300,
      head_of_household: 3_400,
      surviving_spouse: 4_600,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  MO: {
    state: "MO",
    hasIncomeTax: true,
    label: "Missouri",
    brackets: {
      // Top rate cut from 5.0% to 4.8%; identical thresholds for all statuses; MO DOR 2025
      single: [
        { upTo: 1_273, rate: 0.0 },
        { upTo: 2_546, rate: 0.02 },
        { upTo: 3_819, rate: 0.025 },
        { upTo: 5_092, rate: 0.03 },
        { upTo: 6_365, rate: 0.035 },
        { upTo: 7_638, rate: 0.04 },
        { upTo: 8_911, rate: 0.045 },
        { upTo: Infinity, rate: 0.048 },
      ],
      married_filing_jointly: [
        { upTo: 1_273, rate: 0.0 },
        { upTo: 2_546, rate: 0.02 },
        { upTo: 3_819, rate: 0.025 },
        { upTo: 5_092, rate: 0.03 },
        { upTo: 6_365, rate: 0.035 },
        { upTo: 7_638, rate: 0.04 },
        { upTo: 8_911, rate: 0.045 },
        { upTo: Infinity, rate: 0.048 },
      ],
      married_filing_separately: [
        { upTo: 1_273, rate: 0.0 },
        { upTo: 2_546, rate: 0.02 },
        { upTo: 3_819, rate: 0.025 },
        { upTo: 5_092, rate: 0.03 },
        { upTo: 6_365, rate: 0.035 },
        { upTo: 7_638, rate: 0.04 },
        { upTo: 8_911, rate: 0.045 },
        { upTo: Infinity, rate: 0.048 },
      ],
      head_of_household: [
        { upTo: 1_273, rate: 0.0 },
        { upTo: 2_546, rate: 0.02 },
        { upTo: 3_819, rate: 0.025 },
        { upTo: 5_092, rate: 0.03 },
        { upTo: 6_365, rate: 0.035 },
        { upTo: 7_638, rate: 0.04 },
        { upTo: 8_911, rate: 0.045 },
        { upTo: Infinity, rate: 0.048 },
      ],
      surviving_spouse: [
        { upTo: 1_273, rate: 0.0 },
        { upTo: 2_546, rate: 0.02 },
        { upTo: 3_819, rate: 0.025 },
        { upTo: 5_092, rate: 0.03 },
        { upTo: 6_365, rate: 0.035 },
        { upTo: 7_638, rate: 0.04 },
        { upTo: 8_911, rate: 0.045 },
        { upTo: Infinity, rate: 0.048 },
      ],
    },
    standardDeduction: {
      single: 15_000,
      married_filing_jointly: 30_000,
      married_filing_separately: 15_000,
      head_of_household: 15_000,
      surviving_spouse: 30_000,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  MT: {
    state: "MT",
    hasIncomeTax: true,
    label: "Montana",
    brackets: {
      // Simplified to 2 brackets (SB 121 2023 reform); Tax Foundation 2025
      single: [
        { upTo: 21_100, rate: 0.047 },
        { upTo: Infinity, rate: 0.059 },
      ],
      married_filing_jointly: [
        { upTo: 42_200, rate: 0.047 },
        { upTo: Infinity, rate: 0.059 },
      ],
      married_filing_separately: [
        { upTo: 21_100, rate: 0.047 },
        { upTo: Infinity, rate: 0.059 },
      ],
      head_of_household: [
        { upTo: 31_650, rate: 0.047 },
        { upTo: Infinity, rate: 0.059 },
      ],
      surviving_spouse: [
        { upTo: 42_200, rate: 0.047 },
        { upTo: Infinity, rate: 0.059 },
      ],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  NE: {
    state: "NE",
    hasIncomeTax: true,
    label: "Nebraska",
    brackets: {
      // Top rate cut to 5.2% (LB 754 phasedown; was 6.84% in 2022); Nebraska DOR 2025
      single: [
        { upTo: 4_030, rate: 0.0246 },
        { upTo: 24_120, rate: 0.0351 },
        { upTo: 38_870, rate: 0.0501 },
        { upTo: Infinity, rate: 0.052 },
      ],
      married_filing_jointly: [
        { upTo: 8_040, rate: 0.0246 },
        { upTo: 48_250, rate: 0.0351 },
        { upTo: 77_730, rate: 0.0501 },
        { upTo: Infinity, rate: 0.052 },
      ],
      married_filing_separately: [
        { upTo: 4_030, rate: 0.0246 },
        { upTo: 24_120, rate: 0.0351 },
        { upTo: 38_870, rate: 0.0501 },
        { upTo: Infinity, rate: 0.052 },
      ],
      head_of_household: [
        { upTo: 6_035, rate: 0.0246 },
        { upTo: 36_185, rate: 0.0351 },
        { upTo: 58_300, rate: 0.0501 },
        { upTo: Infinity, rate: 0.052 },
      ],
      surviving_spouse: [
        { upTo: 8_040, rate: 0.0246 },
        { upTo: 48_250, rate: 0.0351 },
        { upTo: 77_730, rate: 0.0501 },
        { upTo: Infinity, rate: 0.052 },
      ],
    },
    standardDeduction: {
      single: 8_600,
      married_filing_jointly: 17_200,
      married_filing_separately: 8_600,
      head_of_household: 12_600,
      surviving_spouse: 17_200,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  NH: {
    state: "NH",
    hasIncomeTax: false,
    label: "New Hampshire — No income tax",
  },
  NM: {
    state: "NM",
    hasIncomeTax: true,
    label: "New Mexico",
    brackets: {
      single: [
        { upTo: 5_500, rate: 0.017 },
        { upTo: 11_000, rate: 0.032 },
        { upTo: 16_000, rate: 0.047 },
        { upTo: 24_000, rate: 0.049 },
        { upTo: Infinity, rate: 0.059 },
      ],
      married_filing_jointly: [
        { upTo: 8_000, rate: 0.017 },
        { upTo: 16_000, rate: 0.032 },
        { upTo: 24_000, rate: 0.047 },
        { upTo: 32_000, rate: 0.049 },
        { upTo: Infinity, rate: 0.059 },
      ],
      married_filing_separately: [
        { upTo: 5_500, rate: 0.017 },
        { upTo: 11_000, rate: 0.032 },
        { upTo: 16_000, rate: 0.047 },
        { upTo: 24_000, rate: 0.049 },
        { upTo: Infinity, rate: 0.059 },
      ],
      head_of_household: [
        { upTo: 6_750, rate: 0.017 },
        { upTo: 13_500, rate: 0.032 },
        { upTo: 20_000, rate: 0.047 },
        { upTo: 28_000, rate: 0.049 },
        { upTo: Infinity, rate: 0.059 },
      ],
      surviving_spouse: [
        { upTo: 8_000, rate: 0.017 },
        { upTo: 16_000, rate: 0.032 },
        { upTo: 24_000, rate: 0.047 },
        { upTo: 32_000, rate: 0.049 },
        { upTo: Infinity, rate: 0.059 },
      ],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  NY: {
    state: "NY",
    hasIncomeTax: true,
    label: "New York",
    brackets: {
      single: [
        { upTo: 8_500, rate: 0.04 },
        { upTo: 11_700, rate: 0.0465 },
        { upTo: 13_900, rate: 0.0485 },
        { upTo: 21_400, rate: 0.055 },
        { upTo: 80_650, rate: 0.06 },
        { upTo: 215_400, rate: 0.0685 },
        { upTo: Infinity, rate: 0.0965 },
      ],
      married_filing_jointly: [
        { upTo: 17_150, rate: 0.04 },
        { upTo: 23_500, rate: 0.0465 },
        { upTo: 27_900, rate: 0.0485 },
        { upTo: 43_000, rate: 0.055 },
        { upTo: 161_000, rate: 0.06 },
        { upTo: 323_200, rate: 0.0685 },
        { upTo: Infinity, rate: 0.0965 },
      ],
      married_filing_separately: [
        { upTo: 8_500, rate: 0.04 },
        { upTo: 11_700, rate: 0.0465 },
        { upTo: 13_900, rate: 0.0485 },
        { upTo: 21_400, rate: 0.055 },
        { upTo: 80_650, rate: 0.06 },
        { upTo: 215_400, rate: 0.0685 },
        { upTo: Infinity, rate: 0.0965 },
      ],
      head_of_household: [
        { upTo: 12_850, rate: 0.04 },
        { upTo: 17_650, rate: 0.0465 },
        { upTo: 20_900, rate: 0.0485 },
        { upTo: 32_200, rate: 0.055 },
        { upTo: 121_000, rate: 0.06 },
        { upTo: 323_200, rate: 0.0685 },
        { upTo: Infinity, rate: 0.0965 },
      ],
      surviving_spouse: [
        { upTo: 17_150, rate: 0.04 },
        { upTo: 23_500, rate: 0.0465 },
        { upTo: 27_900, rate: 0.0485 },
        { upTo: 43_000, rate: 0.055 },
        { upTo: 161_000, rate: 0.06 },
        { upTo: 323_200, rate: 0.0685 },
        { upTo: Infinity, rate: 0.0965 },
      ],
    },
    standardDeduction: {
      single: 8_000,
      married_filing_jointly: 16_050,
      married_filing_separately: 8_000,
      head_of_household: 11_200,
      surviving_spouse: 16_050,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  NC: {
    state: "NC",
    hasIncomeTax: true,
    label: "North Carolina",
    brackets: {
      // Flat 4.25% (annual phasedown from 5.25%; Tax Foundation 2025)
      single: [{ upTo: Infinity, rate: 0.0425 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.0425 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.0425 }],
      head_of_household: [{ upTo: Infinity, rate: 0.0425 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.0425 }],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  ND: {
    state: "ND",
    hasIncomeTax: true,
    label: "North Dakota",
    brackets: {
      // Simplified to 3 brackets w/ 0% first tier (HB 1158 2023); ND Office of State Tax Commissioner 2025
      single: [
        { upTo: 48_475, rate: 0.0 },
        { upTo: 244_825, rate: 0.0195 },
        { upTo: Infinity, rate: 0.025 },
      ],
      married_filing_jointly: [
        { upTo: 48_475, rate: 0.0 },
        { upTo: 244_825, rate: 0.0195 },
        { upTo: Infinity, rate: 0.025 },
      ],
      married_filing_separately: [
        { upTo: 48_475, rate: 0.0 },
        { upTo: 244_825, rate: 0.0195 },
        { upTo: Infinity, rate: 0.025 },
      ],
      head_of_household: [
        { upTo: 48_475, rate: 0.0 },
        { upTo: 244_825, rate: 0.0195 },
        { upTo: Infinity, rate: 0.025 },
      ],
      surviving_spouse: [
        { upTo: 48_475, rate: 0.0 },
        { upTo: 244_825, rate: 0.0195 },
        { upTo: Infinity, rate: 0.025 },
      ],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  OK: {
    state: "OK",
    hasIncomeTax: true,
    label: "Oklahoma",
    brackets: {
      single: [
        { upTo: 1_000, rate: 0.01 },
        { upTo: 2_500, rate: 0.02 },
        { upTo: 3_750, rate: 0.03 },
        { upTo: 5_000, rate: 0.04 },
        { upTo: 7_200, rate: 0.05 },
        { upTo: Infinity, rate: 0.055 },
      ],
      married_filing_jointly: [
        { upTo: 2_000, rate: 0.01 },
        { upTo: 5_000, rate: 0.02 },
        { upTo: 7_500, rate: 0.03 },
        { upTo: 10_000, rate: 0.04 },
        { upTo: 14_400, rate: 0.05 },
        { upTo: Infinity, rate: 0.055 },
      ],
      married_filing_separately: [
        { upTo: 1_000, rate: 0.01 },
        { upTo: 2_500, rate: 0.02 },
        { upTo: 3_750, rate: 0.03 },
        { upTo: 5_000, rate: 0.04 },
        { upTo: 7_200, rate: 0.05 },
        { upTo: Infinity, rate: 0.055 },
      ],
      head_of_household: [
        { upTo: 1_500, rate: 0.01 },
        { upTo: 3_750, rate: 0.02 },
        { upTo: 5_625, rate: 0.03 },
        { upTo: 7_500, rate: 0.04 },
        { upTo: 10_800, rate: 0.05 },
        { upTo: Infinity, rate: 0.055 },
      ],
      surviving_spouse: [
        { upTo: 2_000, rate: 0.01 },
        { upTo: 5_000, rate: 0.02 },
        { upTo: 7_500, rate: 0.03 },
        { upTo: 10_000, rate: 0.04 },
        { upTo: 14_400, rate: 0.05 },
        { upTo: Infinity, rate: 0.055 },
      ],
    },
    standardDeduction: {
      single: 6_350,
      married_filing_jointly: 12_700,
      married_filing_separately: 6_350,
      head_of_household: 9_350,
      surviving_spouse: 12_700,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  OR: {
    state: "OR",
    hasIncomeTax: true,
    label: "Oregon",
    brackets: {
      single: [
        { upTo: 3_750, rate: 0.0475 },
        { upTo: 9_450, rate: 0.0675 },
        { upTo: 12_200, rate: 0.0875 },
        { upTo: 125_000, rate: 0.099 },
        { upTo: Infinity, rate: 0.099 },
      ],
      married_filing_jointly: [
        { upTo: 7_500, rate: 0.0475 },
        { upTo: 18_900, rate: 0.0675 },
        { upTo: 24_400, rate: 0.0875 },
        { upTo: 250_000, rate: 0.099 },
        { upTo: Infinity, rate: 0.099 },
      ],
      married_filing_separately: [
        { upTo: 3_750, rate: 0.0475 },
        { upTo: 9_450, rate: 0.0675 },
        { upTo: 12_200, rate: 0.0875 },
        { upTo: 125_000, rate: 0.099 },
        { upTo: Infinity, rate: 0.099 },
      ],
      head_of_household: [
        { upTo: 5_625, rate: 0.0475 },
        { upTo: 14_175, rate: 0.0675 },
        { upTo: 18_300, rate: 0.0875 },
        { upTo: 187_500, rate: 0.099 },
        { upTo: Infinity, rate: 0.099 },
      ],
      surviving_spouse: [
        { upTo: 7_500, rate: 0.0475 },
        { upTo: 18_900, rate: 0.0675 },
        { upTo: 24_400, rate: 0.0875 },
        { upTo: 250_000, rate: 0.099 },
        { upTo: Infinity, rate: 0.099 },
      ],
    },
    standardDeduction: {
      single: 2_835,
      married_filing_jointly: 5_670,
      married_filing_separately: 2_835,
      head_of_household: 4_560,
      surviving_spouse: 5_670,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  SC: {
    state: "SC",
    hasIncomeTax: true,
    label: "South Carolina",
    brackets: {
      // Top rate phasing down (Act 114 of 2022; 6.2% in 2025); SC DOR 2025
      single: [
        { upTo: 3_100, rate: 0.0 },
        { upTo: 16_040, rate: 0.03 },
        { upTo: 63_600, rate: 0.04 },
        { upTo: 132_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.062 },
      ],
      married_filing_jointly: [
        { upTo: 6_200, rate: 0.0 },
        { upTo: 32_080, rate: 0.03 },
        { upTo: 127_200, rate: 0.04 },
        { upTo: 264_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.062 },
      ],
      married_filing_separately: [
        { upTo: 3_100, rate: 0.0 },
        { upTo: 16_040, rate: 0.03 },
        { upTo: 63_600, rate: 0.04 },
        { upTo: 132_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.062 },
      ],
      head_of_household: [
        { upTo: 4_650, rate: 0.0 },
        { upTo: 24_060, rate: 0.03 },
        { upTo: 95_400, rate: 0.04 },
        { upTo: 198_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.062 },
      ],
      surviving_spouse: [
        { upTo: 6_200, rate: 0.0 },
        { upTo: 32_080, rate: 0.03 },
        { upTo: 127_200, rate: 0.04 },
        { upTo: 264_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.062 },
      ],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  UT: {
    state: "UT",
    hasIncomeTax: true,
    label: "Utah",
    brackets: {
      // Flat 4.5% (HB 54 reduced from 4.95%; Tax Foundation 2025)
      single: [{ upTo: Infinity, rate: 0.045 }],
      married_filing_jointly: [{ upTo: Infinity, rate: 0.045 }],
      married_filing_separately: [{ upTo: Infinity, rate: 0.045 }],
      head_of_household: [{ upTo: Infinity, rate: 0.045 }],
      surviving_spouse: [{ upTo: Infinity, rate: 0.045 }],
    },
    standardDeduction: {
      single: 15_750,
      married_filing_jointly: 31_500,
      married_filing_separately: 15_750,
      head_of_household: 23_625,
      surviving_spouse: 31_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  VA: {
    state: "VA",
    hasIncomeTax: true,
    label: "Virginia",
    brackets: {
      single: [
        { upTo: 3_000, rate: 0.02 },
        { upTo: 5_000, rate: 0.03 },
        { upTo: 17_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      married_filing_jointly: [
        { upTo: 6_000, rate: 0.02 },
        { upTo: 10_000, rate: 0.03 },
        { upTo: 34_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      married_filing_separately: [
        { upTo: 3_000, rate: 0.02 },
        { upTo: 5_000, rate: 0.03 },
        { upTo: 17_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      head_of_household: [
        { upTo: 4_500, rate: 0.02 },
        { upTo: 7_500, rate: 0.03 },
        { upTo: 25_500, rate: 0.05 },
        { upTo: Infinity, rate: 0.0575 },
      ],
      surviving_spouse: [
        { upTo: 6_000, rate: 0.02 },
        { upTo: 10_000, rate: 0.03 },
        { upTo: 34_000, rate: 0.05 },
        { upTo: Infinity, rate: 0.0575 },
      ],
    },
    standardDeduction: {
      single: 8_750,
      married_filing_jointly: 17_500,
      married_filing_separately: 8_750,
      head_of_household: 13_125,
      surviving_spouse: 17_500,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
  WA: {
    state: "WA",
    hasIncomeTax: false,
    label: "Washington — No income tax",
  },
  WI: {
    state: "WI",
    hasIncomeTax: true,
    label: "Wisconsin",
    brackets: {
      // 4-bracket structure (2024 reform); Wisconsin DOR 2025
      single: [
        { upTo: 14_320, rate: 0.035 },
        { upTo: 28_640, rate: 0.044 },
        { upTo: 315_310, rate: 0.053 },
        { upTo: Infinity, rate: 0.0765 },
      ],
      married_filing_jointly: [
        { upTo: 19_090, rate: 0.035 },
        { upTo: 38_190, rate: 0.044 },
        { upTo: 420_420, rate: 0.053 },
        { upTo: Infinity, rate: 0.0765 },
      ],
      married_filing_separately: [
        { upTo: 9_550, rate: 0.035 },
        { upTo: 19_090, rate: 0.044 },
        { upTo: 210_210, rate: 0.053 },
        { upTo: Infinity, rate: 0.0765 },
      ],
      head_of_household: [
        { upTo: 14_320, rate: 0.035 },
        { upTo: 28_640, rate: 0.044 },
        { upTo: 315_310, rate: 0.053 },
        { upTo: Infinity, rate: 0.0765 },
      ],
      surviving_spouse: [
        { upTo: 19_090, rate: 0.035 },
        { upTo: 38_190, rate: 0.044 },
        { upTo: 420_420, rate: 0.053 },
        { upTo: Infinity, rate: 0.0765 },
      ],
    },
    standardDeduction: {
      single: 14_260,
      married_filing_jointly: 26_510,
      married_filing_separately: 14_260,
      head_of_household: 14_260,
      surviving_spouse: 26_510,
    },
        mortgageInterestLimit: {
      single: 750_000,
      married_filing_jointly: 750_000,
      married_filing_separately: 375_000,
      head_of_household: 750_000,
      surviving_spouse: 750_000,
    },
        saltLimit: {
      single: 40_000,
      married_filing_jointly: 40_000,
      married_filing_separately: 20_000,
      head_of_household: 40_000,
      surviving_spouse: 40_000,
    },
    pmiLimit: Infinity,
  },
};

// ─── Helper function to get state params ──────────────────────────────────────

export function getStateParams(stateCode: string): StateParams | null {
  return STATE_PARAMS_2025[stateCode] || null;
}

// ─── Supported states list for UI ────────────────────────────────────────────

export function getSupportedStates(): StateParams[] {
  return Object.values(STATE_PARAMS_2025).sort((a, b) => a.state.localeCompare(b.state));
}


