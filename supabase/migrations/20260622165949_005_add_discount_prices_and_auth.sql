-- Add discount/original price column to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_price numeric DEFAULT 0;

-- Update some products to have discount prices
UPDATE products SET compare_at_price = price * 1.2 WHERE name LIKE '%Yirgacheffe%';
UPDATE products SET compare_at_price = price * 1.15 WHERE name LIKE '%Mesob%';
UPDATE products SET compare_at_price = price * 1.25 WHERE name LIKE '%Leather%';
UPDATE products SET compare_at_price = price * 1.1 WHERE name LIKE '%Coffee Beans%';
UPDATE products SET compare_at_price = price * 1.18 WHERE name LIKE '%Sidamo%';

-- Create user profile automatically on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if any, then create new
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
