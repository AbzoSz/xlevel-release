import { categoryList } from "@/data/categories";
import type { Category } from "@/data/types";
import { categoryHref, productsIn, subcategoriesOf } from "./catalog";

export type MenuEntry = {
  slug: string;
  name: string;
  tagline: string;
  image: string;
  imageLight?: string;
  imageClassName?: string;
  href: string;
  count: number;
  subs: { slug: string; name: string; href: string; count: number }[];
};

export type MenuGroup = {
  id: string;
  label: string;
  /** the department a "shop all" link points to, when the group has one */
  all?: { name: string; tagline: string; href: string; count: number; image: string };
  entries: MenuEntry[];
};

const entry = (c: Category): MenuEntry => ({
  slug: c.slug,
  name: c.name,
  tagline: c.tagline,
  image: c.image,
  imageLight: c.imageLight,
  imageClassName: c.imageClassName,
  href: categoryHref(c.slug),
  count: productsIn(c.slug).length,
  subs: subcategoriesOf(c.slug).map((s) => ({ slug: s.slug, name: s.name, href: categoryHref(c.slug, s.slug), count: s.count })),
});

const pcComponents = () => categoryList.find((c) => c.slug === "pc-components")!;

/**
 * The main bar has four items. Component departments live only inside the PC Components mega menu,
 * and departments with nothing listed yet stay out of it (their pages still exist).
 */
export const getMenu = (): MenuGroup[] => [
  {
    id: "computers",
    label: "PCs & Laptops",
    entries: categoryList.filter((c) => c.group === "computers").map(entry),
  },
  {
    id: "components",
    label: "PC Components",
    all: {
      name: pcComponents().name,
      tagline: pcComponents().tagline,
      href: categoryHref("pc-components"),
      count: productsIn("pc-components").length,
      image: pcComponents().image,
    },
    entries: categoryList
      .filter((c) => c.group === "components" && c.slug !== "pc-components")
      .map(entry)
      .filter((e) => e.count > 0),
  },
  {
    id: "setup",
    label: "Setup",
    entries: categoryList.filter((c) => c.group === "setup").map(entry),
  },
];

export { menuLinks } from "./menu-links";
