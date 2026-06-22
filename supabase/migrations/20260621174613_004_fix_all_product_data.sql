-- Clear existing products and reinsert with correct images
DELETE FROM products;

-- Re-insert all products with WORKING image URLs

-- Coffee Products (Category should be first inserted)
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Yirgacheffe Coffee Beans 500g', 'Premium single-origin Arabica coffee from the renowned Yirgacheffe region. Bright, winey acidity with floral and citrus notes. Medium roast.', 899.00, 'https://images.unsplash.com/photo-1559056199-641a0ac8dc55?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 100),
('Sidamo Coffee Beans 500g', 'Rich, full-bodied coffee from Sidamo with chocolate undertones and a smooth finish. Perfect for espresso.', 749.00, 'https://images.unsplash.com/photo-1587734195503-cc449a0a4a7d?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 80),
('Harrar Coffee Beans 500g', 'Unique dry-processed coffee from Harrar with distinctive mocha flavor and blueberry notes.', 849.00, 'https://images.unsplash.com/photo-1495474476071-2b1b82f8b42c?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 60),
('Limmu Washed Coffee 500g', 'Wet-processed coffee from Limmu with mild, balanced flavor and winey undertones.', 699.00, 'https://images.unsplash.com/photo-1498804292575-91c4e00be8c8?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 70),
('Jimma Organic Coffee 500g', 'Organic shade-grown coffee from Jimma region with sweet, fruity notes.', 649.00, 'https://images.unsplash.com/photo-1610889556528-9a714e3b1e4e?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 90),
('Ethiopian Coffee Gift Set', 'Premium collection of 4 single-origin Ethiopian coffees with a traditional Jebena-style carafe. Perfect gift.', 3200.00, 'https://images.unsplash.com/photo-1544787219-7f13a3ba4da2?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 25),
('Jebena Coffee Pot Set', 'Traditional Ethiopian clay coffee pot with 6 small cups. Authentic coffee ceremony experience.', 1850.00, 'https://images.unsplash.com/photo-1497935586323-64fc4e1ff4a2?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 30),
('Green Unroasted Coffee 1kg', 'Raw, unroasted Ethiopian coffee beans for home roasters. Fair trade certified.', 550.00, 'https://images.unsplash.com/photo-1442512539908-8442589d6f44?w=600', (SELECT id FROM categories WHERE name = 'Coffee'), 50);

-- Traditional Clothing
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('White Habesha Kemis Dress', 'Traditional Ethiopian white cotton dress with elegant tilet (colored border) embroidery. Handwoven.', 3500.00, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 20),
('Blue Habesha Kemis Dress', 'Beautiful blue traditional Ethiopian dress with golden embroidery details. Perfect for special occasions.', 3800.00, 'https://images.unsplash.com/photo-1594938328870-9623159c59b2?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 15),
('White Netela Shawl', 'Handwoven cotton shawl with colorful tilet edge. Versatile traditional accessory.', 1200.00, 'https://images.unsplash.com/photo-1602407294553-6dd570b28c3e?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 40),
('Colorful Netela Shawl', 'Vibrant multicolored handwoven shawl with traditional Ethiopian patterns.', 1400.00, 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d6b5?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 35),
('Men Kuta Traditional Shawl', 'White cotton shawl for men with embroidered borders. Traditional formal wear.', 950.00, 'https://images.unsplash.com/photo-1568252542512-036d7f6c1d37?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 30),
('Luxury Ethiopian Wedding Dress', 'Exquisite white Habesha kemis with elaborate golden embroidery. Bride special.', 8500.00, 'https://images.unsplash.com/photo-1594938328870-9623159c59b2?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 5),
('Bride Netela with Gold Embroidery', 'Premium bridal shawl with intricate gold thread work.', 2800.00, 'https://images.unsplash.com/photo-1602407294553-6dd570b28c3e?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 10),
('Men Traditional Outfit Set', 'Complete traditional Ethiopian outfit including shirt and kuta.', 2200.00, 'https://images.unsplash.com/photo-1568252542512-036d7f6c1d37?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 25),
('Children Habesha Kemis', 'Adorable traditional dress for girls. Ages 3-12 available.', 1800.00, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 30);

-- Handicrafts
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Ethiopian Silver Cross Pendant', 'Handcrafted silver Ethiopian cross pendant with intricate traditional design.', 1500.00, 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 25),
('Large Mesob Basket', 'Colorful traditional Ethiopian woven basket. Perfect centerpiece for injera serving.', 2200.00, 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 15),
('Medium Decorative Basket', 'Handwoven traditional basket with vibrant geometric patterns.', 1400.00, 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 20),
('Small Ethiopian Basket', 'Compact decorative basket for jewelry or small items.', 650.00, 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 40),
('Carved Wooden Coffee Table', 'Hand-carved Ethiopian wooden table with traditional motifs.', 7500.00, 'https://images.unsplash.com/photo-1555041469-a586e88a7d6f?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 8),
('Handcarved Wooden Bowl Set', 'Set of 5 decorative wooden bowls. Food safe finish.', 1800.00, 'https://images.unsplash.com/photo-1590794056226-79aff3794f77?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 15),
('Traditional Clay Pot Set', 'Authentic Ethiopian clay pots for cooking and decoration.', 950.00, 'https://images.unsplash.com/photo-1565193566173-ff5027f98658?w=600', (SELECT id FROM categories WHERE name = 'Handicrafts'), 30);

-- Spices & Food
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Berbere Spice Mix 250g', 'Authentic Ethiopian chili spice blend. Essential for doro wat and other dishes.', 350.00, 'https://images.unsplash.com/photo-1596040033229-a9821ebd054f?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 200),
('Mitmita Hot Spice 100g', 'Fiery Ethiopian spice blend with African bird pepper. For the bold!', 320.00, 'https://images.unsplash.com/photo-1596040033229-a9821ebd054f?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 150),
('Ethiopian Black Cardamom 100g', 'Premium Korerima (black cardamom) for authentic Ethiopian cooking.', 450.00, 'https://images.unsplash.com/photo-1599909533681-74d021a2a7a5?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 120),
('Shiro Powder 500g', 'Ground chickpea flour for making delicious shiro wat stew.', 280.00, 'https://images.unsplash.com/photo-1596040033229-a9821ebd054f?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 180),
('Premium Teff Flour 1kg', 'Gluten-free teff flour for authentic injera. Injera recipe included.', 380.00, 'https://images.unsplash.com/photo-1574323347408-f5d8d98a9c6b?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 150),
('Niter Kibbeh Spiced Butter 500g', 'Ethiopian spiced clarified butter. Key ingredient for authentic dishes.', 450.00, 'https://images.unsplash.com/photo-1550585179-0adedbb284e5?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 100),
('Ethiopian White Honey 500g', 'Pure Tazma Mar (white honey) from highland regions. Distinctive flavor.', 650.00, 'https://images.unsplash.com/photo-1587069682566-05ab25726977?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 80),
('Ethiopian Spice Collection Box', 'Gift set of 6 essential Ethiopian spices in wooden box.', 2200.00, 'https://images.unsplash.com/photo-1596040033229-a9821ebd054f?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 50),
('African Bird Pepper 100g', 'Spicy Ethiopian pepper used in mitmita and berbere.', 280.00, 'https://images.unsplash.com/photo-1518977676601-be53b9c95896?w=600', (SELECT id FROM categories WHERE name = 'Spices & Food'), 100);

-- Leather Goods
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Handcrafted Leather Messenger Bag', 'Premium Ethiopian leather messenger bag with traditional accents.', 4200.00, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 15),
('Leather Backpack Traditional Design', 'Durable full-grain leather backpack with Ethiopian patterns.', 4800.00, 'https://images.unsplash.com/photo-1553062407-989b8f442ec8?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 12),
('Classic Brown Leather Belt', 'Premium quality leather belt with traditional buckle.', 750.00, 'https://images.unsplash.com/photo-1624222247347-616ac9a4e3d7?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 50),
('Slim Leather Bifold Wallet', 'Handcrafted leather wallet with RFID protection.', 950.00, 'https://images.unsplash.com/photo-1627123414589-7dac6416c8e2?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 40),
('Ethiopian Leather Loafers', 'Premium handcrafted leather shoes for men.', 1850.00, 'https://images.unsplash.com/photo-1614252368475-3f50d3f4a4a7?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 20),
('Leather Ladies Handbag', 'Elegant leather handbag with traditional embroidery.', 3800.00, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 18),
('Bound Leather Journal', 'Handcrafted leather journal with handmade cotton paper.', 580.00, 'https://images.unsplash.com/photo-1544816155-57c641079c77?w=600', (SELECT id FROM categories WHERE name = 'Leather Goods'), 35);

-- Jewelry
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('18k Gold Ethiopian Cross Pendant', 'Traditional Ethiopian cross pendant in 18 karat gold. Certificate included.', 12500.00, 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 5),
('Sterling Silver Cuff Bracelet', 'Handcrafted silver cuff with traditional Ethiopian patterns.', 2200.00, 'https://images.unsplash.com/photo-1573408301185-9146fe04a0c9?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 20),
('Traditional Beaded Necklace', 'Colorful Ethiopian beaded necklace with traditional motifs.', 1500.00, 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 25),
('Ethiopian Silver Drop Earrings', 'Handmade silver earrings with traditional designs.', 1200.00, 'https://images.unsplash.com/photo-1535632787350-0aa726c3c5a5?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 30),
('Delicate Gold Anklet', 'Elegant gold anklet with traditional Ethiopian charms.', 3800.00, 'https://images.unsplash.com/photo-1573408301185-9146fe04a0c9?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 15),
('Traditional Gold Wedding Bands', 'Matching Ethiopian wedding rings in 18k gold.', 28000.00, 'https://images.unsplash.com/photo-1605100804763-b787b74b9647?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 3),
('Ethiopian Amber Necklace', 'Authentic Baltic amber beads on traditional string.', 4500.00, 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600', (SELECT id FROM categories WHERE name = 'Jewelry'), 12);

-- Home Decor
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Ethiopian Village Painting Large', 'Hand-painted canvas depicting traditional Ethiopian village life.', 3500.00, 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=600', (SELECT id FROM categories WHERE name = 'Home Decor'), 10),
('Embroidered Cushion Set of 4', 'Set of 4 traditional Ethiopian embroidered cushions.', 2800.00, 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=600', (SELECT id FROM categories WHERE name = 'Home Decor'), 15),
('Large Woven Ethiopian Carpet', 'Handwoven traditional carpet with geometric patterns.', 8500.00, 'https://images.unsplash.com/photo-1600166895473-c1e1b2e2d0de?w=600', (SELECT id FROM categories WHERE name = 'Home Decor'), 8),
('Hand-painted Decorative Plate', 'Traditional Ethiopian decorative wall plate.', 1800.00, 'https://images.unsplash.com/photo-1578749436536-a8613e42cc0f?w=600', (SELECT id FROM categories WHERE name = 'Home Decor'), 20),
('Traditional Ethiopian Curtain', 'Handwoven curtain with colorful traditional designs.', 2400.00, 'https://images.unsplash.com/photo-1544457070-4cd773db4931?w=600', (SELECT id FROM categories WHERE name = 'Home Decor'), 12),
('Embroidered Table Runner', 'Beautiful table runner with traditional Ethiopian embroidery.', 950.00, 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=600', (SELECT id FROM categories WHERE name = 'Home Decor'), 30);

-- Textiles
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Handwoven Cotton Fabric 2m', 'Traditional Ethiopian handwoven cotton cloth.', 650.00, 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600', (SELECT id FROM categories WHERE name = 'Textiles'), 100),
('Silk Cotton Blend Fabric 2m', 'Luxurious silk-cotton blend with traditional patterns.', 1200.00, 'https://images.unsplash.com/photo-1558171813-4c088b5d3ac7?w=600', (SELECT id FROM categories WHERE name = 'Textiles'), 50),
('Traditional Ethiopian Blanket', 'Handwoven blanket with colorful traditional designs.', 2800.00, 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=600', (SELECT id FROM categories WHERE name = 'Textiles'), 25),
('Embroidered Cotton Fabric 2m', 'Cotton fabric with traditional tilet border embroidery.', 1100.00, 'https://images.unsplash.com/photo-1558171813-4c088b5d3ac7?w=600', (SELECT id FROM categories WHERE name = 'Textiles'), 60),
('Tibeb Border Fabric 2m', 'Fabric with beautiful traditional tilet border patterns.', 850.00, 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600', (SELECT id FROM categories WHERE name = 'Textiles'), 70);

-- Musical Instruments
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Traditional Krar Lyre', 'Authentic Ethiopian 5 or 6-string lyre instrument.', 4500.00, 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 10),
('Masinko Single String Fiddle', 'Traditional Ethiopian string instrument with bow.', 3800.00, 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 8),
('Negarit Ceremonial Drum', 'Traditional Ethiopian drum for special ceremonies.', 5200.00, 'https://images.unsplash.com/photo-1519892300165-cb5546738e0a?w=600', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 6),
('Begena Harp Instrument', 'Large Ethiopian harp used in religious music.', 8500.00, 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 5),
('Washint Bamboo Flute', 'Traditional Ethiopian bamboo flute.', 850.00, 'https://images.unsplash.com/photo-1519892300165-cb5546738e0a?w=600', (SELECT id FROM categories WHERE name = 'Musical Instruments'), 30);

-- Art & Paintings
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Ethiopian Village Oil Painting', 'Large canvas oil painting of traditional Ethiopian village.', 6500.00, 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=600', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 5),
('Hand-painted Orthodox Icon', 'Traditional Ethiopian Orthodox religious icon on wood.', 4200.00, 'https://images.unsplash.com/photo-1578301978690-9c6ab0f5fd40?w=600', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 8),
('Contemporary Ethiopian Art', 'Modern abstract painting by Ethiopian artist.', 8500.00, 'https://images.unsplash.com/photo-1547826039-bfc35e0f1ea8?w=600', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 4),
('Custom Portrait Traditional Style', 'Commissioned portrait in traditional Ethiopian art style.', 5500.00, 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=600', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 10),
('Miniature Traditional Painting', 'Small traditional Ethiopian painting on canvas.', 1500.00, 'https://images.unsplash.com/photo-1547826039-bfc35e0f1ea8?w=600', (SELECT id FROM categories WHERE name = 'Art & Paintings'), 20);

-- Update category images
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1559056199-641a0ac8dc55?w=400' WHERE name = 'Coffee';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400' WHERE name = 'Traditional Clothing';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=400' WHERE name = 'Handicrafts';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1596040033229-a9821ebd054f?w=400' WHERE name = 'Spices & Food';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400' WHERE name = 'Leather Goods';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400' WHERE name = 'Jewelry';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=400' WHERE name = 'Home Decor';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=400' WHERE name = 'Textiles';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400' WHERE name = 'Musical Instruments';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=400' WHERE name = 'Art & Paintings';
