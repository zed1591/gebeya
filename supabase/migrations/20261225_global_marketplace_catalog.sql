-- MudayHub Global Multi-Category Marketplace Migration
-- Run safely in the Supabase SQL Editor after reviewing.
-- Does NOT delete any existing products, orders, or user data.

-- 1. Generalize legacy category descriptions so they fit a local & global multi-category marketplace.
UPDATE categories SET description = 'Acoustic and electric instruments, studio audio equipment, and accessories from global and independent sellers.'
WHERE lower(name) LIKE '%musical%';

UPDATE categories SET description = 'Original canvas paintings, fine art prints, and contemporary gallery works.'
WHERE lower(name) LIKE '%art%';

UPDATE categories SET description = 'Single-origin specialty beans, roasts, teas, and brewing essentials sourced from independent producers.'
WHERE lower(name) LIKE '%coffee%';

UPDATE categories SET description = 'Apparel, everyday fashion, heritage garments, and tailored pieces from independent makers.'
WHERE lower(name) LIKE '%clothing%' OR lower(name) LIKE '%fashion%';

UPDATE categories SET description = 'Handmade ceramics, woven baskets, carved wood pieces, and artisan studio goods.'
WHERE lower(name) LIKE '%handicraft%';

UPDATE categories SET description = 'Pantry staples, single-origin spices, gourmet blends, and everyday grocery essentials.'
WHERE lower(name) LIKE '%spice%' OR lower(name) LIKE '%food%';

UPDATE categories SET description = 'Full-grain unbranded bags, wallets, belts, and durable travel accessories.'
WHERE lower(name) LIKE '%leather%';

UPDATE categories SET description = 'Everyday minimalist jewelry, handcrafted rings, necklaces, and statement accessories.'
WHERE lower(name) LIKE '%jewelry%';

UPDATE categories SET description = 'Minimalist living accents, woven textiles, lighting, ceramics, and table centerpieces.'
WHERE lower(name) LIKE '%decor%';

UPDATE categories SET description = 'Natural cotton, woven fabrics, home linens, and versatile apparel textiles.'
WHERE lower(name) LIKE '%textile%';

-- 2. Add global retail & B2B categories (idempotent: skips any name that already exists).
INSERT INTO categories (name, description, image_url)
SELECT v.name, v.description, v.image_url
FROM (VALUES
  ('Electronics & Tech', 'Laptops, wireless audio, wearables, smartphones, and office tech from verified global suppliers.', '/images/hero-electronics.jpg'),
  ('Tools & Industrial', 'Power tools, hand tool sets, workshop equipment, and bulk commercial supplies.', '/images/hero-industrial-tools.jpg'),
  ('Components & Hardware', 'Precision electronic components, circuitry, fasteners, and industrial replacement parts.', '/images/hero-circuit-tech.webp'),
  ('Home & Lifestyle', 'Everyday home essentials, minimalist storage, lighting, and modern living goods.', '/images/hero-living-marketplace.webp')
) AS v(name, description, image_url)
WHERE NOT EXISTS (
  SELECT 1 FROM categories c WHERE lower(c.name) = lower(v.name)
);

-- 3. Diagnostic query: list any products currently sharing the same image_url so you can assign unique SKU photos in Admin.
SELECT
  image_url,
  count(*) AS product_count,
  string_agg(name, ', ' ORDER BY name) AS shared_by
FROM products
WHERE coalesce(trim(image_url), '') <> ''
GROUP BY image_url
HAVING count(*) > 1
ORDER BY product_count DESC;
