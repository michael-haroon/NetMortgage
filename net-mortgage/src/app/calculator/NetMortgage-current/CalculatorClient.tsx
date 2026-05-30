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
import type { FilingStatus, TaxInputs } from "@/types";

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

interface HomeInputs {
  purchasedPre2017: "YES" | "NO" | "";
  annualPropertyTax: number | null;
  annualHomeInsurance: number | null;
}

interface LoanInputs {
  beginningBalance: number | null;
  endBalance: number | null;
  annualInterestPaid: number | null;
  annualPmiPaid: number | null;
  monthlyPayment: number | null;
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

function emptyHome(): HomeInputs {
  return {
    purchasedPre2017: "",
    annualPropertyTax: null,
    annualHomeInsurance: null,
  };
}

function emptyLoan(): LoanInputs {
  return {
    beginningBalance: null,
    endBalance: null,
    annualInterestPaid: null,
    annualPmiPaid: null,
    monthlyPayment: null,
  };
}

// ── Shared sub-components (matching First Home exactly) ───────────────────────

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

function CalculatorClientCurrent() {
  const [tax, setTax] = useState<TaxInputs>(emptyTax());
  const [home1, setHome1] = useState<HomeInputs>(emptyHome());
  const [home2, setHome2] = useState<HomeInputs>(emptyHome());
  const [loan1, setLoan1] = useState<LoanInputs>(emptyLoan());
  const [loan2, setLoan2] = useState<LoanInputs>(emptyLoan());
  const [results, setResults] = useState<CurrentCalculationResults | null>(null);
  const [error, setError] = useState<string | null>(null);

  const patchTax = useCallback(
    (partial: Partial<TaxInputs>) => setTax((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchHome1 = useCallback(
    (partial: Partial<HomeInputs>) => setHome1((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchHome2 = useCallback(
    (partial: Partial<HomeInputs>) => setHome2((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchLoan1 = useCallback(
    (partial: Partial<LoanInputs>) => setLoan1((prev) => ({ ...prev, ...partial })),
    []
  );

  const patchLoan2 = useCallback(
    (partial: Partial<LoanInputs>) => setLoan2((prev) => ({ ...prev, ...partial })),
    []
  );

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
      loan2.annualPmiPaid,
      home2.annualHomeInsurance,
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

      let amtIncomePreHouse: number;
      if (tax.amtFlag === "YES") {
        amtIncomePreHouse = tax.amtIncome ?? 0;
      } else if (tax.itemizeFlag === "YES") {
        amtIncomePreHouse =
          (tax.fedTaxableIncome ?? 0) +
          otherSalt +
          (tax.amtAddback ?? 0);
      } else {
        amtIncomePreHouse =
          (tax.fedTaxableIncome ?? 0) +
          p.standardDeduction[status];
      }

      const amtIncomePostHouse = amtIncomePreHouse - deductLoanInterest;
      const [amtBasePreHouse, amtPreHouse] = computeAmt(amtIncomePreHouse, status, year);
      const [amtBasePostHouse, amtPostHouse] = computeAmt(amtIncomePostHouse, status, year);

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
            (tax.fedTaxableIncome ?? 0) -
            deductLoanInterest -
            deductPropTax -
            deductPmi;
        } else {
          const itemisedPostHouse =
            deductLoanInterest +
            deductPropTax +
            deductPmi +
            (tax.otherDeductions ?? 0) +
            otherSalt;
          fedTaxableIncomePostHouse = Math.min(
            tax.fedTaxableIncome ?? 0,
            (tax.fedTaxableIncome ?? 0) + p.standardDeduction[status] - itemisedPostHouse
          );
        }

        stdTaxPostHouse = calculateFederalTax(
          Math.max(0, fedTaxableIncomePostHouse),
          status,
          year
        );
        actualTaxPostHouse = Math.max(stdTaxPostHouse, amtPostHouse);
      }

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
        stateDeductLoanInterest = totalAnnualInterestPaid;
        const stateParamsFull = getStateParams(stateCode);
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

        const stateDeductionsPreHouse =
          stateDeductLoanInterest + stateDeductPropTax + stateDeductPmi;
        const stateTaxableIncomePreHouse = Math.max(0, tax.fedTaxableIncome ?? 0);
        const stateTaxableIncomePostHouse = Math.max(
          0,
          (tax.fedTaxableIncome ?? 0) - stateDeductionsPreHouse
        );

        stateTaxPreHouse = calculateStateIncomeTax(
          stateTaxableIncomePreHouse,
          status,
          stateCode
        );
        stateTaxPostHouse = calculateStateIncomeTax(
          stateTaxableIncomePostHouse,
          status,
          stateCode
        );

        const stateAmtIncomePreHouse = amtIncomePreHouse;
        const stateAmtIncomePostHouse = Math.max(0, amtIncomePreHouse - stateDeductLoanInterest);

        [stateAmtBasePreHouse, stateAmtPreHouse] = computeStateAmt(
          stateAmtIncomePreHouse,
          status,
          year,
          stateCode
        );
        [stateAmtBasePostHouse, stateAmtPostHouse] = computeStateAmt(
          stateAmtIncomePostHouse,
          status,
          year,
          stateCode
        );

        stateHasAmt = !!(stateParamsFull?.amt?.rate);
        stateActualTaxPreHouse = stateHasAmt
          ? Math.max(stateTaxPreHouse, stateAmtPreHouse)
          : stateTaxPreHouse;
        stateActualTaxPostHouse = stateHasAmt
          ? Math.max(stateTaxPostHouse, stateAmtPostHouse)
          : stateTaxPostHouse;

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
        fedTaxableIncomePreHouse: tax.fedTaxableIncome ?? 0,
        fedTaxableIncomePostHouse: Math.max(0, fedTaxableIncomePostHouse),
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

  const showItemizeYes = tax.itemizeFlag === "YES";
  const showItemizeNo  = tax.itemizeFlag === "NO";
  const showAmtYes     = showItemizeYes && tax.amtFlag === "YES";
  const showAmtNo      = showItemizeYes && tax.amtFlag === "NO";
  const ready          = canCalculate() && !isSecondPartiallyFilled;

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
        }}>Net Mortgage — Current Home(s)</h1>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          Federal &amp; state tax savings for your existing home(s) — results update as you type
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

            {/* ── Current Home(s) Info ── */}
            <SectionHeading title="Current Home(s) Info" />

            {/* First Home */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid var(--border-strong)",
              marginBottom: "0.875rem",
            }}>
              <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.625rem" }}>First Home</p>
              <FieldRow>
                <TooltipLabel
                  label="Purchased on or before December 15, 2017?"
                  tip="This determines the historic mortgage interest limit for the property."
                  htmlFor="home1Pre2017"
                  required
                />
                <DarkSelect
                  id="home1Pre2017"
                  required
                  value={home1.purchasedPre2017}
                  onChange={(v) => patchHome1({ purchasedPre2017: v as "YES" | "NO" | "" })}
                >
                  <option value="">— Select —</option>
                  <option value="YES">Yes</option>
                  <option value="NO">No</option>
                </DarkSelect>
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
                <TooltipLabel
                  label="Annual Home Insurance"
                  tip="Total annual homeowners insurance cost for this home."
                  htmlFor="home1HomeInsurance"
                />
                <CurrencyInput
                  id="home1HomeInsurance"
                  name="home1HomeInsurance"
                  value={home1.annualHomeInsurance}
                  onChange={(v) => patchHome1({ annualHomeInsurance: v })}
                />
              </FieldRow>
            </div>

            {/* Second Home */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid var(--border-strong)",
              marginBottom: "0.875rem",
            }}>
              <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.625rem" }}>Second Home</p>
              <FieldRow>
                <TooltipLabel
                  label="Purchased on or before December 15, 2017?"
                  tip="Only answer if you own a second home."
                  htmlFor="home2Pre2017"
                />
                <DarkSelect
                  id="home2Pre2017"
                  value={home2.purchasedPre2017}
                  onChange={(v) => patchHome2({ purchasedPre2017: v as "YES" | "NO" | "" })}
                >
                  <option value="">— Select —</option>
                  <option value="YES">Yes</option>
                  <option value="NO">No</option>
                </DarkSelect>
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
            </div>

            {/* ── Loan Info ── */}
            <SectionHeading title="Loan Info" />

            {/* First Home Loan */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid var(--border-strong)",
              marginBottom: "0.875rem",
            }}>
              <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.625rem" }}>First Home Loan</p>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
            </div>

            {/* Second Home Loan */}
            <div style={{
              paddingLeft: "0.875rem",
              borderLeft: "2px solid var(--border-strong)",
              marginBottom: "0.875rem",
            }}>
              <p style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.625rem" }}>Second Home Loan</p>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
              <FieldRow>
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
              </FieldRow>
            </div>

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
                {SUPPORTED_TAX_YEARS.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </DarkSelect>
            </FieldRow>

            <FieldRow>
              <TooltipLabel
                label="Did you itemize deductions last year?"
                tip='If you have a "Schedule A" form in your tax returns, you itemized. If not, you took the standard deduction.'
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
                    tip='You paid AMT if Form 6251 is included in your tax returns, otherwise you did not. Most taxpayers do not pay AMT, so the more likely answer is "No"'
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
                        tip="Additions to AMT income excluding SALT. In most cases this is $0. See IRS Form 6251 Lines 2b–3 for details."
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
                        tip="Additions to AMT income excluding SALT. In most cases this is $0. See IRS Form 6251 Lines 2b–3 for details."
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

            {/* Status pill */}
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
                <ResultRow label="Principal & Interest" value={fmt2(results.monthlyPrincipalInterestPayment)} />
                <ResultRow label="Property Tax" value={fmt2(results.monthlyPropertyTax)} />
                <ResultRow label="PMI" value={fmt2(results.monthlyPmi)} />
                <ResultRow label="Home Insurance" value={fmt2(results.monthlyHomeInsurance)} />
                <ResultRow label="Total before tax savings" value={fmt2(results.monthlyHousingBeforeTaxSavings)} variant="divider-above" bold />
                <ResultRow label="Tax savings (federal + state)" value={`−${fmt2(results.taxSavingsMonthlyYr1)}`} variant="green" />
                <ResultRow label="Net monthly payment" value={fmt2(results.monthlyHousingAfterTaxSavings)} variant="divider-above" bold />
              </TableCard>

              {/* ── Homeowner Deductions ── */}
              <TableCard title="Homeowner Deductions">
                <div style={{ display: "grid", gridTemplateColumns: results.hasStateTax ? "1fr auto auto" : "1fr auto", gap: "0 1rem" }}>
                  <div />
                  <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right", paddingBottom: "0.5rem" }}>Federal</span>
                  {results.hasStateTax && <span style={{ fontSize: "0.68rem", color: "var(--text-muted)", fontWeight: 600, textAlign: "right", paddingBottom: "0.5rem" }}>State</span>}
                </div>
                {[
                  ["Deductible Mortgage Interest (Yr 1)", results.deductLoanInterest, results.stateDeductLoanInterest],
                  ["Deductible Property Tax", displayFedPropTax, displayStatePropTax],
                  ["Deductible PMI" + (results.deductPmi === 0 && tax.taxYear < 2026 ? " (2026+)" : ""), results.deductPmi, results.stateDeductPmi],
                  ["Total Homeowner Deductions", results.deductLoanInterest + displayFedPropTax + results.deductPmi, results.stateDeductLoanInterest + displayStatePropTax + results.stateDeductPmi],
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

export default CalculatorClientCurrent;
