-- Sample categories
INSERT INTO categories (name, description, image_url) VALUES
('Coffee', 'Ethiopian coffee - the finest in the world', 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg?auto=compress&cs=tinysrgb&w=400'),
('Traditional Clothing', 'Beautiful Ethiopian traditional garments', 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg?auto=compress&cs=tinysrgb&w=400'),
('Handicrafts', 'Authentic Ethiopian handicrafts and art', 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg?auto=compress&cs=tinysrgb&w=400'),
('Spices', 'Traditional Ethiopian spices and seasonings', 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg?auto=compress&cs=tinysrgb&w=400'),
('Leather Goods', 'Premium Ethiopian leather products', 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400');

-- Sample products
INSERT INTO products (name, description, price, image_url, category_id, stock) VALUES
('Yirgacheffe Coffee', 'Premium single-origin coffee from the Yirgacheffe region. Known for its bright, fruity flavor profile.', 899.00, 'https://images.pexels.com/photos/169505/pexels-photo-169505.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Coffee'), 50),
('Sidamo Coffee', 'Rich and full-bodied coffee from the Sidamo region with notes of chocolate and spice.', 749.00, 'https://images.pexels.com/photos/2258812/pexels-photo-2258812.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Coffee'), 45),
('Harrar Coffee', 'Unique dry-processed coffee from the Harrar region with wine-like characteristics.', 849.00, 'https://images.pexels.com/photos/1513912/pexels-photo-1513912.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Coffee'), 30),
('Habesha Kemis', 'Traditional Ethiopian cotton dress with intricate embroidery. Perfect for special occasions.', 2500.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 15),
('Netela Shawl', 'Handwoven cotton shawl with beautiful edge designs. Versatile and elegant.', 1200.00, 'https://images.pexels.com/photos/7679498/pexels-photo-7679498.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Traditional Clothing'), 20),
('Ethiopian Cross Pendant', 'Handcrafted silver Ethiopian cross pendant with traditional design.', 1500.00, 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Handicrafts'), 25),
('Woven Basket (Mesob)', 'Colorful traditional Ethiopian basket perfect for serving injera or decoration.', 1800.00, 'https://images.pexels.com/photos/606545/pexels-photo-606545.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Handicrafts'), 10),
('Berbere Spice Mix', 'Authentic Ethiopian spice blend essential for doro wat and other traditional dishes.', 350.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Spices'), 100),
('Mitmita Spice', 'Fiery Ethiopian spice blend made with African bird pepper and cardamom.', 320.00, 'https://images.pexels.com/photos/1479416/pexels-photo-1479416.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Spices'), 80),
('Korerima (Ethiopian Cardamom)', 'Premium Ethiopian black cardamom for authentic Ethiopian cooking.', 450.00, 'https://images.pexels.com/photos/1111318/pexels-photo-1111318.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Spices'), 60),
('Leather Messenger Bag', 'Handcrafted Ethiopian leather messenger bag with adjustable strap.', 3200.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Leather Goods'), 12),
('Leather Belt', 'Premium quality leather belt with traditional designs.', 650.00, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400', (SELECT id FROM categories WHERE name = 'Leather Goods'), 40);
