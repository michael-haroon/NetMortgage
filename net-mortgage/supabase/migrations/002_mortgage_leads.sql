-- Run this in Supabase Dashboard > SQL Editor

CREATE TABLE IF NOT EXISTS mortgage_leads (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES auth.users(id) ON DELETE SET NULL,  -- nullable: anonymous users allowed
  lead_data  JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS mortgage_leads_user_id_idx    ON mortgage_leads (user_id);
CREATE INDEX IF NOT EXISTS mortgage_leads_created_at_idx ON mortgage_leads (created_at DESC);

-- Grant Data API access:
--   anon can INSERT (anonymous lead submission)
--   authenticated can INSERT + SELECT their own leads
GRANT INSERT ON mortgage_leads TO anon;
GRANT SELECT, INSERT ON mortgage_leads TO authenticated;

-- Row Level Security
ALTER TABLE mortgage_leads ENABLE ROW LEVEL SECURITY;

-- Anyone (including anonymous visitors) can submit a lead
CREATE POLICY "Anyone can insert a lead"
  ON mortgage_leads FOR INSERT
  WITH CHECK (true);

-- Authenticated users can only read their own leads
CREATE POLICY "Users can read their own leads"
  ON mortgage_leads FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Admin read-all: use service_role key — it bypasses RLS automatically, no policy needed
