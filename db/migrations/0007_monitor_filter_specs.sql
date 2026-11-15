WITH monitor_specs(sku, brand, specs) AS (
 VALUES
  ('0120010201', 'ASUS', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120010221', 'ASUS', '{"Size": "27 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120060051', 'AOC', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120010191', 'ASUS', '{"Resolution": "2560 x 1440 (QHD)", "Curvature": "Curved", "Size": "27 inch", "Panel": "Fast VA"}'),
  ('0120010171', 'ASUS', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120020131', 'MSI', '{"Size": "27 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120110021', 'Dell', '{"Size": "27 inch", "Panel": "IPS", "Resolution": "1920 x 1080 (FHD)"}'),
  ('0120020221', 'MSI', '{"Size": "26.5 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "QD-OLED"}'),
  ('0120010031', 'ASUS', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120020171', 'MSI', '{"Resolution": "1920 x 1080 (FHD)", "Panel": "IPS", "Size": "23.8 inch"}'),
  ('0120020181', 'MSI', '{"Size": "24.5 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120070071', 'Gigabyte', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "VA", "Curvature": "Curved"}'),
  ('0120020161', 'MSI', '{"Size": "21.45 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "VA"}'),
  ('0120030081', 'Samsung', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120010181', 'ASUS', '{"Size": "27 inch", "Resolution": "3840 x 2160 (4K UHD)", "Panel": "IPS"}'),
  ('0120010021', 'ASUS', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120010131', 'ASUS', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120080011', 'Cooler Master', '{"Size": "27 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120070051', 'Gigabyte', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120020101', 'MSI', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120100041', 'Lenovo', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120050071', 'Philips', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120010121', 'ASUS', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120130011', 'AIWA', '{"Size": "23.8 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "VA"}'),
  ('0120020201', 'MSI', '{"Size": "27 inch", "Resolution": "1920 x 1080 (FHD)", "Panel": "IPS"}'),
  ('0120010161', 'ASUS', '{"Size": "26.5 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "QD-OLED"}'),
  ('0120050041', 'Philips', '{"Size": "27 inch", "Resolution": "2560 x 1440 (QHD)", "Panel": "IPS"}'),
  ('0120110031', 'Dell', '{"Size": "23.8 inch", "Panel": "IPS", "Resolution": "1920 x 1080 (FHD)"}')
)
UPDATE products SET
 brand = CASE WHEN trim(products.brand) = '' THEN monitor_specs.brand ELSE products.brand END,
 specs = json_patch(monitor_specs.specs, products.specs)
FROM monitor_specs
WHERE products.sku = monitor_specs.sku
 AND products.category_id = (SELECT id FROM categories WHERE slug = 'monitors');
