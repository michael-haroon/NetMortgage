// ─── Filing status ────────────────────────────────────────────────────────────
export type FilingStatus =
  | "single"
  | "married_filing_jointly"
  | "married_filing_separately"
  | "head_of_household"
  | "surviving_spouse";

// ─── Calculator inputs ────────────────────────────────────────────────────────

/** All values the user enters in the Tax section */
export interface TaxInputs {
  fileStatus: FilingStatus | "";
  taxYear: number;
  state: string; // State code (e.g. "CA", "NY") for state tax calculations
  itemizeFlag: "YES" | "NO" | "";
  amtFlag: "YES" | "NO" | "";

  // Conditionally required (itemize=YES, amt=YES)
  amtIncome: number | null;
  amt: number | null;

  // Conditionally required (itemize=YES, amt=NO  OR  itemize=NO)
  agi: number | null;
  fedTaxableIncome: number | null;
  fedIncomeTax: number | null;
  stateLocalIncomeTax: number | null;
  statePersonalPropTax: number | null;
  amtAddback: number | null; // 0 if amtFlag=YES; std deduction if itemize=NO; user-entered if itemize=YES,amt=NO

  // Only used when itemize=NO
  otherDeductions: number | null;
}

/** All values the user enters in the Loan section */
export interface LoanInputs {
  loanAmount: number | null;
  rate: number | null; // annual percentage, e.g. 6.5 means 6.5%
  term: number | null; // years
  discountPoints: number | null; // dollar amount paid at closing
  pmiMonthly: number | null; // monthly PMI premium
  propTaxMonthly: number | null; // monthly property tax
  homeInsuranceMonthly: number | null; // monthly homeowners insurance
  homeInsurancePercent: number | null; // percent of home value
  homeValue: number | null; // total home value used to compute insurance from percent
}

// ─── Calculation outputs ──────────────────────────────────────────────────────

export interface CalculationResults {
  // Deductions
  deductLoanInterest: number; // Yr1 deductible mortgage interest
  deductPropTax: number; // Deductible property tax (after SALT cap)
  deductPmi: number; // Deductible PMI (annual)
  saltCap: number; // Allowable SALT cap for filer/year

  // Taxable income
  fedTaxableIncomePreHouse: number; // As filed / entered
  fedTaxableIncomePostHouse: number; // After house deductions

  // AMT
  amtBasePreHouse: number;
  amtPreHouse: number;
  amtBasePostHouse: number;
  amtPostHouse: number;

  // Standard (non-AMT) tax
  stdTaxPreHouse: number;
  stdTaxPostHouse: number;

  // Actual taxes owed (max of std vs AMT)
  actualTaxPreHouse: number;
  actualTaxPostHouse: number;

  // Savings
  taxSavingsAnnualYr1: number;
  federalTaxSavingsAnnual: number; // Annual federal tax savings from house purchase
  taxSavingsMonthlyYr1: number;

  // Loan
  monthlyMortgagePayment: number;

  // Effective net housing cost (P&I + prop tax + PMI − monthly tax savings)
  effectiveMonthlyHousingCost: number;

  // State income tax calculations
  hasStateTax: boolean; // Whether the state has income tax
  stateDeductionsPreHouse: number; // Homeowner deductions (mortgage interest, property tax, PMI) available for state purposes
  stateDeductLoanInterest: number; // State-deductible mortgage interest
  stateDeductPropTax: number; // State-deductible property tax
  stateDeductPmi: number; // State-deductible PMI
  stateSaltCapAllowable: number; // State SALT cap (your allowable with phaseout applied)
  stateTaxPreHouse: number; // State income tax before house purchase
  stateTaxPostHouse: number; // State income tax after house purchase
  stateTaxSavingsAnnual: number; // Annual state income tax savings from house purchase

  // Metadata
  asOfLabel: string; // e.g. "Tax parameters as of January 2025 (IRS 2025 inflation adjustments)"
}

// ─── Tracking / analytics ─────────────────────────────────────────────────────

export interface TrackEvent {
  eventType: string;
  payload: Record<string, unknown>;
}
