"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { TaxInputs, LoanInputs } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type ModalStep = 0 | 1 | 2 | 3 | 4 | 5;

interface ModalData {
  // Step 1 — Personal
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  // Step 2 — Property
  propertyType: string;
  occupancy: string;
  estimatedValue: number | null;
  apn: string;
  // Step 3 — Loan intent
  transactionType: string;
  targetLoanAmount: number | null;
  creditScore: number | null;
  employmentStatus: string;
  annualIncome: number | null;
  urgencyDays: string;
  // Step 4 — Co-borrower
  coBorrowerFirst: string;
  coBorrowerLast: string;
  coBorrowerEmail: string;
  coBorrowerPhone: string;
  coBorrowerEmployment: string;
  coBorrowerIncome: number | null;
  coBorrowerCreditScore: number | null;
  // Step 5
  tcpaConsent: boolean;
}

function emptyData(): ModalData {
  return {
    firstName: "", lastName: "", email: "", phone: "",
    street: "", city: "", state: "", zip: "", county: "",
    propertyType: "", occupancy: "", estimatedValue: null, apn: "",
    transactionType: "", targetLoanAmount: null, creditScore: null,
    employmentStatus: "", annualIncome: null, urgencyDays: "30",
    coBorrowerFirst: "", coBorrowerLast: "", coBorrowerEmail: "",
    coBorrowerPhone: "", coBorrowerEmployment: "",
    coBorrowerIncome: null, coBorrowerCreditScore: null,
    tcpaConsent: false,
  };
}

// ─── Design system sub-components ────────────────────────────────────────────

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
      <label style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-secondary)" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function NumberCurrencyInput({
  value,
  onChange,
  placeholder,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
}) {
  return (
    <div className="currency-wrapper">
      <span className="currency-symbol">$</span>
      <input
        type="number"
        className="currency-input"
        value={value ?? ""}
        placeholder={placeholder ?? "0"}
        min={0}
        onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      />
    </div>
  );
}

function NavButtons({
  onBack,
  onNext,
  onSkip,
  nextLabel,
  nextDisabled,
}: {
  onBack?: () => void;
  onNext: () => void;
  onSkip?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1.5rem", gap: "0.5rem" }}>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        {onBack && (
          <button
            type="button"
            className="btn-ghost"
            onClick={onBack}
            style={{ cursor: "pointer" }}
          >
            Back
          </button>
        )}
        {onSkip && (
          <button
            type="button"
            className="btn-ghost"
            onClick={onSkip}
            style={{ cursor: "pointer", color: "var(--text-muted)" }}
          >
            Skip
          </button>
        )}
      </div>
      <button
        type="button"
        className="btn-primary"
        onClick={onNext}
        disabled={nextDisabled}
        style={{
          border: "none",
          cursor: nextDisabled ? "not-allowed" : "pointer",
          opacity: nextDisabled ? 0.5 : 1,
        }}
      >
        {nextLabel ?? "Continue"}
      </button>
    </div>
  );
}

// ─── Lead JSON builder ────────────────────────────────────────────────────────

function buildLeadJson(data: ModalData, tax: TaxInputs | null, loan: LoanInputs | null) {
  const annualPropTax =
    loan?.propTaxMonthly != null
      ? loan.propTaxMonthly * 12
      : loan?.propTaxPercent != null && loan?.homeValue != null
      ? (loan.propTaxPercent / 100) * loan.homeValue
      : 0;

  return {
    lead_metadata: {
      lead_id: crypto.randomUUID(),
      timestamp_utc: new Date().toISOString(),
      lead_source: "Direct_Organic_Landing_Page",
      opt_in_tcpa_compliant: data.tcpaConsent,
      exclusivity_type: "Exclusive",
    },
    borrower_profile: {
      primary_borrower: {
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        phone_primary: data.phone,
        phone_secondary: "",
        current_address: data.street,
        city: data.city,
        state: data.state,
        zip_code: data.zip,
        county: data.county,
        employment_status: data.employmentStatus || "Unknown",
        annual_verifiable_income: data.annualIncome ?? (tax?.agi ?? 0),
        estimated_credit_score_fico: data.creditScore ?? 0,
      },
      co_borrower:
        data.coBorrowerFirst
          ? {
              first_name: data.coBorrowerFirst,
              last_name: data.coBorrowerLast,
              email: data.coBorrowerEmail,
              phone_primary: data.coBorrowerPhone,
              employment_status: data.coBorrowerEmployment || "Unknown",
              annual_verifiable_income: data.coBorrowerIncome ?? 0,
              estimated_credit_score_fico: data.coBorrowerCreditScore ?? 0,
            }
          : null,
    },
    subject_property_details: {
      apn_parcel_id: data.apn || null,
      property_address: data.street,
      city: data.city,
      state: data.state || (tax?.state ?? ""),
      zip_code: data.zip,
      county: data.county,
      property_type: data.propertyType || "Single_Family_Residential",
      occupancy_status: data.occupancy || "Primary_Residence",
      estimated_market_value: data.estimatedValue ?? (loan?.homeValue ?? 0),
      last_valuation_date: new Date().toISOString().split("T")[0],
    },
    current_mortgage_data: {
      first_mortgage: {
        lien_position: 1,
        current_lender: "",
        original_loan_amount: loan?.loanAmount ?? 0,
        current_principal_balance: loan?.loanAmount ?? 0,
        loan_origination_date: "",
        interest_rate_percent: loan?.rate ?? 0,
        rate_type: "Fixed",
        loan_term_years: loan?.term ?? 30,
        loan_type: "Conventional_Conforming",
        monthly_principal_interest_payment: 0,
        escrow_indicator: true,
        prepayment_penalty_indicator: false,
      },
    },
    tax_and_assessment_data: {
      annual_property_tax_amount: annualPropTax,
      tax_year: tax?.taxYear ?? new Date().getFullYear(),
      tax_delinquency_status: false,
      tax_delinquent_amount_due: 0,
    },
    financial_indicators_and_intent: {
      desired_transaction_type: data.transactionType || "Purchase",
      target_loan_amount: data.targetLoanAmount ?? (loan?.loanAmount ?? 0),
      estimated_combined_loan_to_value_cltv:
        data.targetLoanAmount && data.estimatedValue
          ? Math.round((data.targetLoanAmount / data.estimatedValue) * 1000) / 10
          : 0,
      estimated_debt_to_income_dti: 0,
      urgency_timeframe_days: Number(data.urgencyDays) || 30,
    },
  };
}

// ─── Step sub-components ──────────────────────────────────────────────────────

function StepConsent({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <div style={{ textAlign: "center", padding: "1.5rem 0" }}>
      <p
        style={{
          fontSize: "0.9375rem",
          color: "var(--text-secondary)",
          lineHeight: 1.65,
          marginBottom: "1.75rem",
          maxWidth: "380px",
          margin: "0 auto 1.75rem",
        }}
      >
        We can pre-fill this form using your calculator data and saved profile. May we use your
        information to speed things up?
      </p>
      <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
        <button
          type="button"
          className="btn-primary"
          onClick={onYes}
          style={{ border: "none", cursor: "pointer" }}
        >
          Yes, pre-fill for me
        </button>
        <button type="button" className="btn-ghost" onClick={onNo} style={{ cursor: "pointer" }}>
          No, I&apos;ll enter manually
        </button>
      </div>
    </div>
  );
}

function StepPersonalInfo({
  data,
  patch,
  onBack,
  onNext,
}: {
  data: ModalData;
  patch: (p: Partial<ModalData>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const canContinue = data.firstName && data.lastName && data.email && data.phone && data.city && data.state && data.zip;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <FormField label="First Name">
          <input className="dark-input" value={data.firstName} onChange={(e) => patch({ firstName: e.target.value })} placeholder="Alexander" />
        </FormField>
        <FormField label="Last Name">
          <input className="dark-input" value={data.lastName} onChange={(e) => patch({ lastName: e.target.value })} placeholder="Smith" />
        </FormField>
      </div>
      <FormField label="Email">
        <input className="dark-input" type="email" value={data.email} onChange={(e) => patch({ email: e.target.value })} placeholder="you@example.com" />
      </FormField>
      <FormField label="Phone">
        <input className="dark-input" type="tel" value={data.phone} onChange={(e) => patch({ phone: e.target.value })} placeholder="+1-555-867-5309" />
      </FormField>
      <FormField label="Street Address">
        <input className="dark-input" value={data.street} onChange={(e) => patch({ street: e.target.value })} placeholder="123 Main St" />
      </FormField>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <FormField label="City">
          <input className="dark-input" value={data.city} onChange={(e) => patch({ city: e.target.value })} placeholder="Austin" />
        </FormField>
        <FormField label="State">
          <input className="dark-input" value={data.state} onChange={(e) => patch({ state: e.target.value })} placeholder="TX" maxLength={2} />
        </FormField>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <FormField label="ZIP Code">
          <input className="dark-input" value={data.zip} onChange={(e) => patch({ zip: e.target.value })} placeholder="78701" />
        </FormField>
        <FormField label="County (optional)">
          <input className="dark-input" value={data.county} onChange={(e) => patch({ county: e.target.value })} placeholder="Travis" />
        </FormField>
      </div>
      <NavButtons onBack={onBack} onNext={onNext} nextDisabled={!canContinue} />
    </div>
  );
}

function StepPropertyDetails({
  data,
  patch,
  onBack,
  onNext,
}: {
  data: ModalData;
  patch: (p: Partial<ModalData>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const canContinue = data.propertyType && data.occupancy && data.estimatedValue != null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <FormField label="Property Type">
        <select className="dark-select" value={data.propertyType} onChange={(e) => patch({ propertyType: e.target.value })}>
          <option value="">Select…</option>
          <option value="Single_Family_Residential">Single Family</option>
          <option value="Condo">Condo</option>
          <option value="Townhouse">Townhouse</option>
          <option value="Multi_Family_2_4">Multi-Family (2-4 units)</option>
          <option value="Manufactured">Manufactured / Mobile</option>
        </select>
      </FormField>
      <FormField label="Occupancy">
        <select className="dark-select" value={data.occupancy} onChange={(e) => patch({ occupancy: e.target.value })}>
          <option value="">Select…</option>
          <option value="Primary_Residence">Primary Residence</option>
          <option value="Second_Home">Second Home</option>
          <option value="Investment_Property">Investment Property</option>
        </select>
      </FormField>
      <FormField label="Estimated Property Value">
        <NumberCurrencyInput
          value={data.estimatedValue}
          onChange={(v) => patch({ estimatedValue: v })}
          placeholder="e.g. 650000"
        />
      </FormField>
      <FormField label="APN / Parcel ID (optional)">
        <input className="dark-input" value={data.apn} onChange={(e) => patch({ apn: e.target.value })} placeholder="01-2345-6789" />
      </FormField>
      <NavButtons onBack={onBack} onNext={onNext} nextDisabled={!canContinue} />
    </div>
  );
}

function StepLoanIntent({
  data,
  patch,
  onBack,
  onNext,
}: {
  data: ModalData;
  patch: (p: Partial<ModalData>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const canContinue = data.transactionType && data.employmentStatus && data.annualIncome != null && data.creditScore != null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <FormField label="Transaction Type">
        <select className="dark-select" value={data.transactionType} onChange={(e) => patch({ transactionType: e.target.value })}>
          <option value="">Select…</option>
          <option value="Purchase">Purchase</option>
          <option value="Rate_Term_Refinance">Rate / Term Refinance</option>
          <option value="Refinance_Cash_Out">Cash-Out Refinance</option>
        </select>
      </FormField>
      <FormField label="Target Loan Amount">
        <NumberCurrencyInput value={data.targetLoanAmount} onChange={(v) => patch({ targetLoanAmount: v })} placeholder="e.g. 520000" />
      </FormField>
      <FormField label="Employment Status">
        <select className="dark-select" value={data.employmentStatus} onChange={(e) => patch({ employmentStatus: e.target.value })}>
          <option value="">Select…</option>
          <option value="Employed">Employed (W-2)</option>
          <option value="Self_Employed">Self-Employed</option>
          <option value="Retired">Retired</option>
          <option value="Not_Employed">Not Currently Employed</option>
        </select>
      </FormField>
      <FormField label="Annual Verifiable Income">
        <NumberCurrencyInput value={data.annualIncome} onChange={(v) => patch({ annualIncome: v })} placeholder="e.g. 120000" />
      </FormField>
      <FormField label="Estimated Credit Score (FICO)">
        <input
          className="dark-input"
          type="number"
          min={300}
          max={850}
          value={data.creditScore ?? ""}
          onChange={(e) => patch({ creditScore: e.target.value === "" ? null : Number(e.target.value) })}
          placeholder="e.g. 740"
        />
      </FormField>
      <FormField label="Timeline">
        <select className="dark-select" value={data.urgencyDays} onChange={(e) => patch({ urgencyDays: e.target.value })}>
          <option value="7">Within 7 days</option>
          <option value="30">Within 30 days</option>
          <option value="60">Within 60 days</option>
          <option value="90">Within 90 days</option>
          <option value="180">Just exploring</option>
        </select>
      </FormField>
      <NavButtons onBack={onBack} onNext={onNext} nextDisabled={!canContinue} />
    </div>
  );
}

function StepCoBorrower({
  data,
  patch,
  onBack,
  onNext,
  onSkip,
}: {
  data: ModalData;
  patch: (p: Partial<ModalData>) => void;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.55 }}>
        Adding a co-borrower can improve loan eligibility. This step is optional.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <FormField label="First Name">
          <input className="dark-input" value={data.coBorrowerFirst} onChange={(e) => patch({ coBorrowerFirst: e.target.value })} placeholder="Elena" />
        </FormField>
        <FormField label="Last Name">
          <input className="dark-input" value={data.coBorrowerLast} onChange={(e) => patch({ coBorrowerLast: e.target.value })} placeholder="Smith" />
        </FormField>
      </div>
      <FormField label="Email">
        <input className="dark-input" type="email" value={data.coBorrowerEmail} onChange={(e) => patch({ coBorrowerEmail: e.target.value })} placeholder="co@example.com" />
      </FormField>
      <FormField label="Phone">
        <input className="dark-input" type="tel" value={data.coBorrowerPhone} onChange={(e) => patch({ coBorrowerPhone: e.target.value })} placeholder="+1-555-000-0000" />
      </FormField>
      <FormField label="Employment Status">
        <select className="dark-select" value={data.coBorrowerEmployment} onChange={(e) => patch({ coBorrowerEmployment: e.target.value })}>
          <option value="">Select…</option>
          <option value="Employed">Employed (W-2)</option>
          <option value="Self_Employed">Self-Employed</option>
          <option value="Retired">Retired</option>
          <option value="Not_Employed">Not Currently Employed</option>
        </select>
      </FormField>
      <FormField label="Annual Income">
        <NumberCurrencyInput value={data.coBorrowerIncome} onChange={(v) => patch({ coBorrowerIncome: v })} placeholder="e.g. 80000" />
      </FormField>
      <FormField label="Estimated Credit Score (FICO)">
        <input
          className="dark-input"
          type="number"
          min={300}
          max={850}
          value={data.coBorrowerCreditScore ?? ""}
          onChange={(e) => patch({ coBorrowerCreditScore: e.target.value === "" ? null : Number(e.target.value) })}
          placeholder="e.g. 720"
        />
      </FormField>
      <NavButtons onBack={onBack} onNext={onNext} onSkip={onSkip} nextLabel="Continue" />
    </div>
  );
}

function StepReview({
  data,
  patch,
  onBack,
  onSubmit,
  submitting,
  error,
}: {
  data: ModalData;
  patch: (p: Partial<ModalData>) => void;
  onBack: () => void;
  onSubmit: () => void;
  submitting: boolean;
  error: string | null;
}) {
  const rows: [string, string][] = [
    ["Name", `${data.firstName} ${data.lastName}`],
    ["Email", data.email],
    ["Phone", data.phone],
    ["Location", `${data.city}, ${data.state} ${data.zip}`],
    ["Property Type", data.propertyType.replace(/_/g, " ")],
    ["Occupancy", data.occupancy.replace(/_/g, " ")],
    ["Estimated Value", data.estimatedValue ? `$${data.estimatedValue.toLocaleString()}` : "—"],
    ["Transaction", data.transactionType.replace(/_/g, " ")],
    ["Target Loan", data.targetLoanAmount ? `$${data.targetLoanAmount.toLocaleString()}` : "—"],
    ["Credit Score", data.creditScore ? String(data.creditScore) : "—"],
    ["Income", data.annualIncome ? `$${data.annualIncome.toLocaleString()}` : "—"],
    ["Timeline", `${data.urgencyDays} days`],
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          {rows.map(([label, val]) => (
            <tr key={label} style={{ borderBottom: "1px solid var(--border)" }}>
              <td style={{ padding: "0.375rem 0", fontSize: "0.8125rem", color: "var(--text-secondary)", width: "40%" }}>{label}</td>
              <td style={{ padding: "0.375rem 0", fontSize: "0.8125rem", color: "var(--text-primary)", fontWeight: 500 }}>{val}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <label
        style={{ display: "flex", gap: "0.625rem", alignItems: "flex-start", cursor: "pointer", marginTop: "0.5rem" }}
      >
        <input
          type="checkbox"
          checked={data.tcpaConsent}
          onChange={(e) => patch({ tcpaConsent: e.target.checked })}
          style={{ marginTop: "2px", flexShrink: 0, accentColor: "var(--accent)" }}
        />
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.55 }}>
          By submitting, I consent to be contacted by phone, email, or text about mortgage products,
          even if my number is on a Do Not Call registry. Message and data rates may apply.
          I have read and agree to the{" "}
          <a href="/privacy" style={{ color: "var(--accent)", textDecoration: "none" }}>Privacy Policy</a>
          {" "}and{" "}
          <a href="/terms" style={{ color: "var(--accent)", textDecoration: "none" }}>Terms of Use</a>.
        </span>
      </label>

      {error && (
        <p style={{ fontSize: "0.875rem", color: "var(--red)", background: "var(--red-dim)", border: "1px solid rgba(224,112,112,0.2)", borderRadius: "8px", padding: "0.75rem 1rem" }}>
          {error}
        </p>
      )}

      <NavButtons
        onBack={onBack}
        onNext={onSubmit}
        nextLabel={submitting ? "Submitting…" : "Submit"}
        nextDisabled={!data.tcpaConsent || submitting}
      />
    </div>
  );
}

function StepSuccess({ onClose }: { onClose: () => void }) {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "2rem 0",
        background: "var(--green-dim)",
        border: "1px solid rgba(82,201,138,0.2)",
        borderRadius: "10px",
      }}
    >
      <p style={{ fontSize: "1rem", fontWeight: 600, color: "var(--green)", marginBottom: "0.5rem" }}>
        Request Submitted
      </p>
      <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: "1.5rem" }}>
        Your rate inquiry has been sent. A JSON file was downloaded to your device for your records.
        Lenders will reach out via your provided contact info.
      </p>
      <button
        type="button"
        className="btn-ghost"
        onClick={onClose}
        style={{ cursor: "pointer" }}
      >
        Close
      </button>
    </div>
  );
}

// ─── Stepper ──────────────────────────────────────────────────────────────────

const STEP_LABELS = ["", "Personal Info", "Property", "Loan Intent", "Co-Borrower", "Review"];

function StepBar({ step }: { step: ModalStep }) {
  if (step === 0) return null;
  return (
    <div style={{ display: "flex", gap: "0.25rem", marginBottom: "1.25rem" }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <div
          key={s}
          style={{
            flex: 1,
            height: "3px",
            borderRadius: "2px",
            background: s <= step ? "var(--accent)" : "var(--border-strong)",
            transition: "background 0.2s",
          }}
        />
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  onClose: () => void;
  tax: TaxInputs | null;
  loan: LoanInputs | null;
  userEmail?: string | null;
}

export default function MortgageLeadModal({ open, onClose, tax, loan, userEmail }: Props) {
  const [step, setStep] = useState<ModalStep>(0);
  const [data, setData] = useState<ModalData>(emptyData());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Reset when modal opens
  useEffect(() => {
    if (open) {
      setStep(0);
      setData(emptyData());
      setSubmitted(false);
      setSubmitError(null);
    }
  }, [open]);

  function patch(p: Partial<ModalData>) {
    setData((prev) => ({ ...prev, ...p }));
  }

  function applyPreFill() {
    patch({
      email: userEmail ?? "",
      state: tax?.state ?? "",
      estimatedValue: loan?.homeValue ?? null,
      targetLoanAmount: loan?.loanAmount ?? null,
      annualIncome: tax?.agi ?? null,
    });
  }

  function handlePreFillChoice(yes: boolean) {
    if (yes) applyPreFill();
    setStep(1);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setSubmitError(null);

    const leadJson = buildLeadJson(data, tax, loan);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("mortgage_leads").insert({
      user_id: user?.id ?? null,
      lead_data: leadJson,
    });

    if (error) {
      setSubmitting(false);
      setSubmitError("Failed to submit. Please try again.");
      return;
    }

    // Trigger JSON download
    const blob = new Blob([JSON.stringify(leadJson, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const meta = leadJson.lead_metadata as { lead_id: string };
    a.href = url;
    a.download = `mortgage-lead-${meta.lead_id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setSubmitting(false);
    setSubmitted(true);
  }

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(12,14,20,0.9)",
        backdropFilter: "blur(4px)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-strong)",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "640px",
          maxHeight: "90vh",
          overflow: "auto",
          margin: "1rem",
          position: "relative",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.5rem 1.5rem 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "1rem",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--accent)",
                marginBottom: "0.25rem",
              }}
            >
              Rate Inquiry
            </p>
            <h2
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: "1.5rem",
                fontWeight: 500,
                color: "var(--text-primary)",
              }}
            >
              {step === 0
                ? "Get Custom Rates"
                : submitted
                ? "Done"
                : STEP_LABELS[step]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary)",
              fontSize: "1.375rem",
              lineHeight: 1,
              padding: "0.25rem 0.375rem",
            }}
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "0 1.5rem 1.5rem" }}>
          <StepBar step={step} />

          {step === 0 && (
            <StepConsent onYes={() => handlePreFillChoice(true)} onNo={() => handlePreFillChoice(false)} />
          )}
          {step === 1 && !submitted && (
            <StepPersonalInfo data={data} patch={patch} onBack={() => setStep(0)} onNext={() => setStep(2)} />
          )}
          {step === 2 && !submitted && (
            <StepPropertyDetails data={data} patch={patch} onBack={() => setStep(1)} onNext={() => setStep(3)} />
          )}
          {step === 3 && !submitted && (
            <StepLoanIntent data={data} patch={patch} onBack={() => setStep(2)} onNext={() => setStep(4)} />
          )}
          {step === 4 && !submitted && (
            <StepCoBorrower data={data} patch={patch} onBack={() => setStep(3)} onNext={() => setStep(5)} onSkip={() => setStep(5)} />
          )}
          {step === 5 && !submitted && (
            <StepReview
              data={data}
              patch={patch}
              onBack={() => setStep(4)}
              onSubmit={handleSubmit}
              submitting={submitting}
              error={submitError}
            />
          )}
          {submitted && <StepSuccess onClose={onClose} />}
        </div>
      </div>
    </div>
  );
}
