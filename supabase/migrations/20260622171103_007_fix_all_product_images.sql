-- Update all product images with reliable URLs from Unsplash
-- Categories and products matched properly

-- Coffee products
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1559056199-641a0ac8dc55?w=600' 
WHERE name LIKE '%Yirgacheffe%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1587734195503-6dd570b28c3e?w=600' 
WHERE name LIKE '%Sidamo%' OR name LIKE '%Jimma%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1498804292575-91c4e00be8c8?w=600' 
WHERE name LIKE '%Harrar%' OR name LIKE '%Limmu%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1497935586323-64fc4e1ff4a2?w=600' 
WHERE name LIKE '%Jebena%' OR name LIKE '%Gift Set%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1442512539908-8442589d6f44?w=600' 
WHERE name LIKE '%Green%' AND name LIKE '%Coffee%';

-- Traditional Clothing
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1594938328870-9623159c59b2?w=600' 
WHERE name LIKE '%Habesha Kemis%' OR name LIKE '%Wedding Dress%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1602407294553-6dd570b28c3e?w=600' 
WHERE name LIKE '%Netela%' OR name LIKE '%Shawl%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1568252542512-036d7f6c1d37?w=600' 
WHERE name LIKE '%Kuta%' OR name LIKE '%Men%Traditional%';

-- Handicrafts
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600' 
WHERE name LIKE '%Cross%' OR name LIKE '%Pendant%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600' 
WHERE name LIKE '%Basket%' OR name LIKE '%Mesob%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1555041469-a586e88a7d6f?w=600' 
WHERE name LIKE '%Table%' OR name LIKE '%Wooden%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1590794056226-79aff3794f77?w=600' 
WHERE name LIKE '%Bowl%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1565193566173-ff5027f98658?w=600' 
WHERE name LIKE '%Clay%' OR name LIKE '%Pot%';

-- Spices & Food
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1596040033229-a9821ebd055f?w=600' 
WHERE name LIKE '%Berbere%' OR name LIKE '%Mitmita%' OR name LIKE '%Pepper%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1599909533681-74d021a2a7a5?w=600' 
WHERE name LIKE '%Cardamom%' OR name LIKE '%Korerima%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1574323347408-f5d8d98a9c6b?w=600' 
WHERE name LIKE '%Teff%' OR name LIKE '%Flour%' OR name LIKE '%Shiro%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1587069682566-05ab25726977?w=600' 
WHERE name LIKE '%Honey%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1550585179-0adedbb284e5?w=600' 
WHERE name LIKE '%Kibbeh%' OR name LIKE '%Butter%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1511381939415-e440469dc0e8?w=600' 
WHERE name LIKE '%Spice Collection%' OR name LIKE '%Gift Box%';

-- Leather Goods
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600' 
WHERE name LIKE '%Messenger%' OR name LIKE '%Bag%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1553062407-989b8f442ec8?w=600' 
WHERE name LIKE '%Backpack%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1624222247347-616ac9a4e3d7?w=600' 
WHERE name LIKE '%Belt%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1627123414589-7dac6416c8e2?w=600' 
WHERE name LIKE '%Wallet%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1614252368475-3f50d3f4a4a7?w=600' 
WHERE name LIKE '%Shoes%' OR name LIKE '%Loafers%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600' 
WHERE name LIKE '%Handbag%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1544816155-57c641079c77?w=600' 
WHERE name LIKE '%Journal%';

-- Jewelry
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600' 
WHERE name LIKE '%Cross%' AND name LIKE '%Gold%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1573408301185-9146fe04a0c9?w=600' 
WHERE name LIKE '%Bracelet%' OR name LIKE '%Cuff%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600' 
WHERE name LIKE '%Necklace%' OR name LIKE '%Beads%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1535632787350-0aa726c3c5a5?w=600' 
WHERE name LIKE '%Earrings%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1573408301185-9146fe04a0c9?w=600' 
WHERE name LIKE '%Anklet%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1605100804763-b787b74b9647?w=600' 
WHERE name LIKE '%Wedding%' OR name LIKE '%Ring%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600' 
WHERE name LIKE '%Amber%';

-- Home Decor
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=600' 
WHERE name LIKE '%Painting%' OR name LIKE '%Village%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=600' 
WHERE name LIKE '%Cushion%' OR name LIKE '%Runner%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1600166895473-c1e1b2e2d0de?w=600' 
WHERE name LIKE '%Carpet%' OR name LIKE '%Blanket%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1578749436536-a8613e42cc0f?w=600' 
WHERE name LIKE '%Plate%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1544457070-4cd773db4931?w=600' 
WHERE name LIKE '%Curtain%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1578301978690-9c6ab0f5fd40?w=600' 
WHERE name LIKE '%Icon%';

-- Textiles
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=600' 
WHERE name LIKE '%Cotton Fabric%' OR name LIKE '%Handwoven Cotton%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1558171813-4c088b5d3ac7?w=600' 
WHERE name LIKE '%Silk%' OR name LIKE '%Blend%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=600' 
WHERE name LIKE '%Embroidered%' OR name LIKE '%Tibeb%';

-- Musical Instruments
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=600' 
WHERE name LIKE '%Krar%' OR name LIKE '%Lyre%' OR name LIKE '%Masinko%' OR name LIKE '%Begena%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1519892300165-cb5546738e0a?w=600' 
WHERE name LIKE '%Drum%' OR name LIKE '%Negarit%' OR name LIKE '%Flute%' OR name LIKE '%Washint%';

-- Art & Paintings
UPDATE products SET image_url = 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=600' 
WHERE name LIKE '%Art%' OR name LIKE '%Contemporary%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1578301978690-9c6ab0f5fd40?w=600' 
WHERE name LIKE '%Orthodox%' OR name LIKE '%Icon%';

UPDATE products SET image_url = 'https://images.unsplash.com/photo-1547826039-bfc35e0f1ea8?w=600' 
WHERE name LIKE '%Miniature%' OR name LIKE '%Portrait%';

-- Update category images
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1559056199-641a0ac8dc55?w=400' WHERE name = 'Coffee';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1594938328870-9623159c59b2?w=400' WHERE name = 'Traditional Clothing';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1622467827417-9bc5900d0654?w=400' WHERE name = 'Handicrafts';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1596040033229-a9821ebd055f?w=400' WHERE name = 'Spices & Food';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400' WHERE name = 'Leather Goods';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400' WHERE name = 'Jewelry';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1584100935957-c19342f1368c?w=400' WHERE name = 'Home Decor';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1558171813-4c088b5d3ac7?w=400' WHERE name = 'Textiles';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400' WHERE name = 'Musical Instruments';
UPDATE categories SET image_url = 'https://images.unsplash.com/photo-1579783902614-a3fec3937b99?w=400' WHERE name = 'Art & Paintings';
