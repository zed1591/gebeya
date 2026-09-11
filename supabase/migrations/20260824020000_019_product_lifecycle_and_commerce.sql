-- Product merchandising, storefront visibility, verified reviews, and safe
-- inventory restoration. Apply after 018_product_image_galleries.sql.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft', 'active', 'archived')),
  ADD COLUMN IF NOT EXISTS sku TEXT,
  ADD COLUMN IF NOT EXISTS brand TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS material TEXT,
  ADD COLUMN IF NOT EXISTS dimensions TEXT,
  ADD COLUMN IF NOT EXISTS weight_grams NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS delivery_days INTEGER,
  ADD COLUMN IF NOT EXISTS return_policy TEXT,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE products
  DROP CONSTRAINT IF EXISTS products_weight_grams_nonnegative,
  DROP CONSTRAINT IF EXISTS products_delivery_days_positive;

ALTER TABLE products
  ADD CONSTRAINT products_weight_grams_nonnegative CHECK (weight_grams IS NULL OR weight_grams >= 0),
  ADD CONSTRAINT products_delivery_days_positive CHECK (delivery_days IS NULL OR delivery_days > 0);

UPDATE products
SET published_at = COALESCE(published_at, created_at)
WHERE status = 'active';

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku_unique
  ON products (lower(sku)) WHERE NULLIF(btrim(sku), '') IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_storefront
  ON products (status, category_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_tags ON products USING GIN (tags);

CREATE OR REPLACE FUNCTION public.set_product_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  IF NEW.status = 'active' AND (OLD.status IS DISTINCT FROM 'active' OR NEW.published_at IS NULL) THEN
    NEW.published_at = COALESCE(NEW.published_at, now());
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS products_updated_at ON products;
CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION public.set_product_updated_at();

-- Customers see only published inventory from active, approved shops. Vendors
-- and administrators retain access to their own drafts through write policies.
DROP POLICY IF EXISTS "products_public_read" ON products;
CREATE POLICY "products_public_read" ON products FOR SELECT TO public
  USING (
    status = 'active'
    AND (vendor_id IS NULL OR EXISTS (
      SELECT 1 FROM vendors
      WHERE vendors.id = products.vendor_id
        AND vendors.is_approved = true
        AND vendors.is_active = true
        AND vendors.status = 'approved'
    ))
  );

DROP POLICY IF EXISTS "products_vendor_write" ON products;
CREATE POLICY "products_vendor_write" ON products FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM vendors
      WHERE vendors.id = products.vendor_id
        AND vendors.user_id = auth.uid()
        AND vendors.is_approved = true
        AND vendors.is_active = true
        AND vendors.status = 'approved'
    ) OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM vendors
      WHERE vendors.id = products.vendor_id
        AND vendors.user_id = auth.uid()
        AND vendors.is_approved = true
        AND vendors.is_active = true
        AND vendors.status = 'approved'
    ) OR public.is_admin()
  );

-- Product options must be readable by visitors so a guest can see all sizes
-- and colors before signing in. Only approved vendors can mutate their own.
DROP POLICY IF EXISTS "variants_select_public" ON product_variants;
CREATE POLICY "variants_select_public" ON product_variants FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "variants_vendor_all" ON product_variants;
CREATE POLICY "variants_vendor_all" ON product_variants FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM products
    JOIN vendors ON vendors.id = products.vendor_id
    WHERE products.id = product_variants.product_id
      AND vendors.user_id = auth.uid()
      AND vendors.is_approved = true
      AND vendors.is_active = true
      AND vendors.status = 'approved'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM products
    JOIN vendors ON vendors.id = products.vendor_id
    WHERE products.id = product_variants.product_id
      AND vendors.user_id = auth.uid()
      AND vendors.is_approved = true
      AND vendors.is_active = true
      AND vendors.status = 'approved'
  ));

-- A review is allowed only after the signed-in buyer has a delivered order
-- containing the product. The existing unique constraint keeps one review per buyer.
DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_verified_purchase" ON reviews FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM order_items
      JOIN orders ON orders.id = order_items.order_id
      WHERE orders.user_id = auth.uid()
        AND orders.status = 'delivered'
        AND order_items.product_id = reviews.product_id
    )
  );

-- Restock a cancelled or refunded order exactly once. This trigger is also
-- invoked by process_refund, which changes the order status to cancelled.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS inventory_restored_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.restore_inventory_on_order_cancel()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled'
    AND OLD.status IS DISTINCT FROM 'cancelled'
    AND NEW.inventory_restored_at IS NULL THEN

    UPDATE products product
    SET stock = product.stock + item.quantity
    FROM order_items item
    WHERE item.order_id = NEW.id AND product.id = item.product_id;

    UPDATE product_variants variant
    SET stock = variant.stock + item.quantity
    FROM order_items item
    WHERE item.order_id = NEW.id
      AND item.variant_label IS NOT NULL
      AND variant.product_id = item.product_id
      AND (variant.name || ': ' || variant.value) = item.variant_label;

    INSERT INTO inventory_history (product_id, change, reason, remaining_stock)
    SELECT item.product_id, item.quantity, 'order_cancelled', product.stock
    FROM order_items item
    JOIN products product ON product.id = item.product_id
    WHERE item.order_id = NEW.id;

    UPDATE orders SET inventory_restored_at = now() WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS restore_inventory_on_order_cancel ON orders;
CREATE TRIGGER restore_inventory_on_order_cancel
  AFTER UPDATE OF status ON orders
  FOR EACH ROW EXECUTE FUNCTION public.restore_inventory_on_order_cancel();
