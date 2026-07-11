"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
import { IconCalculatorEmpty } from "@/app/page";
import { runCalculations } from "@/lib/calculations";
import { SUPPORTED_TAX_YEARS, CURRENT_TAX_YEAR } from "@/lib/federal-tax-parameters";
import { getSupportedStates } from "@/lib/state-tax-parameters";
import ProfileLoader from "@/components/ProfileLoader";
import MortgageLeadModal from "@/components/MortgageLeadModal";
import { createClient } from "@/lib/supabase/client";
import type { TaxInputs, LoanInputs, CalculationResults, FilingStatus } from "@/types";

// ── Formatters ────────────────────────────────────────────────────────────────
const usd  = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fmt(n: number)  { return usd.format(n); }
function fmt2(n: number) { return usd2.format(n); }

// ── Empty state factories ─────────────────────────────────────────────────────
function emptyTax(): TaxInputs {
  return {
    fileStatus: "", taxYear: CURRENT_TAX_YEAR, state: "", itemizeFlag: "", amtFlag: "",
    amtIncome: null, agi: null, fedTaxableIncome: null, fedIncomeTax: null,
    stateLocalIncomeTax: null, statePersonalPropTax: null, amtAddback: 0, otherDeductions: null,
  };
}
function emptyLoan(): LoanInputs {
  return {
    loanAmount: null, loanAmountPercent: null, rate: null, term: null, discountPoints: null,
    pmiMonthly: null, propTaxMonthly: null, propTaxPercent: null,
    homeInsuranceMonthly: null, homeInsurancePercent: null, homeValue: null,
  };
}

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

  if (tax.agi === null || tax.fedTaxableIncome === null) return false;
  return true;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function CollapsibleHeader({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginTop: "0.5rem", marginBottom: "0.75rem" }}>{title}</h3>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", background: "var(--bg-input)", border: "1px solid var(--border-strong)", borderRadius: "4px", padding: "0.25rem 0.5rem", cursor: "pointer", lineHeight: 1 }}
      >
        {open ? (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 7L5 4L8 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2 4L5 7L8 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </button>
    </div>
  );
}

function Select({
  id, value, onChange, children, required,
}: {
  id: string; value: string; onChange: (v: string) => void;
  children: React.ReactNode; required?: boolean;
}) {
  return (
    <select
      id={id}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="dark-select"
    >
      {children}
    </select>
  );
}

function NumberInput({
  id, value, onChange, step = "0.01", placeholder = "", min, suffix,
}: {
  id: string; value: number | null; onChange: (v: number | null) => void;
  step?: string; placeholder?: string; min?: number; suffix?: string;
}) {
  if (!suffix) {
    return (
      <input
        id={id}
        type="number"
        step={step}
        min={min}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className="dark-input"
      />
    );
  }
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
      <input
        id={id}
        type="number"
        step={step}
        min={min}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        className="dark-input"
        style={{ paddingRight: "1.75rem", width: "100%" }}
      />
      <span style={{ position: "absolute", right: "0.6rem", fontSize: "0.8125rem", color: "var(--text-muted)", pointerEvents: "none", userSelect: "none" }}>{suffix}</span>
    </div>
  );
}

function ResultCard({ label, value, highlight }: { label: string; value: string; highlight?: "green" | "blue" | "amber" }) {
  const borderColor = highlight === "green" ? "rgba(82,201,138,0.3)" : highlight === "amber" ? "var(--border-accent)" : "var(--border)";
  const valColor = highlight === "green" ? "var(--green)" : highlight === "amber" ? "var(--accent)" : "var(--text-primary)";
  return (
    <div style={{ background: "var(--bg-card)", borderRadius: "10px", border: `1px solid ${borderColor}`, padding: "1rem 1.25rem" }}>
      <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>{label}</p>
      <p style={{ fontSize: "1.25rem", fontWeight: 700, color: valColor }}>{value}</p>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function CalculatorClient() {
  const [tax, setTax]       = useState<TaxInputs>(emptyTax());
  const [loan, setLoan]     = useState<LoanInputs>(emptyLoan());
  const [results, setResults] = useState<CalculationResults | null>(null);
  const [error, setError]   = useState<string | null>(null);

  const [openHouse, setOpenHouse] = useState(true);
  const [openLoan, setOpenLoan]   = useState(true);
  const [openTax, setOpenTax]     = useState(true);

  const patchTax  = useCallback((p: Partial<TaxInputs>)  => setTax((prev)  => ({ ...prev, ...p })), []);
  const patchLoan = useCallback((p: Partial<LoanInputs>) => setLoan((prev) => ({ ...prev, ...p })), []);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => {
      setUserEmail(user?.email ?? null);
    });
  }, []);

  useEffect(() => {
    if (!canCalculate(tax, loan)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults(null);
      setError(null);
      return;
    }
    try {
      setResults(runCalculations(tax, loan));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Calculation error");
      setResults(null);
    }
  }, [tax, loan]);

  const showItemizeYes = tax.itemizeFlag === "YES";
  const showItemizeNo  = tax.itemizeFlag === "NO";
  const showAmtYes     = showItemizeYes && tax.amtFlag === "YES";
  const showAmtNo      = showItemizeYes && tax.amtFlag === "NO";
  const ready          = canCalculate(tax, loan);

  const propTaxMonthlyEffective =
    loan.propTaxMonthly !== null
      ? loan.propTaxMonthly
      : loan.propTaxPercent !== null && loan.homeValue && loan.homeValue > 0
      ? (loan.propTaxPercent / 100) * loan.homeValue / 12
      : 0;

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

  const fedAmtBinding = !!results && results.amtPostHouse > results.stdTaxPostHouse;
  const stateAmtBinding = !!results && results.stateHasAmt && results.stateAmtPostHouse > results.stateTaxPostHouse;
  const displayFedPropTax = fedAmtBinding ? 0 : (results?.deductPropTax ?? 0);
  const displayStatePropTax = stateAmtBinding ? 0 : (results?.stateDeductPropTax ?? 0);

  return (
    <>
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.25rem", fontWeight: 500, color: "var(--text-primary)", lineHeight: 1.15 }}>First Home Prospective Buyer — Net Mortgage</h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>Federal &amp; state tax savings included — results update as you type</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ══════════ LEFT: INPUTS ══════════ */}
        <div className="lg:w-[420px] shrink-0 space-y-0">
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
            <ProfileLoader tax={tax} loan={loan} patchTax={patchTax} patchLoan={patchLoan} />
            <div className="space-y-4">

              {/* ── House Info ── */}
              <div>
                <CollapsibleHeader title="House Info" open={openHouse} onToggle={() => setOpenHouse((s) => !s)} />
                {openHouse && (
                  <div className="space-y-3">
                    <div>
                      <TooltipLabel label="Home Value" tip="Total value of the home being purchased." htmlFor="homeValue" />
                      <CurrencyInput id="homeValue" name="homeValue" value={loan.homeValue} onChange={(v) => patchLoan({ homeValue: v })} />
                    </div>
                    <div>
                      <TooltipLabel label="Property Tax" tip="Enter as annual % of home value or monthly dollar amount." htmlFor="propTaxOpt" />
                      <div className="grid grid-cols-2 gap-3 mt-1">
                        <div>
                          <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Annual % of value</label>
                          <NumberInput id="propTaxPct" value={loan.propTaxPercent}
                            onChange={(v) => {
                              const r = v === null ? null : Math.round(v * 1000) / 1000;
                              if (r !== null && loan.homeValue && loan.homeValue > 0)
                                patchLoan({ propTaxPercent: r, propTaxMonthly: (r / 100) * loan.homeValue / 12 });
                              else patchLoan({ propTaxPercent: r });
                            }} step="0.01" placeholder="e.g. 1.2" min={0} suffix="%" />
                        </div>
                        <div>
                          <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Monthly $</label>
                          <CurrencyInput id="propTaxMonthly" name="propTaxMonthly" value={loan.propTaxMonthly}
                            onChange={(v) => {
                              if (v !== null && loan.homeValue && loan.homeValue > 0)
                                patchLoan({ propTaxMonthly: v, propTaxPercent: (v * 12 / loan.homeValue) * 100 });
                              else patchLoan({ propTaxMonthly: v });
                            }} />
                        </div>
                      </div>
                    </div>
                    <div>
                      <TooltipLabel label="Home Insurance" tip="Enter as annual % of home value or monthly dollar amount." htmlFor="homeInsuranceOpt" />
                      <div className="grid grid-cols-2 gap-3 mt-1">
                        <div>
                          <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Annual % of value</label>
                          <NumberInput id="homeInsurancePct" value={loan.homeInsurancePercent}
                            onChange={(v) => {
                              const r = v === null ? null : Math.round(v * 1000) / 1000;
                              if (r !== null && loan.homeValue && loan.homeValue > 0)
                                patchLoan({ homeInsurancePercent: r, homeInsuranceMonthly: (r / 100) * loan.homeValue / 12 });
                              else patchLoan({ homeInsurancePercent: r });
                            }} step="0.01" placeholder="e.g. 0.5" min={0} suffix="%" />
                        </div>
                        <div>
                          <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Monthly $</label>
                          <CurrencyInput id="homeInsuranceMonthly" name="homeInsuranceMonthly" value={loan.homeInsuranceMonthly}
                            onChange={(v) => {
                              if (v !== null && loan.homeValue && loan.homeValue > 0)
                                patchLoan({ homeInsuranceMonthly: v, homeInsurancePercent: (v * 12 / loan.homeValue) * 100 });
                              else patchLoan({ homeInsuranceMonthly: v });
                            }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Loan Info ── */}
              <div>
                <CollapsibleHeader title="Loan Info" open={openLoan} onToggle={() => setOpenLoan((s) => !s)} />
                {openLoan && (
                  <div className="space-y-3">
                    <div>
                      <TooltipLabel label="Loan Amount" tip="Enter as dollar amount or percentage of home value." htmlFor="loanAmountOpt" required />
                      <div className="grid grid-cols-2 gap-3 mt-1">
                        <div>
                          <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>% of home value</label>
                          <NumberInput id="loanAmountPct" value={loan.loanAmountPercent}
                            onChange={(v) => {
                              const r = v === null ? null : Math.round(v * 1000) / 1000;
                              if (r !== null && loan.homeValue && loan.homeValue > 0)
                                patchLoan({ loanAmountPercent: r, loanAmount: (r / 100) * loan.homeValue });
                              else patchLoan({ loanAmountPercent: r });
                            }} step="0.001" placeholder="e.g. 80.0" min={0} suffix="%" />
                        </div>
                        <div>
                          <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Dollar amount</label>
                          <CurrencyInput id="loanAmount" name="loanAmount" value={loan.loanAmount}
                            onChange={(v) => {
                              if (v !== null && loan.homeValue && loan.homeValue > 0)
                                patchLoan({ loanAmount: v, loanAmountPercent: Math.round((v / loan.homeValue) * 100 * 1000) / 1000 });
                              else patchLoan({ loanAmount: v });
                            }} />
                        </div>
                      </div>
                    </div>
                    <div>
                      <TooltipLabel label="Interest Rate (%)" tip="Annual interest rate, e.g. 6.75." htmlFor="rate" required />
                      <NumberInput id="rate" value={loan.rate} onChange={(v) => patchLoan({ rate: v })} step="0.01" placeholder="e.g. 6.75" min={0} suffix="%" />
                    </div>
                    <div>
                      <TooltipLabel label="Loan Term (years)" tip="Typically 15 or 30 years." htmlFor="term" required />
                      <NumberInput id="term" value={loan.term} onChange={(v) => patchLoan({ term: v })} step="1" placeholder="e.g. 30" min={1} />
                    </div>
                    <div>
                      <TooltipLabel label="PMI (monthly)" tip="Private Mortgage Insurance — typically required when down payment < 20%." htmlFor="pmi" />
                      <CurrencyInput id="pmi" name="pmi" value={loan.pmiMonthly} onChange={(v) => patchLoan({ pmiMonthly: v })} />
                    </div>
                  </div>
                )}
              </div>

              {/* ── Income Tax Info ── */}
              <div>
                <CollapsibleHeader title="Income Tax Info" open={openTax} onToggle={() => setOpenTax((s) => !s)} />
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
                          <option key={s.state} value={s.state}>{s.label}</option>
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
                        tip='If you have a "Schedule A" form in your tax returns, you itemized. If not, you took the standard deduction.'
                        htmlFor="itemizeFlag"
                        required
                      />
                      <Select
                        id="itemizeFlag"
                        required
                        value={tax.itemizeFlag}
                        onChange={(v) => patchTax({ itemizeFlag: v as "YES" | "NO" | "", amtFlag: "" })}
                      >
                        <option value="">-- Choose one --</option>
                        <option value="YES">Yes — I had a Schedule A</option>
                        <option value="NO">No — standard deduction</option>
                      </Select>
                    </div>

                    {/* Itemize YES branch */}
                    {showItemizeYes && (
                      <>
                        <div className="mb-3">
                          <TooltipLabel
                            label="Did you pay Alternative Minimum Tax (AMT)?"
                            tip='You paid AMT if Form 6251 is included in your tax return. Most taxpayers do not pay AMT.'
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
                            <option value="YES">Yes — I paid AMT</option>
                            <option value="NO">No AMT</option>
                          </Select>
                        </div>

                        {showAmtYes && (
                          <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(200,168,75,0.3)", marginBottom: "0.75rem" }}>
                            <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required /><CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                            <div><TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required /><CurrencyInput id="amtIncome" name="amtIncome" value={tax.amtIncome} onChange={(v) => patchTax({ amtIncome: v })} /></div>
                            <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required /><CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
                            <div><TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required /><CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} /></div>
                            <div><TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required /><CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} /></div>
                            <div><TooltipLabel label="AMT Add-back (other items)" tip="Additions to AMT income excluding SALT. In most cases this is $0. See Form 6251 Lines 2b–3." htmlFor="amtAddback" /><CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} /></div>
                          </div>
                        )}

                        {showAmtNo && (
                          <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(107,156,240,0.25)", marginBottom: "0.75rem" }}>
                            <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required /><CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                            <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required /><CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
                            <div><TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required /><CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} /></div>
                            <div><TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required /><CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} /></div>
                            <div><TooltipLabel label="AMT Add-back (other items)" tip="Additions to AMT income excluding SALT. In most cases this is $0. See Form 6251 Lines 2b–3." htmlFor="amtAddback" /><CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} /></div>
                          </div>
                        )}
                      </>
                    )}

                    {/* Itemize NO branch */}
                    {showItemizeNo && (
                      <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)", marginBottom: "0.75rem" }}>
                        <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi_no" required /><CurrencyInput id="agi_no" name="agi_no" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                        <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable_no" required /><CurrencyInput id="fedTaxable_no" name="fedTaxable_no" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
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
                            tip="Charitable contributions, medical expenses, etc. Used to compare standard vs itemized after house purchase."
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

            <div className="mt-4 text-center">
              {ready ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem", color: "var(--green)", background: "var(--green-dim)", border: "1px solid rgba(82,201,138,0.2)", borderRadius: "999px", padding: "0.25rem 0.875rem" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />
                  Calculating automatically
                </span>
              ) : (
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Fill in required fields (*) to see results</span>
              )}
            </div>
          </div>
        </div>

        {/* ══════════ RIGHT: RESULTS ══════════ */}
        <div className="flex-1 min-w-0">
          {error && (
            <div style={{ background: "var(--red-dim)", border: "1px solid rgba(224,112,112,0.25)", color: "var(--red)", borderRadius: "10px", padding: "1rem 1.25rem", marginBottom: "1rem", fontSize: "0.875rem" }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {!ready && !error && (
            <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "4rem 2rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", minHeight: "280px" }}>
              <div style={{ width: "48px", height: "48px", borderRadius: "12px", background: "var(--accent-dim)", border: "1px solid var(--border-accent)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1.25rem" }}>
                <IconCalculatorEmpty />
              </div>
              <h3 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.375rem", fontWeight: 500, color: "var(--text-primary)", marginBottom: "0.5rem" }}>Results will appear here</h3>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", maxWidth: "260px", lineHeight: 1.65 }}>
                Complete the required fields on the left — results update automatically as you type.
              </p>
            </div>
          )}

          {results && (
            <div className="space-y-4">
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontStyle: "italic" }}>{results.asOfLabel}</p>

              {/* Monthly Housing Payment */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Monthly Housing Payment</h3>
                <table className="w-full text-sm">
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Principal &amp; Interest</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.monthlyMortgagePayment)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Property Tax</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(propTaxMonthlyEffective)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>PMI</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(loan.pmiMonthly ?? 0)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Home Insurance</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(homeInsuranceMonthly)}</td>
                    </tr>
                    <tr style={{ borderBottom: "2px solid var(--border-strong)", background: "var(--bg-input)" }}>
                      <td style={{ padding: "0.75rem 0.75rem", color: "var(--text-primary)", fontWeight: 600 }}>Total before tax savings</td>
                      <td style={{ padding: "0.75rem 0.75rem", textAlign: "right", fontWeight: 700, fontSize: "1.125rem", color: "var(--text-primary)" }}>{fmt2(monthlyHousingBeforeTaxSavings)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Tax savings (federal + state, averaged over Yr 1)</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--green)" }}>{fmt2(results.taxSavingsMonthlyYr1)}</td>
                    </tr>
                    <tr style={{ borderTop: "2px solid var(--border-accent)", borderBottom: "2px solid var(--border-accent)", background: "var(--accent-dim)" }}>
                      <td style={{ padding: "1rem 0.75rem", color: "var(--accent)", fontWeight: 700, fontSize: "1.125rem" }}>Net Mortgage Payment (after tax savings)</td>
                      <td style={{ padding: "1rem 0.75rem", textAlign: "right", fontWeight: 700, fontSize: "1.25rem", color: "var(--accent)" }}>{fmt2(monthlyHousingAfterTaxSavings)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ResultCard label="Annual Tax Savings (Yr 1)" value={fmt(results.taxSavingsAnnualYr1)} highlight="green" />
                <ResultCard label="Monthly Tax Savings (averaged over Yr 1)" value={fmt2(results.taxSavingsMonthlyYr1)} highlight="green" />
              </div>

              {/* Homeowner Deductions */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Homeowner Deductions</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ fontSize: "0.75rem", color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "0.5rem" }}></th>
                      <th style={{ textAlign: "right", paddingBottom: "0.5rem" }}>Federal</th>
                      {results.hasStateTax && <th style={{ textAlign: "right", paddingBottom: "0.5rem" }}>State</th>}
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Mortgage Interest (Yr 1)</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt(results.deductLoanInterest)}</td>
                      {results.hasStateTax && <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-secondary)" }}>{fmt(results.stateDeductLoanInterest)}</td>}
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>
                        Deductible Property Tax
                        {fedAmtBinding && <span style={{ marginLeft: "0.25rem", fontSize: "0.75rem", color: "var(--accent)" }}>(AMT applies)</span>}
                      </td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt(displayFedPropTax)}</td>
                      {results.hasStateTax && (
                        <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-secondary)" }}>
                          {fmt(displayStatePropTax)}
                          {stateAmtBinding && <span style={{ marginLeft: "0.25rem", fontSize: "0.75rem", color: "var(--accent)" }}>(AMT applies)</span>}
                        </td>
                      )}
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>
                        Deductible PMI
                        {results.deductPmi === 0 && tax.taxYear < 2026 && <span style={{ marginLeft: "0.25rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>(available 2026+)</span>}
                      </td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt(results.deductPmi)}</td>
                      {results.hasStateTax && <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-secondary)" }}>{fmt(results.stateDeductPmi)}</td>}
                    </tr>
                    <tr>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Total Homeowner Deductions</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt(results.deductLoanInterest + displayFedPropTax + results.deductPmi)}</td>
                      {results.hasStateTax && <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-secondary)" }}>{fmt(results.stateDeductLoanInterest + displayStatePropTax + results.stateDeductPmi)}</td>}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SALT Cap */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>SALT Cap (Your Allowable)</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ fontSize: "0.75rem", color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "0.5rem" }}></th>
                      <th style={{ textAlign: "right", paddingBottom: "0.5rem" }}>Federal</th>
                      {results.hasStateTax && <th style={{ textAlign: "right", paddingBottom: "0.5rem" }}>State</th>}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>SALT Cap Limit</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt(results.saltCap)}</td>
                      {results.hasStateTax && <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-secondary)" }}>{results.stateSaltCapAllowable === Infinity ? "Unlimited" : fmt(results.stateSaltCapAllowable)}</td>}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Federal Tax Liability */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Federal Tax Liability</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "0.25rem" }}></th>
                      <th style={{ textAlign: "right", paddingBottom: "0.25rem" }}>Before House</th>
                      <th style={{ textAlign: "right", paddingBottom: "0.25rem" }}>After House</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tax.amtFlag !== "YES" && (
                      <tr style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Standard Tax</td>
                        <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stdTaxPreHouse)}</td>
                        <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stdTaxPostHouse)}</td>
                      </tr>
                    )}
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Tentative AMT</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.amtPreHouse)}</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.amtPostHouse)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Taxes Owed (higher of both)</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.actualTaxPreHouse)}</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-secondary)" }}>{fmt(results.actualTaxPostHouse)}</td>
                    </tr>
                    <tr style={{ fontWeight: 600 }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-primary)" }}>Annual Federal Tax Savings</td>
                      <td colSpan={2} style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--green)" }}>{fmt(results.federalTaxSavingsAnnual)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* State Tax Liability */}
              {results.hasStateTax && (
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                  <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>State Tax Liability</h3>
                  <table className="w-full text-sm">
                    <thead>
                      <tr style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        <th style={{ textAlign: "left", paddingBottom: "0.25rem" }}></th>
                        <th style={{ textAlign: "right", paddingBottom: "0.25rem" }}>Before House</th>
                        <th style={{ textAlign: "right", paddingBottom: "0.25rem" }}>After House</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>
                          {results.stateHasAmt ? "Standard Tax" : "State Income Tax"}
                        </td>
                        <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stateTaxPreHouse)}</td>
                        <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stateTaxPostHouse)}</td>
                      </tr>
                      {results.stateHasAmt && (
                        <>
                          <tr style={{ borderBottom: "1px solid var(--border)" }}>
                            <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Tentative AMT</td>
                            <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stateAmtPreHouse)}</td>
                            <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stateAmtPostHouse)}</td>
                          </tr>
                          <tr style={{ borderBottom: "1px solid var(--border)" }}>
                            <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Taxes Owed (higher of both)</td>
                            <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-primary)" }}>{fmt(results.stateActualTaxPreHouse)}</td>
                            <td style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--text-secondary)" }}>{fmt(results.stateActualTaxPostHouse)}</td>
                          </tr>
                        </>
                      )}
                      <tr style={{ fontWeight: 600 }}>
                        <td style={{ padding: "0.5rem 0", color: "var(--text-primary)" }}>Annual State Tax Savings</td>
                        <td colSpan={2} style={{ padding: "0.5rem 0", textAlign: "right", color: "var(--green)" }}>{fmt(results.stateTaxSavingsAnnual)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.65 }}>
                Estimates are for Year 1 only. This is not tax advice. Consult a qualified tax professional.
                Deduction amounts depend on your actual tax situation.
              </p>

              <button
                type="button"
                className="btn-primary"
                onClick={() => setLeadModalOpen(true)}
                style={{ border: "none", cursor: "pointer", width: "100%" }}
              >
                Get Custom Rates
              </button>
            </div>
          )}
        </div>
      </div>
    </div>

    <MortgageLeadModal
      open={leadModalOpen}
      onClose={() => setLeadModalOpen(false)}
      tax={tax}
      loan={loan}
      userEmail={userEmail}
    />
    </>
  );
}
