-- Migration to ensure public storage buckets exist with proper RLS policies
-- You can run this in Supabase Dashboard -> SQL Editor

-- 1. Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('vendor-images', 'vendor-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE 
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Enable public read access on both buckets
DROP POLICY IF EXISTS "Public Access product-images" ON storage.objects;
CREATE POLICY "Public Access product-images" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Public Access vendor-images" ON storage.objects;
CREATE POLICY "Public Access vendor-images" ON storage.objects
  FOR SELECT USING (bucket_id = 'vendor-images');

-- 3. Enable authenticated upload access
DROP POLICY IF EXISTS "Authenticated Upload product-images" ON storage.objects;
CREATE POLICY "Authenticated Upload product-images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Authenticated Upload vendor-images" ON storage.objects;
CREATE POLICY "Authenticated Upload vendor-images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'vendor-images');

-- 4. Enable owner update & delete
DROP POLICY IF EXISTS "Owner Update product-images" ON storage.objects;
CREATE POLICY "Owner Update product-images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Owner Delete product-images" ON storage.objects;
CREATE POLICY "Owner Delete product-images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND auth.uid() = owner);
