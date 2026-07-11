"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { saveProfile, loadProfile } from "@/lib/supabase/profile-actions";
import type { TaxInputs, LoanInputs, FilingStatus } from "@/types";

const STATES: [string, string][] = [
  ["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],
  ["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["FL","Florida"],["GA","Georgia"],
  ["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],
  ["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],
  ["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],
  ["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],
  ["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],
  ["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],
  ["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],
  ["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],
];

const EMPTY_TAX: TaxInputs = {
  fileStatus: "",
  taxYear: new Date().getFullYear(),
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

const EMPTY_LOAN: LoanInputs = {
  homeValue: null,
  propTaxPercent: null,
  propTaxMonthly: null,
  homeInsurancePercent: null,
  homeInsuranceMonthly: null,
  loanAmount: null,
  loanAmountPercent: null,
  rate: null,
  term: null,
  pmiMonthly: null,
  discountPoints: null,
};

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label
      htmlFor={htmlFor}
      style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--text-muted)", marginBottom: "0.25rem", display: "block" }}
    >
      {children}
    </label>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function numVal(v: number | null): string {
  return v === null || v === undefined ? "" : String(v);
}

function parseNum(s: string): number | null {
  const n = parseFloat(s.replace(/,/g, ""));
  return isNaN(n) ? null : n;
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

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [notSignedIn, setNotSignedIn] = useState(false);
  const [tax, setTax] = useState<TaxInputs>(EMPTY_TAX);
  const [loan, setLoan] = useState<LoanInputs>(EMPTY_LOAN);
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
        setLoan({ ...EMPTY_LOAN, ...profile.loan });
      }
      setLoading(false);
    })();
  }, []);

  function patchTax(partial: Partial<TaxInputs>) {
    setTax(prev => ({ ...prev, ...partial }));
  }
  function patchLoan(partial: Partial<LoanInputs>) {
    setLoan(prev => ({ ...prev, ...partial }));
  }

  function handleSave() {
    setMessage(null);
    startTransition(async () => {
      const result = await saveProfile(tax, loan);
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

  const inputStyle = { marginTop: "0" };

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

        {/* ── Tax Info ─────────────────────────────────────────────────────── */}
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.75rem" }}>
          <SectionTitle>Tax Information</SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1.25rem" }}>

            <Field label="Tax Year" htmlFor="taxYear">
              <input
                id="taxYear"
                type="number"
                className="dark-input"
                style={inputStyle}
                value={tax.taxYear}
                onChange={e => patchTax({ taxYear: parseInt(e.target.value) || new Date().getFullYear() })}
              />
            </Field>

            <Field label="Filing Status" htmlFor="fileStatus">
              <select
                id="fileStatus"
                className="dark-select"
                value={tax.fileStatus}
                onChange={e => patchTax({ fileStatus: e.target.value as FilingStatus | "" })}
              >
                <option value="">-- Choose --</option>
                <option value="single">Single</option>
                <option value="married_filing_jointly">Married Filing Jointly</option>
                <option value="married_filing_separately">Married Filing Separately</option>
                <option value="head_of_household">Head of Household</option>
                <option value="surviving_spouse">Surviving Spouse</option>
              </select>
            </Field>

            <Field label="State" htmlFor="state">
              <select
                id="state"
                className="dark-select"
                value={tax.state}
                onChange={e => patchTax({ state: e.target.value })}
              >
                <option value="">-- Choose --</option>
                {STATES.map(([code, name]) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </Field>

            <Field label="Do You Itemize?" htmlFor="itemizeFlag">
              <select
                id="itemizeFlag"
                className="dark-select"
                value={tax.itemizeFlag}
                onChange={e => patchTax({ itemizeFlag: e.target.value as "YES" | "NO" | "" })}
              >
                <option value="">-- Choose --</option>
                <option value="YES">Yes — Schedule A</option>
                <option value="NO">No — Standard deduction</option>
              </select>
            </Field>

            <Field label="Pay AMT?" htmlFor="amtFlag">
              <select
                id="amtFlag"
                className="dark-select"
                value={tax.amtFlag}
                onChange={e => patchTax({ amtFlag: e.target.value as "YES" | "NO" | "" })}
              >
                <option value="">-- Choose --</option>
                <option value="YES">Yes — I paid AMT</option>
                <option value="NO">No AMT</option>
              </select>
            </Field>

            <Field label="AGI ($)" htmlFor="agi">
              <input
                id="agi"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 150000"
                value={numVal(tax.agi)}
                onChange={e => patchTax({ agi: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Federal Taxable Income ($)" htmlFor="fedTaxableIncome">
              <input
                id="fedTaxableIncome"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 130000"
                value={numVal(tax.fedTaxableIncome)}
                onChange={e => patchTax({ fedTaxableIncome: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Federal Income Tax Paid ($)" htmlFor="fedIncomeTax">
              <input
                id="fedIncomeTax"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 24000"
                value={numVal(tax.fedIncomeTax)}
                onChange={e => patchTax({ fedIncomeTax: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="State & Local Income Tax ($)" htmlFor="stateLocalIncomeTax">
              <input
                id="stateLocalIncomeTax"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 8000"
                value={numVal(tax.stateLocalIncomeTax)}
                onChange={e => patchTax({ stateLocalIncomeTax: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="State Personal Property Tax ($)" htmlFor="statePersonalPropTax">
              <input
                id="statePersonalPropTax"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 0"
                value={numVal(tax.statePersonalPropTax)}
                onChange={e => patchTax({ statePersonalPropTax: parseNum(e.target.value) })}
              />
            </Field>

            {tax.itemizeFlag === "YES" && (
              <Field label="AMT Income ($)" htmlFor="amtIncome">
                <input
                  id="amtIncome"
                  type="number"
                  className="dark-input"
                  style={inputStyle}
                  placeholder="e.g. 160000"
                  value={numVal(tax.amtIncome)}
                  onChange={e => patchTax({ amtIncome: parseNum(e.target.value) })}
                />
              </Field>
            )}

            {tax.itemizeFlag === "NO" && (
              <Field label="Other Deductions ($)" htmlFor="otherDeductions">
                <input
                  id="otherDeductions"
                  type="number"
                  className="dark-input"
                  style={inputStyle}
                  placeholder="e.g. 0"
                  value={numVal(tax.otherDeductions)}
                  onChange={e => patchTax({ otherDeductions: parseNum(e.target.value) })}
                />
              </Field>
            )}

          </div>
        </div>

        {/* ── Loan / Property Info ──────────────────────────────────────────── */}
        <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.75rem" }}>
          <SectionTitle>Loan &amp; Property Information</SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1.25rem" }}>

            <Field label="Home Value ($)" htmlFor="homeValue">
              <input
                id="homeValue"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 800000"
                value={numVal(loan.homeValue)}
                onChange={e => patchLoan({ homeValue: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Loan Amount ($)" htmlFor="loanAmount">
              <input
                id="loanAmount"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 640000"
                value={numVal(loan.loanAmount)}
                onChange={e => patchLoan({ loanAmount: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Loan Amount (% of home)" htmlFor="loanAmountPercent">
              <input
                id="loanAmountPercent"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 80"
                value={numVal(loan.loanAmountPercent)}
                onChange={e => patchLoan({ loanAmountPercent: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Interest Rate (%)" htmlFor="rate">
              <input
                id="rate"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 6.75"
                value={numVal(loan.rate)}
                onChange={e => patchLoan({ rate: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Loan Term (years)" htmlFor="term">
              <input
                id="term"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 30"
                value={numVal(loan.term)}
                onChange={e => patchLoan({ term: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Monthly PMI ($)" htmlFor="pmiMonthly">
              <input
                id="pmiMonthly"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 0"
                value={numVal(loan.pmiMonthly)}
                onChange={e => patchLoan({ pmiMonthly: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Discount Points ($)" htmlFor="discountPoints">
              <input
                id="discountPoints"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 0"
                value={numVal(loan.discountPoints)}
                onChange={e => patchLoan({ discountPoints: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Property Tax (monthly $)" htmlFor="propTaxMonthly">
              <input
                id="propTaxMonthly"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 833"
                value={numVal(loan.propTaxMonthly)}
                onChange={e => patchLoan({ propTaxMonthly: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Property Tax (% of value)" htmlFor="propTaxPercent">
              <input
                id="propTaxPercent"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 1.25"
                value={numVal(loan.propTaxPercent)}
                onChange={e => patchLoan({ propTaxPercent: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Home Insurance (monthly $)" htmlFor="homeInsuranceMonthly">
              <input
                id="homeInsuranceMonthly"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 150"
                value={numVal(loan.homeInsuranceMonthly)}
                onChange={e => patchLoan({ homeInsuranceMonthly: parseNum(e.target.value) })}
              />
            </Field>

            <Field label="Home Insurance (% of value)" htmlFor="homeInsurancePercent">
              <input
                id="homeInsurancePercent"
                type="number"
                className="dark-input"
                style={inputStyle}
                placeholder="e.g. 0.25"
                value={numVal(loan.homeInsurancePercent)}
                onChange={e => patchLoan({ homeInsurancePercent: parseNum(e.target.value) })}
              />
            </Field>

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
