/**
 * calculations.ts
 * Pure TypeScript ports of the six original Python calc modules.
 * All functions accept explicit year/status params and call getTaxParams(year)
 * so they stay in sync with the single federal-tax-parameters source of truth.
 *
 * Ported from:
 *   calc_salt_cap.py, calc_deduct_prop_tax.py, calc_deduct_loan_interest.py,
 *   calc_deduct_pmi.py, calc_AMT.py, calc_tax.py
 */

import { getTaxParams } from "@/lib/federal-tax-parameters";
import { getStateParams } from "@/lib/state-tax-parameters";
import type { FilingStatus, TaxInputs, LoanInputs, CalculationResults } from "@/types";

// ─── 1. SALT cap (OBBBA § 70201) ─────────────────────────────────────────────
/**
 * Returns the maximum allowable SALT deduction for a given taxpayer/year.
 * Implements the OBBBA phase-down: 30% of MAGI above threshold, floored at
 * the statutory floor; 1% annual growth on cap & threshold 2026-2029;
 * reverts to floor in 2030+.
 *
 * Source: One Big Beautiful Bill Act § 70201; IRC § 164(b)(6)
 */
export function saltCapObbba(
  magi: number,
  filingStatus: FilingStatus,
  year: number
): number {
  const p = getTaxParams(year);
  const { baseCap, floor, threshold, phaseDownRate, annualGrowthRate, reversionYear } = p.salt;

  // 2030+: flat floor
  if (year >= reversionYear) return floor[filingStatus];

  // Apply 1% annual growth for 2026-2029
  const yearsAfterBase = Math.max(0, year - 2025);
  const growthFactor = Math.pow(1 + annualGrowthRate, yearsAfterBase);
  const adjustedCap = baseCap[filingStatus] * growthFactor;
  const adjustedThreshold = threshold[filingStatus] * growthFactor;

  // Phase-down: 30% of excess MAGI above threshold
  const excessIncome = Math.max(0, magi - adjustedThreshold);
  const reduction = phaseDownRate * excessIncome;
  const reducedCap = Math.max(floor[filingStatus], adjustedCap - reduction);

  return Math.round(reducedCap * 100) / 100;
}

/**
 * Applies federal SALT phaseout logic to a base limit (like mortgage interest limit).
 * Used for state saltLimit phaseout.
 */
export function applySaltPhaseout(
  baseLimit: number,
  magi: number,
  filingStatus: FilingStatus,
  year: number
): number {
  const p = getTaxParams(year);
  const { threshold, phaseDownRate, annualGrowthRate, reversionYear } = p.salt;

  // 2030+: flat floor (but since we're using mortgage limit as base, use 0 as floor)
  if (year >= reversionYear) return baseLimit; // No phaseout after reversion

  // Apply 1% annual growth for 2026-2029 to threshold
  const yearsAfterBase = Math.max(0, year - 2025);
  const growthFactor = Math.pow(1 + annualGrowthRate, yearsAfterBase);
  const adjustedThreshold = threshold[filingStatus] * growthFactor;

  // Phase-down: 30% of excess MAGI above threshold
  const excessIncome = Math.max(0, magi - adjustedThreshold);
  const reduction = phaseDownRate * excessIncome;
  const reducedLimit = Math.max(0, baseLimit - reduction);

  return Math.round(reducedLimit * 100) / 100;
}

// ─── 2. Property tax deduction ────────────────────────────────────────────────
/**
 * Returns the deductible portion of property tax for the subject property.
 * The SALT bucket is shared; other SALT already paid consumes capacity first.
 *
 * propTaxMonthly: monthly property tax for the new home (converted to annual)
 * saltCapAllowable: output of saltCapObbba()
 * otherSaltPaid: state income tax + state personal property tax (already paid)
 *
 * Source: IRC § 164(a)(1), (b)(6); OBBBA § 70201
 */
export function propTaxDeduction(
  propTaxMonthly: number,
  saltCapAllowable: number,
  otherSaltPaid: number
): number {
  const annualPropTax = propTaxMonthly * 12;
  if (otherSaltPaid >= saltCapAllowable) return 0;
  const remaining = saltCapAllowable - otherSaltPaid;
  return Math.min(annualPropTax, remaining);
}

// ─── 3. Loan interest deduction + monthly payment ─────────────────────────────
/**
 * Calculates Year-1 deductible mortgage interest and the monthly P&I payment.
 * Applies the $750k / $375k (MFS) acquisition debt limit.
 *
 * Returns: [yr1DeductibleInterest, monthlyPayment]
 *
 * Source: IRC § 163(h)(3)(B); IRS Pub. 936
 */
export function loanInterestDeductible(
  loanAmount: number,
  annualRate: number, // e.g. 6.5 for 6.5%
  termYears: number,
  filingStatus: FilingStatus
): [number, number] {
  const monthlyRate = annualRate / 100 / 12;
  const months = termYears * 12;

  // Monthly P&I payment (standard amortisation formula)
  let monthlyPayment: number;
  if (monthlyRate === 0) {
    monthlyPayment = loanAmount / months;
  } else {
    monthlyPayment =
      (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
      (Math.pow(1 + monthlyRate, months) - 1);
  }

  // Compute Year-1 interest by amortising month by month
  let balance = loanAmount;
  let totalInterestYr1 = 0;
  for (let i = 0; i < 12; i++) {
    const interestThisMonth = balance * monthlyRate;
    const principalThisMonth = monthlyPayment - interestThisMonth;
    totalInterestYr1 += interestThisMonth;
    balance -= principalThisMonth;
  }

  // Apply acquisition debt cap (IRC § 163(h)(3)(B))
  const p = getTaxParams(2025); // cap is not year-adjusted; use constant
  const debtLimit =
    filingStatus === "married_filing_separately"
      ? p.mortgageInterest.limitMFS
      : p.mortgageInterest.limit;

  const yr1DeductibleInterest =
    loanAmount > debtLimit
      ? (debtLimit / loanAmount) * totalInterestYr1
      : totalInterestYr1;

  return [
    Math.round(yr1DeductibleInterest * 100) / 100,
    Math.round(monthlyPayment * 100) / 100,
  ];
}

/**
 * Calculates Year-1 mortgage interest without federal acquisition debt cap.
 * Used for state tax calculations where states may allow unlimited deductions.
 *
 * Returns: [yr1FullInterest, monthlyPayment]
 */
export function loanInterestFull(
  loanAmount: number,
  annualRate: number,
  termYears: number
): [number, number] {
  const monthlyRate = annualRate / 100 / 12;
  const months = termYears * 12;

  // Monthly P&I payment (standard amortisation formula)
  let monthlyPayment: number;
  if (monthlyRate === 0) {
    monthlyPayment = loanAmount / months;
  } else {
    monthlyPayment =
      (loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
      (Math.pow(1 + monthlyRate, months) - 1);
  }

  // Compute Year-1 interest by amortising month by month
  let balance = loanAmount;
  let totalInterestYr1 = 0;
  for (let i = 0; i < 12; i++) {
    const interestThisMonth = balance * monthlyRate;
    const principalThisMonth = monthlyPayment - interestThisMonth;
    totalInterestYr1 += interestThisMonth;
    balance -= principalThisMonth;
  }

  return [
    Math.round(totalInterestYr1 * 100) / 100,
    Math.round(monthlyPayment * 100) / 100,
  ];
}

// ─── 4. PMI deduction ─────────────────────────────────────────────────────────
/**
 * Returns the deductible portion of PMI premiums under OBBBA § 70203.
 * Deduction is unavailable before 2026. Linear phase-out between
 * fullLimit (full deduction) and phaseoutLimit (no deduction).
 *
 * totalPmiAnnual: total annual PMI paid (monthly × 12)
 *
 * Source: IRC § 163(h)(3)(E) (reinstated by OBBBA § 70203)
 */
export function pmiDeduction(
  agi: number,
  filingStatus: FilingStatus,
  year: number,
  totalPmiAnnual: number
): number {
  const p = getTaxParams(year);
  if (year < p.pmi.effectiveYear) return 0;

  const fullLimit = p.pmi.fullLimit[filingStatus];
  const phaseoutLimit = p.pmi.phaseoutLimit[filingStatus];

  // Edge case: if both limits are 0 (year with no deduction) return 0
  if (fullLimit === 0 && phaseoutLimit === 0) return 0;

  if (agi <= fullLimit) return totalPmiAnnual;
  if (agi >= phaseoutLimit) return 0;

  // Linear phase-out
  const reductionFraction = (phaseoutLimit - agi) / (phaseoutLimit - fullLimit);
  return Math.round(totalPmiAnnual * reductionFraction * 100) / 100;
}

// ─── 5. AMT ───────────────────────────────────────────────────────────────────
/**
 * Computes the tentative minimum tax (AMT) for a given AMT income (AMTI).
 * Returns [amtBase, amtTax].
 *
 * amtIncome: AMTI (already includes add-backs like SALT)
 *
 * Source: IRC §§ 55-57; IRS Form 6251; IRS Rev. Proc. 2024-40
 */
export function computeAmt(
  amtIncome: number,
  filingStatus: FilingStatus,
  year: number
): [number, number] {
  const p = getTaxParams(year);
  const { exemption, phaseOutStart, phaseOutRate, threshold26, rates } = p.amt;

  // Phase-out of exemption (IRC § 55(d)(3))
  let adjustedExemption = exemption[filingStatus];
  if (amtIncome > phaseOutStart[filingStatus]) {
    const reduction = phaseOutRate * (amtIncome - phaseOutStart[filingStatus]);
    adjustedExemption = Math.max(0, adjustedExemption - reduction);
  }

  // AMT base (AMTI minus exemption)
  const amtBase = Math.max(0, amtIncome - adjustedExemption);

  // Tentative minimum tax: 26% up to threshold_26, 28% above
  const thresh = threshold26[filingStatus];
  let amtTax: number;
  if (amtBase <= thresh) {
    amtTax = amtBase * rates.low;
  } else {
    amtTax = thresh * rates.low + (amtBase - thresh) * rates.high;
  }

  return [
    Math.round(amtBase * 100) / 100,
    Math.round(amtTax * 100) / 100,
  ];
}

/**
 * Computes state-level tentative minimum tax.
 * Uses state-specific exemption/phase-out thresholds when defined (CA, MN, CT);
 * falls back to federal AMT exemption values for states that piggyback on federal AMTI (CO).
 */
export function computeStateAmt(
  amtIncome: number,
  filingStatus: FilingStatus,
  year: number,
  stateCode: string
): [number, number] {
  const stateParams = getStateParams(stateCode);
  const amtParams = stateParams?.amt;
  if (!amtParams?.rate) return [0, 0];

  const { rate } = amtParams;
  const phaseOutRate = 0.25;

  let baseExemption: number;
  let phaseOutStart: number;

  if (amtParams.exemption && amtParams.phaseOutThreshold) {
    baseExemption = amtParams.exemption[filingStatus];
    phaseOutStart = amtParams.phaseOutThreshold[filingStatus];
  } else {
    const p = getTaxParams(year);
    baseExemption = p.amt.exemption[filingStatus];
    phaseOutStart = p.amt.phaseOutStart[filingStatus];
  }

  let adjustedExemption = baseExemption;
  if (amtIncome > phaseOutStart) {
    const reduction = phaseOutRate * (amtIncome - phaseOutStart);
    adjustedExemption = Math.max(0, adjustedExemption - reduction);
  }

  const amtBase = Math.max(0, amtIncome - adjustedExemption);
  const amtTax = amtBase * rate;

  return [Math.round(amtBase * 100) / 100, Math.round(amtTax * 100) / 100];
}

// ─── 6. Federal income tax (bracket progression) ──────────────────────────────
/**
 * Computes regular federal income tax using bracket progression.
 *
 * Source: IRC § 1; IRS Rev. Proc. 2024-40
 */
export function calculateFederalTax(
  taxableIncome: number,
  filingStatus: FilingStatus,
  year: number
): number {
  const p = getTaxParams(year);
  const brackets = p.brackets[filingStatus];
  if (!brackets) throw new Error(`No brackets for ${filingStatus} in ${year}`);

  let taxDue = 0;
  let prevUpTo = 0;

  for (const { upTo, rate } of brackets) {
    if (taxableIncome <= prevUpTo) break;
    const taxableInBracket = Math.min(taxableIncome, upTo) - prevUpTo;
    taxDue += taxableInBracket * rate;
    prevUpTo = upTo;
    if (upTo === Infinity) break;
  }

  return Math.round(taxDue * 100) / 100;
}

// ─── 6.5. State income tax ─────────────────────────────────────────────────────
/**
 * Computes state income tax using bracket progression.
 * Returns 0 if state has no income tax.
 *
 * Source: Individual state tax agencies
 */
export function calculateStateIncomeTax(
  taxableIncome: number,
  filingStatus: FilingStatus,
  stateCode: string
): number {
  const stateParams = getStateParams(stateCode);
  if (!stateParams || !stateParams.hasIncomeTax || !stateParams.brackets) return 0;

  const brackets = stateParams.brackets[filingStatus];
  if (!brackets) return 0;

  let taxDue = 0;
  let prevUpTo = 0;

  for (const { upTo, rate } of brackets) {
    if (taxableIncome <= prevUpTo) break;
    const taxableInBracket = Math.min(taxableIncome, upTo) - prevUpTo;
    taxDue += taxableInBracket * rate;
    prevUpTo = upTo;
    if (upTo === Infinity) break;
  }

  return Math.round(taxDue * 100) / 100;
}

// ─── 6.6. State deductions for homeowner ───────────────────────────────────────
/**
 * Calculates the total state deductions available to the homeowner.
 * These are: mortgage interest + property tax + PMI (state limits apply).
 */
export function stateHomeownerDeductions(
  deductLoanInterest: number,
  deductPropTax: number,
  deductPmi: number,
  stateCode: string,
  filingStatus: FilingStatus
): number {
  const stateParams = getStateParams(stateCode);
  if (!stateParams || !stateParams.hasIncomeTax) return 0;

  let totalDeductions = deductLoanInterest + deductPropTax + deductPmi;

  // Apply state-specific mortgage interest limit if any
  if (stateParams.mortgageInterestLimit) {
    const limit = typeof stateParams.mortgageInterestLimit === 'object' 
      ? stateParams.mortgageInterestLimit[filingStatus] 
      : stateParams.mortgageInterestLimit;
    if (limit && limit !== Infinity) {
      // For backward compatibility, apply mortgage interest limit to total
      totalDeductions = Math.min(totalDeductions, limit);
    }
  }

  return Math.round(totalDeductions * 100) / 100;
}

// ─── 7. Full pipeline ─────────────────────────────────────────────────────────
/**
 * Runs all calculations end-to-end given validated TaxInputs + LoanInputs.
 * This mirrors the logic in app.py /calculate route, fully ported to TypeScript.
 *
 * Returns a CalculationResults object ready to display.
 */
export function runCalculations(
  tax: TaxInputs,
  loan: LoanInputs
): CalculationResults {
  const year = tax.taxYear;
  const status = tax.fileStatus as FilingStatus;
  const p = getTaxParams(year);

  // ── Loan: monthly payment + Yr1 deductible interest ──────────────────────
  const [deductLoanInterest, monthlyMortgagePayment] = loanInterestDeductible(
    loan.loanAmount!,
    loan.rate!,
    loan.term!,
    status
  );

  // ── SALT cap ──────────────────────────────────────────────────────────────
  // Note: code uses AGI as proxy for MAGI (same approximation as Python app)
  const effectiveAgi =
    tax.amtFlag === "YES"
      ? tax.amtIncome! // AMT filers: use AMTI as AGI approximation
      : tax.agi!;

  const stateSaltAgi = tax.agi ?? effectiveAgi;
  const saltCap = saltCapObbba(effectiveAgi, status, year);

  // ── PMI deduction ─────────────────────────────────────────────────────────
  const annualPmi = (loan.pmiMonthly ?? 0) * 12;
  // Use year+1 because the purchase happens now; first full tax year is next year.
  // If the calc year already >= 2026 we use the calc year directly.
  const pmiYear = year >= 2026 ? year : year + 1;
  const deductPmiActual = pmiDeduction(effectiveAgi, status, pmiYear, annualPmi);

  // ── Other SALT (income tax + personal property tax, excluding new home) ───
  const otherSalt = (tax.stateLocalIncomeTax ?? 0) + (tax.statePersonalPropTax ?? 0);

  // ── Property tax deduction ────────────────────────────────────────────────
  let deductPropTax = 0;
  if (tax.amtFlag !== "YES") {
    deductPropTax = propTaxDeduction(
      loan.propTaxMonthly ?? 0,
      saltCap,
      otherSalt
    );
  }
  // AMT filers: property tax not deductible (SALT disallowed under AMT)

  // ── AMT: compute AMTI if not entered by user ──────────────────────────────
  // AMTI = fed taxable income + SALT add-backs + AMT addback
  // If user already paid AMT (amtFlag=YES), we use their entered amtIncome
  let amtIncomePreHouse: number;
  if (tax.amtFlag === "YES") {
    amtIncomePreHouse = tax.amtIncome!;
  } else if (tax.itemizeFlag === "YES") {
    // Itemised: AMTI = taxable income + other SALT + addback
    amtIncomePreHouse =
      (tax.fedTaxableIncome ?? 0) +
      otherSalt +
      (tax.amtAddback ?? 0);
  } else {
    // Standard deduction: AMTI = taxable income + standard deduction
    amtIncomePreHouse =
      (tax.fedTaxableIncome ?? 0) +
      p.standardDeduction[status];
  }

  const amtIncomePostHouse = amtIncomePreHouse - deductLoanInterest;

  const [amtBasePreHouse, amtPreHouse] = computeAmt(amtIncomePreHouse, status, year);
  const [amtBasePostHouse, amtPostHouse] = computeAmt(amtIncomePostHouse, status, year);

  // ── Standard (non-AMT) taxes before/after house ───────────────────────────
  let stdTaxPreHouse = 0;
  let stdTaxPostHouse = 0;
  let fedTaxableIncomePostHouse = tax.fedTaxableIncome ?? 0;
  let actualTaxPreHouse: number;
  let actualTaxPostHouse: number;

  if (tax.amtFlag === "YES") {
    // AMT filer: taxes are just the AMT amounts
    actualTaxPreHouse = amtPreHouse;
    actualTaxPostHouse = amtPostHouse;
  } else {
    stdTaxPreHouse = calculateFederalTax(tax.fedTaxableIncome!, status, year);
    actualTaxPreHouse = stdTaxPreHouse;

    if (tax.itemizeFlag === "YES") {
      // Was already itemising: deductions reduce taxable income directly
      fedTaxableIncomePostHouse =
        (tax.fedTaxableIncome ?? 0) -
        deductLoanInterest -
        deductPropTax -
        deductPmiActual;
    } else {
      // Was using standard deduction: compare std vs new itemised amount
      const itemisedPostHouse =
        deductLoanInterest +
        deductPropTax +
        deductPmiActual +
        (tax.otherDeductions ?? 0) +
        otherSalt;
      const stdDed = p.standardDeduction[status];
      // fedTaxableIncome already reflects the standard deduction being taken;
      // if itemising is now better, we get the incremental benefit
      fedTaxableIncomePostHouse = Math.min(
        tax.fedTaxableIncome!,
        tax.fedTaxableIncome! + stdDed - itemisedPostHouse
      );
    }

    stdTaxPostHouse = calculateFederalTax(
      Math.max(0, fedTaxableIncomePostHouse),
      status,
      year
    );
    // Actual taxes = max(standard tax, AMT)
    actualTaxPostHouse = Math.max(stdTaxPostHouse, amtPostHouse);
  }

  // ── State income tax calculations ─────────────────────────────────────────
  const stateCode = tax.state;
  const stateParams = getStateParams(stateCode);
  const hasStateTax = (stateParams?.hasIncomeTax ?? false) && (stateParams?.allowsItemizedDeductions !== false);

  let stateDeductionsPreHouse = 0;
  let stateDeductLoanInterest = 0;
  let stateDeductPropTax = 0;
  let stateDeductPmi = 0;
  let stateTaxPreHouse = 0;
  let stateTaxPostHouse = 0;
  let stateAmtBasePreHouse = 0;
  let stateAmtPreHouse = 0;
  let stateAmtBasePostHouse = 0;
  let stateAmtPostHouse = 0;
  let stateActualTaxPreHouse = 0;
  let stateActualTaxPostHouse = 0;
  let stateHasAmt = false;
  let stateTaxSavingsAnnual = 0;
  let stateSaltCapAllowable = 0;

  if (hasStateTax) {
    // Calculate state deductions from full amounts (before federal caps), then apply state limits

    // Mortgage interest: Calculate Year 1 interest with state-specific debt limit (like federal)
    const fullMortgageInterestForState = loanInterestFull(
      loan.loanAmount ?? 0,
      loan.rate ?? 0,
      loan.term ?? 30
    )[0];

    // Apply state mortgage interest debt limit with pro-rata reduction (like federal logic)
    if (stateParams && stateParams.mortgageInterestLimit) {
      const stateDebtLimit = typeof stateParams.mortgageInterestLimit === 'object'
        ? stateParams.mortgageInterestLimit[status]
        : stateParams.mortgageInterestLimit;
      
      if (stateDebtLimit && stateDebtLimit !== Infinity) {
        // Pro-rata reduction: if loan exceeds limit, reduce interest proportionally
        const loanAmount = loan.loanAmount ?? 0;
        stateDeductLoanInterest =
          loanAmount > stateDebtLimit
            ? (stateDebtLimit / loanAmount) * fullMortgageInterestForState
            : fullMortgageInterestForState;
      } else {
        stateDeductLoanInterest = fullMortgageInterestForState;
      }
    } else {
      stateDeductLoanInterest = fullMortgageInterestForState;
    }

    // Property tax: full annual property tax without federal SALT cap
    const fullAnnualPropTax = (loan.propTaxMonthly ?? 0) * 12;
    stateDeductPropTax = fullAnnualPropTax;

    // PMI: Use the federal deductible PMI (same AGI limits and phase-out apply to states)
    const annualPmiForState = (loan.pmiMonthly ?? 0) * 12;
    const pmiYearForState = year >= 2026 ? year : year + 1;
    stateDeductPmi = pmiDeduction(effectiveAgi, status, pmiYearForState, annualPmiForState);

    // Apply state-specific limits to each deduction type independently

    // saltLimit caps property tax specifically (with federal SALT phaseout applied)
    if (stateParams && stateParams.saltLimit) {
      const baseLimit = typeof stateParams.saltLimit === 'object' 
        ? stateParams.saltLimit[status] 
        : stateParams.saltLimit;
      if (baseLimit && baseLimit !== Infinity) {
        // Apply federal SALT phaseout to the state saltLimit using AGI when available
        const phasedLimit = applySaltPhaseout(baseLimit, stateSaltAgi, status, year);
        stateSaltCapAllowable = phasedLimit;
        stateDeductPropTax = Math.min(stateDeductPropTax, phasedLimit);
      } else if (baseLimit === Infinity) {
        stateSaltCapAllowable = Infinity;
      }
    }

    // pmiLimit caps PMI specifically
    if (stateParams && stateParams.pmiLimit && stateParams.pmiLimit !== Infinity) {
      stateDeductPmi = Math.min(stateDeductPmi, stateParams.pmiLimit);
    }

    // Total state deductions (after applying all limits)
    stateDeductionsPreHouse = stateDeductLoanInterest + stateDeductPropTax + stateDeductPmi;

    // State taxable income uses the state's own standard deduction, not the federal one.
    // Non-itemizing: start from AGI and subtract the state standard deduction.
    // Itemizing / AMT: fedTaxableIncome already reflects prior itemized deductions; use as-is.
    const stateStdDed = stateParams?.standardDeduction?.[status] ?? 0;
    const usingStdDed = tax.itemizeFlag !== 'YES' && tax.amtFlag !== 'YES';
    const stateBaseIncome = usingStdDed
      ? (tax.agi ?? ((tax.fedTaxableIncome ?? 0) + p.standardDeduction[status]))
      : (tax.fedTaxableIncome ?? 0);
    const stateTaxableIncomePreHouse = Math.max(0, stateBaseIncome - (usingStdDed ? stateStdDed : 0));
    // Post-house: when on std ded, compare state std ded vs house deductions;
    // when already itemizing, just subtract the additional house deductions.
    const stateTaxableIncomePostHouse = Math.max(
      0,
      stateBaseIncome - (usingStdDed ? Math.max(stateStdDed, stateDeductionsPreHouse) : stateDeductionsPreHouse)
    );

    // Calculate state income tax before and after house
    stateTaxPreHouse = calculateStateIncomeTax(
      stateTaxableIncomePreHouse,
      status,
      stateCode
    );
    stateTaxPostHouse = calculateStateIncomeTax(
      stateTaxableIncomePostHouse,
      status,
      stateCode
    );

    // State AMTI: use the same base as federal AMTI (already incorporates AMT add-back or
    // entered AMTI for AMT payers). Post-house reduces only by mortgage interest — property
    // tax and PMI are not deductible under AMT, same as federal rules.
    const stateAmtIncomePreHouse = amtIncomePreHouse;
    const stateAmtIncomePostHouse = Math.max(0, amtIncomePreHouse - stateDeductLoanInterest);

    [stateAmtBasePreHouse, stateAmtPreHouse] = computeStateAmt(
      stateAmtIncomePreHouse,
      status,
      year,
      stateCode
    );
    [stateAmtBasePostHouse, stateAmtPostHouse] = computeStateAmt(
      stateAmtIncomePostHouse,
      status,
      year,
      stateCode
    );

    stateHasAmt = !!(stateParams?.amt?.rate);
    stateActualTaxPreHouse = stateHasAmt
      ? Math.max(stateTaxPreHouse, stateAmtPreHouse)
      : stateTaxPreHouse;
    stateActualTaxPostHouse = stateHasAmt
      ? Math.max(stateTaxPostHouse, stateAmtPostHouse)
      : stateTaxPostHouse;

    stateTaxSavingsAnnual = Math.max(0, stateActualTaxPreHouse - stateActualTaxPostHouse);
  }

  // ── Savings ───────────────────────────────────────────────────────────────
  const federalTaxSavingsAnnual = Math.max(
    0,
    actualTaxPreHouse - actualTaxPostHouse
  );
  const taxSavingsAnnualYr1 = federalTaxSavingsAnnual + stateTaxSavingsAnnual;
  const taxSavingsMonthlyYr1 =
    Math.round((taxSavingsAnnualYr1 / 12) * 100) / 100;

  // ── Effective net monthly housing cost ───────────────────────────────────
  // P&I + property tax + PMI − monthly tax savings
  const effectiveMonthlyHousingCost =
    monthlyMortgagePayment +
    (loan.propTaxMonthly ?? 0) +
    (loan.pmiMonthly ?? 0) -
    taxSavingsMonthlyYr1;

  return {
    deductLoanInterest,
    deductPropTax,
    deductPmi: deductPmiActual,
    saltCap,
    fedTaxableIncomePreHouse: tax.fedTaxableIncome ?? 0,
    fedTaxableIncomePostHouse: Math.max(0, fedTaxableIncomePostHouse),
    amtBasePreHouse,
    amtPreHouse,
    amtBasePostHouse,
    amtPostHouse,
    stdTaxPreHouse,
    stdTaxPostHouse,
    actualTaxPreHouse,
    actualTaxPostHouse,
    taxSavingsAnnualYr1,
    federalTaxSavingsAnnual,
    taxSavingsMonthlyYr1,
    monthlyMortgagePayment,
    effectiveMonthlyHousingCost: Math.round(effectiveMonthlyHousingCost * 100) / 100,
    // State tax calculations
    hasStateTax,
    stateHasAmt,
    stateDeductionsPreHouse,
    stateDeductLoanInterest,
    stateDeductPropTax,
    stateDeductPmi,
    stateAmtBasePreHouse,
    stateAmtPreHouse,
    stateAmtBasePostHouse,
    stateAmtPostHouse,
    stateSaltCapAllowable,
    stateTaxPreHouse,
    stateTaxPostHouse,
    stateActualTaxPreHouse,
    stateActualTaxPostHouse,
    stateTaxSavingsAnnual,
    asOfLabel: p.asOfLabel,
  };
}
