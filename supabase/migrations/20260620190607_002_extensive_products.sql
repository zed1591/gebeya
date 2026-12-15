-- Categories (skip names already seeded by 002_sample_data.sql)
INSERT INTO categories (name, description, image_url)
SELECT v.name, v.description, v.image_url
FROM (VALUES
  ('Coffee', 'Ethiopian coffee - the birthplace of coffee', 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Traditional Clothing', 'Authentic Ethiopian traditional garments', 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Handicrafts', 'Handcrafted Ethiopian art and decorations', 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Spices & Food', 'Traditional Ethiopian spices and food products', 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Leather Goods', 'Premium Ethiopian leather products', 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Jewelry', 'Traditional Ethiopian jewelry and accessories', 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Home Decor', 'Ethiopian-inspired home decorations', 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Textiles', 'Handwoven Ethiopian textiles and fabrics', 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Musical Instruments', 'Traditional Ethiopian musical instruments', 'https://images.pexels.com/photos/1511374/pexels-photo-1511374.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Art & Paintings', 'Contemporary and traditional Ethiopian art', 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg?auto=compress&cs=tinysrgb&w=400')
) AS v(name, description, image_url)
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.name = v.name);

-- Coffee Products
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Yirgacheffe Coffee - 500g', 'Premium single-origin coffee from Yirgacheffe region. Bright, fruity flavor with citrus notes.', 899.00, 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Coffee'), 100),
('Sidamo Coffee - 500g', 'Rich and full-bodied coffee from Sidamo with chocolate and spice undertones.', 749.00, 'https://images.pexels.com/photos/2258812/pexels-photo-2258812.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 80),
('Harrar Coffee - 500g', 'Unique dry-processed coffee from Harrar with wine-like characteristics.', 849.00, 'https://images.pexels.com/photos/1513912/pexels-photo-1513912.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 60),
('Limmu Coffee - 500g', 'Washed coffee from Limmu with mild, balanced flavor profile.', 699.00, 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 70),
('Jimma Coffee - 500g', 'Organic coffee from Jimma region with sweet, fruity notes.', 649.00, 'https://images.pexels.com/photos/2258812/pexels-photo-2258812.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 90),
('Ethiopian Coffee Gift Set', 'Collection of 4 premium Ethiopian coffees in gift packaging.', 3200.00, 'https://images.pexels.com/photos/1513912/pexels-photo-1513912.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 25),
('Jebena Coffee Set', 'Traditional clay coffee pot with cups for coffee ceremony.', 1850.00, 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 30),
('Green Coffee Beans - 1kg', 'Unroasted Ethiopian coffee beans for home roasting.', 550.00, 'https://images.pexels.com/photos/2258812/pexels-photo-2258812.jpeg', (SELECT id FROM categories WHERE name = 'Coffee'), 50);

-- Traditional Clothing
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Habesha Kemis - White', 'Traditional Ethiopian cotton dress with intricate embroidery. Perfect for special occasions.', 3500.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 20),
('Habesha Kemis - Blue', 'Elegant blue Ethiopian dress with golden embroidery details.', 3800.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 15),
('Netela Shawl - White', 'Handwoven cotton shawl with beautiful tilet edge designs.', 1200.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 40),
('Netela Shawl - Colorful', 'Vibrant handwoven shawl with multi-colored designs.', 1400.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 35),
('Kuta (Men''s Shawl)', 'Traditional white cotton shawl for men with embroidered borders.', 950.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 30),
('Ethiopian Wedding Dress', 'Luxurious white Habesha kemis with elaborate embroidery for brides.', 8500.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 5),
('Bride''s Netela', 'Premium white netela with gold embroidery for weddings.', 2800.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 10),
('Men''s Traditional Set', 'Complete traditional outfit includes kuta and shirt.', 2200.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 25),
('Children''s Habesha Kemis', 'Adorable traditional dress for girls aged 3-12.', 1800.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 30);

-- Handicrafts
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Ethiopian Cross Pendant - Silver', 'Handcrafted silver Ethiopian cross pendant with traditional design.', 1500.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 25),
('Woven Basket - Large Mesob', 'Colorful traditional Ethiopian basket perfect for serving injera.', 2200.00, 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 15),
('Woven Basket - Medium', 'Medium-sized decorative basket with traditional patterns.', 1400.00, 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 20),
('Woven Basket - Small', 'Small decorative basket for jewelry or small items.', 650.00, 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 40),
('Wooden Coffee Table', 'Hand-carved Ethiopian wooden table with traditional motifs.', 7500.00, 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 8),
('Carved Wooden Bowl Set', 'Set of 5 hand-carved wooden bowls for serving.', 1800.00, 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 15),
('Clay Pot Set', 'Traditional clay pots for cooking and decoration.', 950.00, 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg', (SELECT id FROM categories WHERE name = 'Handicrafts'), 30);

-- Spices & Food
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Berbere Spice Mix - 250g', 'Authentic Ethiopian spice blend essential for doro wat.', 350.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 200),
('Mitmita Spice - 100g', 'Fiery Ethiopian spice blend with African bird pepper.', 320.00, 'https://images.pexels.com/photos/1479416/pexels-photo-1479416.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 150),
('Korerima (Cardamom) - 100g', 'Premium Ethiopian black cardamom for authentic cooking.', 450.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 120),
('Shiro Powder - 500g', 'Ground chickpea flour for making shiro wat.', 280.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 180),
('Teff Flour - 1kg', 'Premium teff flour for making authentic injera.', 380.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 150),
('Niter Kibbeh - 500g', 'Ethiopian spiced clarified butter for authentic dishes.', 450.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 100),
('Honey - Tazma Mar', 'Pure Ethiopian white honey from highlands.', 650.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 80),
('Ethiopian Spice Gift Box', 'Collection of 6 essential Ethiopian spices.', 2200.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 50),
('African Bird Pepper - 100g', 'Spicy Ethiopian pepper for mitmita and berbere.', 280.00, 'https://images.pexels.com/photos/1479416/pexels-photo-1479416.jpeg', (SELECT id FROM categories WHERE name = 'Spices & Food'), 100);

-- Leather Goods
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Leather Messenger Bag', 'Handcrafted Ethiopian leather messenger bag.', 4200.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 15),
('Leather Backpack', 'Durable leather backpack with traditional designs.', 4800.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 12),
('Leather Belt - Brown', 'Premium quality leather belt with traditional buckle.', 750.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 50),
('Leather Wallet', 'Handcrafted leather wallet with multiple card slots.', 950.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 40),
('Leather Shoes - Men', 'Traditional Ethiopian leather shoes for men.', 1850.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 20),
('Leather Handbag', 'Elegant leather handbag for women.', 3800.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 18),
('Leather Journal', 'Handcrafted leather-bound journal with handmade paper.', 580.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg', (SELECT id FROM categories WHERE name = 'Leather Goods'), 35);

-- Jewelry
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Ethiopian Cross Pendant - Gold', '18k gold Ethiopian cross pendant.', 12500.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 5),
('Silver Cuff Bracelet', 'Handcrafted silver cuff bracelet with traditional patterns.', 2200.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 20),
('Ethiopian Beads Necklace', 'Traditional Ethiopian beaded necklace.', 1500.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 25),
('Silver Earrings', 'Handmade silver earrings with Ethiopian designs.', 1200.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 30),
('Gold Anklet', 'Delicate gold anklet with traditional charms.', 3800.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 15),
('Wedding Ring Set', 'Traditional Ethiopian wedding ring set in gold.', 28000.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 3),
('Ethiopian Amber Necklace', 'Authentic amber beads necklace.', 4500.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg', (SELECT id FROM categories WHERE name = 'Jewelry'), 12);

-- Home Decor
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Ethiopian Wall Art - Large', 'Hand-painted traditional Ethiopian wall art.', 3500.00, 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg', (SELECT id FROM categories WHERE name = 'Home Decor'), 10),
('Embroidered Cushion Set', 'Set of 4 traditional Ethiopian embroidered cushions.', 2800.00, 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg', (SELECT id FROM categories WHERE name = 'Home Decor'), 15),
('Ethiopian Carpet - Large', 'Handwoven traditional Ethiopian carpet.', 8500.00, 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg', (SELECT id FROM categories WHERE name = 'Home Decor'), 8),
('Decorative Wall Plate', 'Hand-painted Ethiopian decorative plate.', 1800.00, 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg', (SELECT id FROM categories WHERE name = 'Home Decor'), 20),
('Ethiopian Curtain', 'Traditional handwoven curtain with designs.', 2400.00, 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg', (SELECT id FROM categories WHERE name = 'Home Decor'), 12),
('Table Runner', 'Embroidered Ethiopian table runner.', 950.00, 'https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg', (SELECT id FROM categories WHERE name = 'Home Decor'), 30);

-- Textiles
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Handwoven Cotton Fabric - 2m', 'Traditional Ethiopian handwoven cotton fabric.', 650.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Textiles'), 100),
('Silk Blend Fabric - 2m', 'Luxurious silk-cotton blend fabric.', 1200.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Textiles'), 50),
('Ethiopian Blanket', 'Traditional handwoven blanket.', 2800.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Textiles'), 25),
('Embroidered Fabric - 2m', 'Cotton fabric with traditional embroidery.', 1100.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Textiles'), 60),
('Tibeb Border Fabric', 'Fabric with traditional tilet border designs.', 850.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg', (SELECT id FROM categories WHERE name = 'Textiles'), 70);

-- Musical Instruments
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Krar (Lyre)', 'Traditional Ethiopian lyre instrument.', 4500.00, 'https://images.pexels.com/photos/1511374/pexels-photo-1511374.jpeg', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 10),
('Masinko (Fiddle)', 'Traditional Ethiopian single-string fiddle.', 3800.00, 'https://images.pexels.com/photos/1511374/pexels-photo-1511374.jpeg', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 8),
('Negarit (Drum)', 'Traditional Ethiopian drum for ceremonies.', 5200.00, 'https://images.pexels.com/photos/1511374/pexels-photo-1511374.jpeg', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 6),
('Begena (Harp)', 'Large Ethiopian harp for religious music.', 8500.00, 'https://images.pexels.com/photos/1511374/pexels-photo-1511374.jpeg', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 5),
('Washint (Flute)', 'Traditional Ethiopian bamboo flute.', 850.00, 'https://images.pexels.com/photos/1511374/pexels-photo-1511374.jpeg', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 30);

-- Art & Paintings
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Traditional Painting - Large', 'Oil painting depicting Ethiopian village life.', 6500.00, 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 5),
('Religious Icon', 'Hand-painted Ethiopian Orthodox religious icon.', 4200.00, 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 8),
('Modern Ethiopian Art', 'Contemporary Ethiopian abstract painting.', 8500.00, 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 4),
('Portrait Painting - Custom', 'Custom portrait in traditional Ethiopian style.', 5500.00, 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 10),
('Miniature Painting', 'Small Ethiopian traditional painting.', 1500.00, 'https://images.pexels.com/photos/1518725/pexels-photo-1518725.jpeg', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 20);
