-- Run this in Supabase Dashboard > SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS user_profiles (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

  -- TaxInputs
  file_status              TEXT,
  tax_year                 INTEGER,
  state                    TEXT,
  itemize_flag             TEXT,       -- 'YES' | 'NO'
  amt_flag                 TEXT,       -- 'YES' | 'NO'
  agi                      NUMERIC,
  amt_income               NUMERIC,
  fed_taxable_income       NUMERIC,
  fed_income_tax           NUMERIC,
  state_local_income_tax   NUMERIC,
  state_personal_prop_tax  NUMERIC,
  amt_addback              NUMERIC DEFAULT 0,
  other_deductions         NUMERIC,

  -- LoanInputs
  home_value               NUMERIC,
  prop_tax_percent         NUMERIC,
  prop_tax_monthly         NUMERIC,
  home_insurance_percent   NUMERIC,
  home_insurance_monthly   NUMERIC,
  loan_amount              NUMERIC,
  loan_amount_percent      NUMERIC,
  rate                     NUMERIC,
  term                     INTEGER,
  pmi_monthly              NUMERIC,
  discount_points          NUMERIC,

  updated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Grant Data API access to authenticated users
GRANT SELECT, INSERT, UPDATE ON user_profiles TO authenticated;

-- Row Level Security
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Use TO clause (not deprecated auth.role()) + ownership predicate (not BOLA)
CREATE POLICY "Users can read their own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- UPDATE needs both USING and WITH CHECK to prevent user_id reassignment
CREATE POLICY "Users can update their own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Auto-update updated_at on every row change
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
