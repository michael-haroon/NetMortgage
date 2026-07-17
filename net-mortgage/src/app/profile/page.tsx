"use client";

import { useState, useEffect, useCallback, useTransition } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { saveOwnedHomesProfile, loadProfile } from "@/lib/supabase/profile-actions";
import TooltipLabel from "@/components/TooltipLabel";
import CurrencyInput from "@/components/CurrencyInput";
import { getSupportedStates } from "@/lib/state-tax-parameters";
import { SUPPORTED_TAX_YEARS } from "@/lib/federal-tax-parameters";
import type { TaxInputs, OwnedHomeInputs, OwnedLoanInputs, FilingStatus } from "@/types";

const EMPTY_TAX: TaxInputs = {
  fileStatus: "",
  taxYear: SUPPORTED_TAX_YEARS[SUPPORTED_TAX_YEARS.length - 1] ?? new Date().getFullYear(),
  state: "",
  itemizeFlag: "",
  amtFlag: "",
  agi: null,
  amtIncome: null,
  fedTaxableIncome: null,
  fedIncomeTax: null,
  stateLocalIncomeTax: null,
  statePersonalPropTax: null,
  amtAddback: null,
  otherDeductions: null,
};

const EMPTY_HOME: OwnedHomeInputs = {
  purchasedPre2017: "",
  annualPropertyTax: null,
  annualHomeInsurance: null,
};

const EMPTY_LOAN: OwnedLoanInputs = {
  beginningBalance: null,
  endBalance: null,
  annualInterestPaid: null,
  annualPmiPaid: null,
  monthlyPayment: null,
};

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
      className="dark-select"
    >
      {children}
    </select>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p style={{
      fontSize: "0.7rem",
      fontWeight: 600,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      color: "var(--accent)",
      marginBottom: "1rem",
      marginTop: "0.25rem",
    }}>
      {children}
    </p>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>
      {children}
    </h4>
  );
}

const card: React.CSSProperties = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.75rem" };
const subGroup: React.CSSProperties = { marginBottom: "1.25rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" };
const fieldGrid: React.CSSProperties = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "1.25rem" };

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [notSignedIn, setNotSignedIn] = useState(false);
  const [tax, setTax] = useState<TaxInputs>(EMPTY_TAX);
  const [home1, setHome1] = useState<OwnedHomeInputs>(EMPTY_HOME);
  const [loan1, setLoan1] = useState<OwnedLoanInputs>(EMPTY_LOAN);
  const [home2, setHome2] = useState<OwnedHomeInputs>(EMPTY_HOME);
  const [loan2, setLoan2] = useState<OwnedLoanInputs>(EMPTY_LOAN);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setNotSignedIn(true); setLoading(false); return; }
      const profile = await loadProfile();
      if (profile) {
        setTax({ ...EMPTY_TAX, ...profile.tax });
        setHome1({ ...EMPTY_HOME, ...profile.home1 });
        setLoan1({ ...EMPTY_LOAN, ...profile.loan1 });
        setHome2({ ...EMPTY_HOME, ...profile.home2 });
        setLoan2({ ...EMPTY_LOAN, ...profile.loan2 });
      }
      setLoading(false);
    })();
  }, []);

  const patchTax = useCallback((partial: Partial<TaxInputs>) => setTax((prev) => ({ ...prev, ...partial })), []);
  const patchHome1 = useCallback((partial: Partial<OwnedHomeInputs>) => setHome1((prev) => ({ ...prev, ...partial })), []);
  const patchLoan1 = useCallback((partial: Partial<OwnedLoanInputs>) => setLoan1((prev) => ({ ...prev, ...partial })), []);
  const patchHome2 = useCallback((partial: Partial<OwnedHomeInputs>) => setHome2((prev) => ({ ...prev, ...partial })), []);
  const patchLoan2 = useCallback((partial: Partial<OwnedLoanInputs>) => setLoan2((prev) => ({ ...prev, ...partial })), []);

  function handleSave() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveOwnedHomesProfile(tax, home1, loan1, home2, loan2);
      setMessage(result.ok
        ? { ok: true, text: "Profile saved successfully." }
        : { ok: false, text: result.error ?? "Failed to save." }
      );
      setTimeout(() => setMessage(null), 4000);
    });
  }

  if (loading) {
    return (
      <div style={{ maxWidth: 720, margin: "6rem auto", padding: "0 1.5rem", color: "var(--text-muted)", textAlign: "center" }}>
        Loading…
      </div>
    );
  }

  if (notSignedIn) {
    return (
      <div style={{ maxWidth: 480, margin: "6rem auto", padding: "0 1.5rem", textAlign: "center" }}>
        <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
          Sign in to view and edit your saved profile.
        </p>
        <Link href="/sign-in" className="btn-primary" style={{ textDecoration: "none" }}>
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "3.5rem 1.5rem 5rem" }}>
      {/* Header */}
      <div style={{ marginBottom: "2.5rem" }}>
        <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "0.4rem" }}>
          Your Account
        </p>
        <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.25rem", fontWeight: 500, color: "var(--text-primary)", marginBottom: "0.5rem" }}>
          Saved Profile
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-muted)", lineHeight: 1.65 }}>
          These values pre-fill the calculators when you click &ldquo;Use profile info.&rdquo; Edit anything and save to update.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>

        {/* ── User Tax Information ────────────────────────────────────────── */}
        <div style={card}>
          <SectionTitle>User Tax Information</SectionTitle>

          <div style={{ marginBottom: "1rem" }}>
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

          <div style={{ marginBottom: "1rem" }}>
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

          <div style={{ marginBottom: "1rem" }}>
            <TooltipLabel label="Tax Year" tip="The tax year whose rates and parameters are used." htmlFor="taxYear" />
            <Select id="taxYear" value={String(tax.taxYear)} onChange={(v) => patchTax({ taxYear: Number(v) })}>
              {SUPPORTED_TAX_YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </Select>
          </div>

          <div style={{ marginBottom: "1rem" }}>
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
              <option value="NO">No — I took the standard deduction</option>
            </Select>
          </div>

          {tax.itemizeFlag === "YES" && (
            <>
              <div style={{ marginBottom: "1rem" }}>
                <TooltipLabel
                  label="Did you pay Alternative Minimum Tax (AMT) last year?"
                  tip='You paid AMT if Form 6251 is included in your tax returns, otherwise you did not. Most taxpayers do not pay AMT, so the more likely answer is "No"'
                  htmlFor="amtFlag"
                  required
                />
                <Select id="amtFlag" required value={tax.amtFlag} onChange={(v) => patchTax({ amtFlag: v as "YES" | "NO" | "" })}>
                  <option value="">-- Choose one --</option>
                  <option value="YES">Yes</option>
                  <option value="NO">No</option>
                </Select>
              </div>

              {tax.amtFlag === "YES" && (
                <div style={{ ...subGroup, borderLeft: "2px solid rgba(200,168,75,0.3)" }}>
                  <div style={fieldGrid}>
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
                </div>
              )}

              {tax.amtFlag === "NO" && (
                <div style={{ ...subGroup, borderLeft: "2px solid rgba(107,156,240,0.25)" }}>
                  <div style={fieldGrid}>
                    <div>
                      <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi2" required />
                      <CurrencyInput id="agi2" name="agi2" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                    </div>
                    <div>
                      <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable2" required />
                      <CurrencyInput id="fedTaxable2" name="fedTaxable2" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} />
                    </div>
                    <div>
                      <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax2" required />
                      <CurrencyInput id="stateIncomeTax2" name="stateIncomeTax2" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                    </div>
                    <div>
                      <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax2" required />
                      <CurrencyInput id="statePropTax2" name="statePropTax2" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                    </div>
                    <div>
                      <TooltipLabel
                        label="AMT Add-back (other items)"
                        tip="Additions to AMT income excluding SALT. In most cases this is $0. See IRS Form 6251 Lines 2b–3 for details."
                        htmlFor="amtAddback2"
                      />
                      <CurrencyInput id="amtAddback2" name="amtAddback2" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {tax.itemizeFlag === "NO" && (
            <div style={subGroup}>
              <div style={fieldGrid}>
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
                    tip="Charitable contributions, medical expenses, etc. Used to compare standard vs itemized after house purchase."
                    htmlFor="otherDeductions_no"
                  />
                  <CurrencyInput id="otherDeductions_no" name="otherDeductions_no" value={tax.otherDeductions} onChange={(v) => patchTax({ otherDeductions: v })} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Currently-Owned First Home House and Loan Information ───────── */}
        <div style={card}>
          <SectionTitle>Currently-Owned First Home House and Loan Information</SectionTitle>

          <SubHeading>House Info</SubHeading>
          <div style={{ ...fieldGrid, marginBottom: "1.5rem" }}>
            <div>
              <TooltipLabel
                label="Purchased on or before December 15, 2017?"
                tip="This determines the historic mortgage interest limit for the property."
                htmlFor="home1Pre2017"
                required
              />
              <Select id="home1Pre2017" required value={home1.purchasedPre2017} onChange={(v) => patchHome1({ purchasedPre2017: v as "YES" | "NO" | "" })}>
                <option value="">-- Choose one --</option>
                <option value="YES">Yes</option>
                <option value="NO">No</option>
              </Select>
            </div>
            <div>
              <TooltipLabel label="Annual Property Taxes" tip="Total annual property tax for this home." htmlFor="home1PropertyTax" required />
              <CurrencyInput id="home1PropertyTax" name="home1PropertyTax" value={home1.annualPropertyTax} onChange={(v) => patchHome1({ annualPropertyTax: v })} />
            </div>
            <div>
              <TooltipLabel label="Annual Home Insurance" tip="Total annual homeowners insurance cost for this home." htmlFor="home1HomeInsurance" required />
              <CurrencyInput id="home1HomeInsurance" name="home1HomeInsurance" value={home1.annualHomeInsurance} onChange={(v) => patchHome1({ annualHomeInsurance: v })} />
            </div>
          </div>

          <SubHeading>Loan Info</SubHeading>
          <div style={fieldGrid}>
            <div>
              <TooltipLabel label="Outstanding Principal — Beginning of Year" tip="Beginning balance for this loan at the start of the year." htmlFor="loan1Begin" required />
              <CurrencyInput id="loan1Begin" name="loan1Begin" value={loan1.beginningBalance} onChange={(v) => patchLoan1({ beginningBalance: v })} />
            </div>
            <div>
              <TooltipLabel label="Outstanding Principal — End of Year" tip="Ending balance for this loan at year-end." htmlFor="loan1End" required />
              <CurrencyInput id="loan1End" name="loan1End" value={loan1.endBalance} onChange={(v) => patchLoan1({ endBalance: v })} />
            </div>
            <div>
              <TooltipLabel label="Annual Interest Paid" tip="Total mortgage interest paid during the year." htmlFor="loan1Interest" required />
              <CurrencyInput id="loan1Interest" name="loan1Interest" value={loan1.annualInterestPaid} onChange={(v) => patchLoan1({ annualInterestPaid: v })} />
            </div>
            <div>
              <TooltipLabel label="Principal & Interest Monthly Payment" tip="Enter the monthly principal and interest amount for this loan." htmlFor="loan1MonthlyPayment" required />
              <CurrencyInput id="loan1MonthlyPayment" name="loan1MonthlyPayment" value={loan1.monthlyPayment} onChange={(v) => patchLoan1({ monthlyPayment: v })} />
            </div>
            <div>
              <TooltipLabel label="Annual PMI Paid" tip="Total PMI premiums paid during the year." htmlFor="loan1Pmi" />
              <CurrencyInput id="loan1Pmi" name="loan1Pmi" value={loan1.annualPmiPaid} onChange={(v) => patchLoan1({ annualPmiPaid: v })} />
            </div>
          </div>
        </div>

        {/* ── Currently-Owned Second Home House and Loan Information ──────── */}
        <div style={card}>
          <SectionTitle>Currently-Owned Second Home House and Loan Information</SectionTitle>

          <SubHeading>House Info</SubHeading>
          <div style={{ ...fieldGrid, marginBottom: "1.5rem" }}>
            <div>
              <TooltipLabel
                label="Purchased on or before December 15, 2017?"
                tip="Only answer if you own a second home."
                htmlFor="home2Pre2017"
              />
              <Select id="home2Pre2017" value={home2.purchasedPre2017} onChange={(v) => patchHome2({ purchasedPre2017: v as "YES" | "NO" | "" })}>
                <option value="">-- Choose one --</option>
                <option value="YES">Yes</option>
                <option value="NO">No</option>
              </Select>
            </div>
            <div>
              <TooltipLabel label="Annual Property Taxes" tip="Total annual property tax for this second home." htmlFor="home2PropertyTax" />
              <CurrencyInput id="home2PropertyTax" name="home2PropertyTax" value={home2.annualPropertyTax} onChange={(v) => patchHome2({ annualPropertyTax: v })} />
            </div>
            <div>
              <TooltipLabel label="Annual Home Insurance" tip="Total annual homeowners insurance cost for this second home." htmlFor="home2HomeInsurance" />
              <CurrencyInput id="home2HomeInsurance" name="home2HomeInsurance" value={home2.annualHomeInsurance} onChange={(v) => patchHome2({ annualHomeInsurance: v })} />
            </div>
          </div>

          <SubHeading>Loan Info</SubHeading>
          <div style={fieldGrid}>
            <div>
              <TooltipLabel label="Outstanding Principal — Beginning of Year" tip="Beginning balance for second home loan if applicable." htmlFor="loan2Begin" />
              <CurrencyInput id="loan2Begin" name="loan2Begin" value={loan2.beginningBalance} onChange={(v) => patchLoan2({ beginningBalance: v })} />
            </div>
            <div>
              <TooltipLabel label="Outstanding Principal — End of Year" tip="Ending balance for second home loan if applicable." htmlFor="loan2End" />
              <CurrencyInput id="loan2End" name="loan2End" value={loan2.endBalance} onChange={(v) => patchLoan2({ endBalance: v })} />
            </div>
            <div>
              <TooltipLabel label="Annual Interest Paid" tip="Total interest paid during the year for this loan." htmlFor="loan2Interest" />
              <CurrencyInput id="loan2Interest" name="loan2Interest" value={loan2.annualInterestPaid} onChange={(v) => patchLoan2({ annualInterestPaid: v })} />
            </div>
            <div>
              <TooltipLabel label="Principal & Interest Monthly Payment" tip="Enter the monthly principal and interest amount for this loan." htmlFor="loan2MonthlyPayment" />
              <CurrencyInput id="loan2MonthlyPayment" name="loan2MonthlyPayment" value={loan2.monthlyPayment} onChange={(v) => patchLoan2({ monthlyPayment: v })} />
            </div>
            <div>
              <TooltipLabel label="Annual PMI Paid" tip="Total PMI premiums paid during the year for this loan." htmlFor="loan2Pmi" />
              <CurrencyInput id="loan2Pmi" name="loan2Pmi" value={loan2.annualPmiPaid} onChange={(v) => patchLoan2({ annualPmiPaid: v })} />
            </div>
          </div>
        </div>

        {/* ── Save bar ──────────────────────────────────────────────────────── */}
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <button
            className="btn-primary"
            onClick={handleSave}
            disabled={isPending}
            style={{ border: "none", cursor: isPending ? "not-allowed" : "pointer", opacity: isPending ? 0.6 : 1 }}
          >
            {isPending ? "Saving…" : "Save Profile"}
          </button>

          {message && (
            <span style={{
              fontSize: "0.8125rem",
              color: message.ok ? "var(--green)" : "var(--red)",
              background: message.ok ? "var(--green-dim)" : "var(--red-dim)",
              border: `1px solid ${message.ok ? "rgba(82,201,138,0.2)" : "rgba(224,112,112,0.2)"}`,
              borderRadius: 8,
              padding: "0.4rem 0.875rem",
            }}>
              {message.text}
            </span>
          )}

          <Link
            href="/calculator"
            style={{ fontSize: "0.8125rem", color: "var(--text-muted)", textDecoration: "none", marginLeft: "auto" }}
          >
            Go to calculators &rarr;
          </Link>
        </div>

      </div>
    </div>
  );
}
