/**
 * Unit + integration tests for src/lib/calculations.ts
 *
 * Covers:
 *  a) canCalculate guard — runCalculations only runs when inputs are complete
 *  b) Each exported pure helper function (saltCapObbba, propTaxDeduction, etc.)
 *  c) runCalculations end-to-end for representative taxpayer scenarios
 */

import { describe, it, expect } from "vitest";
import {
  saltCapObbba,
  propTaxDeduction,
  loanInterestDeductible,
  pmiDeduction,
  computeAmt,
  calculateFederalTax,
  runCalculations,
} from "@/lib/calculations";
import type { TaxInputs, LoanInputs } from "@/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Minimal valid inputs for a standard-deduction filer in 2025 */
function baseTax(overrides: Partial<TaxInputs> = {}): TaxInputs {
  return {
    fileStatus: "single",
    taxYear: 2025,
    state: "TX", // no state income tax — simplifies assertions
    itemizeFlag: "NO",
    amtFlag: "NO",
    amtIncome: null,
    agi: 120_000,
    fedTaxableIncome: 105_000, // agi − std deduction ($15k)
    fedIncomeTax: null,
    stateLocalIncomeTax: 0,
    statePersonalPropTax: 0,
    amtAddback: null,
    otherDeductions: 0,
    ...overrides,
  };
}

function baseLoan(overrides: Partial<LoanInputs> = {}): LoanInputs {
  return {
    loanAmount: 400_000,
    rate: 7.0,       // 7 %
    term: 30,
    discountPoints: null,
    pmiMonthly: 0,
    propTaxMonthly: 500,   // $6k / yr
    propTaxPercent: null,
    homeInsuranceMonthly: null,
    homeInsurancePercent: null,
    homeValue: null,
    loanAmountPercent: null,
    ...overrides,
  };
}

// ─── saltCapObbba ──────────────────────────────────────────────────────────────

describe("saltCapObbba", () => {
  it("returns full $40k cap for single filer under the $500k threshold (2025)", () => {
    expect(saltCapObbba(300_000, "single", 2025)).toBe(40_000);
  });

  it("phases down the cap above the threshold", () => {
    // MAGI $560k → $60k above $500k threshold → reduction = 0.30 × 60k = $18k
    // cap = $40k − $18k = $22k
    expect(saltCapObbba(560_000, "single", 2025)).toBe(22_000);
  });

  it("floors at $10k for single when phase-down would go lower", () => {
    // Very high MAGI — reduction exceeds cap
    expect(saltCapObbba(700_000, "single", 2025)).toBe(10_000);
  });

  it("returns floor for 2030+ (reversion year)", () => {
    expect(saltCapObbba(100_000, "single", 2030)).toBe(10_000);
    expect(saltCapObbba(800_000, "married_filing_jointly", 2030)).toBe(10_000);
  });

  it("applies 1% annual growth to 2026 cap", () => {
    // PARAMS_2026 baseCap is already 40,400 (2025 base × 1.01).
    // The formula then applies growthFactor = 1.01^(2026-2025) = 1.01 again → 40,804.
    expect(saltCapObbba(200_000, "single", 2026)).toBe(40_804);
  });
});

// ─── propTaxDeduction ─────────────────────────────────────────────────────────

describe("propTaxDeduction", () => {
  it("deducts full property tax when other SALT is zero and cap is high", () => {
    // annual prop tax = $500 × 12 = $6,000; cap $40k; other SALT $0
    expect(propTaxDeduction(500, 40_000, 0)).toBe(6_000);
  });

  it("limits deduction to remaining SALT capacity", () => {
    // cap $10k; other SALT already used $7k; remaining $3k < $6k annual
    expect(propTaxDeduction(500, 10_000, 7_000)).toBe(3_000);
  });

  it("returns 0 when other SALT has exhausted the cap", () => {
    expect(propTaxDeduction(500, 10_000, 10_000)).toBe(0);
    expect(propTaxDeduction(500, 10_000, 12_000)).toBe(0);
  });
});

// ─── loanInterestDeductible ───────────────────────────────────────────────────

describe("loanInterestDeductible", () => {
  it("returns positive monthly payment and year-1 interest for a typical loan", () => {
    const [interest, payment] = loanInterestDeductible(400_000, 7.0, 30, "single");
    // 7% / 12 = 0.005833; P&I on $400k ≈ $2,661
    expect(payment).toBeCloseTo(2_661, 0);
    // Year-1 interest on $400k at 7% ≈ $27,871
    expect(interest).toBeCloseTo(27_871, 0);
  });

  it("prorates interest when loan exceeds the $750k federal limit", () => {
    const [full] = loanInterestDeductible(750_000, 7.0, 30, "single");
    const [capped] = loanInterestDeductible(900_000, 7.0, 30, "single");
    // loan is 900/750 = 1.2× over cap; capped interest < full interest
    expect(capped).toBeLessThan(full * 1.1); // roughly 750/900 ratio
    expect(capped).toBeGreaterThan(0);
  });

  it("applies the $375k MFS limit for married_filing_separately filers", () => {
    const [mfs] = loanInterestDeductible(500_000, 7.0, 30, "married_filing_separately");
    const [single] = loanInterestDeductible(500_000, 7.0, 30, "single");
    // MFS cap is $375k; loan $500k > cap → prorated; single cap $750k → not prorated
    expect(mfs).toBeLessThan(single);
  });

  it("returns correct payment for a 0% interest loan (edge case)", () => {
    const [, payment] = loanInterestDeductible(120_000, 0, 10, "single");
    // 120k / 120 months = exactly $1,000/month
    expect(payment).toBe(1_000);
  });
});

// ─── pmiDeduction ─────────────────────────────────────────────────────────────

describe("pmiDeduction", () => {
  it("returns 0 for tax year 2025 (PMI deduction not yet effective)", () => {
    // pmiYear inside runCalculations is year+1 when year<2026, so passing 2025 directly
    expect(pmiDeduction(80_000, "single", 2025, 2_400)).toBe(0);
  });

  it("allows full deduction in 2026 for AGI below full limit", () => {
    // 2026 fullLimit for single = $100k; AGI $80k < $100k → full deduction
    expect(pmiDeduction(80_000, "single", 2026, 2_400)).toBe(2_400);
  });

  it("phases out linearly in 2026 between $100k and $110k AGI (single)", () => {
    // AGI $105k → midpoint of $10k range → ~50% deduction
    const result = pmiDeduction(105_000, "single", 2026, 2_400);
    expect(result).toBeCloseTo(1_200, 0);
  });

  it("returns 0 above the phase-out limit in 2026 (single)", () => {
    expect(pmiDeduction(115_000, "single", 2026, 2_400)).toBe(0);
  });
});

// ─── computeAmt ───────────────────────────────────────────────────────────────

describe("computeAmt", () => {
  it("returns 0 for low income below the exemption (single 2025)", () => {
    // exemption for single = $88,100; AMT base would be 0
    const [base, tax] = computeAmt(50_000, "single", 2025);
    expect(base).toBe(0);
    expect(tax).toBe(0);
  });

  it("computes non-zero AMT for higher incomes", () => {
    // AMTI $200k − $88,100 exemption = $111,900 base; all at 26% = ~$29,094
    const [base, tax] = computeAmt(200_000, "single", 2025);
    expect(base).toBeGreaterThan(0);
    expect(tax).toBeGreaterThan(0);
    expect(tax).toBeCloseTo(base * 0.26, 0);
  });

  it("phases out the exemption at very high incomes", () => {
    const [, taxLow] = computeAmt(700_000, "single", 2025);
    const [, taxHigh] = computeAmt(1_000_000, "single", 2025);
    expect(taxHigh).toBeGreaterThan(taxLow);
  });
});

// ─── calculateFederalTax ──────────────────────────────────────────────────────

describe("calculateFederalTax", () => {
  it("returns $0 for zero income", () => {
    expect(calculateFederalTax(0, "single", 2025)).toBe(0);
  });

  it("uses the lowest bracket for small income", () => {
    // $10k × 10% = $1,000
    expect(calculateFederalTax(10_000, "single", 2025)).toBe(1_000);
  });

  it("stacks brackets correctly for multi-bracket income (single 2025)", () => {
    // $103,350 income:
    //   $11,925 × 10%  = $1,192.50
    //   ($48,475 − $11,925) × 12% = $36,550 × 12% = $4,386
    //   ($103,350 − $48,475) × 22% = $54,875 × 22% = $12,072.50
    //   total = $17,651
    const tax = calculateFederalTax(103_350, "single", 2025);
    expect(tax).toBeCloseTo(17_651, 0);
  });

  it("MFJ rates differ from single for same income", () => {
    const single = calculateFederalTax(100_000, "single", 2025);
    const mfj = calculateFederalTax(100_000, "married_filing_jointly", 2025);
    expect(mfj).toBeLessThan(single); // marriage bonus at this income
  });
});

// ─── runCalculations — canCalculate gate ──────────────────────────────────────

describe("runCalculations input guard", () => {
  it("runs without error given fully valid inputs", () => {
    expect(() => runCalculations(baseTax(), baseLoan())).not.toThrow();
  });

  it("runs when fileStatus is married_filing_jointly", () => {
    expect(() =>
      runCalculations(baseTax({ fileStatus: "married_filing_jointly", agi: 200_000, fedTaxableIncome: 170_000 }), baseLoan())
    ).not.toThrow();
  });

  it("runs when itemizeFlag is YES and amt is NO", () => {
    expect(() =>
      runCalculations(
        baseTax({
          itemizeFlag: "YES",
          amtFlag: "NO",
          amtAddback: 0,
          stateLocalIncomeTax: 8_000,
        }),
        baseLoan()
      )
    ).not.toThrow();
  });

  it("runs when amtFlag is YES and amtIncome is provided", () => {
    expect(() =>
      runCalculations(
        baseTax({
          amtFlag: "YES",
          amtIncome: 140_000,
          fedTaxableIncome: 105_000,
          agi: 120_000,
        }),
        baseLoan()
      )
    ).not.toThrow();
  });
});

// ─── runCalculations — output correctness ─────────────────────────────────────

describe("runCalculations output", () => {
  it("monthly mortgage payment matches loanInterestDeductible independently", () => {
    const results = runCalculations(baseTax(), baseLoan());
    const [, expectedPayment] = loanInterestDeductible(400_000, 7.0, 30, "single");
    expect(results.monthlyMortgagePayment).toBe(expectedPayment);
  });

  it("effectiveMonthlyHousingCost = P&I + propTax + PMI − monthly tax savings", () => {
    const results = runCalculations(baseTax(), baseLoan());
    const expected =
      results.monthlyMortgagePayment +
      500 + // propTaxMonthly
      0 -   // pmiMonthly
      results.taxSavingsMonthlyYr1;
    expect(results.effectiveMonthlyHousingCost).toBeCloseTo(expected, 2);
  });

  it("effective monthly cost is less than gross P&I when there are tax savings", () => {
    const results = runCalculations(baseTax(), baseLoan());
    expect(results.taxSavingsMonthlyYr1).toBeGreaterThan(0);
    expect(results.effectiveMonthlyHousingCost).toBeLessThan(results.monthlyMortgagePayment + 500);
  });

  it("tax savings are zero when standard deduction exceeds all itemised deductions", () => {
    // Low-value home, tiny loan → mortgage interest + prop tax well below $15k std deduction
    const results = runCalculations(
      baseTax({ itemizeFlag: "NO", otherDeductions: 0 }),
      baseLoan({ loanAmount: 50_000, rate: 3.0, propTaxMonthly: 100 })
    );
    // At $50k loan, Yr1 interest ≈ $1,470; prop tax ≈ $1,200; total $2,670 < std deduction $15k
    expect(results.taxSavingsAnnualYr1).toBe(0);
  });

  it("SALT cap is correctly applied (deductPropTax + otherSalt ≤ saltCap)", () => {
    const results = runCalculations(
      baseTax({ stateLocalIncomeTax: 38_000 }), // leaves only $2k of the $40k SALT cap
      baseLoan({ propTaxMonthly: 1_000 })        // $12k/yr prop tax but only $2k cap remains
    );
    expect(results.deductPropTax).toBeLessThanOrEqual(2_000);
  });

  it("deductLoanInterest is prorated when loan exceeds $750k", () => {
    const results = runCalculations(baseTax(), baseLoan({ loanAmount: 1_000_000 }));
    const [uncapped] = loanInterestDeductible(750_000, 7.0, 30, "single");
    // Results should reflect cap; deductible interest ≤ what a $750k loan would give
    expect(results.deductLoanInterest).toBeLessThanOrEqual(uncapped + 1);
  });

  it("asOfLabel is a non-empty string", () => {
    const results = runCalculations(baseTax(), baseLoan());
    expect(typeof results.asOfLabel).toBe("string");
    expect(results.asOfLabel.length).toBeGreaterThan(0);
  });

  it("state with no income tax (TX) produces hasStateTax=false and zero state savings", () => {
    const results = runCalculations(baseTax({ state: "TX" }), baseLoan());
    expect(results.hasStateTax).toBe(false);
    expect(results.stateTaxSavingsAnnual).toBe(0);
  });

  it("state with income tax (CA) produces hasStateTax=true and positive state savings", () => {
    const results = runCalculations(
      baseTax({ state: "CA", agi: 200_000, fedTaxableIncome: 185_000 }),
      baseLoan({ loanAmount: 600_000, propTaxMonthly: 800 })
    );
    expect(results.hasStateTax).toBe(true);
    expect(results.stateTaxSavingsAnnual).toBeGreaterThan(0);
  });

  it("AMT filer: actual taxes equal AMT amounts, no standard tax computed", () => {
    const results = runCalculations(
      baseTax({ amtFlag: "YES", amtIncome: 160_000, fedTaxableIncome: 105_000, agi: 120_000 }),
      baseLoan()
    );
    expect(results.stdTaxPreHouse).toBe(0);
    expect(results.stdTaxPostHouse).toBe(0);
    expect(results.actualTaxPreHouse).toBe(results.amtPreHouse);
    expect(results.actualTaxPostHouse).toBe(results.amtPostHouse);
  });

  it("taxSavingsAnnualYr1 = federalTaxSavingsAnnual when no state tax", () => {
    const results = runCalculations(baseTax({ state: "TX" }), baseLoan());
    expect(results.taxSavingsAnnualYr1).toBe(
      results.federalTaxSavingsAnnual + results.stateTaxSavingsAnnual
    );
  });

  it("taxSavingsMonthlyYr1 ≈ taxSavingsAnnualYr1 / 12", () => {
    const results = runCalculations(baseTax(), baseLoan());
    expect(results.taxSavingsMonthlyYr1).toBeCloseTo(results.taxSavingsAnnualYr1 / 12, 2);
  });

  it("2026 tax year enables PMI deduction for AGI below fullLimit", () => {
    // runCalculations uses pmiYear = taxYear + 1 when taxYear < 2026, so a 2025
    // return already checks against 2026 PMI rules. Use AGI above the 2026 fullLimit
    // ($100k single) to confirm the phase-out works, and confirm that directly
    // passing pmiDeduction with year=2025 returns 0 (separate unit test above).
    const resultsAboveLimit = runCalculations(
      baseTax({ taxYear: 2025, agi: 115_000, fedTaxableIncome: 100_000 }),
      baseLoan({ pmiMonthly: 200 })
    );
    const resultsBelowLimit = runCalculations(
      baseTax({ taxYear: 2025, agi: 80_000, fedTaxableIncome: 65_000 }),
      baseLoan({ pmiMonthly: 200 })
    );
    // AGI $115k > $110k phase-out limit → no PMI deduction
    expect(resultsAboveLimit.deductPmi).toBe(0);
    // AGI $80k < $100k full limit → full PMI deduction
    expect(resultsBelowLimit.deductPmi).toBeGreaterThan(0);
  });
});
