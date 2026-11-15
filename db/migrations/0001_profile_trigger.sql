-- Every new user gets a profile (role 'customer'); the name from sign-up becomes full_name.
CREATE TRIGGER IF NOT EXISTS user_profile_after_insert AFTER INSERT ON `user`
BEGIN
  INSERT OR IGNORE INTO `profiles` (`id`, `full_name`) VALUES (NEW.`id`, NEW.`name`);
END;
--> statement-breakpoint
-- updated_at on products follows every change
CREATE TRIGGER IF NOT EXISTS products_touch_updated_at AFTER UPDATE ON `products`
WHEN NEW.`updated_at` = OLD.`updated_at`
BEGIN
  UPDATE `products` SET `updated_at` = (unixepoch() * 1000) WHERE `id` = NEW.`id`;
END;
