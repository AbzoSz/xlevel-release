ALTER TABLE `product_images` ADD `sha256` text;--> statement-breakpoint
CREATE INDEX `product_images_sha_idx` ON `product_images` (`sha256`);