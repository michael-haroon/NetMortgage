-- Run this in Supabase Dashboard > SQL Editor

-- Adds "currently owned" first/second home + loan fields to user_profiles,
-- mirroring the Current Homeowner Not Planning to Buy calculator's
-- House Info / Loan Info sections. Distinct from the existing generic
-- home_value/loan_amount/... columns (001_user_profiles.sql), which
-- describe a prospective purchase and remain in use by the first-home
-- buying calculator.

ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS home1_purchased_pre_2017     TEXT,       -- 'YES' | 'NO'
  ADD COLUMN IF NOT EXISTS home1_annual_property_tax    NUMERIC,
  ADD COLUMN IF NOT EXISTS home1_annual_home_insurance  NUMERIC,
  ADD COLUMN IF NOT EXISTS loan1_beginning_balance       NUMERIC,
  ADD COLUMN IF NOT EXISTS loan1_end_balance             NUMERIC,
  ADD COLUMN IF NOT EXISTS loan1_annual_interest_paid    NUMERIC,
  ADD COLUMN IF NOT EXISTS loan1_annual_pmi_paid         NUMERIC,
  ADD COLUMN IF NOT EXISTS loan1_monthly_payment         NUMERIC,

  ADD COLUMN IF NOT EXISTS home2_purchased_pre_2017     TEXT,       -- 'YES' | 'NO'
  ADD COLUMN IF NOT EXISTS home2_annual_property_tax    NUMERIC,
  ADD COLUMN IF NOT EXISTS home2_annual_home_insurance  NUMERIC,
  ADD COLUMN IF NOT EXISTS loan2_beginning_balance       NUMERIC,
  ADD COLUMN IF NOT EXISTS loan2_end_balance             NUMERIC,
  ADD COLUMN IF NOT EXISTS loan2_annual_interest_paid    NUMERIC,
  ADD COLUMN IF NOT EXISTS loan2_annual_pmi_paid         NUMERIC,
  ADD COLUMN IF NOT EXISTS loan2_monthly_payment         NUMERIC;

-- No RLS/grant changes needed: existing policies on user_profiles
-- (001_user_profiles.sql) already cover all columns on the row.
