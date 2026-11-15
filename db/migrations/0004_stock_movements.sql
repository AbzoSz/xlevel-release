CREATE TABLE `stock_movements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`product_id` text NOT NULL,
	`change` integer NOT NULL,
	`reason` text NOT NULL,
	`reference` text,
	`admin_user_id` text,
	`note` text DEFAULT '' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`admin_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "stock_movements_reason" CHECK("stock_movements"."reason" in ('initial','import','order','order_cancelled','manual_adjust'))
);
--> statement-breakpoint
CREATE INDEX `stock_movements_product_idx` ON `stock_movements` (`product_id`,`created_at`);--> statement-breakpoint
-- the stock already on hand when tracking starts
INSERT INTO `stock_movements` (`product_id`, `change`, `reason`, `note`)
SELECT `id`, `stock`, 'initial', 'stock on hand when inventory tracking started' FROM `products` WHERE `stock` > 0;
