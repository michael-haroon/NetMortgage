"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
import { IconCalculatorEmpty } from "@/app/page";
import { runCalculations } from "@/lib/calculations";
import { SUPPORTED_TAX_YEARS, CURRENT_TAX_YEAR } from "@/lib/federal-tax-parameters";
import { getSupportedStates } from "@/lib/state-tax-parameters";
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

  // Need at minimum: AGI + taxable income
  if (tax.agi === null || tax.fedTaxableIncome === null) return false;
  return true;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionHeading({ title }: { title: string }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: "0.75rem",
      marginTop: "1.75rem",
      marginBottom: "1.25rem",
    }}>
      <p style={{
        fontSize: "0.68rem",
        fontWeight: 600,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color: "var(--text-muted)",
        whiteSpace: "nowrap",
      }}>{title}</p>
      <div style={{ flex: 1, height: "1px", background: "var(--border)" }} />
    </div>
  );
}

function FieldRow({ children }: { children: React.ReactNode }) {
  return <div style={{ marginBottom: "0.875rem" }}>{children}</div>;
}

function DarkSelect({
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

function DarkNumberInput({
  id, value, onChange, step = "0.01", placeholder = "", min,
}: {
  id: string; value: number | null; onChange: (v: number | null) => void;
  step?: string; placeholder?: string; min?: number;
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
      className="dark-input"
    />
  );
}

function ResultRow({
  label, value, variant = "default", bold,
}: {
  label: string;
  value: string;
  variant?: "default" | "green" | "blue" | "muted" | "divider-above";
  bold?: boolean;
}) {
  const color =
    variant === "green"  ? "var(--green)"          :
    variant === "blue"   ? "var(--blue)"            :
    variant === "muted"  ? "var(--text-secondary)"  :
                           "var(--text-primary)";
  return (
    <div style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "0.45rem 0",
      borderTop: variant === "divider-above" ? "1px solid var(--border)" : undefined,
      marginTop: variant === "divider-above" ? "0.375rem" : undefined,
    }}>
      <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{label}</span>
      <span style={{ fontSize: "0.8125rem", fontWeight: bold ? 600 : 500, color }}>{value}</span>
    </div>
  );
}

function ResultPanel({ label, value, sub, accent }: {
  label: string; value: string; sub?: string; accent?: "green" | "gold";
}) {
  const valColor = accent === "green" ? "var(--green)" : accent === "gold" ? "var(--accent)" : "var(--text-primary)";
  const borderColor = accent === "green" ? "rgba(82,201,138,0.2)" : accent === "gold" ? "var(--border-accent)" : "var(--border)";
  return (
    <div style={{
      background: "var(--bg-card)",
      border: `1px solid ${borderColor}`,
      borderRadius: "10px",
      padding: "1.125rem 1.25rem",
    }}>
      <p style={{ fontSize: "0.72rem", fontWeight: 500, color: "var(--text-muted)", marginBottom: "0.375rem" }}>{label}</p>
      <p style={{
        fontFamily: "'Cormorant Garamond', Georgia, serif",
        fontSize: "1.875rem",
        fontWeight: 500,
        color: valColor,
        lineHeight: 1.1,
      }}>{value}</p>
      {sub && <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>{sub}</p>}
    </div>
  );
}

function TableCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: "var(--bg-card)",
      border: "1px solid var(--border)",
      borderRadius: "10px",
      padding: "1.25rem 1.375rem",
    }}>
      <p style={{
        fontSize: "0.68rem",
        fontWeight: 600,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        color: "var(--text-muted)",
        marginBottom: "0.875rem",
      }}>{title}</p>
      {children}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function CalculatorClient() {
  const [tax, setTax]       = useState<TaxInputs>(emptyTax());
  const [loan, setLoan]     = useState<LoanInputs>(emptyLoan());
  const [results, setResults] = useState<CalculationResults | null>(null);
  const [error, setError]   = useState<string | null>(null);

  const patchTax  = useCallback((p: Partial<TaxInputs>)  => setTax((prev)  => ({ ...prev, ...p })), []);
  const patchLoan = useCallback((p: Partial<LoanInputs>) => setLoan((prev) => ({ ...prev, ...p })), []);

  useEffect(() => {
    if (!canCalculate(tax, loan)) { setResults(null); setError(null); return; }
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

  return (
    <div style={{ maxWidth: "1120px", margin: "0 auto", padding: "2.5rem 1.5rem 4rem" }}>

      {/* Page header */}
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.25rem",
          fontWeight: 500,
          color: "var(--text-primary)",
          lineHeight: 1.15,
          marginBottom: "0.375rem",
        }}>Mortgage Calculator</h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Federal &amp; state tax savings included — results update as you type
        </p>
      </div>

      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "1.5rem",
        alignItems: "flex-start",
      }}>

        {/* ══════════ LEFT: INPUTS ══════════ */}
        <div style={{ width: "400px", flexShrink: 0, minWidth: "280px" }}>
          <div style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "12px",
            padding: "1.5rem",
          }}>

            {/* ── Tax Information ── */}
            <SectionHeading title="Tax Information" />

            <FieldRow>
              <TooltipLabel label="Filing Status" tip="Your IRS filing status from Form 1040." htmlFor="fileStatus" required />
              <DarkSelect id="fileStatus" required value={tax.fileStatus} onChange={(v) => patchTax({ fileStatus: v as FilingStatus | "" })}>
                <option value="">— Select —</option>
                <option value="single">Single</option>
                <option value="married_filing_jointly">Married Filing Jointly</option>
                <option value="married_filing_separately">Married Filing Separately</option>
                <option value="head_of_household">Head of Household</option>
                <option value="surviving_spouse">Surviving Spouse</option>
              </DarkSelect>
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="State of Residence" tip="The state where you file income taxes." htmlFor="state" required />
              <DarkSelect id="state" required value={tax.state} onChange={(v) => patchTax({ state: v })}>
                <option value="">— Select —</option>
                {getSupportedStates().map((s) => (
                  <option key={s.state} value={s.state}>{s.label}</option>
                ))}
              </DarkSelect>
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="Tax Year" tip="The tax year whose rates and parameters are used." htmlFor="taxYear" />
              <DarkSelect id="taxYear" value={String(tax.taxYear)} onChange={(v) => patchTax({ taxYear: Number(v) })}>
                {SUPPORTED_TAX_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </DarkSelect>
            </FieldRow>

            <FieldRow>
              <TooltipLabel
                label="Did you itemize deductions last year?"
                tip="If you have a Schedule A in your tax return, you itemized. Otherwise you took the standard deduction."
                htmlFor="itemizeFlag"
                required
              />
              <DarkSelect
                id="itemizeFlag"
                required
                value={tax.itemizeFlag}
                onChange={(v) => patchTax({ itemizeFlag: v as "YES" | "NO" | "", amtFlag: "" })}
              >
                <option value="">— Select —</option>
                <option value="YES">Yes — I had a Schedule A</option>
                <option value="NO">No — standard deduction</option>
              </DarkSelect>
            </FieldRow>

            {/* Itemize YES branch */}
            {showItemizeYes && (
              <>
                <FieldRow>
                  <TooltipLabel
                    label="Did you pay Alternative Minimum Tax (AMT)?"
                    tip="You paid AMT if Form 6251 is included in your tax return."
                    htmlFor="amtFlag"
                    required
                  />
                  <DarkSelect
                    id="amtFlag"
                    required
                    value={tax.amtFlag}
                    onChange={(v) => patchTax({ amtFlag: v as "YES" | "NO" | "" })}
                  >
                    <option value="">— Select —</option>
                    <option value="YES">Yes — I paid AMT</option>
                    <option value="NO">No AMT</option>
                  </DarkSelect>
                </FieldRow>

                {showAmtYes && (
                  <div style={{
                    paddingLeft: "0.875rem",
                    borderLeft: "2px solid rgba(200,168,75,0.3)",
                    marginBottom: "0.875rem",
                  }}>
                    <FieldRow>
                      <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required />
                      <CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required />
                      <CurrencyInput id="amtIncome" name="amtIncome" value={tax.amtIncome} onChange={(v) => patchTax({ amtIncome: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required />
                      <CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required />
                      <CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required />
                      <CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel
                        label="AMT Add-back (other items)"
                        tip="Additions to AMT income excluding SALT. In most cases this is $0. See Form 6251 Lines 2b–3."
                        htmlFor="amtAddback"
                      />
                      <CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} />
                    </FieldRow>
                  </div>
                )}

                {showAmtNo && (
                  <div style={{
                    paddingLeft: "0.875rem",
                    borderLeft: "2px solid rgba(107,156,240,0.25)",
                    marginBottom: "0.875rem",
                  }}>
                    <FieldRow>
                      <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required />
                      <CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required />
                      <CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required />
                      <CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required />
                      <CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                    </FieldRow>
                    <FieldRow>
                      <TooltipLabel
                        label="AMT Add-back (other items)"
                        tip="Additions to AMT income excluding SALT. In most cases this is $0. See Form 6251 Lines 2b–3."
                        htmlFor="amtAddback"
                      />
                      <CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} />
                    </FieldRow>
                  </div>
                )}
              </>
            )}

            {/* Itemize NO branch */}
            {showItemizeNo && (
              <div style={{
                paddingLeft: "0.875rem",
                borderLeft: "2px solid var(--border-strong)",
                marginBottom: "0.875rem",
              }}>
                <FieldRow>
                  <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi_no" required />
                  <CurrencyInput id="agi_no" name="agi_no" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                </FieldRow>
                <FieldRow>
                  <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable_no" required />
                  <CurrencyInput id="fedTaxable_no" name="fedTaxable_no" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                </FieldRow>
                <FieldRow>
                  <TooltipLabel
                    label="State & Local Income Tax (estimated)"
                    tip="Since you took the standard deduction, this won't be on your return — enter an estimate for SALT cap purposes."
                    htmlFor="stateIncomeTax_no"
                    required
                  />
                  <CurrencyInput id="stateIncomeTax_no" name="stateIncomeTax_no" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                </FieldRow>
                <FieldRow>
                  <TooltipLabel
                    label="State Personal Property Tax (estimated)"
                    tip="Estimated state personal property tax you pay (e.g. on vehicles). Used for SALT cap calculation."
                    htmlFor="statePropTax_no"
                    required
                  />
                  <CurrencyInput id="statePropTax_no" name="statePropTax_no" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                </FieldRow>
                <FieldRow>
                  <TooltipLabel
                    label="Other estimated deductions (if you itemize after buying)"
                    tip="Charitable contributions, medical expenses, etc. Used to compare standard vs itemized after house purchase."
                    htmlFor="otherDeductions_no"
                  />
                  <CurrencyInput id="otherDeductions_no" name="otherDeductions_no" value={tax.otherDeductions} onChange={(v) => patchTax({ otherDeductions: v })} />
                </FieldRow>
              </div>
            )}

            {/* ── Loan Information ── */}
            <SectionHeading title="Loan Information" />

            <FieldRow>
              <TooltipLabel label="Loan Amount" tip="The principal amount borrowed (not including down payment)." htmlFor="loanAmount" required />
              <CurrencyInput id="loanAmount" name="loanAmount" value={loan.loanAmount} onChange={(v) => {
                if (v !== null && loan.homeValue && loan.homeValue > 0) {
                  patchLoan({ loanAmount: v, loanAmountPercent: Math.round((v / loan.homeValue) * 100 * 1000) / 1000 });
                } else {
                  patchLoan({ loanAmount: v });
                }
              }} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="Interest Rate (%)" tip="Annual interest rate, e.g. 6.75." htmlFor="rate" required />
              <DarkNumberInput id="rate" value={loan.rate} onChange={(v) => patchLoan({ rate: v })} step="0.01" placeholder="e.g. 6.75" min={0} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="Loan Term (years)" tip="Typically 15 or 30 years." htmlFor="term" required />
              <DarkNumberInput id="term" value={loan.term} onChange={(v) => patchLoan({ term: v })} step="1" placeholder="e.g. 30" min={1} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="PMI (monthly)" tip="Private Mortgage Insurance — typically required when down payment < 20%." htmlFor="pmi" />
              <CurrencyInput id="pmi" name="pmi" value={loan.pmiMonthly} onChange={(v) => patchLoan({ pmiMonthly: v })} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="Property Tax (monthly)" tip="Monthly property tax for the home being purchased." htmlFor="propTax" required />
              <CurrencyInput id="propTax" name="propTax" value={loan.propTaxMonthly} onChange={(v) => {
                if (v !== null && loan.homeValue && loan.homeValue > 0) {
                  patchLoan({ propTaxMonthly: v, propTaxPercent: Math.round((v * 12 / loan.homeValue) * 100 * 1000) / 1000 });
                } else {
                  patchLoan({ propTaxMonthly: v });
                }
              }} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel label="Home Value" tip="Total house value used to calculate insurance when entered as a percentage." htmlFor="homeValue" />
              <CurrencyInput id="homeValue" name="homeValue" value={loan.homeValue} onChange={(v) => patchLoan({ homeValue: v })} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel
                label="Home Insurance (monthly)"
                tip="Monthly homeowners insurance premium. Use the percentage field below if you prefer percent of home value."
                htmlFor="homeInsuranceMonthly"
              />
              <CurrencyInput id="homeInsuranceMonthly" name="homeInsuranceMonthly" value={loan.homeInsuranceMonthly} onChange={(v) => patchLoan({ homeInsuranceMonthly: v })} />
            </FieldRow>

            <FieldRow>
              <TooltipLabel
                label="Home Insurance (% of home value)"
                tip="Annual homeowners insurance as a percentage of home value. Converted to a monthly amount automatically."
                htmlFor="homeInsurancePercent"
              />
              <DarkNumberInput
                id="homeInsurancePercent"
                value={loan.homeInsurancePercent}
                onChange={(v) => patchLoan({ homeInsurancePercent: v })}
                step="0.01"
                placeholder="e.g. 0.35"
                min={0}
              />
            </FieldRow>

            {/* Status */}
            <div style={{ marginTop: "1.25rem", textAlign: "center" }}>
              {ready ? (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.4rem",
                  fontSize: "0.75rem",
                  color: "var(--green)",
                  background: "var(--green-dim)",
                  border: "1px solid rgba(82,201,138,0.2)",
                  borderRadius: "999px",
                  padding: "0.25rem 0.875rem",
                }}>
                  <span style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "var(--green)",
                    display: "inline-block",
                  }} />
                  Calculating automatically
                </span>
              ) : (
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                  Fill in required fields (*) to see results
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ══════════ RIGHT: RESULTS ══════════ */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {error && (
            <div style={{
              background: "var(--red-dim)",
              border: "1px solid rgba(224,112,112,0.25)",
              color: "var(--red)",
              borderRadius: "10px",
              padding: "1rem 1.25rem",
              marginBottom: "1rem",
              fontSize: "0.875rem",
            }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {!ready && !error && (
            <div style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
              padding: "4rem 2rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              minHeight: "280px",
            }}>
              <div style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "var(--accent-dim)",
                border: "1px solid var(--border-accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "1.25rem",
              }}><IconCalculatorEmpty /></div>
              <h3 style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.375rem",
                fontWeight: 500,
                color: "var(--text-primary)",
                marginBottom: "0.5rem",
              }}>Results will appear here</h3>
              <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", maxWidth: "260px", lineHeight: 1.65 }}>
                Complete the required fields on the left — results update automatically as you type.
              </p>
            </div>
          )}

          {results && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>

              {/* As-of label */}
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontStyle: "italic" }}>{results.asOfLabel}</p>

              {/* ── Key panels ── */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.875rem" }}>
                <ResultPanel
                  label="Monthly after tax savings"
                  value={fmt2(monthlyHousingAfterTaxSavings)}
                  sub="Year 1 estimate"
                  accent="gold"
                />
                <ResultPanel
                  label="Annual Tax Savings (Yr 1)"
                  value={fmt(results.taxSavingsAnnualYr1)}
                  accent="green"
                />
              </div>

              {/* ── Monthly breakdown ── */}
              <TableCard title="Monthly Housing Payment">
                <ResultRow label="Principal & Interest" value={fmt2(results.monthlyMortgagePayment)} />
                <ResultRow label="Property Tax" value={fmt2(propTaxMonthlyEffective)} />
                <ResultRow label="PMI" value={fmt2(loan.pmiMonthly ?? 0)} />
                <ResultRow label="Home Insurance" value={fmt2(homeInsuranceMonthly)} />
                <ResultRow label="Total before tax savings" value={fmt2(monthlyHousingBeforeTaxSavings)} variant="divider-above" bold />
                <ResultRow label="Tax savings (federal + state)" value={`−${fmt2(results.taxSavingsMonthlyYr1)}`} variant="green" />
                <ResultRow label="Net monthly payment" value={fmt2(monthlyHousingAfterTaxSavings)} variant="divider-above" bold />
              </TableCard>

              {/* ── Homeowner Deductions ── */}
              <TableCard title="Homeowner Deductions">
                <div style={{ display: "grid", gridTemplateColumns: results.hasStateTax ? "1fr auto auto" : "1fr auto", gap: "0 1rem" }}>
                  <div />
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right", paddingBottom: "0.5rem" }}>Federal</span>
                  {results.hasStateTax && <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right", paddingBottom: "0.5rem" }}>State</span>}
                </div>
                {[
                  ["Mortgage Interest (Yr 1)", results.deductLoanInterest, results.stateDeductLoanInterest],
                  ["Property Tax", results.deductPropTax, results.stateDeductPropTax],
                  ["PMI" + (results.deductPmi === 0 && tax.taxYear < 2026 ? " (2026+)" : ""), results.deductPmi, results.stateDeductPmi],
                ].map(([label, fed, state]) => (
                  <div key={String(label)} style={{
                    display: "grid",
                    gridTemplateColumns: results.hasStateTax ? "1fr auto auto" : "1fr auto",
                    gap: "0 1rem",
                    padding: "0.4rem 0",
                    borderTop: "1px solid var(--border)",
                    alignItems: "center",
                  }}>
                    <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{label}</span>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-primary)", textAlign: "right" }}>{fmt(fed as number)}</span>
                    {results.hasStateTax && <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-secondary)", textAlign: "right" }}>{fmt(state as number)}</span>}
                  </div>
                ))}
              </TableCard>

              {/* ── SALT Cap ── */}
              <TableCard title="SALT Cap — Your Allowable">
                <div style={{
                  display: "grid",
                  gridTemplateColumns: results.hasStateTax ? "1fr auto auto" : "1fr auto",
                  gap: "0 1rem",
                  padding: "0.4rem 0",
                  alignItems: "center",
                }}>
                  <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>SALT Cap Limit</span>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-primary)", textAlign: "right" }}>{fmt(results.saltCap)}</span>
                  {results.hasStateTax && (
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-secondary)", textAlign: "right" }}>
                      {results.stateSaltCapAllowable === Infinity ? "Unlimited" : fmt(results.stateSaltCapAllowable)}
                    </span>
                  )}
                </div>
              </TableCard>

              {/* ── Federal Tax Liability ── */}
              <TableCard title="Federal Tax Liability">
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto auto",
                  gap: "0 1rem",
                  paddingBottom: "0.5rem",
                }}>
                  <div />
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>Before</span>
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>After</span>
                </div>
                {[
                  ...(tax.amtFlag !== "YES" ? [["Standard Tax", results.stdTaxPreHouse, results.stdTaxPostHouse]] : []),
                  ["Tentative AMT", results.amtPreHouse, results.amtPostHouse],
                  ["Taxes Owed (higher)", results.actualTaxPreHouse, results.actualTaxPostHouse],
                ].map(([label, before, after], i) => (
                  <div key={String(label)} style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto auto",
                    gap: "0 1rem",
                    padding: "0.4rem 0",
                    borderTop: "1px solid var(--border)",
                    alignItems: "center",
                  }}>
                    <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{label}</span>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-primary)", textAlign: "right" }}>{fmt(before as number)}</span>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: i === 2 ? "var(--green)" : "var(--text-secondary)", textAlign: "right" }}>{fmt(after as number)}</span>
                  </div>
                ))}
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.5rem 0 0",
                  borderTop: "1px solid var(--border)",
                  marginTop: "0.25rem",
                }}>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)" }}>Annual Federal Tax Savings</span>
                  <span style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "1.25rem",
                    fontWeight: 600,
                    color: "var(--green)",
                  }}>{fmt(results.federalTaxSavingsAnnual)}</span>
                </div>
              </TableCard>

              {/* ── State Tax Liability ── */}
              {results.hasStateTax && (
                <TableCard title="State Tax Liability">
                  <div style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto auto",
                    gap: "0 1rem",
                    paddingBottom: "0.5rem",
                  }}>
                    <div />
                    <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>Before</span>
                    <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>After</span>
                  </div>
                  {[
                    [results.stateHasAmt ? "Standard Tax" : "State Income Tax", results.stateTaxPreHouse, results.stateTaxPostHouse],
                    ...(results.stateHasAmt ? [
                      ["Tentative AMT", results.stateAmtPreHouse, results.stateAmtPostHouse],
                      ["Taxes Owed (higher)", results.stateActualTaxPreHouse, results.stateActualTaxPostHouse],
                    ] : []),
                  ].map(([label, before, after], i) => (
                    <div key={String(label)} style={{
                      display: "grid",
                      gridTemplateColumns: "1fr auto auto",
                      gap: "0 1rem",
                      padding: "0.4rem 0",
                      borderTop: "1px solid var(--border)",
                      alignItems: "center",
                    }}>
                      <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{label}</span>
                      <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-primary)", textAlign: "right" }}>{fmt(before as number)}</span>
                      <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-secondary)", textAlign: "right" }}>{fmt(after as number)}</span>
                    </div>
                  ))}
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.5rem 0 0",
                    borderTop: "1px solid var(--border)",
                    marginTop: "0.25rem",
                  }}>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)" }}>Annual State Tax Savings</span>
                    <span style={{
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontSize: "1.25rem",
                      fontWeight: 600,
                      color: "var(--green)",
                    }}>{fmt(results.stateTaxSavingsAnnual)}</span>
                  </div>
                </TableCard>
              )}

              {/* Disclaimer */}
              <p style={{
                fontSize: "0.72rem",
                color: "var(--text-muted)",
                lineHeight: 1.65,
                paddingTop: "0.5rem",
              }}>
                Estimates are for Year 1 only. This is not tax advice. Consult a qualified tax professional.
                Deduction amounts depend on your actual tax situation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
