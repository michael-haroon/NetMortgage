"use client";

import { useState, useEffect, useCallback } from "react";
import CurrencyInput from "@/components/CurrencyInput";
import TooltipLabel from "@/components/TooltipLabel";
import { IconCalculatorEmpty } from "@/app/page";
import { getSupportedStates, getStateParams } from "@/lib/state-tax-parameters";
import { getTaxParams, SUPPORTED_TAX_YEARS } from "@/lib/federal-tax-parameters";
import {
  applySaltPhaseout,
  calculateFederalTax,
  calculateStateIncomeTax,
  computeAmt,
  computeStateAmt,
  pmiDeduction,
  propTaxDeduction,
  saltCapObbba,
} from "@/lib/calculations";
import OwnedProfileLoader from "@/components/OwnedProfileLoader";
import MortgageLeadModal from "@/components/MortgageLeadModal";
import { createClient } from "@/lib/supabase/client";
import type { FilingStatus, TaxInputs, OwnedHomeInputs, OwnedLoanInputs } from "@/types";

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

function fmt(n: number) {
  return usd.format(n);
}

function fmt2(n: number) {
  return usd2.format(n);
}

interface CurrentCalculationResults {
  totalAverageBalance: number;
  qualifiedLoanLimit: number;
  totalLoanBalances: number;
  totalBalancePre2017: number;
  totalAnnualPropertyTax: number;
  totalAnnualHomeInsurance: number;
  totalAnnualPmi: number;
  totalAnnualInterestPaid: number;
  monthlyPrincipalInterestPayment: number;
  monthlyPropertyTax: number;
  monthlyHomeInsurance: number;
  monthlyPmi: number;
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
  taxSavingsAnnual: number;
  taxSavingsMonthly: number;
  taxSavingsAnnualYr1: number;
  taxSavingsMonthlyYr1: number;
  federalTaxSavingsAnnual: number;
  totalAnnualHousingCost: number;
  effectiveAnnualHousingCost: number;
  effectiveMonthlyHousingCost: number;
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
  asOfLabel: string;
}

function emptyTax(): TaxInputs {
  return {
    fileStatus: "",
    taxYear: 2025,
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

function emptyHome(): OwnedHomeInputs {
  return {
    purchasedPre2017: "",
    annualPropertyTax: null,
    annualHomeInsurance: null,
  };
}

function emptyLoan(): OwnedLoanInputs {
  return {
    beginningBalance: null,
    endBalance: null,
    annualInterestPaid: null,
    annualPmiPaid: null,
    monthlyPayment: null,
  };
}


function CollapsibleHeader({
  title,
  open,
  onToggle,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginTop: "0.5rem", marginBottom: "0.75rem" }}>{title}</h3>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", background: "var(--bg-input)", border: "1px solid var(--border-strong)", borderRadius: "4px", padding: "0.25rem 0.5rem", cursor: "pointer" }}
      >
        {open ? "−" : "+"}
      </button>
    </div>
  );
}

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

function CalculatorClientCurrent() {
  const [tax, setTax] = useState<TaxInputs>(emptyTax());
  const [home1, setHome1] = useState<OwnedHomeInputs>(emptyHome());
  const [home2, setHome2] = useState<OwnedHomeInputs>(emptyHome());
  const [loan1, setLoan1] = useState<OwnedLoanInputs>(emptyLoan());
  const [loan2, setLoan2] = useState<OwnedLoanInputs>(emptyLoan());
  const [results, setResults] = useState<CurrentCalculationResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  const patchTax = useCallback(
    (partial: Partial<TaxInputs>) => setTax((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchHome1 = useCallback(
    (partial: Partial<OwnedHomeInputs>) => setHome1((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchHome2 = useCallback(
    (partial: Partial<OwnedHomeInputs>) => setHome2((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchLoan1 = useCallback(
    (partial: Partial<OwnedLoanInputs>) => setLoan1((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchLoan2 = useCallback(
    (partial: Partial<OwnedLoanInputs>) => setLoan2((prev) => ({ ...prev, ...partial })),
    []
  );

  const [openHome1, setOpenHome1] = useState(true);
  const [openLoan1, setOpenLoan1] = useState(true);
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
    if (home1.purchasedPre2017 === "" || home1.annualPropertyTax === null) return false;
    if (
      loan1.beginningBalance === null ||
      loan1.endBalance === null ||
      loan1.annualInterestPaid === null ||
      loan1.monthlyPayment === null
    )
      return false;

    if (tax.amtFlag === "YES") {
      return (
        tax.amtIncome !== null &&
        tax.fedTaxableIncome !== null &&
        tax.agi !== null
      );
    }

    if (tax.agi === null || tax.fedTaxableIncome === null) return false;
    return true;
  }, [tax, home1, loan1]);

  const hasSecondComplete =
    home2.purchasedPre2017 !== "" &&
    home2.annualPropertyTax !== null &&
    loan2.beginningBalance !== null &&
    loan2.endBalance !== null &&
    loan2.annualInterestPaid !== null &&
    loan2.monthlyPayment !== null;

  const isSecondPartiallyFilled =
    [
      home2.purchasedPre2017,
      home2.annualPropertyTax,
      loan2.beginningBalance,
      loan2.endBalance,
      loan2.annualInterestPaid,
      loan2.monthlyPayment,
    ].some((v) => v !== null && v !== "") && !hasSecondComplete;

  useEffect(() => {
    if (!canCalculate()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults(null);
      setError(null);
      return;
    }

    if (isSecondPartiallyFilled) {
      setResults(null);
      setError("Please complete the Second Home section or clear it to continue.");
      return;
    }

    try {
      const year = tax.taxYear;
      const status = tax.fileStatus as FilingStatus;
      const p = getTaxParams(year);

      const totalAnnualPropertyTax =
        (home1.annualPropertyTax ?? 0) +
        (hasSecondComplete ? home2.annualPropertyTax ?? 0 : 0);
      const totalAnnualHomeInsurance =
        (home1.annualHomeInsurance ?? 0) +
        (hasSecondComplete ? home2.annualHomeInsurance ?? 0 : 0);
      const totalAnnualPmi =
        (loan1.annualPmiPaid ?? 0) +
        (hasSecondComplete ? loan2.annualPmiPaid ?? 0 : 0);
      const totalAnnualInterestPaid =
        (loan1.annualInterestPaid ?? 0) +
        (hasSecondComplete ? loan2.annualInterestPaid ?? 0 : 0);
      const monthlyPrincipalInterestPayment =
        (loan1.monthlyPayment ?? 0) +
        (hasSecondComplete ? loan2.monthlyPayment ?? 0 : 0);
      const firstAverageBalance =
        ((loan1.beginningBalance ?? 0) + (loan1.endBalance ?? 0)) / 2;
      const secondAverageBalance = hasSecondComplete
        ? ((loan2.beginningBalance ?? 0) + (loan2.endBalance ?? 0)) / 2
        : 0;
      const totalAverageBalance = firstAverageBalance + secondAverageBalance;
      const totalBalancePre2017 =
        (home1.purchasedPre2017 === "YES" ? firstAverageBalance : 0) +
        (hasSecondComplete && home2.purchasedPre2017 === "YES" ? secondAverageBalance : 0);
      const pre2017Limit = Math.max(Math.min(totalBalancePre2017, 1_000_000), 750_000);
      const qualifiedLoanLimit = Math.min(totalAverageBalance, pre2017Limit);

      const deductLoanInterest =
        totalAverageBalance > 0
          ? Math.round(
              totalAnnualInterestPaid * (qualifiedLoanLimit / totalAverageBalance) * 100
            ) / 100
          : 0;

      const effectiveAgi =
        tax.amtFlag === "YES" ? tax.amtIncome ?? 0 : tax.agi ?? 0;
      const stateSaltAgi = tax.agi ?? effectiveAgi;
      const saltCap = saltCapObbba(effectiveAgi, status, year);
      const otherSalt = (tax.stateLocalIncomeTax ?? 0) + (tax.statePersonalPropTax ?? 0);
      const deductPropTax =
        tax.amtFlag === "YES"
          ? 0
          : propTaxDeduction(totalAnnualPropertyTax / 12, saltCap, otherSalt);
      const pmiYear = year >= 2026 ? year : year + 1;
      const deductPmi = pmiDeduction(effectiveAgi, status, pmiYear, totalAnnualPmi);

      // Current homeowner: fedTaxableIncome already reflects all home deductions.
      // "After house"  (postHouse) = current situation with home  = user's fedTaxableIncome.
      // "Before house" (preHouse)  = hypothetical without the home = add back home deductions.

      const homeDeductionsTotal = deductLoanInterest + deductPropTax + deductPmi;
      const agi = tax.agi ?? 0;
      // Without the home: itemize remaining deductions or take standard deduction — whichever is lower
      const preHouseFedTI = agi > 0
        ? Math.min(
            (tax.fedTaxableIncome ?? 0) + homeDeductionsTotal,
            agi - p.standardDeduction[status]
          )
        : (tax.fedTaxableIncome ?? 0) + homeDeductionsTotal;

      // ── AMT ────────────────────────────────────────────────────────────────
      // After house: add back property taxes (SALT — not deductible under AMT) + other SALT + preferences
      // Before house: same as after house but also add back mortgage interest (which was AMT-deductible)
      let amtIncomePostHouse: number;
      let amtIncomePreHouse: number;

      if (tax.amtFlag === "YES") {
        // User entered their current (after-house) AMTI directly
        amtIncomePostHouse = tax.amtIncome ?? 0;
        amtIncomePreHouse = (tax.amtIncome ?? 0) + deductLoanInterest;
      } else if (tax.itemizeFlag === "YES") {
        amtIncomePostHouse = (tax.fedTaxableIncome ?? 0) + deductPropTax + otherSalt + (tax.amtAddback ?? 0);
        amtIncomePreHouse  = amtIncomePostHouse + deductLoanInterest;
      } else {
        // Standard deduction: std ded adds back to AMTI
        amtIncomePostHouse = (tax.fedTaxableIncome ?? 0) + p.standardDeduction[status];
        amtIncomePreHouse  = Math.max(0, preHouseFedTI) + p.standardDeduction[status];
      }

      const [amtBasePostHouse, amtPostHouse] = computeAmt(amtIncomePostHouse, status, year);
      const [amtBasePreHouse,  amtPreHouse]  = computeAmt(amtIncomePreHouse,  status, year);

      // ── Federal standard taxes ──────────────────────────────────────────────
      let stdTaxPreHouse = 0;
      let stdTaxPostHouse = 0;
      const fedTaxableIncomePostHouse = tax.fedTaxableIncome ?? 0;
      let actualTaxPreHouse = 0;
      let actualTaxPostHouse = 0;

      if (tax.amtFlag === "YES") {
        actualTaxPostHouse = amtPostHouse;
        actualTaxPreHouse  = amtPreHouse;
      } else {
        stdTaxPostHouse = calculateFederalTax(tax.fedTaxableIncome ?? 0, status, year);
        stdTaxPreHouse  = calculateFederalTax(Math.max(0, preHouseFedTI), status, year);
        actualTaxPostHouse = Math.max(stdTaxPostHouse, amtPostHouse);
        actualTaxPreHouse  = Math.max(stdTaxPreHouse,  amtPreHouse);
      }

      // ── State income tax ────────────────────────────────────────────────────
      const stateCode = tax.state;
      const stateParamsFull = getStateParams(stateCode);
      const hasStateTax = (stateParamsFull?.hasIncomeTax ?? false) && (stateParamsFull?.allowsItemizedDeductions !== false);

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
        stateDeductLoanInterest = totalAnnualInterestPaid;
        if (stateParamsFull?.mortgageInterestLimit) {
          const stateDebtLimit =
            typeof stateParamsFull.mortgageInterestLimit === "object"
              ? stateParamsFull.mortgageInterestLimit[status]
              : stateParamsFull.mortgageInterestLimit;
          if (stateDebtLimit && stateDebtLimit !== Infinity && totalAverageBalance > 0) {
            stateDeductLoanInterest = Math.min(
              totalAnnualInterestPaid,
              (stateDebtLimit / totalAverageBalance) * totalAnnualInterestPaid
            );
          }
        }

        stateDeductPropTax = totalAnnualPropertyTax;
        stateDeductPmi = pmiDeduction(effectiveAgi, status, pmiYear, totalAnnualPmi);

        if (stateParamsFull?.saltLimit) {
          const baseLimit =
            typeof stateParamsFull.saltLimit === "object"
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

        const stateHomeDeductions = stateDeductLoanInterest + stateDeductPropTax + stateDeductPmi;
        const stateStdDed = stateParamsFull?.standardDeduction?.[status] ?? 0;

        // After house (current): fedTaxableIncome as state base (itemizing)
        const stateTaxableIncomePostHouse = Math.max(0, tax.fedTaxableIncome ?? 0);
        // Before house: add back state home deductions; compare with state std ded floor
        const statePreHouseTI = agi > 0
          ? Math.min(
              (tax.fedTaxableIncome ?? 0) + stateHomeDeductions,
              agi - stateStdDed
            )
          : (tax.fedTaxableIncome ?? 0) + stateHomeDeductions;
        const stateTaxableIncomePreHouse = Math.max(0, statePreHouseTI);

        stateTaxPostHouse = calculateStateIncomeTax(stateTaxableIncomePostHouse, status, stateCode);
        stateTaxPreHouse  = calculateStateIncomeTax(stateTaxableIncomePreHouse,  status, stateCode);

        // State AMT mirrors federal: after house addbacks same as federal; before adds mortgage interest
        [stateAmtBasePostHouse, stateAmtPostHouse] = computeStateAmt(amtIncomePostHouse, status, year, stateCode);
        [stateAmtBasePreHouse,  stateAmtPreHouse]  = computeStateAmt(amtIncomePreHouse,  status, year, stateCode);

        stateHasAmt = !!(stateParamsFull?.amt?.rate);
        stateActualTaxPostHouse = stateHasAmt ? Math.max(stateTaxPostHouse, stateAmtPostHouse) : stateTaxPostHouse;
        stateActualTaxPreHouse  = stateHasAmt ? Math.max(stateTaxPreHouse,  stateAmtPreHouse)  : stateTaxPreHouse;

        stateTaxSavingsAnnual = Math.max(0, stateActualTaxPreHouse - stateActualTaxPostHouse);
      }

      const federalTaxSavingsAnnual = Math.max(0, actualTaxPreHouse - actualTaxPostHouse);
      const taxSavingsAnnual = federalTaxSavingsAnnual + stateTaxSavingsAnnual;
      const taxSavingsMonthly = Math.round((taxSavingsAnnual / 12) * 100) / 100;
      const totalAnnualHousingCost =
        totalAnnualInterestPaid +
        totalAnnualPropertyTax +
        totalAnnualHomeInsurance +
        totalAnnualPmi;
      const monthlyPropertyTax = Math.round((totalAnnualPropertyTax / 12) * 100) / 100;
      const monthlyHomeInsurance = Math.round((totalAnnualHomeInsurance / 12) * 100) / 100;
      const monthlyPmi = Math.round((totalAnnualPmi / 12) * 100) / 100;
      const monthlyHousingBeforeTaxSavings =
        monthlyPrincipalInterestPayment +
        monthlyPropertyTax +
        monthlyPmi +
        monthlyHomeInsurance;
      const effectiveAnnualHousingCost = Math.round((totalAnnualHousingCost - taxSavingsAnnual) * 100) / 100;
      const effectiveMonthlyHousingCost = Math.round((effectiveAnnualHousingCost / 12) * 100) / 100;
      const monthlyHousingAfterTaxSavings = Math.round((monthlyHousingBeforeTaxSavings - taxSavingsMonthly) * 100) / 100;

      setResults({
        totalAverageBalance,
        qualifiedLoanLimit,
        totalLoanBalances: totalAverageBalance,
        totalBalancePre2017,
        totalAnnualPropertyTax,
        totalAnnualHomeInsurance,
        totalAnnualPmi,
        totalAnnualInterestPaid,
        monthlyPrincipalInterestPayment,
        monthlyPropertyTax,
        monthlyHomeInsurance,
        monthlyPmi,
        monthlyHousingBeforeTaxSavings,
        monthlyHousingAfterTaxSavings,
        deductLoanInterest,
        deductPropTax,
        deductPmi,
        saltCap,
        fedTaxableIncomePreHouse: Math.max(0, preHouseFedTI),
        fedTaxableIncomePostHouse: fedTaxableIncomePostHouse,
        amtBasePreHouse,
        amtPreHouse,
        amtBasePostHouse,
        amtPostHouse,
        stdTaxPreHouse,
        stdTaxPostHouse,
        actualTaxPreHouse,
        actualTaxPostHouse,
        taxSavingsAnnual,
        taxSavingsMonthly,
        taxSavingsAnnualYr1: taxSavingsAnnual,
        taxSavingsMonthlyYr1: taxSavingsMonthly,
        federalTaxSavingsAnnual,
        totalAnnualHousingCost,
        effectiveAnnualHousingCost,
        effectiveMonthlyHousingCost,
        hasStateTax,
        stateHasAmt,
        stateDeductLoanInterest,
        stateDeductPropTax,
        stateDeductPmi,
        stateAmtBasePreHouse,
        stateAmtPreHouse,
        stateAmtBasePostHouse,
        stateAmtPostHouse,
        stateSaltCapAllowable,
        stateTaxPreHouse,
        stateTaxPostHouse,
        stateActualTaxPreHouse,
        stateActualTaxPostHouse,
        stateTaxSavingsAnnual,
        asOfLabel: p.asOfLabel,
      });
      setError(null);
    } catch (err) {
      setResults(null);
      setError(err instanceof Error ? err.message : "Calculation error");
    }
  }, [tax, home1, home2, loan1, loan2, hasSecondComplete, isSecondPartiallyFilled, canCalculate]);

  const fedAmtBinding = !!results && results.amtPostHouse > results.stdTaxPostHouse;
  const stateAmtBinding = !!results && results.stateHasAmt && results.stateAmtPostHouse > results.stateTaxPostHouse;
  const displayFedPropTax = fedAmtBinding ? 0 : (results?.deductPropTax ?? 0);
  const displayStatePropTax = stateAmtBinding ? 0 : (results?.stateDeductPropTax ?? 0);

  return (
    <>
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.25rem", fontWeight: 500, color: "var(--text-primary)", lineHeight: 1.15 }}>Current Homeowner Not Planning to Buy — Net Mortgage</h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>Federal &amp; state tax savings included — results update as you type</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-[420px] shrink-0 space-y-0">
          <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
            <OwnedProfileLoader
              tax={tax}
              patchTax={patchTax}
              home1={home1}
              patchHome1={patchHome1}
              loan1={loan1}
              patchLoan1={patchLoan1}
              home2={home2}
              patchHome2={patchHome2}
              loan2={loan2}
              patchLoan2={patchLoan2}
            />
            <div className="space-y-4">
              <div>
                <CollapsibleHeader title="House Info" open={openHome1} onToggle={() => setOpenHome1((prev) => !prev)} />
                {openHome1 && (
                  <>
                    <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                      <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>First Home</h4>
                      <div className="space-y-3">
                        <div>
                          <TooltipLabel
                            label="Purchased on or before December 15, 2017?"
                            tip="This determines the historic mortgage interest limit for the property."
                            htmlFor="home1Pre2017"
                            required
                          />
                          <Select
                            id="home1Pre2017"
                            required
                            value={home1.purchasedPre2017}
                            onChange={(v) => patchHome1({ purchasedPre2017: v as "YES" | "NO" | "" })}
                          >
                            <option value="">-- Choose one --</option>
                            <option value="YES">Yes</option>
                            <option value="NO">No</option>
                          </Select>
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual Property Taxes"
                            tip="Total annual property tax for this home."
                            htmlFor="home1PropertyTax"
                            required
                          />
                          <CurrencyInput
                            id="home1PropertyTax"
                            name="home1PropertyTax"
                            value={home1.annualPropertyTax}
                            onChange={(v) => patchHome1({ annualPropertyTax: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual Home Insurance"
                            tip="Total annual homeowners insurance cost for this home."
                            htmlFor="home1HomeInsurance"
                            required
                          />
                          <CurrencyInput
                            id="home1HomeInsurance"
                            name="home1HomeInsurance"
                            value={home1.annualHomeInsurance}
                            onChange={(v) => patchHome1({ annualHomeInsurance: v })}
                          />
                        </div>
                      </div>
                    </div>
                    <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                      <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>Second Home</h4>
                      <div className="space-y-3">
                        <div>
                          <TooltipLabel
                            label="Purchased on or before December 15, 2017?"
                            tip="Only answer if you own a second home."
                            htmlFor="home2Pre2017"
                          />
                          <Select
                            id="home2Pre2017"
                            value={home2.purchasedPre2017}
                            onChange={(v) => patchHome2({ purchasedPre2017: v as "YES" | "NO" | "" })}
                          >
                            <option value="">-- Choose one --</option>
                            <option value="YES">Yes</option>
                            <option value="NO">No</option>
                          </Select>
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual Property Taxes"
                            tip="Total annual property tax for this second home."
                            htmlFor="home2PropertyTax"
                          />
                          <CurrencyInput
                            id="home2PropertyTax"
                            name="home2PropertyTax"
                            value={home2.annualPropertyTax}
                            onChange={(v) => patchHome2({ annualPropertyTax: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual Home Insurance"
                            tip="Total annual homeowners insurance cost for this second home."
                            htmlFor="home2HomeInsurance"
                          />
                          <CurrencyInput
                            id="home2HomeInsurance"
                            name="home2HomeInsurance"
                            value={home2.annualHomeInsurance}
                            onChange={(v) => patchHome2({ annualHomeInsurance: v })}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div>
                <CollapsibleHeader title="Loan Info" open={openLoan1} onToggle={() => setOpenLoan1((prev) => !prev)} />
                {openLoan1 && (
                  <>
                    <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                      <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>First Home Loan</h4>
                      <div className="space-y-3">
                        <div>
                          <TooltipLabel
                            label="Outstanding Principal — Beginning of Year"
                            tip="Beginning balance for this loan at the start of the year."
                            htmlFor="loan1Begin"
                            required
                          />
                          <CurrencyInput
                            id="loan1Begin"
                            name="loan1Begin"
                            value={loan1.beginningBalance}
                            onChange={(v) => patchLoan1({ beginningBalance: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Outstanding Principal — End of Year"
                            tip="Ending balance for this loan at year-end."
                            htmlFor="loan1End"
                            required
                          />
                          <CurrencyInput
                            id="loan1End"
                            name="loan1End"
                            value={loan1.endBalance}
                            onChange={(v) => patchLoan1({ endBalance: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual Interest Paid"
                            tip="Total mortgage interest paid during the year."
                            htmlFor="loan1Interest"
                            required
                          />
                          <CurrencyInput
                            id="loan1Interest"
                            name="loan1Interest"
                            value={loan1.annualInterestPaid}
                            onChange={(v) => patchLoan1({ annualInterestPaid: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Principal & Interest Monthly Payment"
                            tip="Enter the monthly principal and interest amount for this loan."
                            htmlFor="loan1MonthlyPayment"
                            required
                          />
                          <CurrencyInput
                            id="loan1MonthlyPayment"
                            name="loan1MonthlyPayment"
                            value={loan1.monthlyPayment}
                            onChange={(v) => patchLoan1({ monthlyPayment: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual PMI Paid"
                            tip="Total PMI premiums paid during the year."
                            htmlFor="loan1Pmi"
                          />
                          <CurrencyInput
                            id="loan1Pmi"
                            name="loan1Pmi"
                            value={loan1.annualPmiPaid}
                            onChange={(v) => patchLoan1({ annualPmiPaid: v })}
                          />
                        </div>
                      </div>
                    </div>
                    <div style={{ marginBottom: "1rem", paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)" }}>
                      <h4 style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem" }}>Second Home Loan</h4>
                      <div className="space-y-3">
                        <div>
                          <TooltipLabel
                            label="Outstanding Principal — Beginning of Year"
                            tip="Beginning balance for second home loan if applicable."
                            htmlFor="loan2Begin"
                          />
                          <CurrencyInput
                            id="loan2Begin"
                            name="loan2Begin"
                            value={loan2.beginningBalance}
                            onChange={(v) => patchLoan2({ beginningBalance: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Outstanding Principal — End of Year"
                            tip="Ending balance for second home loan if applicable."
                            htmlFor="loan2End"
                          />
                          <CurrencyInput
                            id="loan2End"
                            name="loan2End"
                            value={loan2.endBalance}
                            onChange={(v) => patchLoan2({ endBalance: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual Interest Paid"
                            tip="Total interest paid during the year for this loan."
                            htmlFor="loan2Interest"
                          />
                          <CurrencyInput
                            id="loan2Interest"
                            name="loan2Interest"
                            value={loan2.annualInterestPaid}
                            onChange={(v) => patchLoan2({ annualInterestPaid: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Principal & Interest Monthly Payment"
                            tip="Enter the monthly principal and interest amount for this loan."
                            htmlFor="loan2MonthlyPayment"
                          />
                          <CurrencyInput
                            id="loan2MonthlyPayment"
                            name="loan2MonthlyPayment"
                            value={loan2.monthlyPayment}
                            onChange={(v) => patchLoan2({ monthlyPayment: v })}
                          />
                        </div>
                        <div>
                          <TooltipLabel
                            label="Annual PMI Paid"
                            tip="Total PMI premiums paid during the year for this loan."
                            htmlFor="loan2Pmi"
                          />
                          <CurrencyInput
                            id="loan2Pmi"
                            name="loan2Pmi"
                            value={loan2.annualPmiPaid}
                            onChange={(v) => patchLoan2({ annualPmiPaid: v })}
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div>
                <CollapsibleHeader title="Income Tax Info" open={openTax} onToggle={() => setOpenTax((prev) => !prev)} />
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
                        {SUPPORTED_TAX_YEARS.map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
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
                        onChange={(v) => {
                          patchTax({ itemizeFlag: v as "YES" | "NO" | "", amtFlag: "" });
                        }}
                      >
                        <option value="">-- Choose one --</option>
                        <option value="YES">Yes — I had a Schedule A</option>
                        <option value="NO">No — I took the standard deduction</option>
                      </Select>
                    </div>

                    {tax.itemizeFlag === "YES" && (
                      <>
                        <div className="mb-3">
                          <TooltipLabel
                            label="Did you pay Alternative Minimum Tax (AMT) last year?"
                            tip='You paid AMT if Form 6251 is included in your tax returns, otherwise you did not. Most taxpayers do not pay AMT, so the more likely answer is "No"'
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

                        {tax.amtFlag === "YES" && (
                          <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(200,168,75,0.3)", marginBottom: "0.75rem" }}>
                            <div>
                              <TooltipLabel label="Adjusted Gross Income (AGI)" tip="Form 1040, Line 11." htmlFor="agi" required />
                              <CurrencyInput id="agi" name="agi" value={tax.agi} onChange={(v) => patchTax({ agi: v })} />
                            </div>
                            <div>
                              <TooltipLabel label="AMT Income (AMTI)" tip="Form 6251, Line 4." htmlFor="amtIncome" required />
                              <CurrencyInput
                                id="amtIncome"
                                name="amtIncome"
                                value={tax.amtIncome}
                                onChange={(v) => patchTax({ amtIncome: v })}
                              />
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

                        {tax.amtFlag === "NO" && (
                          <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid rgba(107,156,240,0.25)", marginBottom: "0.75rem" }}>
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

                    {tax.itemizeFlag === "NO" && (
                      <div style={{ paddingLeft: "0.75rem", borderLeft: "2px solid var(--border-strong)", marginBottom: "0.75rem" }}>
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
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 text-center">
              {canCalculate() && !isSecondPartiallyFilled ? (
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

        <div className="flex-1 min-w-0">
          {error && (
            <div style={{ background: "var(--red-dim)", border: "1px solid rgba(224,112,112,0.25)", color: "var(--red)", borderRadius: "10px", padding: "1rem 1.25rem", marginBottom: "1rem", fontSize: "0.875rem" }}>
              <strong>Error:</strong> {error}
            </div>
          )}

          {!results && !error && (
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

              <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                  Monthly Housing Payment
                </h3>
                <table className="w-full text-sm">
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Principal &amp; Interest</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.monthlyPrincipalInterestPayment)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Property Tax</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.monthlyPropertyTax)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>PMI</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.monthlyPmi)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Home Insurance</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--text-primary)" }}>{fmt2(results.monthlyHomeInsurance)}</td>
                    </tr>
                    <tr style={{ borderBottom: "2px solid var(--border-strong)", background: "var(--bg-input)" }}>
                      <td style={{ padding: "0.75rem 0", color: "var(--text-primary)", fontWeight: 600 }}>Total before tax savings</td>
                      <td style={{ padding: "0.75rem 0", textAlign: "right", fontWeight: 700, fontSize: "1.125rem", color: "var(--text-primary)" }}>{fmt2(results.monthlyHousingBeforeTaxSavings)}</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "0.5rem 0", color: "var(--text-secondary)" }}>Tax savings (federal + state, averaged over Yr 1)</td>
                      <td style={{ padding: "0.5rem 0", textAlign: "right", fontWeight: 600, color: "var(--green)" }}>{fmt2(results.taxSavingsMonthlyYr1)}</td>
                    </tr>
                    <tr style={{ borderTop: "2px solid var(--border-accent)", borderBottom: "2px solid var(--border-accent)", background: "var(--accent-dim)" }}>
                      <td style={{ padding: "1rem 0", color: "var(--accent)", fontWeight: 700, fontSize: "1.125rem" }}>Net Mortgage Payment (after tax savings)</td>
                      <td style={{ padding: "1rem 0", textAlign: "right", fontWeight: 700, fontSize: "1.25rem", color: "var(--accent)" }}>{fmt2(results.monthlyHousingAfterTaxSavings)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ResultCard label="Annual Tax Savings" value={fmt(results.taxSavingsAnnualYr1)} highlight="green" />
                <ResultCard label="Monthly Tax Savings (averaged over Yr 1)" value={fmt2(results.taxSavingsMonthlyYr1)} highlight="green" />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                  <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                    Homeowner Deductions
                  </h3>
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
                          {results.deductPmi === 0 && tax.taxYear < 2026 && (
                            <span style={{ marginLeft: "0.25rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>(available 2026+)</span>
                          )}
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

                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                  <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                    SALT Cap (Your Allowable)
                  </h3>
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

                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                  <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                    Federal Tax Liability
                  </h3>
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

                {results.hasStateTax && (
                  <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "1.5rem" }}>
                    <h3 style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
                      State Tax Liability
                    </h3>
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
              </div>

              <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", lineHeight: 1.65 }}>
                Estimates are for Year 1 only. This is not tax advice.
                Consult a qualified tax professional. Deduction amounts depend on your actual tax situation.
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

export default CalculatorClientCurrent;
