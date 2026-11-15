INSERT INTO categories (slug, name_en, name_ar, sort_order)
VALUES ('mobile-phones', 'Mobile Phones', 'الموبايلات', 16)
ON CONFLICT (slug) DO NOTHING;
--> statement-breakpoint
UPDATE products
SET category_id = (SELECT id FROM categories WHERE slug = 'mobile-phones')
WHERE sku = '0180010011';
--> statement-breakpoint
UPDATE products
SET subcategories = json_insert(subcategories, '$[#]', 'laptop-spare-parts')
WHERE sku IN ('0110020051', '0110020061')
  AND NOT EXISTS (
    SELECT 1 FROM json_each(products.subcategories) WHERE value = 'laptop-spare-parts'
  );
