-- Create table if it doesn't exist
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  subscription_type text NOT NULL,
  subscription_plan text NOT NULL,
  subscription_price numeric(10,2) NOT NULL,
  subscription_count integer DEFAULT 1,
  status text DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create or replace the function for auto-updating updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON subscriptions;

-- Recreate trigger
CREATE TRIGGER update_subscriptions_updated_at
BEFORE UPDATE ON subscriptions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (if any)
DROP POLICY IF EXISTS "Users can insert their own subscriptions." ON subscriptions;
DROP POLICY IF EXISTS "Users can view their own subscriptions." ON subscriptions;
DROP POLICY IF EXISTS "Users can update their own subscriptions." ON subscriptions;
DROP POLICY IF EXISTS "Users can delete their own subscriptions." ON subscriptions;

-- Allow users to insert their own subscriptions
CREATE POLICY "Users can insert their own subscriptions."
  ON subscriptions FOR INSERT
  WITH CHECK (auth.uid() = customer_id);

-- Allow users to view their own subscriptions
CREATE POLICY "Users can view their own subscriptions."
  ON subscriptions FOR SELECT
  USING (auth.uid() = customer_id);

-- Allow users to update their own subscriptions
CREATE POLICY "Users can update their own subscriptions."
  ON subscriptions FOR UPDATE
  USING (auth.uid() = customer_id);

-- Allow users to delete their own subscriptions
CREATE POLICY "Users can delete their own subscriptions."
  ON subscriptions FOR DELETE
  USING (auth.uid() = customer_id);
