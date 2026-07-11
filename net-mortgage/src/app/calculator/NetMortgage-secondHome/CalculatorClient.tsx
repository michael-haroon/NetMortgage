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
import TaxProfileLoader from "@/components/TaxProfileLoader";
import MortgageLeadModal from "@/components/MortgageLeadModal";
import { createClient } from "@/lib/supabase/client";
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

// ─── UI helpers ───────────────────────────────────────────────────────────────

function ResultCard({ label, value, highlight }: { label: string; value: string; highlight?: "green" | "blue" | "amber" }) {
  const borderColor = highlight === "green" ? "rgba(82,201,138,0.3)" : highlight === "blue" ? "rgba(107,156,240,0.3)" : highlight === "amber" ? "var(--border-accent)" : "var(--border)";
  const valColor = highlight === "green" ? "var(--green)" : highlight === "blue" ? "var(--blue)" : highlight === "amber" ? "var(--accent)" : "var(--text-primary)";
  return (
    <div style={{ background: "var(--bg-card)", borderRadius: "10px", border: `1px solid ${borderColor}`, padding: "1rem 1.25rem" }}>
      <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>{label}</p>
      <p style={{ fontSize: "1.25rem", fontWeight: 700, color: valColor }}>{value}</p>
    </div>
  );
}

function CollapsibleHeader({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginTop: "0.5rem", marginBottom: "0.75rem" }}>{title}</h3>
      <button type="button" aria-expanded={open} onClick={onToggle}
        style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", background: "var(--bg-input)", border: "1px solid var(--border-strong)", borderRadius: "4px", padding: "0.25rem 0.5rem", cursor: "pointer" }}>
        {open ? "−" : "+"}
      </button>
    </div>
  );
}

function Select({ id, value, onChange, children, required }: { id: string; value: string; onChange: (v: string) => void; children: React.ReactNode; required?: boolean }) {
  return (
    <select id={id} required={required} value={value} onChange={(e) => onChange(e.target.value)}
      className="dark-select">
      {children}
    </select>
  );
}

function NumberInput({ id, value, onChange, step = "0.01", placeholder = "", min }: { id: string; value: number | null; onChange: (v: number | null) => void; step?: string; placeholder?: string; min?: number }) {
  return (
    <input id={id} type="number" step={step} min={min} placeholder={placeholder} value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      className="dark-input" />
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

  const [openHouse, setOpenHouse] = useState(true);
  const [openLoan, setOpenLoan] = useState(true);
  const [openTax, setOpenTax] = useState(true);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => {
      setUserEmail(user?.email ?? null);
    });
  }, []);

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
    <>
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.25rem", fontWeight: 500, color: "var(--text-primary)", lineHeight: 1.15 }}>Second Home Prospective Buyer — Net Mortgage</h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginTop: "0.25rem" }}>Federal &amp; state tax savings included — results update as you type</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ══ LEFT: INPUTS ══ */}
        <div className="lg:w-[420px] shrink-0 space-y-0">
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
            <TaxProfileLoader tax={tax} patchTax={patchTax} />

            {/* ── House Info ── */}
            <div>
              <CollapsibleHeader title="House Info" open={openHouse} onToggle={() => setOpenHouse((s) => !s)} />
              {openHouse && (
                <>
                  {/* Current Home */}
                  <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                    <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>Current Home</h4>
                    <div className="space-y-3">
                      <div>
                        <TooltipLabel label="Purchased on or before December 15, 2017?" tip="Determines the historic $1M mortgage interest limit." htmlFor="currentPre2017" required />
                        <Select id="currentPre2017" required value={currentHome.purchasedPre2017}
                          onChange={(v) => patchCurrentHome({ purchasedPre2017: v as "YES" | "NO" | "" })}>
                          <option value="">-- Choose one --</option>
                          <option value="YES">Yes</option>
                          <option value="NO">No</option>
                        </Select>
                      </div>
                      <div>
                        <TooltipLabel label="Annual Property Taxes" tip="Total annual property tax for your current home." htmlFor="currentPropTax" required />
                        <CurrencyInput id="currentPropTax" name="currentPropTax" value={currentHome.annualPropertyTax}
                          onChange={(v) => patchCurrentHome({ annualPropertyTax: v })} />
                      </div>
                      <div>
                        <TooltipLabel label="Annual Home Insurance" tip="Total annual homeowners insurance for your current home." htmlFor="currentInsurance" />
                        <CurrencyInput id="currentInsurance" name="currentInsurance" value={currentHome.annualHomeInsurance}
                          onChange={(v) => patchCurrentHome({ annualHomeInsurance: v })} />
                      </div>
                    </div>
                  </div>

                  {/* Second Home */}
                  <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid rgba(107,156,240,0.25)" }}>
                    <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--accent)", marginBottom: "0.5rem" }}>Second Home</h4>
                    <div className="space-y-3">
                      <div>
                        <TooltipLabel label="Home Value" tip="Total value of the second home." htmlFor="secondHomeValue" required />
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
                      </div>

                      <div>
                        <TooltipLabel label="Property Tax" tip="Enter as annual % of home value or monthly dollar amount." htmlFor="secondPropTaxOpt" />
                        <div className="grid grid-cols-2 gap-3 mt-1">
                          <div>
                            <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Annual % of value</label>
                            <NumberInput id="secondPropTaxPct" value={secondHome.propTaxPercent}
                              onChange={(v) => {
                                const r = v === null ? null : Math.round(v * 1000) / 1000;
                                if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ propTaxPercent: r, propTaxMonthly: (r / 100) * secondHome.homeValue / 12 });
                                else patchSecondHome({ propTaxPercent: r });
                              }} step="0.01" placeholder="e.g. 1.2" min={0} />
                          </div>
                          <div>
                            <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Monthly $</label>
                            <CurrencyInput id="secondPropTaxMonthly" name="secondPropTaxMonthly" value={secondHome.propTaxMonthly}
                              onChange={(v) => {
                                if (v !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ propTaxMonthly: v, propTaxPercent: (v * 12 / secondHome.homeValue) * 100 });
                                else patchSecondHome({ propTaxMonthly: v });
                              }} />
                          </div>
                        </div>
                      </div>

                      <div>
                        <TooltipLabel label="Home Insurance" tip="Enter as annual % of home value or monthly dollar amount." htmlFor="secondInsuranceOpt" />
                        <div className="grid grid-cols-2 gap-3 mt-1">
                          <div>
                            <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Annual % of value</label>
                            <NumberInput id="secondInsurancePct" value={secondHome.homeInsurancePercent}
                              onChange={(v) => {
                                const r = v === null ? null : Math.round(v * 1000) / 1000;
                                if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ homeInsurancePercent: r, homeInsuranceMonthly: (r / 100) * secondHome.homeValue / 12 });
                                else patchSecondHome({ homeInsurancePercent: r });
                              }} step="0.01" placeholder="e.g. 0.5" min={0} />
                          </div>
                          <div>
                            <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Monthly $</label>
                            <CurrencyInput id="secondInsuranceMonthly" name="secondInsuranceMonthly" value={secondHome.homeInsuranceMonthly}
                              onChange={(v) => {
                                if (v !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ homeInsuranceMonthly: v, homeInsurancePercent: (v * 12 / secondHome.homeValue) * 100 });
                                else patchSecondHome({ homeInsuranceMonthly: v });
                              }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* ── Loan Info ── */}
            <div>
              <CollapsibleHeader title="Loan Info" open={openLoan} onToggle={() => setOpenLoan((s) => !s)} />
              {openLoan && (
                <>
                  {/* Current Home Loan */}
                  <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                    <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>Current Home Loan</h4>
                    <div className="space-y-3">
                      <div>
                        <TooltipLabel label="Outstanding Principal — Beginning of Year" tip="Loan balance at the start of the year." htmlFor="curLoanBegin" required />
                        <CurrencyInput id="curLoanBegin" name="curLoanBegin" value={currentLoan.beginningBalance}
                          onChange={(v) => patchCurrentLoan({ beginningBalance: v })} />
                      </div>
                      <div>
                        <TooltipLabel label="Outstanding Principal — End of Year" tip="Loan balance at year-end." htmlFor="curLoanEnd" required />
                        <CurrencyInput id="curLoanEnd" name="curLoanEnd" value={currentLoan.endBalance}
                          onChange={(v) => patchCurrentLoan({ endBalance: v })} />
                      </div>
                      <div>
                        <TooltipLabel label="Annual Interest Paid" tip="Total mortgage interest paid during the year." htmlFor="curLoanInterest" required />
                        <CurrencyInput id="curLoanInterest" name="curLoanInterest" value={currentLoan.annualInterestPaid}
                          onChange={(v) => patchCurrentLoan({ annualInterestPaid: v })} />
                      </div>
                      <div>
                        <TooltipLabel label="Principal & Interest Monthly Payment" tip="Monthly P&I payment for your current home loan." htmlFor="curLoanMonthly" required />
                        <CurrencyInput id="curLoanMonthly" name="curLoanMonthly" value={currentLoan.monthlyPayment}
                          onChange={(v) => patchCurrentLoan({ monthlyPayment: v })} />
                      </div>
                      <div>
                        <TooltipLabel label="Annual PMI Paid" tip="Total PMI premiums paid during the year on your current home." htmlFor="curLoanPmi" />
                        <CurrencyInput id="curLoanPmi" name="curLoanPmi" value={currentLoan.annualPmiPaid}
                          onChange={(v) => patchCurrentLoan({ annualPmiPaid: v })} />
                      </div>
                    </div>
                  </div>

                  {/* Second Home Loan */}
                  <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid rgba(107,156,240,0.25)" }}>
                    <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--accent)", marginBottom: "0.5rem" }}>Second Home Loan</h4>
                    <div className="space-y-3">
                      <div>
                        <TooltipLabel label="Loan Amount" tip="Enter as dollar amount or percentage of home value." htmlFor="secLoanAmtOpt" required />
                        <div className="grid grid-cols-2 gap-3 mt-1">
                          <div>
                            <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>% of home value</label>
                            <NumberInput id="secLoanPct" value={secondHome.loanAmountPercent}
                              onChange={(v) => {
                                const r = v === null ? null : Math.round(v * 1000) / 1000;
                                if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ loanAmountPercent: r, loanAmount: (r / 100) * secondHome.homeValue });
                                else patchSecondHome({ loanAmountPercent: r });
                              }} step="0.001" placeholder="e.g. 80.0" min={0} />
                          </div>
                          <div>
                            <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "0.25rem" }}>Dollar amount</label>
                            <CurrencyInput id="secLoanAmt" name="secLoanAmt" value={secondHome.loanAmount}
                              onChange={(v) => {
                                if (v !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ loanAmount: v, loanAmountPercent: Math.round((v / secondHome.homeValue) * 100 * 1000) / 1000 });
                                else patchSecondHome({ loanAmount: v });
                              }} />
                          </div>
                        </div>
                      </div>
                      <div>
                        <TooltipLabel label="Interest Rate (%)" tip="Annual interest rate for the second home loan, e.g. 6.75." htmlFor="secRate" required />
                        <NumberInput id="secRate" value={secondHome.rate} onChange={(v) => patchSecondHome({ rate: v })} step="0.01" placeholder="e.g. 6.75" min={0} />
                      </div>
                      <div>
                        <TooltipLabel label="Loan Term (years)" tip="Typically 15 or 30 years." htmlFor="secTerm" required />
                        <NumberInput id="secTerm" value={secondHome.term} onChange={(v) => patchSecondHome({ term: v })} step="1" placeholder="e.g. 30" min={1} />
                      </div>
                      <div>
                        <TooltipLabel label="PMI (monthly)" tip="Monthly PMI for the second home if down payment < 20%." htmlFor="secPmi" />
                        <CurrencyInput id="secPmi" name="secPmi" value={secondHome.pmiMonthly} onChange={(v) => patchSecondHome({ pmiMonthly: v })} />
                      </div>
                    </div>
                  </div>
                </>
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
                      {getSupportedStates().map((s) => <option key={s.state} value={s.state}>{s.label}</option>)}
                    </Select>
                  </div>
                  <div className="mb-3">
                    <TooltipLabel label="Tax Year" tip="The tax year whose rates are used." htmlFor="taxYear" />
                    <Select id="taxYear" value={String(tax.taxYear)} onChange={(v) => patchTax({ taxYear: Number(v) })}>
                      {SUPPORTED_TAX_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                    </Select>
                  </div>
                  <div className="mb-3">
                    <TooltipLabel label="Did you itemize deductions last year?" tip='If you have a "Schedule A" in your tax returns, you itemized.' htmlFor="itemizeFlag" required />
                    <Select id="itemizeFlag" required value={tax.itemizeFlag}
                      onChange={(v) => patchTax({ itemizeFlag: v as "YES" | "NO" | "", amtFlag: "" })}>
                      <option value="">-- Choose one --</option>
                      <option value="YES">Yes — I had a Schedule A</option>
                      <option value="NO">No — I took the standard deduction</option>
                    </Select>
                  </div>

                  {showItemizeYes && (
                    <>
                      <div className="mb-3">
                        <TooltipLabel label="Did you pay Alternative Minimum Tax (AMT) last year?" tip='Form 6251 in your returns means yes.' htmlFor="amtFlag" required />
                        <Select id="amtFlag" required value={tax.amtFlag}
                          onChange={(v) => patchTax({ amtFlag: v as "YES" | "NO" | "" })}>
                          <option value="">-- Choose one --</option>
                          <option value="YES">Yes</option>
                          <option value="NO">No</option>
                        </Select>
                      </div>
                      {showAmtYes && (
                        <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(200,168,75,0.3)", marginBottom: "0.75rem" }}>
                          <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required /><CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                          <div><TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required /><CurrencyInput id="amtIncome" name="amtIncome" value={tax.amtIncome} onChange={(v) => patchTax({ amtIncome: v })} /></div>
                          <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required /><CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
                          <div><TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required /><CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} /></div>
                          <div><TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required /><CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} /></div>
                          <div><TooltipLabel label="AMT Add-back (other items)" tip="Additions to AMT income excluding SALT. Usually $0. See Form 6251 Lines 2b–3." htmlFor="amtAddback" /><CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} /></div>
                        </div>
                      )}
                      {showAmtNo && (
                        <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(107,156,240,0.25)", marginBottom: "0.75rem" }}>
                          <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required /><CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                          <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required /><CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
                          <div><TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required /><CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} /></div>
                          <div><TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required /><CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} /></div>
                          <div><TooltipLabel label="AMT Add-back (other items)" tip="Additions to AMT income excluding SALT. Usually $0. See Form 6251 Lines 2b–3." htmlFor="amtAddback" /><CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} /></div>
                        </div>
                      )}
                    </>
                  )}

                  {tax.itemizeFlag === "NO" && (
                    <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)", marginBottom: "0.75rem" }}>
                      <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi_no" required /><CurrencyInput id="agi_no" name="agi_no" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                      <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable_no" required /><CurrencyInput id="fedTaxable_no" name="fedTaxable_no" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
                      <div><TooltipLabel label="State & Local Income Tax (estimated)" tip="Estimate for SALT cap purposes." htmlFor="stateIncomeTax_no" required /><CurrencyInput id="stateIncomeTax_no" name="stateIncomeTax_no" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} /></div>
                      <div><TooltipLabel label="State Personal Property Tax (estimated)" tip="Estimated personal property tax (e.g. on vehicles)." htmlFor="statePropTax_no" required /><CurrencyInput id="statePropTax_no" name="statePropTax_no" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} /></div>
                      <div><TooltipLabel label="Other estimated deductions" tip="Charitable contributions, medical, etc. Used to compare standard vs. itemized." htmlFor="otherDed_no" /><CurrencyInput id="otherDed_no" name="otherDed_no" value={tax.otherDeductions} onChange={(v) => patchTax({ otherDeductions: v })} /></div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mt-4 text-center">
              {ready ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.75rem", color: "var(--green)", background: "var(--green-dim)", border: "1px solid rgba(82,201,138,0.2)", borderRadius: "999px", padding: "0.25rem 0.875rem" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />Calculating automatically
                </span>
              ) : (
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Fill in required fields (*) to see results</span>
              )}
            </div>
          </div>
        </div>

        {/* ══ RIGHT: RESULTS ══ */}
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
              <p style={{ fontSize: "0.8125rem", color: "var(--text-muted)", maxWidth: "260px", lineHeight: 1.65 }}>Complete the required fields on the left — results update automatically as you type.</p>
            </div>
          )}

          {results && (
            <div className="space-y-4">
              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontStyle: "italic" }}>{results.asOfLabel}</p>

              {/* Monthly Housing Payment */}
              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>Monthly Housing Payment</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ fontSize: "0.75rem", color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>
                      <th style={{ textAlign: "left", paddingBottom: "0.5rem" }}></th>
                      <th style={{ textAlign: "right", paddingBottom: "0.5rem" }}>Current Home</th>
                      <th style={{ textAlign: "right", paddingBottom: "0.5rem" }}>Second Home</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Principal &amp; Interest</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.currentMonthlyPI)}</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.secondMonthlyPI)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Property Tax</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.currentMonthlyPropTax)}</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(secondHomePropTaxMonthlyDisplay)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>PMI</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.currentMonthlyPmi)}</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.secondMonthlyPmi)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Home Insurance</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.currentMonthlyInsurance)}</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(secondHomeInsuranceMonthlyDisplay)}</td>
                    </tr>
                    <tr style={{ borderBottom: "2px solid var(--border-strong)", background: "var(--bg-input)" }}>
                      <td style={{ padding: "0.75rem 0", color: "var(--text-primary)", fontWeight: 600 }}>Total before tax savings</td>
                      <td colSpan={2} style={{ padding: "0.75rem 0", textAlign: "right", fontWeight: 700, fontSize: "1.125rem", color: "var(--text-primary)" }}>{fmt2(results.monthlyHousingBeforeTaxSavings)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Tax savings (federal + state, averaged over Yr 1)</td>
                      <td colSpan={2} style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--green)" }}>{fmt2(results.taxSavingsMonthly)}</td>
                    </tr>
                    <tr style={{ borderTop: "2px solid var(--border-accent)", borderBottom: "2px solid var(--border-accent)", background: "var(--accent-dim)" }}>
                      <td style={{ padding: "1rem 0", color: "var(--accent)", fontWeight: 700, fontSize: "1.125rem" }}>Net Mortgage Payment (after tax savings)</td>
                      <td colSpan={2} style={{ padding: "1rem 0", textAlign: "right", fontWeight: 700, fontSize: "1.25rem", color: "var(--accent)" }}>{fmt2(results.monthlyHousingAfterTaxSavings)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ResultCard label="Annual Tax Savings" value={fmt(results.taxSavingsAnnual)} highlight="green" />
                <ResultCard label="Monthly Tax Savings (averaged over Yr 1)" value={fmt2(results.taxSavingsMonthly)} highlight="green" />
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
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Deductible Mortgage Interest (Yr 1)</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt(results.deductLoanInterest)}</td>
                      {results.hasStateTax && <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-secondary)" }}>{fmt(results.stateDeductLoanInterest)}</td>}
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Deductible Property Tax</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>
                        {fmt(displayFedPropTax)}
                        {fedAmtBinding && <span style={{ marginLeft: "0.25rem", fontSize: "0.75rem", color: "var(--accent)" }}>(AMT applies)</span>}
                      </td>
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
                        <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>{results.stateHasAmt ? "Standard Tax" : "State Income Tax"}</td>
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
      loan={null}
      userEmail={userEmail}
    />
    </>
  );
}
