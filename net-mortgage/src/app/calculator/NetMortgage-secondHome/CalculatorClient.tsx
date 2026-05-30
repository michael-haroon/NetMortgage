"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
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

// ─── UI helpers ───────────────────────────────────────────────────────────────

function ResultCard({ label, value, highlight }: { label: string; value: string; highlight?: "green" | "blue" | "amber" }) {
  const border = highlight === "green" ? "border-green-400" : highlight === "blue" ? "border-blue-400" : highlight === "amber" ? "border-amber-400" : "border-gray-200";
  const val = highlight === "green" ? "text-green-700" : highlight === "blue" ? "text-blue-700" : highlight === "amber" ? "text-amber-700" : "text-gray-900";
  return (
    <div className={`bg-white rounded-xl border ${border} p-4`}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-bold ${val}`}>{value}</p>
    </div>
  );
}

function CollapsibleHeader({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mt-2 mb-3">{title}</h3>
      <button type="button" aria-expanded={open} onClick={onToggle}
        className="ml-2 text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-1 hover:bg-gray-100">
        {open ? "−" : "+"}
      </button>
    </div>
  );
}

function Select({ id, value, onChange, children, required }: { id: string; value: string; onChange: (v: string) => void; children: React.ReactNode; required?: boolean }) {
  return (
    <select id={id} required={required} value={value} onChange={(e) => onChange(e.target.value)}
      className="w-full py-2 px-3 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
      {children}
    </select>
  );
}

function NumberInput({ id, value, onChange, step = "0.01", placeholder = "", min }: { id: string; value: number | null; onChange: (v: number | null) => void; step?: string; placeholder?: string; min?: number }) {
  return (
    <input id={id} type="number" step={step} min={min} placeholder={placeholder} value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      className="w-full py-2 px-3 border border-gray-300 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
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
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-gray-900">Net Mortgage Calculator – Second Home</h1>
        <p className="text-sm text-gray-500 mt-1">Use this calculator if you currently own a home and are buying a second one.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ══ LEFT: INPUTS ══ */}
        <div className="lg:w-[420px] shrink-0 space-y-0">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-4">

            {/* ── House Info ── */}
            <div>
              <CollapsibleHeader title="House Info" open={openHouse} onToggle={() => setOpenHouse((s) => !s)} />
              {openHouse && (
                <>
                  {/* Current Home */}
                  <div className="mb-4 pl-3 border-l-2 border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Current Home</h4>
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
                  <div className="mb-4 pl-3 border-l-2 border-blue-200">
                    <h4 className="text-sm font-semibold text-blue-700 mb-2">Second Home</h4>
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
                            <label className="text-xs text-gray-500 block mb-1">Annual % of value</label>
                            <NumberInput id="secondPropTaxPct" value={secondHome.propTaxPercent}
                              onChange={(v) => {
                                const r = v === null ? null : Math.round(v * 1000) / 1000;
                                if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ propTaxPercent: r, propTaxMonthly: (r / 100) * secondHome.homeValue / 12 });
                                else patchSecondHome({ propTaxPercent: r });
                              }} step="0.01" placeholder="e.g. 1.2" min={0} />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Monthly $</label>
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
                            <label className="text-xs text-gray-500 block mb-1">Annual % of value</label>
                            <NumberInput id="secondInsurancePct" value={secondHome.homeInsurancePercent}
                              onChange={(v) => {
                                const r = v === null ? null : Math.round(v * 1000) / 1000;
                                if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ homeInsurancePercent: r, homeInsuranceMonthly: (r / 100) * secondHome.homeValue / 12 });
                                else patchSecondHome({ homeInsurancePercent: r });
                              }} step="0.01" placeholder="e.g. 0.5" min={0} />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Monthly $</label>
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
                  <div className="mb-4 pl-3 border-l-2 border-gray-200">
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Current Home Loan</h4>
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
                  <div className="mb-4 pl-3 border-l-2 border-blue-200">
                    <h4 className="text-sm font-semibold text-blue-700 mb-2">Second Home Loan</h4>
                    <div className="space-y-3">
                      <div>
                        <TooltipLabel label="Loan Amount" tip="Enter as dollar amount or percentage of home value." htmlFor="secLoanAmtOpt" required />
                        <div className="grid grid-cols-2 gap-3 mt-1">
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">% of home value</label>
                            <NumberInput id="secLoanPct" value={secondHome.loanAmountPercent}
                              onChange={(v) => {
                                const r = v === null ? null : Math.round(v * 1000) / 1000;
                                if (r !== null && secondHome.homeValue && secondHome.homeValue > 0)
                                  patchSecondHome({ loanAmountPercent: r, loanAmount: (r / 100) * secondHome.homeValue });
                                else patchSecondHome({ loanAmountPercent: r });
                              }} step="0.001" placeholder="e.g. 80.0" min={0} />
                          </div>
                          <div>
                            <label className="text-xs text-gray-500 block mb-1">Dollar amount</label>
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
                        <div className="pl-3 border-l-2 border-amber-300 space-y-3 mb-3">
                          <div><TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required /><CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} /></div>
                          <div><TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required /><CurrencyInput id="amtIncome" name="amtIncome" value={tax.amtIncome} onChange={(v) => patchTax({ amtIncome: v })} /></div>
                          <div><TooltipLabel label="Federal Taxable Income" tip="Form 1040, Line 15." htmlFor="fedTaxable" required /><CurrencyInput id="fedTaxable" name="fedTaxable" value={tax.fedTaxableIncome} onChange={(v) => patchTax({ fedTaxableIncome: v })} /></div>
                          <div><TooltipLabel label="State & Local Income Tax Paid" tip="Schedule A, Line 5a." htmlFor="stateIncomeTax" required /><CurrencyInput id="stateIncomeTax" name="stateIncomeTax" value={tax.stateLocalIncomeTax} onChange={(v) => patchTax({ stateLocalIncomeTax: v })} /></div>
                          <div><TooltipLabel label="State Personal Property Tax Paid" tip="Schedule A, Line 5c." htmlFor="statePropTax" required /><CurrencyInput id="statePropTax" name="statePropTax" value={tax.statePersonalPropTax} onChange={(v) => patchTax({ statePersonalPropTax: v })} /></div>
                          <div><TooltipLabel label="AMT Add-back (other items)" tip="Additions to AMT income excluding SALT. Usually $0. See Form 6251 Lines 2b–3." htmlFor="amtAddback" /><CurrencyInput id="amtAddback" name="amtAddback" value={tax.amtAddback} onChange={(v) => patchTax({ amtAddback: v ?? 0 })} /></div>
                        </div>
                      )}
                      {showAmtNo && (
                        <div className="pl-3 border-l-2 border-blue-300 space-y-3 mb-3">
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
                    <div className="pl-3 border-l-2 border-gray-300 space-y-3 mb-3">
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
                <span className="inline-flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-3 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />Calculating automatically
                </span>
              ) : (
                <span className="text-xs text-gray-400">Fill in required fields (*) to see results</span>
              )}
            </div>
          </div>
        </div>

        {/* ══ RIGHT: RESULTS ══ */}
        <div className="flex-1 min-w-0">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">
              <strong>Error:</strong> {error}
            </div>
          )}
          {!ready && !error && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 flex flex-col items-center justify-center text-center min-h-[300px]">
              <div className="text-4xl mb-4">🏡</div>
              <h3 className="font-semibold text-gray-700 mb-2">Results will appear here</h3>
              <p className="text-sm text-gray-400 max-w-xs">Complete the required fields on the left — results update automatically as you type.</p>
            </div>
          )}

          {results && (
            <div className="space-y-4">
              <p className="text-xs text-gray-400 italic">{results.asOfLabel}</p>

              {/* Monthly Housing Payment */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Monthly Housing Payment</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-400 border-b border-gray-100">
                      <th className="text-left pb-2"></th>
                      <th className="text-right pb-2">Current Home</th>
                      <th className="text-right pb-2">Second Home</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Principal &amp; Interest</td>
                      <td className="py-2 text-right font-semibold">{fmt2(results.currentMonthlyPI)}</td>
                      <td className="py-2 text-right font-semibold">{fmt2(results.secondMonthlyPI)}</td>
                    </tr>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Property Tax</td>
                      <td className="py-2 text-right font-semibold">{fmt2(results.currentMonthlyPropTax)}</td>
                      <td className="py-2 text-right font-semibold">{fmt2(secondHomePropTaxMonthlyDisplay)}</td>
                    </tr>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">PMI</td>
                      <td className="py-2 text-right font-semibold">{fmt2(results.currentMonthlyPmi)}</td>
                      <td className="py-2 text-right font-semibold">{fmt2(results.secondMonthlyPmi)}</td>
                    </tr>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Home Insurance</td>
                      <td className="py-2 text-right font-semibold">{fmt2(results.currentMonthlyInsurance)}</td>
                      <td className="py-2 text-right font-semibold">{fmt2(secondHomeInsuranceMonthlyDisplay)}</td>
                    </tr>
                    <tr className="border-b-2 border-gray-300 bg-gray-50">
                      <td className="py-3 text-gray-700 font-semibold">Total before tax savings</td>
                      <td colSpan={2} className="py-3 text-right font-bold text-lg">{fmt2(results.monthlyHousingBeforeTaxSavings)}</td>
                    </tr>
                    <tr className="border-b border-gray-100">
                      <td className="py-2 text-gray-600">Tax savings</td>
                      <td colSpan={2} className="py-2 text-right font-semibold text-green-700">{fmt2(results.taxSavingsMonthly)}</td>
                    </tr>
                    <tr className="bg-gradient-to-r from-blue-50 to-blue-100 border-t-2 border-b-2 border-blue-300">
                      <td className="py-4 text-blue-900 font-bold text-lg">Total after tax savings</td>
                      <td colSpan={2} className="py-4 text-right font-bold text-xl text-blue-700">{fmt2(results.monthlyHousingAfterTaxSavings)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ResultCard label="Annual Tax Savings" value={fmt(results.taxSavingsAnnual)} highlight="green" />
                <ResultCard label="Monthly Tax Savings" value={fmt2(results.taxSavingsMonthly)} highlight="green" />
              </div>

              {/* Homeowner Deductions */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Homeowner Deductions</h3>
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
                        {results.deductPmi === 0 && tax.taxYear < 2026 && <span className="ml-1 text-xs text-gray-400">(available 2026+)</span>}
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

              {/* SALT Cap */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">SALT Cap (Your Allowable)</h3>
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

              {/* Federal Tax Liability */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Federal Tax Liability</h3>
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

              {/* State Tax Liability */}
              {results.hasStateTax && (
                <div className="bg-white rounded-2xl border border-blue-200 shadow-sm p-5">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">State Tax Liability</h3>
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
                        <td className="py-2 text-gray-600">{results.stateHasAmt ? "Standard Tax" : "State Income Tax"}</td>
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

              <p className="text-xs text-gray-400 leading-relaxed">
                Estimates are for Year 1 only. This is not tax advice. Consult a qualified tax professional.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
