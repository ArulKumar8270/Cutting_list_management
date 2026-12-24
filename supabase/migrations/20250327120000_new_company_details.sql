-- Create table if it doesn't exist
CREATE TABLE IF NOT EXISTS company_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() UNIQUE,
  company_name text NOT NULL,
  phone_number text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE
);

-- Create or replace the function so it’s always safe
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop the trigger first
DROP TRIGGER IF EXISTS update_company_details_updated_at ON company_details;

-- Recreate safely
CREATE TRIGGER update_company_details_updated_at
BEFORE UPDATE ON company_details
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Ensure RLS is on
ALTER TABLE company_details ENABLE ROW LEVEL SECURITY;

-- Recreate policies safely
DROP POLICY IF EXISTS "Users can insert their own company details." ON company_details;
CREATE POLICY "Users can insert their own company details."
  ON company_details FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own company details." ON company_details;
CREATE POLICY "Users can view their own company details."
  ON company_details FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own company details." ON company_details;
CREATE POLICY "Users can update their own company details."
  ON company_details FOR UPDATE
  USING (auth.uid() = user_id);
