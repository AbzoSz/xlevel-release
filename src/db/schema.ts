import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";

const now = sql`(unixepoch() * 1000)`;
const created = () => integer("created_at", { mode: "timestamp_ms" }).notNull().default(now);
const updated = () => integer("updated_at", { mode: "timestamp_ms" }).notNull().default(now);

/* ---------- auth (Better Auth's core tables) ---------- */

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: created(),
  updatedAt: updated(),
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: created(),
    updatedAt: updated(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text("scope"),
    password: text("password"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  createdAt: created(),
  updatedAt: updated(),
});

/* ---------- store ---------- */

/** One row per user, created by a trigger when the user signs up (see the migration). */
export const profiles = sqliteTable(
  "profiles",
  {
    id: text("id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
    fullName: text("full_name"),
    phone: text("phone"),
    role: text("role", { enum: ["customer", "admin"] }).notNull().default("customer"),
    createdAt: created(),
  },
  (t) => [check("profiles_role", sql`${t.role} in ('customer', 'admin')`)],
);

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull().default(""),
  parentId: integer("parent_id").references((): AnySQLiteColumn => categories.id, { onDelete: "set null" }),
  sortOrder: integer("sort_order").notNull().default(0),
});

/**
 * `specs` is one flat object: the store's display specs by label ("GPU", "Form Factor") in order, plus the camelCase
 * keys /build checks read (socket, memoryType, lengthMm, …); see src/lib/specs.ts.
 */
export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey().$defaultFn(() => `p_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`),
    sku: text("sku").notNull().unique(),
    slug: text("slug").notNull().unique(),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    /** sub-category slugs within the department */
    subcategories: text("subcategories", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    brand: text("brand").notNull().default(""),
    /** what tells two otherwise-identical products apart: "RTX 4060 / 16GB", "DDR5", "235mm" */
    variant: text("variant").notNull().default(""),
    /** brand + name + variant, normalised (src/lib/match-key.ts): how imports and the admin form find a product */
    matchKey: text("match_key"),
    nameEn: text("name_en").notNull(),
    nameAr: text("name_ar").notNull().default(""),
    summaryEn: text("summary_en").notNull().default(""),
    summaryAr: text("summary_ar").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    descriptionAr: text("description_ar").notNull().default(""),
    priceEgp: integer("price_egp").notNull(),
    compareAtPriceEgp: integer("compare_at_price_egp"),
    stock: integer("stock").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    badges: text("badges", { mode: "json" }).$type<("new" | "bestseller")[]>().notNull().default(sql`'[]'`),
    specs: text("specs", { mode: "json" }).$type<Record<string, string>>().notNull().default(sql`'{}'`),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index("products_category_idx").on(t.categoryId), uniqueIndex("products_match_key_idx").on(t.matchKey), check("products_stock", sql`${t.stock} >= 0`)],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    /** relative to storage/product-images, served at /media/product-images/<path> */
    storagePath: text("storage_path").notNull(),
    /** SHA-256 of the stored file: identical images share one file */
    sha256: text("sha256"),
    altEn: text("alt_en").notNull().default(""),
    altAr: text("alt_ar").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPrimary: integer("is_primary", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [index("product_images_product_idx").on(t.productId), index("product_images_sha_idx").on(t.sha256)],
);

export const carts = sqliteTable("carts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique().references(() => user.id, { onDelete: "cascade" }),
  updatedAt: updated(),
});

export const cartItems = sqliteTable(
  "cart_items",
  {
    cartId: integer("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
  },
  (t) => [primaryKey({ columns: [t.cartId, t.productId] }), check("cart_items_qty", sql`${t.quantity} > 0`)],
);

/** slot → the parts in it, by product id */
export type BuildParts = Record<string, { productId: string; qty: number }[]>;

export const savedBuilds = sqliteTable(
  "saved_builds",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    parts: text("parts", { mode: "json" }).$type<BuildParts>().notNull(),
    totalEgp: integer("total_egp").notNull(),
    createdAt: created(),
  },
  (t) => [index("saved_builds_user_idx").on(t.userId)],
);

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderNumber: text("order_number").notNull().unique(),
    userId: text("user_id").notNull().references(() => user.id),
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("pending"),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    city: text("city").notNull(),
    notes: text("notes").notNull().default(""),
    paymentMethod: text("payment_method", { enum: ["cash_on_delivery"] }).notNull().default("cash_on_delivery"),
    subtotalEgp: integer("subtotal_egp").notNull(),
    totalEgp: integer("total_egp").notNull(),
    buildId: integer("build_id").references(() => savedBuilds.id, { onDelete: "set null" }),
    /** the builder's parts when the order came from "Add build to cart" */
    buildParts: text("build_parts", { mode: "json" }).$type<BuildParts>(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_status_idx").on(t.status),
    check("orders_status", sql`${t.status} in ('pending','confirmed','processing','shipped','delivered','cancelled')`),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null" }),
    sku: text("sku").notNull(),
    nameSnapshot: text("name_snapshot").notNull(),
    priceEgp: integer("price_egp").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const QUOTE_STATUSES = ["new", "contacted", "closed"] as const;

export const quoteRequests = sqliteTable("quote_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  buildParts: text("build_parts", { mode: "json" }).$type<BuildParts>(),
  totalEgp: integer("total_egp"),
  name: text("name").notNull().default(""),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull().default(""),
  message: text("message").notNull().default(""),
  status: text("status", { enum: QUOTE_STATUSES }).notNull().default("new"),
  createdAt: created(),
});

export const STOCK_REASONS = ["initial", "import", "order", "order_cancelled", "manual_adjust"] as const;
export type StockReason = (typeof STOCK_REASONS)[number];

/** Every change to products.stock, written in the same transaction as the change (src/lib/stock.ts). */
export const stockMovements = sqliteTable(
  "stock_movements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    /** + in, − out */
    change: integer("change").notNull(),
    reason: text("reason", { enum: STOCK_REASONS }).notNull(),
    /** the order number, or the import id */
    reference: text("reference"),
    adminUserId: text("admin_user_id").references(() => user.id, { onDelete: "set null" }),
    note: text("note").notNull().default(""),
    createdAt: created(),
  },
  (t) => [
    index("stock_movements_product_idx").on(t.productId, t.createdAt),
    check("stock_movements_reason", sql`${t.reason} in ('initial','import','order','order_cancelled','manual_adjust')`),
  ],
);

/* ---------- site settings ---------- */

/**
 * Store-wide settings the admin changes from /admin/appearance, one row per key (src/lib/site-settings.ts).
 * product_backdrop_dark / product_backdrop_light: a path under the product photo storage, e.g. backdrops/<sha>.webp.
 */
export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: updated(),
});
