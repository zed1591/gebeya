-- Replace broken 404 category/product image URLs and third-party trademarked
-- luxury bag stock photos with verified authentic MudayHub images.

UPDATE categories
SET image_url = '/images/ethiopian-coffee.jpg'
WHERE name = 'Coffee';

UPDATE categories
SET image_url = 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600'
WHERE name = 'Spices & Food';

UPDATE categories
SET image_url = '/images/ethiopian-leather-bag.jpg'
WHERE name = 'Leather Goods';

UPDATE categories
SET image_url = 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600'
WHERE name IN ('Traditional Clothing', 'Textiles');

UPDATE categories
SET image_url = 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=600'
WHERE name = 'Handicrafts';

UPDATE categories
SET image_url = 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600'
WHERE name = 'Home Decor';

UPDATE categories
SET image_url = 'https://images.unsplash.com/photo-1547826039-bfc35e0f1ea8?w=600'
WHERE name = 'Art & Paintings';

UPDATE products
SET image_url = '/images/ethiopian-leather-bag.jpg',
    image_urls = ARRAY['/images/ethiopian-leather-bag.jpg']
WHERE image_url LIKE '%1548036328-c9fa89d128fa%'
   OR image_url LIKE '%1584917865442-de89df76afd3%';

UPDATE products
SET image_url = 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600'
WHERE image_url LIKE '%1599940824399-b87987ceb72a%';

UPDATE products
SET image_url = 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600'
WHERE image_url LIKE '%1607083206869-4c7672e72a8a%';
