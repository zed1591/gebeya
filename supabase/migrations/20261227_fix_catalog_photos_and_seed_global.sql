-- MudayHub Catalog Photography Fix & Global Category Seeding Migration
-- Safe & idempotent:
--   1. Fixes mismatched/duplicated product image_url values across legacy categories
--   2. Seeds 16 flagship global retail & B2B products across the 4 new global categories
--      (4 each in Electronics & Tech, Tools & Industrial, Components & Hardware, Home & Lifestyle)
--   3. Preserves all existing orders, users, reviews, and prices.

-- === 1. FIX MISMATCHED & DUPLICATED PRODUCT PHOTOS ===

-- Home Decor (was all sharing a coffee cup URL)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=80' WHERE name = 'Embroidered Cushion Set of 4';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1615529328331-f8917597711f?auto=format&fit=crop&w=900&q=80' WHERE name = 'Embroidered Table Runner';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=80' WHERE name = 'Hand-painted Decorative Plate';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=900&q=80' WHERE name = 'Large Woven Ethiopian Carpet';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80' WHERE name = 'Traditional Ethiopian Curtain';
UPDATE public.products SET image_url = '/images/hero-decor-studio.webp' WHERE name = 'Ethiopian Village Painting Large';

-- Musical Instruments (flute & drum were using a coffee cup URL)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=900&q=80' WHERE name IN ('Washint Bamboo Flute', 'Negarit Ceremonial Drum');

-- Jewelry (wedding bands were using a clothing rack URL)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80' WHERE name = 'Traditional Gold Wedding Bands';

-- Handicrafts (coffee table was using a coffee cup URL)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=900&q=80' WHERE name = 'Carved Wooden Coffee Table';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80' WHERE name = 'Handcarved Wooden Bowl Set';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=80' WHERE name = 'Traditional Clay Pot Set';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80' WHERE name IN ('Large Mesob Basket', 'Medium Decorative Basket');
UPDATE public.products SET image_url = '/images/editorial-ceramics.jpg' WHERE name = 'Small Ethiopian Basket';

-- Leather Goods (remove trademarked luxury bag URLs)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80' WHERE name = 'Bound Leather Journal';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80' WHERE name IN ('Classic Brown Leather Belt', 'Leather Backpack Traditional Design');
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=80' WHERE name = 'Ethiopian Leather Loafers';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80' WHERE name = 'Slim Leather Bifold Wallet';
UPDATE public.products SET image_url = '/images/ethiopian-leather-bag.jpg' WHERE name IN ('Handcrafted Leather Messenger Bag', 'Leather Ladies Handbag');

-- Coffee (spread distinct verified coffee photography)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=80' WHERE name IN ('Green Unroasted Coffee 1kg', 'Harrar Coffee Beans 500g', 'Sidamo Coffee Beans 500g');
UPDATE public.products SET image_url = '/images/ethiopian-coffee.jpg' WHERE name IN ('Jebena Coffee Pot Set', 'Ethiopian Coffee Gift Set');
UPDATE public.products SET image_url = '/images/hero-coffee-ritual.webp' WHERE name = 'Limmu Washed Coffee 500g';

-- Spices & Food (diversify honey, chili, spices)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=80' WHERE name = 'Ethiopian White Honey 500g';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=900&q=80' WHERE name IN ('African Bird Pepper 100g', 'Mitmita Hot Spice 100g');
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=900&q=80' WHERE name IN ('Ethiopian Black Cardamom 100g', 'Ethiopian Spice Collection Box');

-- Textiles (diversify blanket & woven fabric)
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=900&q=80' WHERE name = 'Traditional Ethiopian Blanket';
UPDATE public.products SET image_url = 'https://images.unsplash.com/photo-1558171813-4c088753af8f?auto=format&fit=crop&w=900&q=80' WHERE name IN ('Handwoven Cotton Fabric 2m', 'Silk Cotton Blend Fabric 2m', 'Embroidered Cotton Fabric 2m');

-- === 2. SEED 16 FLAGSHIP GLOBAL PRODUCTS INTO THE 4 NEW EMPTY CATEGORIES ===
INSERT INTO public.products (name, description, price, compare_at_price, stock, low_stock_threshold, image_url, category_id)
SELECT v.name, v.description, v.price, v.compare_at_price, v.stock, 5, v.image_url, c.id
FROM (VALUES
  -- Electronics & Tech
  ('Pro Workstation Laptop 15"', 'Slim aluminum laptop with fast SSD storage, anti-glare IPS display, and all-day battery life for engineering and remote work.', 64500, 72000, 14, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80', 'Electronics & Tech'),
  ('27" 4K Studio Monitor', 'Color-calibrated IPS monitor with USB-C power delivery and thin bezel design for creative studios and developers.', 28900, 33000, 18, 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=900&q=80', 'Electronics & Tech'),
  ('Wireless Mechanical Keyboard', 'Tactile low-profile mechanical keyboard with Bluetooth multi-device pairing and aluminum top frame.', 5800, 6900, 35, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80', 'Electronics & Tech'),
  ('Wireless Studio Headphones', 'Active noise-isolating over-ear headphones built for travel, calls, and focused daily listening.', 6500, 7900, 42, '/images/product-headphones.jpg', 'Electronics & Tech'),
  -- Tools & Industrial
  ('Cordless Brushless Drill Kit', '18V high-torque brushless drill/driver with dual lithium-ion batteries, rapid charger, and carrying case.', 8400, 9800, 26, 'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=900&q=80', 'Tools & Industrial'),
  ('Heavy-Duty Hand Tool Set (64 pc)', 'Hardened chrome-vanadium pliers, wrenches, drivers, and sockets organized for workshops and maintenance crews.', 4200, 5100, 40, '/images/product-tools.jpg', 'Tools & Industrial'),
  ('Precision Assembly Workstation Kit', 'Industrial ESD mat, torque screwdriver set, and inspection fixtures for light manufacturing lines.', 12800, NULL, 12, 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80', 'Tools & Industrial'),
  ('Workshop Maintenance Pliers Pack', 'Forged steel locking, needle-nose, and cutting pliers with non-slip ergonomic grips.', 2950, 3500, 55, 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=900&q=80', 'Tools & Industrial'),
  -- Components & Hardware
  ('Industrial Control PCB Module', 'Reliable microcontroller circuit board assembly for automation prototypes, IoT gateways, and repair stock.', 3100, NULL, 60, 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80', 'Components & Hardware'),
  ('Server Rack Patch & Fiber Kit', 'Managed gigabit patch panel and high-speed structured cabling kit for offices and small data rooms.', 14900, 17500, 16, 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80', 'Components & Hardware'),
  ('Electronics Repair Service Kit', 'Precision micro-driver, spudger, and SMD soldering hardware kit for device servicing teams.', 3800, 4500, 48, '/images/spotlight-industrial.jpg', 'Components & Hardware'),
  ('Smart Sensor Dev Kit', 'Expandable embedded hardware kit with regulated power rails and digital I/O headers for rapid testing.', 4600, NULL, 30, '/images/hero-circuit-tech.webp', 'Components & Hardware'),
  -- Home & Lifestyle
  ('Minimalist Architect Desk Lamp', 'Dimmable warm-to-daylight LED task lamp with matte aluminum finish and adjustable arm.', 2650, 3200, 38, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80', 'Home & Lifestyle'),
  ('Scandinavian Accent Lounge Chair', 'Sculpted solid-wood frame paired with soft neutral upholstery for modern living rooms and studios.', 18500, 21000, 9, 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=80', 'Home & Lifestyle'),
  ('Smart Minimalist Wristwatch', 'Water-resistant daily watch with crisp monochrome dial and quick-release silicone strap.', 8900, 10500, 28, '/images/product-watch.jpg', 'Home & Lifestyle'),
  ('Desk Setup Productivity Bundle', 'Compact monitor stand, mat, and cable organizer designed for clutter-free home and office desks.', 5400, 6500, 22, '/images/spotlight-electronics.jpg', 'Home & Lifestyle')
) AS v(name, description, price, compare_at_price, stock, image_url, cat_name)
JOIN public.categories c ON lower(c.name) = lower(v.cat_name)
WHERE NOT EXISTS (
  SELECT 1 FROM public.products p WHERE lower(p.name) = lower(v.name)
);
