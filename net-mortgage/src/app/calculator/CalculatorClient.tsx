"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
import { runCalculations } from "@/lib/calculations";
import { SUPPORTED_TAX_YEARS, CURRENT_TAX_YEAR } from "@/lib/federal-tax-parameters";
import { getSupportedStates } from "@/lib/state-tax-parameters";
import type { TaxInputs, LoanInputs, CalculationResults, FilingStatus } from "@/types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const usd2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function fmt(n: number) { return usd.format(n); }
function fmt2(n: number) { return usd2.format(n); }

// ─── Empty state factories ────────────────────────────────────────────────────

function emptyTax(): TaxInputs {
  return {
    fileStatus: "",
    taxYear: CURRENT_TAX_YEAR,
    state: "",
    itemizeFlag: "",
    amtFlag: "",
    amtIncome: null,
    agi: null,
    fedTaxableIncome: null,
    fedIncomeTax: null,
    stateLocalIncomeTax: null,
    statePersonalPropTax: null,
    amtAddback: 0,
    otherDeductions: null,
  };
}

function emptyLoan(): LoanInputs {
  return {
    loanAmount: null,
    loanAmountPercent: null,
    rate: null,
    term: null,
    discountPoints: null,
    pmiMonthly: null,
    propTaxMonthly: null,
    propTaxPercent: null,
    homeInsuranceMonthly: null,
    homeInsurancePercent: null,
    homeValue: null,
  };
}

// ─── Validation: checks the minimum set of inputs needed to run ──────────────

function canCalculate(tax: TaxInputs, loan: LoanInputs): boolean {
  if (!tax.fileStatus || !tax.itemizeFlag || !tax.state) return false;
  if (!loan.loanAmount || !loan.rate || !loan.term) return false;

  if (tax.amtFlag === "YES") {
    return (
      tax.amtIncome !== null &&
      tax.fedTaxableIncome !== null &&
      tax.agi !== null
    );
  }

  // Need at minimum: AGI + taxable income
  if (tax.agi === null || tax.fedTaxableIncome === null) return false;

  return true;
}

// ─── Result card ─────────────────────────────────────────────────────────────

function ResultCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: "green" | "blue" | "amber";
}) {
  const border = highlight === "green" ? "border-green-400" :
                 highlight === "blue"  ? "border-blue-400" :
                 highlight === "amber" ? "border-amber-400" : "border-gray-200";
  const val =  highlight === "green" ? "text-green-700" :
               highlight === "blue"  ? "text-blue-700" :
               highlight === "amber" ? "text-amber-700" : "text-gray-900";

  return (
    <div className={`bg-white rounded-xl border ${border} p-4`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-bold ${val}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Section heading ─────────────────────────────────────────────────────────


function CollapsibleHeader({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mt-2 mb-3">{title}</h3>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="ml-2 text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-1 hover:bg-gray-100"
      >
        {open ? "−" : "+"}
      </button>
    </div>
  );
}

// ─── Select wrapper ───────────────────────────────────────────────────────────

function Select({
  id,
  value,
  onChange,
  children,
  required,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <select
      id={id}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full py-2 px-3 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      {children}
    </select>
  );
}

function NumberInput({
  id,
  value,
  onChange,
  step = "0.01",
  placeholder = "",
  min,
}: {
  id: string;
  value: number | null;
  onChange: (v: number | null) => void;
  step?: string;
  placeholder?: string;
  min?: number;
}) {
  return (
    <input
      id={id}
      type="number"
      step={step}
      min={min}
      placeholder={placeholder}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      className="w-full py-2 px-3 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function CalculatorClient() {
  const [tax, setTax] = useState<TaxInputs>(emptyTax());
  const [loan, setLoan] = useState<LoanInputs>(emptyLoan());
  const [results, setResults] = useState<CalculationResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Patch helpers
  const patchTax = useCallback(
    (partial: Partial<TaxInputs>) => setTax((prev) => ({ ...prev, ...partial })),
    []
  );
  const patchLoan = useCallback(
    (partial: Partial<LoanInputs>) => setLoan((prev) => ({ ...prev, ...partial })),
    []
  );

  // Auto-calculate on every input change
  useEffect(() => {
    if (!canCalculate(tax, loan)) {
      setResults(null);
      setError(null);
      return;
    }
    try {
      const r = runCalculations(tax, loan);
      setResults(r);
      setError(null);
      // Fire tracking event (fire-and-forget)
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "calculator_complete",
          payload: {
            taxYear: tax.taxYear,
            fileStatus: tax.fileStatus,
            itemizeFlag: tax.itemizeFlag,
            amtFlag: tax.amtFlag,
            loanAmount: loan.loanAmount,
            rate: loan.rate,
            term: loan.term,
            // output highlights only (no PII)
            taxSavingsAnnualYr1: r.taxSavingsAnnualYr1,
            effectiveMonthlyHousingCost: r.effectiveMonthlyHousingCost,
            monthlyMortgagePayment: r.monthlyMortgagePayment,
          },
        }),
      }).catch(() => {/* silent */});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Calculation error");
      setResults(null);
    }
  }, [tax, loan]);

  // Derived display / effective values for Property Tax and Home Insurance

  // ── Derived UI flags ────────────────────────────────────────────────────────
  const showItemizeYes = tax.itemizeFlag === "YES";
  const showItemizeNo  = tax.itemizeFlag === "NO";
  const showAmtYes     = showItemizeYes && tax.amtFlag === "YES";
  const showAmtNo      = showItemizeYes && tax.amtFlag === "NO";
  const ready = canCalculate(tax, loan);

  // Property tax conversions
  const propTaxMonthlyEffective =
    loan.propTaxMonthly !== null
      ? loan.propTaxMonthly
      : loan.propTaxPercent !== null && loan.homeValue && loan.homeValue > 0
      ? (loan.propTaxPercent / 100) * loan.homeValue / 12
      : 0;

  // Home insurance conversions
  const homeInsuranceMonthly =
    loan.homeInsuranceMonthly !== null
      ? loan.homeInsuranceMonthly
      : loan.homeInsurancePercent !== null && loan.homeValue && loan.homeValue > 0
      ? (loan.homeInsurancePercent / 100) * loan.homeValue / 12
      : 0;

  const monthlyHousingBeforeTaxSavings =
    (results?.monthlyMortgagePayment ?? 0) +
    propTaxMonthlyEffective +
    (loan.pmiMonthly ?? 0) +
    homeInsuranceMonthly;

  const monthlyHousingAfterTaxSavings =
    monthlyHousingBeforeTaxSavings - (results?.taxSavingsMonthlyYr1 ?? 0);

  // When AMT is the binding constraint, property tax is not effectively deductible
  const fedAmtBinding = !!results && results.amtPostHouse > results.stdTaxPostHouse;
  const stateAmtBinding = !!results && results.stateHasAmt && results.stateAmtPostHouse > results.stateTaxPostHouse;
  const displayFedPropTax = fedAmtBinding ? 0 : (results?.deductPropTax ?? 0);
  const displayStatePropTax = stateAmtBinding ? 0 : (results?.stateDeductPropTax ?? 0);

  // Collapsible UI state (persisted)
  const [openHouse, setOpenHouse] = useState<boolean>(() => {
    try {
      if (typeof window === "undefined") return true;
      const v = localStorage.getItem("netMortgage.openHouse");
      return v === null ? true : v === "true";
    } catch {
      return true;
    }
  });
  const [openLoan, setOpenLoan] = useState<boolean>(() => {
    try {
      if (typeof window === "undefined") return true;
      const v = localStorage.getItem("netMortgage.openLoan");
      return v === null ? true : v === "true";
    } catch {
      return true;
    }
  });
  const [openTax, setOpenTax] = useState<boolean>(() => {
    try {
      if (typeof window === "undefined") return true;
      const v = localStorage.getItem("netMortgage.openTax");
      return v === null ? true : v === "true";
    } catch {
      return true;
    }
  });

  const toggleHouse = useCallback(() => {
    setOpenHouse((s) => {
      const v = !s;
      try { localStorage.setItem("netMortgage.openHouse", String(v)); } catch {}
      return v;
    });
  }, []);

  const toggleLoan = useCallback(() => {
    setOpenLoan((s) => {
      const v = !s;
      try { localStorage.setItem("netMortgage.openLoan", String(v)); } catch {}
      return v;
    });
  }, []);

  const toggleTax = useCallback(() => {
    setOpenTax((s) => {
      const v = !s;
      try { localStorage.setItem("netMortgage.openTax", String(v)); } catch {}
      return v;
    });
  }, []);

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900">Net Mortgage Calculator &mdash; First Home</h1>
        <p className="text-sm text-gray-500 mt-1">Use this calculator if you are buying your first (or only) home</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ══════════════════════ LEFT: INPUTS ══════════════════════ */}
        <div className="lg:w-[420px] shrink-0 space-y-0">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">

            <div className="space-y-4">
              {/* House Info */}
              <div>
                <CollapsibleHeader title="House Info" open={openHouse} onToggle={toggleHouse} />
                {openHouse && (
                  <>
                    <div className="mb-3">
                      <TooltipLabel label="Home Value" tip="Total house value used to calculate property tax and insurance percentages." htmlFor="homeValue" required />
                      <CurrencyInput
                        id="homeValue"
                        name="homeValue"
                        value={loan.homeValue}
                        onChange={(v) => {
                          if (v !== null && v > 0) {
                            const next: Partial<LoanInputs> = { homeValue: v };
                            if (loan.propTaxPercent !== null) {
                              next.propTaxMonthly = (loan.propTaxPercent / 100) * v / 12;
                            }
                            if (loan.homeInsurancePercent !== null) {
                              next.homeInsuranceMonthly = (loan.homeInsurancePercent / 100) * v / 12;
                            }
                            if (loan.loanAmountPercent !== null) {
                              next.loanAmount = (loan.loanAmountPercent / 100) * v;
                            }
                            patchLoan(next);
                          } else {
                            patchLoan({ homeValue: v });
                          }
                        }}
                      />
                    </div>

                    {/* Property Tax: dual-input (annual % or monthly $) side-by-side */}
                    <div className="mb-4">
                      <TooltipLabel label="Property Tax" tip="Enter as either an annual percentage of home value or a monthly dollar amount." htmlFor="propTaxOption" />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                        <div>
                          <label htmlFor="propTaxPercent" className="text-xs text-gray-600 block mb-1">Annual % of home value</label>
                          <NumberInput
                            id="propTaxPercent"
                            value={loan.propTaxPercent}
                            onChange={(v) => {
                              const rounded = v === null ? null : Math.round(v * 1000) / 1000;
                              if (rounded !== null && loan.homeValue && loan.homeValue > 0) {
                                const monthly = (rounded / 100) * loan.homeValue / 12;
                                patchLoan({ propTaxPercent: rounded, propTaxMonthly: monthly });
                              } else {
                                patchLoan({ propTaxPercent: rounded });
                              }
                            }}
                            step="0.01"
                            placeholder="e.g. 1.2"
                            min={0}
                          />
                        </div>
                        <div>
                          <label htmlFor="propTaxMonthly" className="text-xs text-gray-600 block mb-1">Monthly $ amount</label>
                          <CurrencyInput
                            id="propTaxMonthly"
                            name="propTaxMonthly"
                            value={loan.propTaxMonthly}
                            onChange={(v) => {
                              if (v !== null && loan.homeValue && loan.homeValue > 0) {
                                const percent = (v * 12 / loan.homeValue) * 100;
                                patchLoan({ propTaxMonthly: v, propTaxPercent: percent });
                              } else {
                                patchLoan({ propTaxMonthly: v });
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Home Insurance: dual-input (annual % or monthly $) side-by-side */}
                    <div className="mb-3">
                      <TooltipLabel label="Home Insurance" tip="Enter as either an annual percentage of home value or a monthly dollar amount." htmlFor="homeInsuranceOption" />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                        <div>
                          <label htmlFor="homeInsurancePercent" className="text-xs text-gray-600 block mb-1">Annual % of home value</label>
                          <NumberInput
                            id="homeInsurancePercent"
                            value={loan.homeInsurancePercent}
                            onChange={(v) => {
                              const rounded = v === null ? null : Math.round(v * 1000) / 1000;
                              if (rounded !== null && loan.homeValue && loan.homeValue > 0) {
                                const monthly = (rounded / 100) * loan.homeValue / 12;
                                patchLoan({ homeInsurancePercent: rounded, homeInsuranceMonthly: monthly });
                              } else {
                                patchLoan({ homeInsurancePercent: rounded });
                              }
                            }}
                            step="0.01"
                            placeholder="e.g. 0.5"
                            min={0}
                          />
                        </div>
                        <div>
                          <label htmlFor="homeInsuranceMonthly" className="text-xs text-gray-600 block mb-1">Monthly $ amount</label>
                          <CurrencyInput
                            id="homeInsuranceMonthly"
                            name="homeInsuranceMonthly"
                            value={loan.homeInsuranceMonthly}
                            onChange={(v) => {
                              if (v !== null && loan.homeValue && loan.homeValue > 0) {
                                const percent = (v * 12 / loan.homeValue) * 100;
                                patchLoan({ homeInsuranceMonthly: v, homeInsurancePercent: percent });
                              } else {
                                patchLoan({ homeInsuranceMonthly: v });
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Loan Info */}
              <div>
                <CollapsibleHeader title="Loan Info" open={openLoan} onToggle={toggleLoan} />
                {openLoan && (
                  <>
                    <div className="mb-3">
                      <TooltipLabel label="Loan Amount" tip="Enter loan amount as either a dollar amount or a percentage of home value." htmlFor="loanAmount" required />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                        <div>
                          <label htmlFor="loanAmountPercent" className="text-xs text-gray-600 block mb-1">% of home value</label>
                          <NumberInput
                            id="loanAmountPercent"
                            value={loan.loanAmountPercent}
                            onChange={(v) => {
                              const rounded = v === null ? null : Math.round(v * 1000) / 1000;
                              if (rounded !== null && loan.homeValue && loan.homeValue > 0) {
                                const amount = (rounded / 100) * loan.homeValue;
                                patchLoan({ loanAmountPercent: rounded, loanAmount: amount });
                              } else {
                                patchLoan({ loanAmountPercent: rounded });
                              }
                            }}
                            step="0.001"
                            placeholder="e.g. 80.0"
                            min={0}
                          />
                        </div>
                        <div>
                          <label htmlFor="loanAmount" className="text-xs text-gray-600 block mb-1">Dollar amount</label>
                          <CurrencyInput id="loanAmount" name="loanAmount" value={loan.loanAmount} onChange={(v) => {
                            if (v !== null && loan.homeValue && loan.homeValue > 0) {
                              const pct = (v / loan.homeValue) * 100;
                              const roundedPct = Math.round(pct * 1000) / 1000;
                              patchLoan({ loanAmount: v, loanAmountPercent: roundedPct });
                            } else {
                              patchLoan({ loanAmount: v });
                            }
                          }} />
                        </div>
                      </div>
                    </div>

                    <div className="mb-3">
                      <TooltipLabel label="Interest Rate (%)" tip="Annual interest rate, e.g. 6.75." htmlFor="rate" required />
                      <NumberInput id="rate" value={loan.rate} onChange={(v) => patchLoan({ rate: v })} step="0.01" placeholder="e.g. 6.75" min={0} />
                    </div>

                    <div className="mb-3">
                      <TooltipLabel label="Loan Term (years)" tip="Typically 15 or 30 years." htmlFor="term" required />
                      <NumberInput id="term" value={loan.term} onChange={(v) => patchLoan({ term: v })} step="1" placeholder="e.g. 30" min={1} />
                    </div>

                    <div className="mb-3">
                      <TooltipLabel label="PMI (monthly)" tip="Private Mortgage Insurance — typically required when down payment < 20%." htmlFor="pmi" />
                      <CurrencyInput id="pmi" name="pmi" value={loan.pmiMonthly} onChange={(v) => patchLoan({ pmiMonthly: v })} />
                    </div>
                  </>
                )}
              </div>

              {/* Income Tax Info */}
              <div>
                <CollapsibleHeader title="Income Tax Info" open={openTax} onToggle={toggleTax} />
                {openTax && (
                  <>
                    <div className="mb-3">
                      <TooltipLabel label="Filing Status" tip="Your IRS filing status from Form 1040." htmlFor="fileStatus" required />
                      <Select id="fileStatus" required value={tax.fileStatus} onChange={(v) => patchTax({ fileStatus: v as FilingStatus | "" })}>
                        <option value="">-- Choose one --</option>
                        <option value="single">Single</option>
                        <option value="married_filing_jointly">Married Filing Jointly</option>
                        <option value="married_filing_separately">Married Filing Separately</option>
                        <option value="head_of_household">Head of Household</option>
                        <option value="surviving_spouse">Surviving Spouse</option>
                      </Select>
                    </div>

                    <div className="mb-3">
                      <TooltipLabel label="State of Residence" tip="The state where you file income taxes." htmlFor="state" required />
                      <Select id="state" required value={tax.state} onChange={(v) => patchTax({ state: v })}>
                        <option value="">-- Choose one --</option>
                        {getSupportedStates().map((s) => (
                          <option key={s.state} value={s.state}>
                            {s.label}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="mb-3">
                      <TooltipLabel label="Tax Year" tip="The tax year whose rates and parameters are used." htmlFor="taxYear" />
                      <Select id="taxYear" value={String(tax.taxYear)} onChange={(v) => patchTax({ taxYear: Number(v) })}>
                        {SUPPORTED_TAX_YEARS.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </Select>
                    </div>

                    <div className="mb-3">
                      <TooltipLabel
                        label="Did you itemize deductions last year?"
                        tip={'If you have a "Schedule A" form in your tax returns, you itemized. If not, you took the standard deduction.'}
                        htmlFor="itemizeFlag"
                        required
                      />
                      <Select
                        id="itemizeFlag"
                        required
                        value={tax.itemizeFlag}
                        onChange={(v) => {
                          patchTax({ itemizeFlag: v as "YES" | "NO" | "", amtFlag: "" });
                        }}
                      >
                        <option value="">-- Choose one --</option>
                        <option value="YES">Yes — I had a Schedule A</option>
                        <option value="NO">No — I took the standard deduction</option>
                      </Select>
                    </div>

                    {showItemizeYes && (
                      <>
                        <div className="mb-3">
                          <TooltipLabel
                            label="Did you pay Alternative Minimum Tax (AMT) last year?"
                            tip={'You paid AMT if Form 6251 is included in your tax returns, otherwise you did not. Most taxpayers do not pay AMT, so the more likely answer is "No"'}
                            htmlFor="amtFlag"
                            required
                          />
                          <Select
                            id="amtFlag"
                            required
                            value={tax.amtFlag}
                            onChange={(v) => patchTax({ amtFlag: v as "YES" | "NO" | "" })}
                          >
                            <option value="">-- Choose one --</option>
                            <option value="YES">Yes</option>
                            <option value="NO">No</option>
                          </Select>
                        </div>

                        {showAmtYes && (
                          <div className="pl-3 border-l-2 border-amber-300 space-y-3 mb-3">
                            <div>
                              <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required />
                              <CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required />
                              <CurrencyInput id="amtIncome" name="amtIncome" value={tax.amtIncome} onChange={(v) => patchTax({ amtIncome: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required />
                              <CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required />
                              <CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required />
                              <CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                            </div>
                            <div>
                              <TooltipLabel
                                label="AMT Add-back (other items)"
                                tip="Additions to AMT income excluding SALT. In most cases this is $0. See IRS Form 6251 Lines 2b–3 for details."
                                htmlFor="amtAddback"
                              />
                              <CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} />
                            </div>
                          </div>
                        )}

                        {showAmtNo && (
                          <div className="pl-3 border-l-2 border-blue-300 space-y-3 mb-3">
                            <div>
                              <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required />
                              <CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required />
                              <CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required />
                              <CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required />
                              <CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                            </div>
                            <div>
                              <TooltipLabel
                                label="AMT Add-back (other items)"
                                tip="Additions to AMT income excluding SALT. In most cases this is $0. See IRS Form 6251 Lines 2b–3 for details."
                                htmlFor="amtAddback"
                              />
                              <CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} />
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {showItemizeNo && (
                      <div className="pl-3 border-l-2 border-gray-300 space-y-3 mb-3">
                        <div>
                          <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi_no" required />
                          <CurrencyInput id="agi_no" name="agi_no" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                        </div>
                        <div>
                          <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable_no" required />
                          <CurrencyInput id="fedTaxable_no" name="fedTaxable_no" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                        </div>
                        <div>
                          <TooltipLabel
                            label="State & Local Income Tax (estimated)"
                            tip="Since you took the standard deduction, this won't be on your return — enter an estimate for SALT cap purposes."
                            htmlFor="stateIncomeTax_no"
                            required
                          />
                          <CurrencyInput id="stateIncomeTax_no" name="stateIncomeTax_no" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                        </div>
                        <div>
                          <TooltipLabel
                            label="State Personal Property Tax (estimated)"
                            tip="Estimated state personal property tax you pay (e.g. on vehicles). Used for SALT cap calculation."
                            htmlFor="statePropTax_no"
                            required
                          />
                          <CurrencyInput id="statePropTax_no" name="statePropTax_no" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Other estimated deductions (if you itemize after buying)"
                            tip="Charitable contributions, medical expenses, etc. Used to compare standard vs itemised after house purchase."
                            htmlFor="otherDeductions_no"
                          />
                          <CurrencyInput id="otherDeductions_no" name="otherDeductions_no" value={tax.otherDeductions} onChange={(v) => patchTax({ otherDeductions: v })} />
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Status indicator */}
            <div className="mt-4 text-center">
              {ready ? (
                <span className="inline-flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-3 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                  Calculating automatically
                </span>
              ) : (
                <span className="text-xs text-gray-400">Fill in required fields (*) to see results</span>
              )}
            </div>
          </div>
        </div>

        {/* ══════════════════════ RIGHT: RESULTS ═════════════════════ */}
        <div className="flex-1 min-w-0">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">
              <strong>Error:</strong> {error}
            </div>
          )}

          {!ready && !error && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 flex flex-col items-center justify-center text-center min-h-[300px]">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="font-semibold text-gray-700 mb-2">Results will appear here</h3>
              <p className="text-sm text-gray-400 max-w-xs">
                Complete the required fields on the left — results update automatically as you type.
              </p>
            </div>
          )}

          {results && (
            <div className="space-y-4">
              {/* As-of label */}
              <p className="text-xs text-gray-400 italic">{results.asOfLabel}</p>

              {/* ── KEY NUMBERS ── */}
<div className="grid grid-cols-1 gap-3">
                  <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                      Monthly Housing Payment
                    </h3>
                    <table className="w-full text-sm">
                      <tbody>
                        <tr className="border-b border-gray-100">
                          <td className="py-2 text-gray-600">Principal &amp; Interest</td>
                          <td className="py-2 text-right font-semibold">{fmt2(results.monthlyMortgagePayment)}</td>
                        </tr>
                        <tr className="border-b border-gray-100">
                          <td className="py-2 text-gray-600">Property Tax</td>
                          <td className="py-2 text-right font-semibold">{fmt2(propTaxMonthlyEffective)}</td>
                        </tr>
                        <tr className="border-b border-gray-100">
                          <td className="py-2 text-gray-600">PMI</td>
                          <td className="py-2 text-right font-semibold">{fmt2(loan.pmiMonthly ?? 0)}</td>
                        </tr>
                        <tr className="border-b border-gray-100">
                          <td className="py-2 text-gray-600">Home Insurance</td>
                          <td className="py-2 text-right font-semibold">{fmt2(homeInsuranceMonthly)}</td>
                        </tr>
                        <tr className="border-b-2 border-gray-300 bg-gray-50">
                          <td className="py-3 text-gray-700 font-semibold">Total before tax savings</td>
                          <td className="py-3 text-right font-bold text-lg">{fmt2(monthlyHousingBeforeTaxSavings)}</td>
                        </tr>
                        <tr className="border-b border-gray-100">
                          <td className="py-2 text-gray-600">Tax savings</td>
                          <td className="py-2 text-right font-semibold text-green-700">{fmt2(results.taxSavingsMonthlyYr1)}</td>
                        </tr>
                        <tr className="bg-gradient-to-r from-blue-50 to-blue-100 border-t-2 border-b-2 border-blue-300">
                          <td className="py-4 text-blue-900 font-bold text-lg">Total after tax savings</td>
                          <td className="py-4 text-right font-bold text-xl text-blue-700">{fmt2(monthlyHousingAfterTaxSavings)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <ResultCard
                      label="Annual Tax Savings (Yr 1)"
                      value={fmt(results.taxSavingsAnnualYr1)}
                      highlight="green"
                    />
                    <ResultCard
                      label="Monthly Tax Savings (Yr 1)"
                      value={fmt2(results.taxSavingsMonthlyYr1)}
                      highlight="green"
                    />
                  </div>
              </div>

              {/* ── DEDUCTIONS ── */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                  Homeowner Deductions
                </h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-400 border-b border-gray-100">
                      <th className="text-left pb-2"></th>
                      <th className="text-right pb-2">Federal</th>
                      {results.hasStateTax && <th className="text-right pb-2">State</th>}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Deductible Mortgage Interest (Yr 1)</td>
                      <td className="py-2 text-right font-semibold">{fmt(results.deductLoanInterest)}</td>
                      {results.hasStateTax && <td className="py-2 text-right font-semibold text-gray-600">{fmt(results.stateDeductLoanInterest)}</td>}
                    </tr>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Deductible Property Tax</td>
                      <td className="py-2 text-right font-semibold">
                        {fmt(displayFedPropTax)}
                        {fedAmtBinding && <span className="ml-1 text-xs text-amber-500">(AMT applies)</span>}
                      </td>
                      {results.hasStateTax && (
                        <td className="py-2 text-right font-semibold text-gray-600">
                          {fmt(displayStatePropTax)}
                          {stateAmtBinding && <span className="ml-1 text-xs text-amber-500">(AMT applies)</span>}
                        </td>
                      )}
                    </tr>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">
                        Deductible PMI
                        {results.deductPmi === 0 && tax.taxYear < 2026 && (
                          <span className="ml-1 text-xs text-gray-400">(available 2026+)</span>
                        )}
                      </td>
                      <td className="py-2 text-right font-semibold">{fmt(results.deductPmi)}</td>
                      {results.hasStateTax && <td className="py-2 text-right font-semibold text-gray-600">{fmt(results.stateDeductPmi)}</td>}
                    </tr>
                    <tr>
                      <td className="py-2 text-gray-600">Total Homeowner Deductions</td>
                      <td className="py-2 text-right font-semibold">{fmt(results.deductLoanInterest + displayFedPropTax + results.deductPmi)}</td>
                      {results.hasStateTax && <td className="py-2 text-right font-semibold text-gray-600">{fmt(results.stateDeductLoanInterest + displayStatePropTax + results.stateDeductPmi)}</td>}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* ── SALT CAP ── */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                  SALT Cap (Your Allowable)
                </h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-400 border-b border-gray-100">
                      <th className="text-left pb-2"></th>
                      <th className="text-right pb-2">Federal</th>
                      {results.hasStateTax && <th className="text-right pb-2">State</th>}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-2 text-gray-600">SALT Cap Limit</td>
                      <td className="py-2 text-right font-semibold">{fmt(results.saltCap)}</td>
                      {results.hasStateTax && <td className="py-2 text-right font-semibold text-gray-600">{results.stateSaltCapAllowable === Infinity ? "Unlimited" : fmt(results.stateSaltCapAllowable)}</td>}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* ── TAX LIABILITY ── */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                  Federal Tax Liability
                </h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-400">
                      <th className="text-left pb-1"></th>
                      <th className="text-right pb-1">Before House</th>
                      <th className="text-right pb-1">After House</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tax.amtFlag !== "YES" && (
                      <tr className="border-b border-gray-100">
                        <td className="py-2 text-gray-600">Standard Tax</td>
                        <td className="py-2 text-right">{fmt(results.stdTaxPreHouse)}</td>
                        <td className="py-2 text-right">{fmt(results.stdTaxPostHouse)}</td>
                      </tr>
                    )}
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Tentative AMT</td>
                      <td className="py-2 text-right">{fmt(results.amtPreHouse)}</td>
                      <td className="py-2 text-right">{fmt(results.amtPostHouse)}</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-gray-600">Taxes Owed (higher of both)</td>
                      <td className="py-2 text-right">{fmt(results.actualTaxPreHouse)}</td>
                      <td className="py-2 text-right text-gray-600">{fmt(results.actualTaxPostHouse)}</td>
                    </tr>
                    <tr className="font-semibold">
                      <td className="py-2 text-gray-800">Annual Federal Tax Savings</td>
                      <td colSpan={2} className="py-2 text-right text-green-700">{fmt(results.federalTaxSavingsAnnual)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* ── STATE TAX LIABILITY ── */}
              {results.hasStateTax && (
                <div className="bg-white rounded-2xl border border-blue-200 shadow-sm p-5">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">
                    State Tax Liability
                  </h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-xs text-gray-400">
                        <th className="text-left pb-1"></th>
                        <th className="text-right pb-1">Before House</th>
                        <th className="text-right pb-1">After House</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-gray-100">
                        <td className="py-2 text-gray-600">
                          {results.stateHasAmt ? "Standard Tax" : "State Income Tax"}
                        </td>
                        <td className="py-2 text-right">{fmt(results.stateTaxPreHouse)}</td>
                        <td className="py-2 text-right">{fmt(results.stateTaxPostHouse)}</td>
                      </tr>
                      {results.stateHasAmt && (
                        <>
                          <tr className="border-b border-gray-100">
                            <td className="py-2 text-gray-600">Tentative AMT</td>
                            <td className="py-2 text-right">{fmt(results.stateAmtPreHouse)}</td>
                            <td className="py-2 text-right">{fmt(results.stateAmtPostHouse)}</td>
                          </tr>
                          <tr className="border-b border-gray-100">
                            <td className="py-2 text-gray-600">Taxes Owed (higher of both)</td>
                            <td className="py-2 text-right">{fmt(results.stateActualTaxPreHouse)}</td>
                            <td className="py-2 text-right text-gray-600">{fmt(results.stateActualTaxPostHouse)}</td>
                          </tr>
                        </>
                      )}
                      <tr className="font-semibold">
                        <td className="py-2 text-gray-800">Annual State Tax Savings</td>
                        <td colSpan={2} className="py-2 text-right text-green-700">{fmt(results.stateTaxSavingsAnnual)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Disclaimer */}
              <p className="text-xs text-gray-400 leading-relaxed">
                Estimates are for Year 1 only. This is not tax advice.
                Consult a qualified tax professional. Deduction amounts depend on your actual tax situation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
