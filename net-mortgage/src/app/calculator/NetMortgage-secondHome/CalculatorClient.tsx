"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
import { IconCalculatorEmpty } from "@/app/page";
import { getSupportedStates, getStateParams } from "@/lib/state-tax-parameters";
import { getTaxParams, SUPPORTED_TAX_YEARS, CURRENT_TAX_YEAR } from "@/lib/federal-tax-parameters";
import {
  applySaltPhaseout,
  calculateFederalTax,
  calculateStateIncomeTax,
  computeAmt,
  computeStateAmt,
  loanInterestFull,
  pmiDeduction,
  propTaxDeduction,
  saltCapObbba,
} from "@/lib/calculations";
import type { FilingStatus, TaxInputs } from "@/types";

// ─── Formatters ───────────────────────────────────────────────────────────────

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fmt(n: number) { return usd.format(n); }
function fmt2(n: number) { return usd2.format(n); }

// ─── Input interfaces ─────────────────────────────────────────────────────────

interface CurrentHomeInfo {
  purchasedPre2017: "YES" | "NO" | "";
  annualPropertyTax: number | null;
  annualHomeInsurance: number | null;
}

interface CurrentLoanInfo {
  beginningBalance: number | null;
  endBalance: number | null;
  annualInterestPaid: number | null;
  annualPmiPaid: number | null;
  monthlyPayment: number | null;
}

interface SecondHomeInfo {
  homeValue: number | null;
  propTaxMonthly: number | null;
  propTaxPercent: number | null;
  homeInsuranceMonthly: number | null;
  homeInsurancePercent: number | null;
  loanAmount: number | null;
  loanAmountPercent: number | null;
  rate: number | null;
  term: number | null;
  pmiMonthly: number | null;
}

// ─── Result interface ─────────────────────────────────────────────────────────

interface SecondHomeResults {
  currentHomeAvgBalance: number;
  secondHomeAvgBalance: number;
  totalAvgBalance: number;
  qualifiedLoanLimit: number;
  secondHomeYear1Interest: number;
  secondHomeMonthlyPayment: number;
  totalAnnualInterest: number;
  currentMonthlyPI: number;
  secondMonthlyPI: number;
  currentMonthlyPropTax: number;
  secondMonthlyPropTax: number;
  currentMonthlyInsurance: number;
  secondMonthlyInsurance: number;
  currentMonthlyPmi: number;
  secondMonthlyPmi: number;
  monthlyHousingBeforeTaxSavings: number;
  monthlyHousingAfterTaxSavings: number;
  deductLoanInterest: number;
  deductPropTax: number;
  deductPmi: number;
  saltCap: number;
  fedTaxableIncomePreHouse: number;
  fedTaxableIncomePostHouse: number;
  amtBasePreHouse: number;
  amtPreHouse: number;
  amtBasePostHouse: number;
  amtPostHouse: number;
  stdTaxPreHouse: number;
  stdTaxPostHouse: number;
  actualTaxPreHouse: number;
  actualTaxPostHouse: number;
  federalTaxSavingsAnnual: number;
  hasStateTax: boolean;
  stateHasAmt: boolean;
  stateDeductLoanInterest: number;
  stateDeductPropTax: number;
  stateDeductPmi: number;
  stateAmtBasePreHouse: number;
  stateAmtPreHouse: number;
  stateAmtBasePostHouse: number;
  stateAmtPostHouse: number;
  stateSaltCapAllowable: number;
  stateTaxPreHouse: number;
  stateTaxPostHouse: number;
  stateActualTaxPreHouse: number;
  stateActualTaxPostHouse: number;
  stateTaxSavingsAnnual: number;
  taxSavingsAnnual: number;
  taxSavingsMonthly: number;
  asOfLabel: string;
}

// ─── Empty state factories ────────────────────────────────────────────────────

function emptyTax(): TaxInputs {
  return {
    fileStatus: "", taxYear: CURRENT_TAX_YEAR, state: "",
    itemizeFlag: "", amtFlag: "", amtIncome: null, agi: null,
    fedTaxableIncome: null, fedIncomeTax: null, stateLocalIncomeTax: null,
    statePersonalPropTax: null, amtAddback: 0, otherDeductions: null,
  };
}
function emptyCurrentHome(): CurrentHomeInfo {
  return { purchasedPre2017: "", annualPropertyTax: null, annualHomeInsurance: null };
}
function emptyCurrentLoan(): CurrentLoanInfo {
  return { beginningBalance: null, endBalance: null, annualInterestPaid: null, annualPmiPaid: null, monthlyPayment: null };
}
function emptySecondHome(): SecondHomeInfo {
  return {
    homeValue: null, propTaxMonthly: null, propTaxPercent: null,
    homeInsuranceMonthly: null, homeInsurancePercent: null,
    loanAmount: null, loanAmountPercent: null, rate: null, term: null, pmiMonthly: null,
  };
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

// ─── Main component ───────────────────────────────────────────────────────────

export default function CalculatorClientSecondHome() {
  const [tax, setTax] = useState<TaxInputs>(emptyTax());
  const [currentHome, setCurrentHome] = useState<CurrentHomeInfo>(emptyCurrentHome());
  const [currentLoan, setCurrentLoan] = useState<CurrentLoanInfo>(emptyCurrentLoan());
  const [secondHome, setSecondHome] = useState<SecondHomeInfo>(emptySecondHome());
  const [results, setResults] = useState<SecondHomeResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  const patchTax = useCallback((p: Partial<TaxInputs>) => setTax((prev) => ({ ...prev, ...p })), []);
  const patchCurrentHome = useCallback((p: Partial<CurrentHomeInfo>) => setCurrentHome((prev) => ({ ...prev, ...p })), []);
  const patchCurrentLoan = useCallback((p: Partial<CurrentLoanInfo>) => setCurrentLoan((prev) => ({ ...prev, ...p })), []);
  const patchSecondHome = useCallback((p: Partial<SecondHomeInfo>) => setSecondHome((prev) => ({ ...prev, ...p })), []);

  const canCalculate = useCallback((): boolean => {
    if (!tax.fileStatus || !tax.itemizeFlag || !tax.state) return false;
    if (currentHome.purchasedPre2017 === "" || currentHome.annualPropertyTax === null) return false;
    if (currentLoan.beginningBalance === null || currentLoan.endBalance === null ||
        currentLoan.annualInterestPaid === null || currentLoan.monthlyPayment === null) return false;
    if (!secondHome.loanAmount || !secondHome.rate || !secondHome.term) return false;
    if (tax.amtFlag === "YES") return tax.amtIncome !== null && tax.fedTaxableIncome !== null && tax.agi !== null;
    return tax.agi !== null && tax.fedTaxableIncome !== null;
  }, [tax, currentHome, currentLoan, secondHome]);

  // ── Calculation engine ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!canCalculate()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults(null);
      setError(null);
      return;
    }
    try {
      const year = tax.taxYear;
      const status = tax.fileStatus as FilingStatus;
      const p = getTaxParams(year);

      // ── Loan balances ────────────────────────────────────────────────────────
      const currentHomeAvgBalance = ((currentLoan.beginningBalance ?? 0) + (currentLoan.endBalance ?? 0)) / 2;
      const balancePre2017 = currentHome.purchasedPre2017 === "YES" ? currentHomeAvgBalance : 0;

      // Second home: year-1 interest, monthly payment, avg balance
      const [secondHomeYear1Interest, secondHomeMonthlyPayment] = loanInterestFull(
        secondHome.loanAmount!, secondHome.rate!, secondHome.term!
      );
      const secondHomePrincipalYear1 = secondHomeMonthlyPayment * 12 - secondHomeYear1Interest;
      const secondHomeEndBalance = (secondHome.loanAmount ?? 0) - secondHomePrincipalYear1;
      const secondHomeAvgBalance = ((secondHome.loanAmount ?? 0) + secondHomeEndBalance) / 2;

      const totalAvgBalance = currentHomeAvgBalance + secondHomeAvgBalance;

      // Qualified Loan Limit = min(total, max(min(pre2017_balance, 1M), 750k))
      const qualifiedLoanLimit = totalAvgBalance > 0
        ? Math.min(totalAvgBalance, Math.max(Math.min(balancePre2017, 1_000_000), 750_000))
        : 0;

      const totalAnnualInterest = (currentLoan.annualInterestPaid ?? 0) + secondHomeYear1Interest;
      const deductLoanInterest = totalAvgBalance > 0
        ? Math.round(totalAnnualInterest * (qualifiedLoanLimit / totalAvgBalance) * 100) / 100
        : 0;

      // ── Property tax ─────────────────────────────────────────────────────────
      const secondHomePropTaxMonthly =
        secondHome.propTaxMonthly !== null ? secondHome.propTaxMonthly
        : secondHome.propTaxPercent !== null && secondHome.homeValue && secondHome.homeValue > 0
        ? (secondHome.propTaxPercent / 100) * secondHome.homeValue / 12 : 0;
      const totalAnnualPropertyTax = (currentHome.annualPropertyTax ?? 0) + secondHomePropTaxMonthly * 12;

      // ── SALT & other ─────────────────────────────────────────────────────────
      const effectiveAgi = tax.amtFlag === "YES" ? (tax.amtIncome ?? 0) : (tax.agi ?? 0);
      const stateSaltAgi = tax.agi ?? effectiveAgi;
      const saltCap = saltCapObbba(effectiveAgi, status, year);
      const otherSalt = (tax.stateLocalIncomeTax ?? 0) + (tax.statePersonalPropTax ?? 0);
      const deductPropTax = tax.amtFlag === "YES"
        ? 0
        : propTaxDeduction(totalAnnualPropertyTax / 12, saltCap, otherSalt);

      // ── PMI ──────────────────────────────────────────────────────────────────
      const totalAnnualPmi = (currentLoan.annualPmiPaid ?? 0) + (secondHome.pmiMonthly ?? 0) * 12;
      const pmiYear = year >= 2026 ? year : year + 1;
      const deductPmi = pmiDeduction(effectiveAgi, status, pmiYear, totalAnnualPmi);

      // ── AMT income ───────────────────────────────────────────────────────────
      let amtIncomePreHouse: number;
      if (tax.amtFlag === "YES") {
        amtIncomePreHouse = tax.amtIncome ?? 0;
      } else if (tax.itemizeFlag === "YES") {
        amtIncomePreHouse = (tax.fedTaxableIncome ?? 0) + otherSalt + (tax.amtAddback ?? 0);
      } else {
        amtIncomePreHouse = (tax.fedTaxableIncome ?? 0) + p.standardDeduction[status];
      }
      const amtIncomePostHouse = amtIncomePreHouse - deductLoanInterest;

      const [amtBasePreHouse, amtPreHouse] = computeAmt(amtIncomePreHouse, status, year);
      const [amtBasePostHouse, amtPostHouse] = computeAmt(amtIncomePostHouse, status, year);

      // ── Federal standard / actual tax ────────────────────────────────────────
      let stdTaxPreHouse = 0;
      let stdTaxPostHouse = 0;
      let fedTaxableIncomePostHouse = tax.fedTaxableIncome ?? 0;
      let actualTaxPreHouse = 0;
      let actualTaxPostHouse = 0;

      if (tax.amtFlag === "YES") {
        actualTaxPreHouse = amtPreHouse;
        actualTaxPostHouse = amtPostHouse;
      } else {
        stdTaxPreHouse = calculateFederalTax(tax.fedTaxableIncome ?? 0, status, year);
        actualTaxPreHouse = stdTaxPreHouse;

        if (tax.itemizeFlag === "YES") {
          fedTaxableIncomePostHouse =
            (tax.fedTaxableIncome ?? 0) - deductLoanInterest - deductPropTax - deductPmi;
        } else {
          const itemisedPostHouse =
            deductLoanInterest + deductPropTax + deductPmi +
            (tax.otherDeductions ?? 0) + otherSalt;
          const stdDed = p.standardDeduction[status];
          fedTaxableIncomePostHouse = Math.min(
            tax.fedTaxableIncome ?? 0,
            (tax.fedTaxableIncome ?? 0) + stdDed - itemisedPostHouse
          );
        }

        stdTaxPostHouse = calculateFederalTax(Math.max(0, fedTaxableIncomePostHouse), status, year);
        actualTaxPostHouse = Math.max(stdTaxPostHouse, amtPostHouse);
      }

      const federalTaxSavingsAnnual = Math.max(0, actualTaxPreHouse - actualTaxPostHouse);

      // ── State tax ────────────────────────────────────────────────────────────
      const stateCode = tax.state;
      const stateParamsFull = getStateParams(stateCode);
      const hasStateTax = stateParamsFull?.hasIncomeTax ?? false;

      let stateDeductLoanInterest = 0;
      let stateDeductPropTax = 0;
      let stateDeductPmi = 0;
      let stateTaxPreHouse = 0;
      let stateTaxPostHouse = 0;
      let stateAmtBasePreHouse = 0;
      let stateAmtPreHouse = 0;
      let stateAmtBasePostHouse = 0;
      let stateAmtPostHouse = 0;
      let stateHasAmt = false;
      let stateActualTaxPreHouse = 0;
      let stateActualTaxPostHouse = 0;
      let stateTaxSavingsAnnual = 0;
      let stateSaltCapAllowable = 0;

      if (hasStateTax) {
        // State mortgage interest: pro-rata cap using state debt limit
        const stateDebtLimit =
          stateParamsFull?.mortgageInterestLimit
            ? (typeof stateParamsFull.mortgageInterestLimit === "object"
              ? stateParamsFull.mortgageInterestLimit[status]
              : stateParamsFull.mortgageInterestLimit)
            : Infinity;

        if (!stateDebtLimit || stateDebtLimit === Infinity) {
          stateDeductLoanInterest = totalAnnualInterest;
        } else if (totalAvgBalance > 0) {
          const stateQualLimit = Math.min(totalAvgBalance, stateDebtLimit);
          stateDeductLoanInterest = Math.round(totalAnnualInterest * (stateQualLimit / totalAvgBalance) * 100) / 100;
        }

        // State property tax
        stateDeductPropTax = totalAnnualPropertyTax;
        if (stateParamsFull?.saltLimit) {
          const baseLimit = typeof stateParamsFull.saltLimit === "object"
            ? stateParamsFull.saltLimit[status]
            : stateParamsFull.saltLimit;
          if (baseLimit && baseLimit !== Infinity) {
            const phasedLimit = applySaltPhaseout(baseLimit, stateSaltAgi, status, year);
            stateSaltCapAllowable = phasedLimit;
            stateDeductPropTax = Math.min(stateDeductPropTax, phasedLimit);
          } else if (baseLimit === Infinity) {
            stateSaltCapAllowable = Infinity;
          }
        }

        // State PMI
        stateDeductPmi = pmiDeduction(effectiveAgi, status, pmiYear, totalAnnualPmi);
        if (stateParamsFull?.pmiLimit && stateParamsFull.pmiLimit !== Infinity) {
          stateDeductPmi = Math.min(stateDeductPmi, stateParamsFull.pmiLimit);
        }

        const stateDeductionsTotal = stateDeductLoanInterest + stateDeductPropTax + stateDeductPmi;
        const stateTaxableIncomePreHouse = Math.max(0, tax.fedTaxableIncome ?? 0);
        const stateTaxableIncomePostHouse = Math.max(0, (tax.fedTaxableIncome ?? 0) - stateDeductionsTotal);

        stateTaxPreHouse = calculateStateIncomeTax(stateTaxableIncomePreHouse, status, stateCode);
        stateTaxPostHouse = calculateStateIncomeTax(stateTaxableIncomePostHouse, status, stateCode);

        const stateAmtIncomePreHouse = amtIncomePreHouse;
        const stateAmtIncomePostHouse = Math.max(0, amtIncomePreHouse - stateDeductLoanInterest);

        [stateAmtBasePreHouse, stateAmtPreHouse] = computeStateAmt(stateAmtIncomePreHouse, status, year, stateCode);
        [stateAmtBasePostHouse, stateAmtPostHouse] = computeStateAmt(stateAmtIncomePostHouse, status, year, stateCode);

        stateHasAmt = !!(stateParamsFull?.amt?.rate);
        stateActualTaxPreHouse = stateHasAmt ? Math.max(stateTaxPreHouse, stateAmtPreHouse) : stateTaxPreHouse;
        stateActualTaxPostHouse = stateHasAmt ? Math.max(stateTaxPostHouse, stateAmtPostHouse) : stateTaxPostHouse;
        stateTaxSavingsAnnual = Math.max(0, stateActualTaxPreHouse - stateActualTaxPostHouse);
      }

      const taxSavingsAnnual = federalTaxSavingsAnnual + stateTaxSavingsAnnual;
      const taxSavingsMonthly = Math.round((taxSavingsAnnual / 12) * 100) / 100;

      // ── Monthly housing breakdown ─────────────────────────────────────────────
      const currentMonthlyPI = currentLoan.monthlyPayment ?? 0;
      const currentMonthlyPropTax = Math.round(((currentHome.annualPropertyTax ?? 0) / 12) * 100) / 100;
      const currentMonthlyInsurance = Math.round(((currentHome.annualHomeInsurance ?? 0) / 12) * 100) / 100;
      const currentMonthlyPmi = Math.round(((currentLoan.annualPmiPaid ?? 0) / 12) * 100) / 100;
      const secondMonthlyPI = Math.round(secondHomeMonthlyPayment * 100) / 100;
      const secondMonthlyPropTax = secondHomePropTaxMonthly;
      const secondMonthlyInsurance =
        secondHome.homeInsuranceMonthly !== null ? secondHome.homeInsuranceMonthly
        : secondHome.homeInsurancePercent !== null && secondHome.homeValue && secondHome.homeValue > 0
        ? (secondHome.homeInsurancePercent / 100) * secondHome.homeValue / 12 : 0;
      const secondMonthlyPmi = secondHome.pmiMonthly ?? 0;

      const monthlyHousingBeforeTaxSavings =
        currentMonthlyPI + currentMonthlyPropTax + currentMonthlyInsurance + currentMonthlyPmi +
        secondMonthlyPI + secondMonthlyPropTax + secondMonthlyInsurance + secondMonthlyPmi;
      const monthlyHousingAfterTaxSavings = Math.round((monthlyHousingBeforeTaxSavings - taxSavingsMonthly) * 100) / 100;

      setResults({
        currentHomeAvgBalance, secondHomeAvgBalance, totalAvgBalance, qualifiedLoanLimit,
        secondHomeYear1Interest, secondHomeMonthlyPayment, totalAnnualInterest,
        currentMonthlyPI, secondMonthlyPI,
        currentMonthlyPropTax, secondMonthlyPropTax,
        currentMonthlyInsurance, secondMonthlyInsurance,
        currentMonthlyPmi, secondMonthlyPmi,
        monthlyHousingBeforeTaxSavings, monthlyHousingAfterTaxSavings,
        deductLoanInterest, deductPropTax, deductPmi, saltCap,
        fedTaxableIncomePreHouse: tax.fedTaxableIncome ?? 0,
        fedTaxableIncomePostHouse: Math.max(0, fedTaxableIncomePostHouse),
        amtBasePreHouse, amtPreHouse, amtBasePostHouse, amtPostHouse,
        stdTaxPreHouse, stdTaxPostHouse, actualTaxPreHouse, actualTaxPostHouse,
        federalTaxSavingsAnnual,
        hasStateTax, stateHasAmt,
        stateDeductLoanInterest, stateDeductPropTax, stateDeductPmi,
        stateAmtBasePreHouse, stateAmtPreHouse, stateAmtBasePostHouse, stateAmtPostHouse,
        stateSaltCapAllowable,
        stateTaxPreHouse, stateTaxPostHouse, stateActualTaxPreHouse, stateActualTaxPostHouse,
        stateTaxSavingsAnnual,
        taxSavingsAnnual, taxSavingsMonthly,
        asOfLabel: p.asOfLabel,
      });
      setError(null);
    } catch (err) {
      setResults(null);
      setError(err instanceof Error ? err.message : "Calculation error");
    }
  }, [tax, currentHome, currentLoan, secondHome, canCalculate]);

  // ── Derived display values ───────────────────────────────────────────────────
  const showItemizeYes = tax.itemizeFlag === "YES";
  const showAmtYes = showItemizeYes && tax.amtFlag === "YES";
  const showAmtNo = showItemizeYes && tax.amtFlag === "NO";
  const ready = canCalculate();

  const secondHomePropTaxMonthlyDisplay =
    secondHome.propTaxMonthly !== null ? secondHome.propTaxMonthly
    : secondHome.propTaxPercent !== null && secondHome.homeValue && secondHome.homeValue > 0
    ? (secondHome.propTaxPercent / 100) * secondHome.homeValue / 12 : 0;

  const secondHomeInsuranceMonthlyDisplay =
    secondHome.homeInsuranceMonthly !== null ? secondHome.homeInsuranceMonthly
    : secondHome.homeInsurancePercent !== null && secondHome.homeValue && secondHome.homeValue > 0
    ? (secondHome.homeInsurancePercent / 100) * secondHome.homeValue / 12 : 0;

  const fedAmtBinding = !!results && results.amtPostHouse > results.stdTaxPostHouse;
  const stateAmtBinding = !!results && results.stateHasAmt && results.stateAmtPostHouse > results.stateTaxPostHouse;
  const displayFedPropTax = fedAmtBinding ? 0 : (results?.deductPropTax ?? 0);
  const displayStatePropTax = stateAmtBinding ? 0 : (results?.stateDeductPropTax ?? 0);

  // ─── Render ─────────────────────────────────────────────────────────────────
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
        }}>Second Home Mortgage Calculator</h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          For homeowners buying a second property — federal &amp; state tax savings included, results update as you type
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

            {/* ── House Info ── */}
            <SectionHeading title="House Info" />

            {/* Current Home sub-section */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid var(--border-strong)",
              marginBottom: "1.25rem",
            }}>
              <p style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--text-secondary)",
                marginBottom: "0.75rem",
              }}>Current Home</p>

              <FieldRow>
                <TooltipLabel label="Purchased on or before December 15, 2017?" tip="Determines the historic $1M mortgage interest limit." htmlFor="currentPre2017" required />
                <DarkSelect id="currentPre2017" required value={currentHome.purchasedPre2017}
                  onChange={(v) => patchCurrentHome({ purchasedPre2017: v as "YES" | "NO" | "" })}>
                  <option value="">— Select —</option>
                  <option value="YES">Yes</option>
                  <option value="NO">No</option>
                </DarkSelect>
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Annual Property Taxes" tip="Total annual property tax for your current home." htmlFor="currentPropTax" required />
                <CurrencyInput id="currentPropTax" name="currentPropTax" value={currentHome.annualPropertyTax}
                  onChange={(v) => patchCurrentHome({ annualPropertyTax: v })} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Annual Home Insurance" tip="Total annual homeowners insurance for your current home." htmlFor="currentInsurance" />
                <CurrencyInput id="currentInsurance" name="currentInsurance" value={currentHome.annualHomeInsurance}
                  onChange={(v) => patchCurrentHome({ annualHomeInsurance: v })} />
              </FieldRow>
            </div>

            {/* Second Home sub-section */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid rgba(107,156,240,0.25)",
              marginBottom: "0.875rem",
            }}>
              <p style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--blue)",
                marginBottom: "0.75rem",
              }}>Second Home</p>

              <FieldRow>
                <TooltipLabel label="Home Value" tip="Total value of the second home." htmlFor="secondHomeValue" />
                <CurrencyInput id="secondHomeValue" name="secondHomeValue" value={secondHome.homeValue}
                  onChange={(v) => {
                    if (v !== null && v > 0) {
                      const next: Partial<SecondHomeInfo> = { homeValue: v };
                      if (secondHome.propTaxPercent !== null) next.propTaxMonthly = (secondHome.propTaxPercent / 100) * v / 12;
                      if (secondHome.homeInsurancePercent !== null) next.homeInsuranceMonthly = (secondHome.homeInsurancePercent / 100) * v / 12;
                      if (secondHome.loanAmountPercent !== null) next.loanAmount = (secondHome.loanAmountPercent / 100) * v;
                      patchSecondHome(next);
                    } else {
                      patchSecondHome({ homeValue: v });
                    }
                  }} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Property Tax" tip="Enter as annual % of home value or monthly dollar amount." htmlFor="secondPropTaxOpt" />
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <div>
                    <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Annual % of value</label>
                    <DarkNumberInput id="secondPropTaxPct" value={secondHome.propTaxPercent}
                      onChange={(v) => {
                        const r = v === null ? null : Math.round(v * 1000) / 1000;
                        if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                          patchSecondHome({ propTaxPercent: r, propTaxMonthly: (r / 100) * secondHome.homeValue / 12 });
                        else patchSecondHome({ propTaxPercent: r });
                      }} step="0.01" placeholder="e.g. 1.2" min={0} />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Monthly $</label>
                    <CurrencyInput id="secondPropTaxMonthly" name="secondPropTaxMonthly" value={secondHome.propTaxMonthly}
                      onChange={(v) => {
                        if (v !== null && secondHome.homeValue && secondHome.homeValue > 0)
                          patchSecondHome({ propTaxMonthly: v, propTaxPercent: (v * 12 / secondHome.homeValue) * 100 });
                        else patchSecondHome({ propTaxMonthly: v });
                      }} />
                  </div>
                </div>
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Home Insurance" tip="Enter as annual % of home value or monthly dollar amount." htmlFor="secondInsuranceOpt" />
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <div>
                    <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Annual % of value</label>
                    <DarkNumberInput id="secondInsurancePct" value={secondHome.homeInsurancePercent}
                      onChange={(v) => {
                        const r = v === null ? null : Math.round(v * 1000) / 1000;
                        if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                          patchSecondHome({ homeInsurancePercent: r, homeInsuranceMonthly: (r / 100) * secondHome.homeValue / 12 });
                        else patchSecondHome({ homeInsurancePercent: r });
                      }} step="0.01" placeholder="e.g. 0.5" min={0} />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Monthly $</label>
                    <CurrencyInput id="secondInsuranceMonthly" name="secondInsuranceMonthly" value={secondHome.homeInsuranceMonthly}
                      onChange={(v) => {
                        if (v !== null && secondHome.homeValue && secondHome.homeValue > 0)
                          patchSecondHome({ homeInsuranceMonthly: v, homeInsurancePercent: (v * 12 / secondHome.homeValue) * 100 });
                        else patchSecondHome({ homeInsuranceMonthly: v });
                      }} />
                  </div>
                </div>
              </FieldRow>
            </div>

            {/* ── Loan Info ── */}
            <SectionHeading title="Loan Info" />

            {/* Current Home Loan sub-section */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid var(--border-strong)",
              marginBottom: "1.25rem",
            }}>
              <p style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--text-secondary)",
                marginBottom: "0.75rem",
              }}>Current Home Loan</p>

              <FieldRow>
                <TooltipLabel label="Outstanding Principal — Beginning of Year" tip="Loan balance at the start of the year." htmlFor="curLoanBegin" required />
                <CurrencyInput id="curLoanBegin" name="curLoanBegin" value={currentLoan.beginningBalance}
                  onChange={(v) => patchCurrentLoan({ beginningBalance: v })} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Outstanding Principal — End of Year" tip="Loan balance at year-end." htmlFor="curLoanEnd" required />
                <CurrencyInput id="curLoanEnd" name="curLoanEnd" value={currentLoan.endBalance}
                  onChange={(v) => patchCurrentLoan({ endBalance: v })} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Annual Interest Paid" tip="Total mortgage interest paid during the year." htmlFor="curLoanInterest" required />
                <CurrencyInput id="curLoanInterest" name="curLoanInterest" value={currentLoan.annualInterestPaid}
                  onChange={(v) => patchCurrentLoan({ annualInterestPaid: v })} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Principal & Interest Monthly Payment" tip="Monthly P&I payment for your current home loan." htmlFor="curLoanMonthly" required />
                <CurrencyInput id="curLoanMonthly" name="curLoanMonthly" value={currentLoan.monthlyPayment}
                  onChange={(v) => patchCurrentLoan({ monthlyPayment: v })} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Annual PMI Paid" tip="Total PMI premiums paid during the year on your current home." htmlFor="curLoanPmi" />
                <CurrencyInput id="curLoanPmi" name="curLoanPmi" value={currentLoan.annualPmiPaid}
                  onChange={(v) => patchCurrentLoan({ annualPmiPaid: v })} />
              </FieldRow>
            </div>

            {/* Second Home Loan sub-section */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid rgba(107,156,240,0.25)",
              marginBottom: "0.875rem",
            }}>
              <p style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--blue)",
                marginBottom: "0.75rem",
              }}>Second Home Loan</p>

              <FieldRow>
                <TooltipLabel label="Loan Amount" tip="Enter as dollar amount or percentage of home value." htmlFor="secLoanAmtOpt" required />
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <div>
                    <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>% of home value</label>
                    <DarkNumberInput id="secLoanPct" value={secondHome.loanAmountPercent}
                      onChange={(v) => {
                        const r = v === null ? null : Math.round(v * 1000) / 1000;
                        if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                          patchSecondHome({ loanAmountPercent: r, loanAmount: (r / 100) * secondHome.homeValue });
                        else patchSecondHome({ loanAmountPercent: r });
                      }} step="0.001" placeholder="e.g. 80.0" min={0} />
                  </div>
                  <div>
                    <label style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Dollar amount</label>
                    <CurrencyInput id="secLoanAmt" name="secLoanAmt" value={secondHome.loanAmount}
                      onChange={(v) => {
                        if (v !== null && secondHome.homeValue && secondHome.homeValue > 0)
                          patchSecondHome({ loanAmount: v, loanAmountPercent: Math.round((v / secondHome.homeValue) * 100 * 1000) / 1000 });
                        else patchSecondHome({ loanAmount: v });
                      }} />
                  </div>
                </div>
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Interest Rate (%)" tip="Annual interest rate for the second home loan, e.g. 6.75." htmlFor="secRate" required />
                <DarkNumberInput id="secRate" value={secondHome.rate} onChange={(v) => patchSecondHome({ rate: v })} step="0.01" placeholder="e.g. 6.75" min={0} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="Loan Term (years)" tip="Typically 15 or 30 years." htmlFor="secTerm" required />
                <DarkNumberInput id="secTerm" value={secondHome.term} onChange={(v) => patchSecondHome({ term: v })} step="1" placeholder="e.g. 30" min={1} />
              </FieldRow>

              <FieldRow>
                <TooltipLabel label="PMI (monthly)" tip="Monthly PMI for the second home if down payment < 20%." htmlFor="secPmi" />
                <CurrencyInput id="secPmi" name="secPmi" value={secondHome.pmiMonthly} onChange={(v) => patchSecondHome({ pmiMonthly: v })} />
              </FieldRow>
            </div>

            {/* ── Tax Information ── */}
            <SectionHeading title="Income Tax Info" />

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
              <TooltipLabel label="Tax Year" tip="The tax year whose rates are used." htmlFor="taxYear" />
              <DarkSelect id="taxYear" value={String(tax.taxYear)} onChange={(v) => patchTax({ taxYear: Number(v) })}>
                {SUPPORTED_TAX_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </DarkSelect>
            </FieldRow>

            <FieldRow>
              <TooltipLabel
                label="Did you itemize deductions last year?"
                tip='If you have a "Schedule A" in your tax returns, you itemized.'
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
                        tip="Additions to AMT income excluding SALT. Usually $0. See Form 6251 Lines 2b–3."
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
                        tip="Additions to AMT income excluding SALT. Usually $0. See Form 6251 Lines 2b–3."
                        htmlFor="amtAddback"
                      />
                      <CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} />
                    </FieldRow>
                  </div>
                )}
              </>
            )}

            {/* Itemize NO branch */}
            {tax.itemizeFlag === "NO" && (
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
                  <TooltipLabel label="State & Local Income Tax (estimated)" tip="Estimate for SALT cap purposes." htmlFor="stateIncomeTax_no" required />
                  <CurrencyInput id="stateIncomeTax_no" name="stateIncomeTax_no" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} />
                </FieldRow>
                <FieldRow>
                  <TooltipLabel label="State Personal Property Tax (estimated)" tip="Estimated personal property tax (e.g. on vehicles)." htmlFor="statePropTax_no" required />
                  <CurrencyInput id="statePropTax_no" name="statePropTax_no" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} />
                </FieldRow>
                <FieldRow>
                  <TooltipLabel label="Other estimated deductions" tip="Charitable contributions, medical, etc. Used to compare standard vs. itemized." htmlFor="otherDed_no" />
                  <CurrencyInput id="otherDed_no" name="otherDed_no" value={tax.otherDeductions} onChange={(v) => patchTax({ otherDeductions: v })} />
                </FieldRow>
              </div>
            )}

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
                  value={fmt2(results.monthlyHousingAfterTaxSavings)}
                  sub="Year 1 estimate — both homes"
                  accent="gold"
                />
                <ResultPanel
                  label="Annual Tax Savings (Yr 1)"
                  value={fmt(results.taxSavingsAnnual)}
                  accent="green"
                />
              </div>

              {/* ── Monthly breakdown ── */}
              <TableCard title="Monthly Housing Payment">
                {/* Column headers */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto auto",
                  gap: "0 1rem",
                  paddingBottom: "0.5rem",
                }}>
                  <div />
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>Current</span>
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>Second</span>
                </div>
                {[
                  ["Principal & Interest", results.currentMonthlyPI, results.secondMonthlyPI],
                  ["Property Tax", results.currentMonthlyPropTax, secondHomePropTaxMonthlyDisplay],
                  ["PMI", results.currentMonthlyPmi, results.secondMonthlyPmi],
                  ["Home Insurance", results.currentMonthlyInsurance, secondHomeInsuranceMonthlyDisplay],
                ].map(([label, cur, sec]) => (
                  <div key={String(label)} style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto auto",
                    gap: "0 1rem",
                    padding: "0.4rem 0",
                    borderTop: "1px solid var(--border)",
                    alignItems: "center",
                  }}>
                    <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>{label}</span>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-primary)", textAlign: "right" }}>{fmt2(cur as number)}</span>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-secondary)", textAlign: "right" }}>{fmt2(sec as number)}</span>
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
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)" }}>Total before tax savings</span>
                  <span style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "1.25rem",
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}>{fmt2(results.monthlyHousingBeforeTaxSavings)}</span>
                </div>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.45rem 0",
                  borderTop: "1px solid var(--border)",
                  marginTop: "0.25rem",
                }}>
                  <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>Tax savings (federal + state)</span>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--green)" }}>{`−${fmt2(results.taxSavingsMonthly)}`}</span>
                </div>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.5rem 0 0",
                  borderTop: "1px solid var(--border)",
                  marginTop: "0.25rem",
                }}>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)" }}>Net monthly payment</span>
                  <span style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: "1.25rem",
                    fontWeight: 600,
                    color: "var(--accent)",
                  }}>{fmt2(results.monthlyHousingAfterTaxSavings)}</span>
                </div>
              </TableCard>

              {/* ── Loan Balance Summary ── */}
              <TableCard title="Loan Balance Summary">
                <ResultRow label="Current Home Avg Balance" value={fmt(results.currentHomeAvgBalance)} />
                <ResultRow label="Second Home Avg Balance" value={fmt(results.secondHomeAvgBalance)} />
                <ResultRow label="Total Combined Avg Balance" value={fmt(results.totalAvgBalance)} variant="divider-above" bold />
                <ResultRow label="Qualified Loan Limit" value={fmt(results.qualifiedLoanLimit)} />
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
                  ["Property Tax", displayFedPropTax, displayStatePropTax],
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
                {/* Totals row */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: results.hasStateTax ? "1fr auto auto" : "1fr auto",
                  gap: "0 1rem",
                  padding: "0.5rem 0 0",
                  borderTop: "1px solid var(--border)",
                  marginTop: "0.25rem",
                  alignItems: "center",
                }}>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)" }}>Total Homeowner Deductions</span>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-primary)", textAlign: "right" }}>{fmt(results.deductLoanInterest + displayFedPropTax + results.deductPmi)}</span>
                  {results.hasStateTax && <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-secondary)", textAlign: "right" }}>{fmt(results.stateDeductLoanInterest + displayStatePropTax + results.stateDeductPmi)}</span>}
                </div>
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
                    <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: i === (tax.amtFlag !== "YES" ? 2 : 1) ? "var(--green)" : "var(--text-secondary)", textAlign: "right" }}>{fmt(after as number)}</span>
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
                  ].map(([label, before, after]) => (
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
