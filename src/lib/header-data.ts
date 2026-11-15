import { productCount } from "./catalog";
import { getMenu } from "./navigation";

/**
 * What the header shows that comes from the catalogue: worked out on the server and handed to the (client) header as
 * plain data, so the product list itself never ships to the browser with every page.
 */
export function headerData() {
  return {
    menu: getMenu(),
    productCount,
  };
}

export type HeaderData = ReturnType<typeof headerData>;
