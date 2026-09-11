-- A product can have an ordered gallery while image_url remains the cover
-- image for existing cards, orders, and external consumers.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

UPDATE products
SET image_urls = ARRAY[image_url]
WHERE cardinality(image_urls) = 0
  AND NULLIF(trim(COALESCE(image_url, '')), '') IS NOT NULL;

ALTER TABLE products
  DROP CONSTRAINT IF EXISTS products_image_urls_max_count;

ALTER TABLE products
  ADD CONSTRAINT products_image_urls_max_count
  CHECK (cardinality(image_urls) <= 8);

COMMENT ON COLUMN products.image_urls IS
  'Ordered product image gallery. The first image is mirrored to image_url as the cover image.';
