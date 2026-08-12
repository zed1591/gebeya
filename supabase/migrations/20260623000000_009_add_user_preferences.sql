-- Add user preferences for personalized experience
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}';

-- Add RLS policy for preferences
CREATE POLICY "profiles_update_own_prefs" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Create index for category preference queries
CREATE INDEX IF NOT EXISTS idx_profiles_prefs ON profiles USING GIN (preferences);
