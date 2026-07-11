"use server";

import { createClient } from "@/lib/supabase/server";
import type { FilingStatus, TaxInputs, LoanInputs } from "@/types";

// ─── camelCase → snake_case column maps ───────────────────────────────────────

function taxToDb(tax: TaxInputs) {
  return {
    file_status: tax.fileStatus || null,
    tax_year: tax.taxYear,
    state: tax.state || null,
    itemize_flag: tax.itemizeFlag || null,
    amt_flag: tax.amtFlag || null,
    agi: tax.agi,
    amt_income: tax.amtIncome,
    fed_taxable_income: tax.fedTaxableIncome,
    fed_income_tax: tax.fedIncomeTax,
    state_local_income_tax: tax.stateLocalIncomeTax,
    state_personal_prop_tax: tax.statePersonalPropTax,
    amt_addback: tax.amtAddback ?? 0,
    other_deductions: tax.otherDeductions,
  };
}

function loanToDb(loan: LoanInputs) {
  return {
    home_value: loan.homeValue,
    prop_tax_percent: loan.propTaxPercent,
    prop_tax_monthly: loan.propTaxMonthly,
    home_insurance_percent: loan.homeInsurancePercent,
    home_insurance_monthly: loan.homeInsuranceMonthly,
    loan_amount: loan.loanAmount,
    loan_amount_percent: loan.loanAmountPercent,
    rate: loan.rate,
    term: loan.term,
    pmi_monthly: loan.pmiMonthly,
    discount_points: loan.discountPoints,
  };
}

type DbRow = Record<string, unknown>;

function dbToTax(row: DbRow): Partial<TaxInputs> {
  return {
    fileStatus: (row.file_status as FilingStatus | "") ?? "",
    taxYear: (row.tax_year as number) ?? new Date().getFullYear(),
    state: (row.state as string) ?? "",
    itemizeFlag: (row.itemize_flag as "YES" | "NO" | "") ?? "",
    amtFlag: (row.amt_flag as "YES" | "NO" | "") ?? "",
    agi: row.agi as number | null,
    amtIncome: row.amt_income as number | null,
    fedTaxableIncome: row.fed_taxable_income as number | null,
    fedIncomeTax: row.fed_income_tax as number | null,
    stateLocalIncomeTax: row.state_local_income_tax as number | null,
    statePersonalPropTax: row.state_personal_prop_tax as number | null,
    amtAddback: (row.amt_addback as number) ?? 0,
    otherDeductions: row.other_deductions as number | null,
  };
}

function dbToLoan(row: DbRow): Partial<LoanInputs> {
  return {
    homeValue: row.home_value as number | null,
    propTaxPercent: row.prop_tax_percent as number | null,
    propTaxMonthly: row.prop_tax_monthly as number | null,
    homeInsurancePercent: row.home_insurance_percent as number | null,
    homeInsuranceMonthly: row.home_insurance_monthly as number | null,
    loanAmount: row.loan_amount as number | null,
    loanAmountPercent: row.loan_amount_percent as number | null,
    rate: row.rate as number | null,
    term: row.term as number | null,
    pmiMonthly: row.pmi_monthly as number | null,
    discountPoints: row.discount_points as number | null,
  };
}

// ─── Exported Server Actions ──────────────────────────────────────────────────

export async function saveProfile(
  tax: TaxInputs,
  loan: LoanInputs
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Sign in to save your profile." };

  const { error } = await supabase
    .from("user_profiles")
    .upsert(
      { user_id: user.id, ...taxToDb(tax), ...loanToDb(loan) },
      { onConflict: "user_id" }
    );

  return error ? { ok: false, error: error.message } : { ok: true };
}

// Saves only the tax fields — used by calculators with custom loan types.
export async function saveTaxProfile(
  tax: TaxInputs
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Sign in to save your profile." };

  const { error } = await supabase
    .from("user_profiles")
    .upsert({ user_id: user.id, ...taxToDb(tax) }, { onConflict: "user_id" });

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function loadProfile(): Promise<{
  tax: Partial<TaxInputs>;
  loan: Partial<LoanInputs>;
} | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (error || !data) return null;

  return { tax: dbToTax(data as DbRow), loan: dbToLoan(data as DbRow) };
}
