export type Spec = { label: string; value: string };

/** The values the /build compatibility checks read from a product (where benchmarks.ts has none). */
export type BuildValues = {
  socket?: string;
  memoryType?: "DDR4" | "DDR5";
  memorySlots?: number;
  formFactor?: string;
  m2Slots?: number;
  lengthMm?: number;
  powerConnectors?: string;
  heightMm?: number;
  sockets?: string[];
  tdpW?: number;
  wattage?: number;
};

export type Product = {
  /** the database id (the old store's product id for imported products) */
  id: string;
  sku: string;
  slug: string;
  name: string;
  brand: string;
  /** the department page that lists it (a CategorySlug) */
  category: string;
  /** sub-category slugs within that department, derived from the spec sheet */
  subcategories: string[];
  /** EGP */
  price: number;
  /** EGP, only when the store lists a was-price */
  oldPrice?: number;
  /** first image is the main one */
  images: string[];
  /** alt text per image, same order as images (empty: use the product name) */
  alts?: { en: string; ar: string }[];
  specs: Spec[];
  /** compatibility values for /build */
  build: BuildValues;
  /** Arabic name, when it differs from the English one (only the product page shows it) */
  nameAr?: string;
  /** one-line summary and full description in each language; empty when the store has none in that language */
  summary: { en: string; ar: string };
  description: { en: string; ar: string };
  stock: "in-stock" | "low-stock" | "out-of-stock";
  /** units in stock (the cart never holds more); absent for products that don't come from the database */
  available?: number;
  badges: ("new" | "bestseller")[];
};

export type Subcategory = {
  slug: string;
  name: string;
};

export type Category = {
  slug: string;
  name: string;
  /** one line, used in menus and on cards */
  tagline: string;
  /** which menu it sits under */
  group: "computers" | "components" | "setup";
  image: string;
  /** a light-theme version of the image, where one exists (the renders of the X Level PC) */
  imageLight?: string;
  imageAlt: string;
  /** extra classes for the card image, e.g. to dim a shared render */
  imageClassName?: string;
  /** department pages whose products this page also lists (PC Components lists every component) */
  includes?: string[];
  subcategories?: Subcategory[];
};

/** A product as src/data/products.ts lists it: the seed's input (scripts/seed.ts), not what the site reads. */
export type SeedProduct = Omit<Product, "sku" | "build" | "nameAr" | "summary" | "description" | "stock" | "alts"> & {
  summary: string;
  description: string;
  stock: "in-stock" | "low-stock";
};
