"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
import { getSupportedStates, getStateParams } from "@/lib/state-tax-parameters";
import { getTaxParams, SUPPORTED_TAX_YEARS, CURRENT_TAX_YEAR } from "@/lib/federal-tax-parameters";
import {
  saltCapObbba,
  calculateFederalTax,
  calculateStateIncomeTax,
  computeAmt,
} from "@/lib/calculations";
import type { FilingStatus, TaxInputs } from "@/types";

// ─── Calculation helpers ──────────────────────────────────────────────────────

function calcPayment(principal: number, annualRatePct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  if (annualRatePct === 0) return principal / months;
  const r = annualRatePct / 100 / 12;
  const f = Math.pow(1 + r, months);
  return (principal * r * f) / (f - 1);
}

/** Closed-form outstanding balance after k payments on a standard amortizing loan */
function balanceAfter(
  originalBalance: number,
  annualRatePct: number,
  totalMonths: number,
  elapsedMonths: number
): number {
  if (elapsedMonths <= 0) return originalBalance;
  if (elapsedMonths >= totalMonths) return 0;
  if (annualRatePct === 0) return originalBalance * (1 - elapsedMonths / totalMonths);
  const r = annualRatePct / 100 / 12;
  const nPow = Math.pow(1 + r, totalMonths);
  const kPow = Math.pow(1 + r, elapsedMonths);
  return (originalBalance * (nPow - kPow)) / (nPow - 1);
}

interface AmortRow {
  label: string;
  interest: number;
  balance: number;
}

function buildSchedule(
  startBalance: number,
  annualRatePct: number,
  months: number,
  firstPayDate: Date
): AmortRow[] {
  const rows: AmortRow[] = [];
  const r = annualRatePct / 100 / 12;
  const payment = calcPayment(startBalance, annualRatePct, months);
  let bal = startBalance;

  for (let i = 0; i < months; i++) {
    const interest = Math.round(bal * r * 100) / 100;
    const isLast = i === months - 1;
    const newBal = isLast
      ? 0
      : Math.max(0, Math.round((bal - (payment - interest)) * 100) / 100);

    const d = new Date(firstPayDate.getFullYear(), firstPayDate.getMonth() + i, 1);
    rows.push({
      label: d.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      interest,
      balance: newBal,
    });
    bal = newBal;
  }

  return rows;
}

// ─── Formatters ───────────────────────────────────────────────────────────────

const fmtUSD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const fmtUSD2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fmt = (n: number) => fmtUSD.format(n);
const fmt2 = (n: number) => fmtUSD2.format(n);

// ─── Constants ────────────────────────────────────────────────────────────────

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const LOAN_TERMS = [5, 7, 10, 12, 15, 20, 25, 30];

// ─── Additional types ─────────────────────────────────────────────────────────

interface OtherHomeLoan {
  beginningBalance: number | null;
  endBalance: number | null;
  annualInterestPaid: number | null;
  annualPmiPaid: number | null;
}

function emptyOtherLoan(): OtherHomeLoan {
  return { beginningBalance: null, endBalance: null, annualInterestPaid: null, annualPmiPaid: null };
}

function emptyTax(): TaxInputs {
  return {
    fileStatus: "", taxYear: CURRENT_TAX_YEAR, state: "", itemizeFlag: "", amtFlag: "",
    amtIncome: null, agi: null, fedTaxableIncome: null, fedIncomeTax: null,
    stateLocalIncomeTax: null, statePersonalPropTax: null, amtAddback: 0, otherDeductions: null,
  };
}

interface ScenarioTaxResult {
  deductibleInterest: number;
  federalSavingsAnnual: number;
  stateSavingsAnnual: number;
  totalSavingsMonthly: number;
  netMonthlyPI: number;
}

// ─── Result type ─────────────────────────────────────────────────────────────

interface RefinanceResults {
  monthsElapsed: number;
  remainingOrigMonths: number;
  currentBalance: number;
  origMonthlyPayment: number;
  discountPointsDollar: number;
  refiStartingPrincipal: number;
  refiMonthlyPayment: number;
  monthlySavings: number;
  origSchedule: AmortRow[];
  refiSchedule: AmortRow[];
  totalOrigInterest: number;
  totalRefiInterest: number;
  interestSaved: number;
  taxResults?: {
    current: ScenarioTaxResult;
    refi: ScenarioTaxResult;
    netPIDiffAfterTax: number;
  };
}

// ─── Sub-components ──────────────────────────────────────────────────────────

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
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M2 7L5 4L8 7" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M2 4L5 7L8 4" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
    </div>
  );
}

function TaxSelect({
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

// ─── Component ────────────────────────────────────────────────────────────────

export default function RefinanceCalculatorClient() {
  const [today] = useState(() => new Date());

  // — Loan inputs —
  const [origMonth, setOrigMonth] = useState<number>(today.getMonth() + 1);
  const [origYear, setOrigYear] = useState<number>(today.getFullYear() - 5);
  const [origBalance, setOrigBalance] = useState<number | null>(null);
  const [origRate, setOrigRate] = useState<string>("");
  const [origTerm, setOrigTerm] = useState<number>(30);

  const [refiTerm, setRefiTerm] = useState<number>(30);
  const [refiRate, setRefiRate] = useState<string>("");
  const [discountPoints, setDiscountPoints] = useState<string>("");
  const [closingCosts, setClosingCosts] = useState<number | null>(null);

  // — Home info (for tax calculation) —
  const [refiHomePre2017, setRefiHomePre2017] = useState<"YES" | "NO" | "">("");
  const [hasOtherHome, setHasOtherHome] = useState<"YES" | "NO" | "">("");
  const [otherHomePre2017, setOtherHomePre2017] = useState<"YES" | "NO" | "">("");
  const [otherHomeLoan, setOtherHomeLoan] = useState<OtherHomeLoan>(emptyOtherLoan());

  // — Tax inputs —
  const [tax, setTax] = useState<TaxInputs>(emptyTax());

  // — UI state —
  const [openHomeInfo, setOpenHomeInfo] = useState(true);
  const [openTaxInfo, setOpenTaxInfo] = useState(true);

  // — Results —
  const [results, setResults] = useState<RefinanceResults | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);

  const patchTax = useCallback((p: Partial<TaxInputs>) => setTax((prev) => ({ ...prev, ...p })), []);
  const patchOtherLoan = useCallback((p: Partial<OtherHomeLoan>) => setOtherHomeLoan((prev) => ({ ...prev, ...p })), []);

  const yearOptions = useMemo(() => {
    const opts: number[] = [];
    for (let y = today.getFullYear(); y >= today.getFullYear() - 40; y--) opts.push(y);
    return opts;
  }, [today]);

  useEffect(() => {
    const origRateNum = parseFloat(origRate);
    const refiRateNum = parseFloat(refiRate);
    const discPtsPct = parseFloat(discountPoints) || 0;
    const closing = closingCosts ?? 0;

    if (
      !origBalance ||
      origBalance <= 0 ||
      isNaN(origRateNum) ||
      origRateNum <= 0 ||
      isNaN(refiRateNum) ||
      refiRateNum <= 0
    ) {
      setResults(null);
      setCalcError(null);
      return;
    }

    try {
      const originDate = new Date(origYear, origMonth - 1, 1);

      if (originDate > today) {
        setResults(null);
        setCalcError("Origination date cannot be in the future.");
        return;
      }

      const monthsElapsed = Math.max(
        0,
        (today.getFullYear() - origYear) * 12 + (today.getMonth() + 1 - origMonth)
      );

      const totalOrigMonths = origTerm * 12;

      if (monthsElapsed >= totalOrigMonths) {
        setResults(null);
        setCalcError(
          "This loan appears to have already matured based on the origination date and term."
        );
        return;
      }

      const origMonthlyPayment = calcPayment(origBalance, origRateNum, totalOrigMonths);
      const currBal = Math.round(balanceAfter(origBalance, origRateNum, totalOrigMonths, monthsElapsed) * 100) / 100;
      const remainingOrigMonths = totalOrigMonths - monthsElapsed;

      const discountPointsDollar = Math.round((discPtsPct / 100) * currBal * 100) / 100;
      const refiPrincipal = Math.round((currBal + discountPointsDollar + closing) * 100) / 100;
      const refiTotalMonths = refiTerm * 12;
      const refiMonthlyPayment = calcPayment(refiPrincipal, refiRateNum, refiTotalMonths);

      const firstPayDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);

      const origSchedule = buildSchedule(currBal, origRateNum, remainingOrigMonths, firstPayDate);
      const refiSchedule = buildSchedule(refiPrincipal, refiRateNum, refiTotalMonths, firstPayDate);

      const totalOrigInterest =
        Math.round(origSchedule.reduce((s, r) => s + r.interest, 0) * 100) / 100;
      const totalRefiInterest =
        Math.round(refiSchedule.reduce((s, r) => s + r.interest, 0) * 100) / 100;

      // ── Tax calculations (optional) ──────────────────────────────────────────

      const otherHomeDataReady = hasOtherHome !== "YES" || (
        otherHomePre2017 !== "" &&
        otherHomeLoan.beginningBalance !== null &&
        otherHomeLoan.endBalance !== null &&
        otherHomeLoan.annualInterestPaid !== null
      );

      const canCalcTax =
        refiHomePre2017 !== "" &&
        otherHomeDataReady &&
        !!tax.fileStatus &&
        !!tax.state &&
        !!tax.itemizeFlag &&
        tax.fedTaxableIncome !== null &&
        tax.agi !== null &&
        tax.stateLocalIncomeTax !== null &&
        tax.statePersonalPropTax !== null &&
        (tax.itemizeFlag !== "YES" || !!tax.amtFlag) &&
        (tax.amtFlag !== "YES" || tax.amtIncome !== null);

      let taxResults: RefinanceResults["taxResults"] | undefined;

      if (canCalcTax) {
        const status = tax.fileStatus as FilingStatus;
        const year = tax.taxYear;
        const p = getTaxParams(year);

        // Year-1 interest from amortization schedules (first 12 months of remaining term)
        const currentYear1Interest = origSchedule.slice(0, 12).reduce((s, r) => s + r.interest, 0);
        const refiYear1Interest = refiSchedule.slice(0, 12).reduce((s, r) => s + r.interest, 0);

        // Average balances for year 1
        const origIdx = Math.min(11, origSchedule.length - 1);
        const refiIdx = Math.min(11, refiSchedule.length - 1);
        const currentHomeAvgBal = (currBal + (origSchedule[origIdx]?.balance ?? 0)) / 2;
        const refiHomeAvgBal = (refiPrincipal + (refiSchedule[refiIdx]?.balance ?? 0)) / 2;
        const otherHomeAvgBal = hasOtherHome === "YES"
          ? ((otherHomeLoan.beginningBalance ?? 0) + (otherHomeLoan.endBalance ?? 0)) / 2
          : 0;
        const otherHomeAnnualInterest = hasOtherHome === "YES"
          ? (otherHomeLoan.annualInterestPaid ?? 0)
          : 0;

        // Compute deductible interest for a scenario using qualified loan limit formula
        // (same approach as Second Home calculator)
        const computeDeductible = (homeAvgBal: number, homeInterest: number): number => {
          const totalAvgBal = homeAvgBal + otherHomeAvgBal;
          if (totalAvgBal <= 0) return 0;
          const pre2017Bal =
            (refiHomePre2017 === "YES" ? homeAvgBal : 0) +
            (hasOtherHome === "YES" && otherHomePre2017 === "YES" ? otherHomeAvgBal : 0);
          const qualLimit = Math.min(
            totalAvgBal,
            Math.max(Math.min(pre2017Bal, 1_000_000), 750_000)
          );
          const totalInterest = homeInterest + otherHomeAnnualInterest;
          return Math.round(totalInterest * (qualLimit / totalAvgBal) * 100) / 100;
        };

        const currentDeductible = computeDeductible(currentHomeAvgBal, currentYear1Interest);
        const refiDeductible = computeDeductible(refiHomeAvgBal, refiYear1Interest);

        // Compute annual tax savings for a scenario
        const computeTaxSavings = (deductibleInterest: number, monthlyPayment: number): ScenarioTaxResult => {
          const fedTaxableIncome = tax.fedTaxableIncome ?? 0;
          let fedSavings = 0;
          let stateSavings = 0;

          if (tax.itemizeFlag === "YES") {
            if (tax.amtFlag === "YES") {
              // AMT filer: mortgage interest reduces AMTI
              const [, amtPre] = computeAmt(tax.amtIncome ?? 0, status, year);
              const [, amtPost] = computeAmt(Math.max(0, (tax.amtIncome ?? 0) - deductibleInterest), status, year);
              fedSavings = Math.max(0, amtPre - amtPost);
            } else {
              // Itemizing: deductible interest directly reduces taxable income
              const fedPre = calculateFederalTax(fedTaxableIncome, status, year);
              const fedPost = calculateFederalTax(Math.max(0, fedTaxableIncome - deductibleInterest), status, year);
              fedSavings = Math.max(0, fedPre - fedPost);
            }
          } else {
            // Standard deduction: check if adding mortgage interest makes itemizing worthwhile
            const otherSalt = (tax.stateLocalIncomeTax ?? 0) + (tax.statePersonalPropTax ?? 0);
            const saltCap = saltCapObbba(tax.agi ?? fedTaxableIncome, status, year);
            const deductibleSalt = Math.min(otherSalt, saltCap);
            const totalItemized = deductibleInterest + deductibleSalt + (tax.otherDeductions ?? 0);
            const stdDed = p.standardDeduction[status];

            if (totalItemized > stdDed) {
              const extraDeduction = totalItemized - stdDed;
              const fedPre = calculateFederalTax(fedTaxableIncome, status, year);
              const fedPost = calculateFederalTax(Math.max(0, fedTaxableIncome - extraDeduction), status, year);
              fedSavings = Math.max(0, fedPre - fedPost);
            }
          }

          // State savings (using federal taxable income as approximation for state taxable income)
          const stateP = getStateParams(tax.state);
          if (stateP?.hasIncomeTax && stateP?.allowsItemizedDeductions !== false) {
            const stateTaxPre = calculateStateIncomeTax(fedTaxableIncome, status, tax.state);
            const stateTaxPost = calculateStateIncomeTax(
              Math.max(0, fedTaxableIncome - deductibleInterest),
              status,
              tax.state
            );
            stateSavings = Math.max(0, stateTaxPre - stateTaxPost);
          }

          const totalSavingsMonthly = (fedSavings + stateSavings) / 12;
          return {
            deductibleInterest,
            federalSavingsAnnual: fedSavings,
            stateSavingsAnnual: stateSavings,
            totalSavingsMonthly,
            netMonthlyPI: monthlyPayment - totalSavingsMonthly,
          };
        };

        const current = computeTaxSavings(currentDeductible, origMonthlyPayment);
        const refi = computeTaxSavings(refiDeductible, refiMonthlyPayment);

        taxResults = {
          current,
          refi,
          netPIDiffAfterTax: current.netMonthlyPI - refi.netMonthlyPI,
        };
      }

      setResults({
        monthsElapsed,
        remainingOrigMonths,
        currentBalance: currBal,
        origMonthlyPayment,
        discountPointsDollar,
        refiStartingPrincipal: refiPrincipal,
        refiMonthlyPayment,
        monthlySavings: origMonthlyPayment - refiMonthlyPayment,
        origSchedule,
        refiSchedule,
        totalOrigInterest,
        totalRefiInterest,
        interestSaved: totalOrigInterest - totalRefiInterest,
        taxResults,
      });
      setCalcError(null);
    } catch (e) {
      setResults(null);
      setCalcError(e instanceof Error ? e.message : "Calculation error.");
    }
  }, [
    origMonth, origYear, origBalance, origRate, origTerm,
    refiTerm, refiRate, discountPoints, closingCosts, today,
    refiHomePre2017, hasOtherHome, otherHomePre2017, otherHomeLoan, tax,
  ]);

  const tableRows = useMemo(() => {
    if (!results) return [];
    const maxLen = Math.max(results.origSchedule.length, results.refiSchedule.length);
    return Array.from({ length: maxLen }, (_, i) => ({
      label: (results.origSchedule[i] ?? results.refiSchedule[i]).label,
      origInterest: results.origSchedule[i]?.interest ?? null,
      origBalance: results.origSchedule[i]?.balance ?? null,
      refiInterest: results.refiSchedule[i]?.interest ?? null,
      refiBalance: results.refiSchedule[i]?.balance ?? null,
    }));
  }, [results]);

  const closingCostsNum = closingCosts ?? 0;

  const breakEven = useMemo(() => {
    if (!results || results.monthlySavings <= 0) {
      return { label: "N/A — refinance costs more per month", isNegative: true };
    }
    const totalCosts = results.discountPointsDollar + (closingCosts ?? 0);
    if (totalCosts === 0) {
      return { label: "Immediate — no upfront costs", isNegative: false };
    }
    const months = Math.ceil(totalCosts / results.monthlySavings);
    const maxMonths = Math.max(results.remainingOrigMonths, results.refiSchedule.length);
    if (months > maxMonths) {
      return { label: "Beyond loan term — costs not recovered", isNegative: true };
    }
    const d = new Date(today.getFullYear(), today.getMonth() + months);
    return {
      label: d.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      isNegative: false,
    };
  }, [results, closingCosts, today]);

  const showItemizeYes = tax.itemizeFlag === "YES";
  const showItemizeNo  = tax.itemizeFlag === "NO";
  const showAmtYes     = showItemizeYes && tax.amtFlag === "YES";
  const showAmtNo      = showItemizeYes && tax.amtFlag === "NO";

  const ready = !!results || !!calcError;

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem" }}>

      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <p style={{
          fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.12em",
          textTransform: "uppercase", color: "var(--accent)", marginBottom: "0.5rem",
        }}>
          Tools
        </p>
        <h1 style={{
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          fontSize: "2.25rem", fontWeight: 500, color: "var(--text-primary)",
          lineHeight: 1.2, marginBottom: "0.5rem",
        }}>
          Refinance Calculator
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", maxWidth: "520px" }}>
          Compare your current mortgage against a potential refinance — side-by-side monthly payments, tax savings, and a full amortization schedule through payoff.
        </p>
      </div>

      {/* Two-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "2rem", alignItems: "start" }}>

        {/* ── Input Column ───────────────────────────────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>

          {/* Original Loan */}
          <section style={{
            background: "var(--bg-card)", border: "1px solid var(--border)",
            borderRadius: "12px", padding: "1.5rem",
          }}>
            <h2 style={{
              fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em",
              textTransform: "uppercase", color: "var(--accent)", marginBottom: "1.25rem",
            }}>
              Original Loan
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Origination Date
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 88px", gap: "0.5rem" }}>
                  <select
                    className="dark-select"
                    value={origMonth}
                    onChange={e => setOrigMonth(+e.target.value)}
                  >
                    {MONTH_NAMES.map((m, i) => (
                      <option key={i} value={i + 1}>{m}</option>
                    ))}
                  </select>
                  <select
                    className="dark-select"
                    value={origYear}
                    onChange={e => setOrigYear(+e.target.value)}
                  >
                    {yearOptions.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Original Loan Balance<span style={{ color: "var(--accent)", marginLeft: "0.1875rem" }}>*</span>
                </label>
                <CurrencyInput
                  id="orig-balance"
                  name="origBalance"
                  value={origBalance}
                  onChange={setOrigBalance}
                  placeholder="e.g. 400,000"
                />
              </div>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Interest Rate (%)<span style={{ color: "var(--accent)", marginLeft: "0.1875rem" }}>*</span>
                </label>
                <input
                  className="dark-input"
                  type="number"
                  step="0.001"
                  min="0"
                  max="30"
                  value={origRate}
                  onChange={e => setOrigRate(e.target.value)}
                  placeholder="e.g. 7.250"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Loan Term
                </label>
                <select
                  className="dark-select"
                  value={origTerm}
                  onChange={e => setOrigTerm(+e.target.value)}
                  style={{ width: "100%" }}
                >
                  {LOAN_TERMS.map(t => (
                    <option key={t} value={t}>{t} years</option>
                  ))}
                </select>
              </div>

            </div>
          </section>

          {/* Refinance Loan */}
          <section style={{
            background: "var(--bg-card)", border: "1px solid var(--border)",
            borderRadius: "12px", padding: "1.5rem",
          }}>
            <h2 style={{
              fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em",
              textTransform: "uppercase", color: "var(--accent)", marginBottom: "1.25rem",
            }}>
              Refinance Loan
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  New Loan Term
                </label>
                <select
                  className="dark-select"
                  value={refiTerm}
                  onChange={e => setRefiTerm(+e.target.value)}
                  style={{ width: "100%" }}
                >
                  {LOAN_TERMS.map(t => (
                    <option key={t} value={t}>{t} years</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Interest Rate (%)<span style={{ color: "var(--accent)", marginLeft: "0.1875rem" }}>*</span>
                </label>
                <input
                  className="dark-input"
                  type="number"
                  step="0.001"
                  min="0"
                  max="30"
                  value={refiRate}
                  onChange={e => setRefiRate(e.target.value)}
                  placeholder="e.g. 6.125"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Discount Points (% of balance)
                </label>
                <input
                  className="dark-input"
                  type="number"
                  step="0.125"
                  min="0"
                  max="10"
                  value={discountPoints}
                  onChange={e => setDiscountPoints(e.target.value)}
                  placeholder="e.g. 1.000"
                  style={{ width: "100%", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{
                  display: "block", fontSize: "0.8rem",
                  color: "var(--text-secondary)", marginBottom: "0.375rem",
                }}>
                  Closing Costs ($)
                </label>
                <CurrencyInput
                  id="closing-costs"
                  name="closingCosts"
                  value={closingCosts}
                  onChange={setClosingCosts}
                  placeholder="e.g. 5,000"
                />
              </div>

            </div>
          </section>

          {/* Home Info (for tax calculation) */}
          <section style={{
            background: "var(--bg-card)", border: "1px solid var(--border)",
            borderRadius: "12px", padding: "1.5rem",
          }}>
            <CollapsibleHeader
              title="Home Info (for tax savings)"
              open={openHomeInfo}
              onToggle={() => setOpenHomeInfo(s => !s)}
            />
            {openHomeInfo && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>

                <div>
                  <TooltipLabel
                    label="Was the home being refinanced purchased on or before December 15, 2017?"
                    tip="Homes purchased before Dec 16, 2017 are grandfathered under the $1M acquisition debt limit (vs. $750K for newer purchases). This affects deductible mortgage interest."
                    htmlFor="refiHomePre2017"
                    required
                  />
                  <select
                    id="refiHomePre2017"
                    className="dark-select"
                    value={refiHomePre2017}
                    onChange={e => setRefiHomePre2017(e.target.value as "YES" | "NO" | "")}
                    style={{ width: "100%" }}
                  >
                    <option value="">-- Choose one --</option>
                    <option value="YES">Yes — on or before Dec 15, 2017</option>
                    <option value="NO">No — after Dec 15, 2017</option>
                  </select>
                </div>

                <div>
                  <TooltipLabel
                    label="Do you own another home (other than the one being refinanced)?"
                    tip="If yes, enter that home's loan details. The IRS mortgage interest deduction limit applies to the combined average balance of all qualified loans."
                    htmlFor="hasOtherHome"
                    required
                  />
                  <select
                    id="hasOtherHome"
                    className="dark-select"
                    value={hasOtherHome}
                    onChange={e => {
                      setHasOtherHome(e.target.value as "YES" | "NO" | "");
                      if (e.target.value !== "YES") {
                        setOtherHomePre2017("");
                        setOtherHomeLoan(emptyOtherLoan());
                      }
                    }}
                    style={{ width: "100%" }}
                  >
                    <option value="">-- Choose one --</option>
                    <option value="NO">No — this is my only home</option>
                    <option value="YES">Yes — I own another home</option>
                  </select>
                </div>

                {hasOtherHome === "YES" && (
                  <div style={{
                    paddingLeft: "0.75rem",
                    borderLeft: "2px solid rgba(200,168,75,0.3)",
                    display: "flex", flexDirection: "column", gap: "0.75rem",
                  }}>
                    <div>
                      <TooltipLabel
                        label="Was that home purchased on or before December 15, 2017?"
                        tip="Affects the pre-2017 acquisition debt balance used in the qualified loan limit calculation."
                        htmlFor="otherHomePre2017"
                        required
                      />
                      <select
                        id="otherHomePre2017"
                        className="dark-select"
                        value={otherHomePre2017}
                        onChange={e => setOtherHomePre2017(e.target.value as "YES" | "NO" | "")}
                        style={{ width: "100%" }}
                      >
                        <option value="">-- Choose one --</option>
                        <option value="YES">Yes — on or before Dec 15, 2017</option>
                        <option value="NO">No — after Dec 15, 2017</option>
                      </select>
                    </div>

                    <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)", margin: 0 }}>
                      Other Home Loan (this year)
                    </p>

                    <div>
                      <TooltipLabel label="Year-start loan balance" tip="Outstanding loan balance at the start of the tax year." htmlFor="otherBegin" required />
                      <CurrencyInput id="otherBegin" name="otherBegin" value={otherHomeLoan.beginningBalance} onChange={v => patchOtherLoan({ beginningBalance: v })} placeholder="e.g. 300,000" />
                    </div>

                    <div>
                      <TooltipLabel label="Year-end loan balance" tip="Outstanding loan balance at the end of the tax year." htmlFor="otherEnd" required />
                      <CurrencyInput id="otherEnd" name="otherEnd" value={otherHomeLoan.endBalance} onChange={v => patchOtherLoan({ endBalance: v })} placeholder="e.g. 295,000" />
                    </div>

                    <div>
                      <TooltipLabel label="Annual mortgage interest paid" tip="Total mortgage interest paid on that home this year. Found on Form 1098." htmlFor="otherInterest" required />
                      <CurrencyInput id="otherInterest" name="otherInterest" value={otherHomeLoan.annualInterestPaid} onChange={v => patchOtherLoan({ annualInterestPaid: v })} placeholder="e.g. 14,000" />
                    </div>

                    <div>
                      <TooltipLabel label="Annual PMI paid" tip="Private Mortgage Insurance premiums paid on that home this year (optional)." htmlFor="otherPmi" />
                      <CurrencyInput id="otherPmi" name="otherPmi" value={otherHomeLoan.annualPmiPaid} onChange={v => patchOtherLoan({ annualPmiPaid: v })} placeholder="e.g. 0" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Income Tax Info */}
          <section style={{
            background: "var(--bg-card)", border: "1px solid var(--border)",
            borderRadius: "12px", padding: "1.5rem",
          }}>
            <CollapsibleHeader
              title="Income Tax Info"
              open={openTaxInfo}
              onToggle={() => setOpenTaxInfo(s => !s)}
            />
            {openTaxInfo && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>

                <div>
                  <TooltipLabel label="Filing Status" tip="Your IRS filing status from Form 1040." htmlFor="fileStatus" required />
                  <TaxSelect id="fileStatus" required value={tax.fileStatus} onChange={v => patchTax({ fileStatus: v as FilingStatus | "", amtFlag: "" })}>
                    <option value="">-- Choose one --</option>
                    <option value="single">Single</option>
                    <option value="married_filing_jointly">Married Filing Jointly</option>
                    <option value="married_filing_separately">Married Filing Separately</option>
                    <option value="head_of_household">Head of Household</option>
                    <option value="surviving_spouse">Surviving Spouse</option>
                  </TaxSelect>
                </div>

                <div>
                  <TooltipLabel label="State of Residence" tip="The state where you file income taxes." htmlFor="taxState" required />
                  <TaxSelect id="taxState" required value={tax.state} onChange={v => patchTax({ state: v })}>
                    <option value="">-- Choose one --</option>
                    {getSupportedStates().map(s => (
                      <option key={s.state} value={s.state}>{s.label}</option>
                    ))}
                  </TaxSelect>
                </div>

                <div>
                  <TooltipLabel label="Tax Year" tip="The tax year whose rates and parameters are used." htmlFor="taxYear" />
                  <TaxSelect id="taxYear" value={String(tax.taxYear)} onChange={v => patchTax({ taxYear: Number(v) })}>
                    {SUPPORTED_TAX_YEARS.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </TaxSelect>
                </div>

                <div>
                  <TooltipLabel
                    label="Did you itemize deductions last year?"
                    tip='If you have a "Schedule A" form in your tax returns, you itemized. If not, you took the standard deduction.'
                    htmlFor="itemizeFlag"
                    required
                  />
                  <TaxSelect
                    id="itemizeFlag"
                    required
                    value={tax.itemizeFlag}
                    onChange={v => patchTax({ itemizeFlag: v as "YES" | "NO" | "", amtFlag: "" })}
                  >
                    <option value="">-- Choose one --</option>
                    <option value="YES">Yes — I had a Schedule A</option>
                    <option value="NO">No — standard deduction</option>
                  </TaxSelect>
                </div>

                {/* Itemize YES branch */}
                {showItemizeYes && (
                  <>
                    <div>
                      <TooltipLabel
                        label="Did you pay Alternative Minimum Tax (AMT)?"
                        tip="You paid AMT if Form 6251 is included in your tax return. Most taxpayers do not pay AMT."
                        htmlFor="amtFlag"
                        required
                      />
                      <TaxSelect
                        id="amtFlag"
                        required
                        value={tax.amtFlag}
                        onChange={v => patchTax({ amtFlag: v as "YES" | "NO" | "" })}
                      >
                        <option value="">-- Choose one --</option>
                        <option value="YES">Yes — I paid AMT</option>
                        <option value="NO">No AMT</option>
                      </TaxSelect>
                    </div>

                    {showAmtYes && (
                      <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(200,168,75,0.3)" }}>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required />
                          <CurrencyInput id="agi" name="agi" value={tax.agi} onChange={v => patchTax({ agi: v })} />
                        </div>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required />
                          <CurrencyInput id="amtIncome" name="amtIncome" value={tax.amtIncome} onChange={v => patchTax({ amtIncome: v })} />
                        </div>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required />
                          <CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={v => patchTax({ fedTaxableIncome: v })} />
                        </div>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncTax" required />
                          <CurrencyInput id="stateIncTax" name="stateIncTax" value={tax.stateLocalIncomeTax} onChange={v => patchTax({ stateLocalIncomeTax: v })} />
                        </div>
                        <div>
                          <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required />
                          <CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={v => patchTax({ statePersonalPropTax: v })} />
                        </div>
                      </div>
                    )}

                    {showAmtNo && (
                      <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(107,156,240,0.25)" }}>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi2" required />
                          <CurrencyInput id="agi2" name="agi2" value={tax.agi} onChange={v => patchTax({ agi: v })} />
                        </div>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable2" required />
                          <CurrencyInput id="fedTaxable2" name="fedTaxable2" value={tax.fedTaxableIncome} onChange={v => patchTax({ fedTaxableIncome: v })} />
                        </div>
                        <div style={{ marginBottom: "0.5rem" }}>
                          <TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncTax2" required />
                          <CurrencyInput id="stateIncTax2" name="stateIncTax2" value={tax.stateLocalIncomeTax} onChange={v => patchTax({ stateLocalIncomeTax: v })} />
                        </div>
                        <div>
                          <TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax2" required />
                          <CurrencyInput id="statePropTax2" name="statePropTax2" value={tax.statePersonalPropTax} onChange={v => patchTax({ statePersonalPropTax: v })} />
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Itemize NO branch */}
                {showItemizeNo && (
                  <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                    <div style={{ marginBottom: "0.5rem" }}>
                      <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi3" required />
                      <CurrencyInput id="agi3" name="agi3" value={tax.agi} onChange={v => patchTax({ agi: v })} />
                    </div>
                    <div style={{ marginBottom: "0.5rem" }}>
                      <TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable3" required />
                      <CurrencyInput id="fedTaxable3" name="fedTaxable3" value={tax.fedTaxableIncome} onChange={v => patchTax({ fedTaxableIncome: v })} />
                    </div>
                    <div style={{ marginBottom: "0.5rem" }}>
                      <TooltipLabel label="State & Local Income Tax (estimated)" tip="Estimate the state/local income tax you pay annually. Used for SALT cap calculation." htmlFor="stateIncTax3" required />
                      <CurrencyInput id="stateIncTax3" name="stateIncTax3" value={tax.stateLocalIncomeTax} onChange={v => patchTax({ stateLocalIncomeTax: v })} />
                    </div>
                    <div style={{ marginBottom: "0.5rem" }}>
                      <TooltipLabel label="State Personal Property Tax (estimated)" tip="Estimated annual state personal property tax (e.g. on vehicles). Used for SALT cap calculation." htmlFor="statePropTax3" required />
                      <CurrencyInput id="statePropTax3" name="statePropTax3" value={tax.statePersonalPropTax} onChange={v => patchTax({ statePersonalPropTax: v })} />
                    </div>
                    <div>
                      <TooltipLabel label="Other estimated deductions" tip="Charitable contributions, medical expenses, etc. Used to determine if itemizing after the mortgage would be beneficial." htmlFor="otherDed" />
                      <CurrencyInput id="otherDed" name="otherDed" value={tax.otherDeductions} onChange={v => patchTax({ otherDeductions: v })} />
                    </div>
                  </div>
                )}

              </div>
            )}
          </section>

          <div style={{ textAlign: "center", marginTop: "0.25rem" }}>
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

        {/* ── Results Column ─────────────────────────────────────────── */}
        <div>

          {/* Empty state */}
          {!results && !calcError && (
            <div style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", minHeight: "280px",
              background: "var(--bg-card)", border: "1px solid var(--border)",
              borderRadius: "12px", padding: "3rem",
              color: "var(--text-muted)", fontSize: "0.875rem", textAlign: "center",
            }}>
              <svg width="44" height="44" viewBox="0 0 44 44" fill="none"
                style={{ marginBottom: "1rem", opacity: 0.25 }}>
                <rect x="4" y="6" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="2"/>
                <path d="M12 15h20M12 22h20M12 29h12" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <p>Enter your loan details to see the comparison</p>
            </div>
          )}

          {/* Error state */}
          {calcError && (
            <div style={{
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)",
              borderRadius: "10px", padding: "1rem 1.25rem",
              color: "#ef4444", fontSize: "0.875rem",
            }}>
              {calcError}
            </div>
          )}

          {/* Results */}
          {results && (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>

              {/* Current Loan Status */}
              <div style={{
                background: "var(--bg-card)", border: "1px solid var(--border)",
                borderRadius: "12px", padding: "1.5rem",
              }}>
                <h3 style={{
                  fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em",
                  textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "1rem",
                }}>
                  Current Loan Status
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.25rem" }}>
                  {[
                    { label: "Current Balance", value: fmt(results.currentBalance) },
                    { label: "Payments Made", value: `${results.monthsElapsed} mo` },
                    { label: "Payments Remaining", value: `${results.remainingOrigMonths} mo` },
                  ].map(({ label, value }) => (
                    <div key={label}>
                      <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
                        {label}
                      </p>
                      <p style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)" }}>
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Comparison */}
              <div style={{
                background: "var(--bg-card)", border: "1px solid var(--border)",
                borderRadius: "12px", padding: "1.5rem",
              }}>
                <h3 style={{
                  fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em",
                  textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "1rem",
                }}>
                  Payment Comparison
                </h3>

                <table style={{ width: "100%", fontSize: "0.875rem", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <th style={{
                        textAlign: "left", padding: "0.4rem 0",
                        fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.08em",
                        textTransform: "uppercase", color: "var(--text-muted)",
                      }}></th>
                      <th style={{
                        textAlign: "right", padding: "0.4rem 0.75rem",
                        fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.08em",
                        textTransform: "uppercase", color: "var(--text-muted)",
                      }}>
                        Current Loan
                      </th>
                      <th style={{
                        textAlign: "right", padding: "0.4rem 0.75rem 0.4rem 0",
                        fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.08em",
                        textTransform: "uppercase", color: "var(--accent)",
                      }}>
                        Refinance
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.6rem 0", color: "var(--text-secondary)" }}>
                        Monthly P&amp;I Payment
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {fmt2(results.origMonthlyPayment)}
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem 0.6rem 0", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {fmt2(results.refiMonthlyPayment)}
                      </td>
                    </tr>

                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.6rem 0", color: "var(--text-secondary)" }}>
                        Starting Balance
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {fmt(results.currentBalance)}
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem 0.6rem 0", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {fmt(results.refiStartingPrincipal)}
                      </td>
                    </tr>

                    {(results.discountPointsDollar > 0 || closingCostsNum > 0) && (
                      <tr style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{
                          padding: "0.375rem 0 0.375rem 0.75rem",
                          color: "var(--text-muted)", fontSize: "0.78rem",
                        }}>
                          ↳&nbsp;
                          {[
                            results.discountPointsDollar > 0 &&
                              `${fmt(results.discountPointsDollar)} discount points`,
                            closingCostsNum > 0 && `${fmt(closingCostsNum)} closing costs`,
                          ]
                            .filter(Boolean)
                            .join(" + ")}{" "}
                          rolled into principal
                        </td>
                        <td></td>
                        <td style={{
                          padding: "0.375rem 0.75rem 0.375rem 0", textAlign: "right",
                          color: "var(--text-muted)", fontSize: "0.78rem",
                          fontVariantNumeric: "tabular-nums",
                        }}>
                          +{fmt(results.discountPointsDollar + closingCostsNum)}
                        </td>
                      </tr>
                    )}

                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.6rem 0", color: "var(--text-secondary)" }}>
                        Remaining Loan Term
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                      }}>
                        {results.remainingOrigMonths} mo
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem 0.6rem 0", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                      }}>
                        {refiTerm * 12} mo
                      </td>
                    </tr>

                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.6rem 0", color: "var(--text-secondary)" }}>
                        Total Interest (remaining)
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {fmt(results.totalOrigInterest)}
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem 0.6rem 0", textAlign: "right",
                        fontWeight: 600, color: "var(--text-primary)",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {fmt(results.totalRefiInterest)}
                      </td>
                    </tr>

                    {/* ── Tax savings section ── */}
                    {results.taxResults && (
                      <>
                        <tr>
                          <td colSpan={3} style={{ padding: "0.75rem 0 0.25rem", borderTop: "1px solid var(--border)" }}>
                            <span style={{ fontSize: "0.67rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                              Tax Savings (Year 1 estimate)
                            </span>
                          </td>
                        </tr>

                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)", fontSize: "0.84rem" }}>
                            Deductible Mortgage Interest
                          </td>
                          <td style={{ padding: "0.5rem 0.75rem", textAlign: "right", fontWeight: 600, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt(results.taxResults.current.deductibleInterest)}
                          </td>
                          <td style={{ padding: "0.5rem 0.75rem 0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt(results.taxResults.refi.deductibleInterest)}
                          </td>
                        </tr>

                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "0.45rem 0 0.45rem 0.75rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>
                            ↳ Federal tax savings / mo
                          </td>
                          <td style={{ padding: "0.45rem 0.75rem", textAlign: "right", fontWeight: 600, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.current.federalSavingsAnnual / 12)}
                          </td>
                          <td style={{ padding: "0.45rem 0.75rem 0.45rem 0", textAlign: "right", fontWeight: 600, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.refi.federalSavingsAnnual / 12)}
                          </td>
                        </tr>

                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "0.45rem 0 0.45rem 0.75rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>
                            ↳ State tax savings / mo
                          </td>
                          <td style={{ padding: "0.45rem 0.75rem", textAlign: "right", fontWeight: 600, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.current.stateSavingsAnnual / 12)}
                          </td>
                          <td style={{ padding: "0.45rem 0.75rem 0.45rem 0", textAlign: "right", fontWeight: 600, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.refi.stateSavingsAnnual / 12)}
                          </td>
                        </tr>

                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "0.45rem 0 0.45rem 0.75rem", color: "var(--text-muted)", fontSize: "0.78rem" }}>
                            ↳ Total tax savings / mo
                          </td>
                          <td style={{ padding: "0.45rem 0.75rem", textAlign: "right", fontWeight: 600, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.current.totalSavingsMonthly)}
                          </td>
                          <td style={{ padding: "0.45rem 0.75rem 0.45rem 0", textAlign: "right", fontWeight: 600, color: "var(--green)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.refi.totalSavingsMonthly)}
                          </td>
                        </tr>

                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "0.6rem 0", color: "var(--text-secondary)" }}>
                            Net Mortgage P&amp;I (after tax savings)
                          </td>
                          <td style={{ padding: "0.6rem 0.75rem", textAlign: "right", fontWeight: 700, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.current.netMonthlyPI)}
                          </td>
                          <td style={{ padding: "0.6rem 0.75rem 0.6rem 0", textAlign: "right", fontWeight: 700, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.taxResults.refi.netMonthlyPI)}
                          </td>
                        </tr>
                      </>
                    )}

                    {/* ── Summary rows ── */}
                    <tr style={{ background: "var(--accent-dim)" }}>
                      <td style={{
                        padding: "0.75rem 0.5rem 0.75rem 0.75rem", color: "var(--accent)",
                        fontWeight: 600,
                      }}>
                        Monthly Payment Difference
                      </td>
                      <td style={{
                        padding: "0.75rem 0.75rem", textAlign: "right",
                        color: "var(--text-muted)",
                      }}>
                        —
                      </td>
                      <td style={{
                        padding: "0.75rem 0.75rem 0.75rem 0", textAlign: "right", fontWeight: 700,
                        color: results.monthlySavings >= 0 ? "var(--green)" : "#ef4444",
                        fontVariantNumeric: "tabular-nums",
                      }}>
                        {results.monthlySavings >= 0
                          ? `−${fmt2(results.monthlySavings)}/mo`
                          : `+${fmt2(-results.monthlySavings)}/mo`}
                      </td>
                    </tr>

                    {results.taxResults && (
                      <tr style={{ background: "var(--green-dim)", borderTop: "1px solid rgba(82,201,138,0.15)" }}>
                        <td style={{ padding: "0.75rem 0.5rem 0.75rem 0.75rem", color: "var(--accent)", fontWeight: 600 }}>
                          Net P&amp;I Difference (after tax)
                        </td>
                        <td style={{ padding: "0.75rem 0.75rem", textAlign: "right", color: "var(--text-muted)" }}>
                          —
                        </td>
                        <td style={{
                          padding: "0.75rem 0.75rem 0.75rem 0", textAlign: "right", fontWeight: 700,
                          color: results.taxResults.netPIDiffAfterTax >= 0 ? "var(--green)" : "#ef4444",
                          fontVariantNumeric: "tabular-nums",
                        }}>
                          {results.taxResults.netPIDiffAfterTax >= 0
                            ? `−${fmt2(results.taxResults.netPIDiffAfterTax)}/mo`
                            : `+${fmt2(-results.taxResults.netPIDiffAfterTax)}/mo`}
                        </td>
                      </tr>
                    )}

                    <tr style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.6rem 0.5rem 0.6rem 0.75rem", color: "var(--accent)", fontWeight: 600 }}>
                        Break-even Point
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem", textAlign: "right",
                        color: "var(--text-muted)",
                      }}>
                        —
                      </td>
                      <td style={{
                        padding: "0.6rem 0.75rem 0.6rem 0", textAlign: "right", fontWeight: 600,
                        color: breakEven.isNegative ? "var(--text-muted)" : "var(--accent)",
                      }}>
                        {breakEven.label}
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Interest savings banner */}
                {results.interestSaved !== 0 && (
                  <div style={{
                    marginTop: "1rem",
                    padding: "0.625rem 0.875rem",
                    background: results.interestSaved > 0 ? "var(--green-dim)" : "rgba(239,68,68,0.06)",
                    border: `1px solid ${results.interestSaved > 0 ? "rgba(82,201,138,0.2)" : "rgba(239,68,68,0.2)"}`,
                    borderRadius: "8px",
                    display: "flex", justifyContent: "space-between",
                    alignItems: "center", gap: "1rem",
                  }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--accent)", fontWeight: 600 }}>
                      {results.interestSaved > 0
                        ? "Total interest saved by refinancing"
                        : "Additional interest cost of refinancing"}
                    </span>
                    <span style={{
                      fontWeight: 700, fontSize: "1rem", whiteSpace: "nowrap",
                      color: results.interestSaved > 0 ? "var(--green)" : "#ef4444",
                      fontVariantNumeric: "tabular-nums",
                    }}>
                      {fmt(Math.abs(results.interestSaved))}
                    </span>
                  </div>
                )}
              </div>

              {/* Amortization Table */}
              <div style={{
                background: "var(--bg-card)", border: "1px solid var(--border)",
                borderRadius: "12px", padding: "1.5rem",
              }}>
                <h3 style={{
                  fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em",
                  textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "1rem",
                }}>
                  Monthly Amortization Schedule
                </h3>

                <div style={{ overflowX: "auto" }}>
                  <div style={{ maxHeight: "480px", overflowY: "auto" }}>
                    <table style={{
                      width: "100%", fontSize: "0.8rem",
                      borderCollapse: "collapse", minWidth: "560px",
                    }}>
                      <thead style={{
                        position: "sticky", top: 0,
                        background: "var(--bg-card)", zIndex: 2,
                      }}>
                        <tr>
                          <th
                            rowSpan={2}
                            style={{
                              padding: "0.5rem 0.5rem 0.5rem 0", textAlign: "left",
                              fontSize: "0.7rem", color: "var(--text-muted)",
                              verticalAlign: "bottom",
                            }}
                          >
                            Month
                          </th>
                          <th
                            colSpan={2}
                            style={{
                              padding: "0.5rem 0.5rem 0.25rem",
                              textAlign: "center",
                              fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.08em",
                              textTransform: "uppercase", color: "var(--text-muted)",
                              borderBottom: "1px solid var(--border)",
                            }}
                          >
                            Current Loan
                          </th>
                          <th
                            colSpan={2}
                            style={{
                              padding: "0.5rem 0 0.25rem",
                              textAlign: "center",
                              fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.08em",
                              textTransform: "uppercase", color: "var(--accent)",
                              borderBottom: "1px solid var(--border)",
                            }}
                          >
                            Refinance Loan
                          </th>
                        </tr>
                        <tr style={{ borderBottom: "1px solid var(--border)" }}>
                          {["Interest", "Balance", "Interest", "Balance"].map((h, i) => (
                            <th
                              key={i}
                              style={{
                                padding: "0.25rem 0.5rem 0.5rem",
                                textAlign: "right",
                                fontSize: "0.68rem", color: "var(--text-muted)",
                                fontWeight: 500,
                              }}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tableRows.map((row, idx) => (
                          <tr
                            key={idx}
                            style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}
                          >
                            <td style={{ padding: "0.35rem 0.5rem 0.35rem 0", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                              {row.label}
                            </td>
                            <td style={{ padding: "0.35rem 0.5rem", textAlign: "right", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                              {row.origInterest !== null ? fmt2(row.origInterest) : "—"}
                            </td>
                            <td style={{ padding: "0.35rem 0.5rem", textAlign: "right", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                              {row.origBalance !== null ? fmt(row.origBalance) : "—"}
                            </td>
                            <td style={{ padding: "0.35rem 0.5rem", textAlign: "right", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                              {row.refiInterest !== null ? fmt2(row.refiInterest) : "—"}
                            </td>
                            <td style={{ padding: "0.35rem 0.5rem 0.35rem 0", textAlign: "right", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                              {row.refiBalance !== null ? fmt(row.refiBalance) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot style={{ borderTop: "2px solid var(--border-strong)" }}>
                        <tr>
                          <td style={{ padding: "0.5rem 0.5rem 0.25rem 0", fontWeight: 600, color: "var(--text-primary)", fontSize: "0.78rem" }}>
                            Total Interest
                          </td>
                          <td style={{ padding: "0.5rem 0.5rem 0.25rem", textAlign: "right", fontWeight: 700, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.totalOrigInterest)}
                          </td>
                          <td></td>
                          <td style={{ padding: "0.5rem 0.5rem 0.25rem", textAlign: "right", fontWeight: 700, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>
                            {fmt2(results.totalRefiInterest)}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
