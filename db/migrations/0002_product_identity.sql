ALTER TABLE `products` ADD `variant` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `products` ADD `match_key` text;--> statement-breakpoint
CREATE UNIQUE INDEX `products_match_key_idx` ON `products` (`match_key`);