-- Security Hardening: Restrict public storage uploads to user-scoped prefixes
-- and ensure only verified vendors or administrators can upload product imagery.

-- 1. Drop existing loose or broad storage policies
DROP POLICY IF EXISTS "Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload product-images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated Upload vendor-images" ON storage.objects;
DROP POLICY IF EXISTS "product_images_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "vendor_images_authenticated_insert" ON storage.objects;
DROP POLICY IF EXISTS "product_images_owner_update" ON storage.objects;
DROP POLICY IF EXISTS "vendor_images_owner_update" ON storage.objects;
DROP POLICY IF EXISTS "product_images_owner_delete" ON storage.objects;
DROP POLICY IF EXISTS "vendor_images_owner_delete" ON storage.objects;

-- 2. Restrict INSERT to owner prefix (auth.uid()/...) or admin prefix (admin/...)
-- Product Images: Requires authenticated caller who is an approved vendor or admin
CREATE POLICY "product_images_scoped_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (
      (name LIKE auth.uid()::text || '/%' AND EXISTS (
        SELECT 1 FROM public.vendors WHERE user_id = auth.uid() AND (is_approved = true OR status = 'approved')
      ))
      OR (public.is_admin() AND (name LIKE 'admin/%' OR name LIKE auth.uid()::text || '/%'))
    )
  );

-- Vendor Images: Requires authenticated caller who owns the vendor record or admin
CREATE POLICY "vendor_images_scoped_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'vendor-images'
    AND (
      (name LIKE auth.uid()::text || '/%' AND EXISTS (
        SELECT 1 FROM public.vendors WHERE user_id = auth.uid()
      ))
      OR (public.is_admin() AND (name LIKE 'admin/%' OR name LIKE auth.uid()::text || '/%'))
    )
  );

-- 3. Owner-only UPDATE policies
CREATE POLICY "product_images_scoped_update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (name LIKE auth.uid()::text || '/%' OR public.is_admin())
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND (name LIKE auth.uid()::text || '/%' OR public.is_admin())
  );

CREATE POLICY "vendor_images_scoped_update" ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'vendor-images'
    AND (name LIKE auth.uid()::text || '/%' OR public.is_admin())
  )
  WITH CHECK (
    bucket_id = 'vendor-images'
    AND (name LIKE auth.uid()::text || '/%' OR public.is_admin())
  );

-- 4. Owner-only DELETE policies
CREATE POLICY "product_images_scoped_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (name LIKE auth.uid()::text || '/%' OR public.is_admin())
  );

CREATE POLICY "vendor_images_scoped_delete" ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'vendor-images'
    AND (name LIKE auth.uid()::text || '/%' OR public.is_admin())
  );
