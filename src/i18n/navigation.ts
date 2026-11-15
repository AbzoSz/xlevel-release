import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/** Locale-aware Link, router and pathname: hrefs are written without the language and get /en or /ar added. */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
