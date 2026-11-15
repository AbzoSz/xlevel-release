/**
 * The store's contact details. Kept apart from site.ts (which reads the catalogue), so client components that only
 * need a phone number don't ship the whole product list.
 */
export const contact = {
  whatsapp: { label: "01020020444", href: "https://wa.me/201020020444" },
  phone: { label: "01050055501", href: "tel:+201050055501" },
  email: { label: "support@xlevelstores.com", href: "mailto:support@xlevelstores.com" },
  maps: "https://maps.app.goo.gl/y1zeNSvWAtahsaHu8?g_st=ic",
  facebook: { label: "xlevelstores", href: "https://m.facebook.com/xlevelstores" },
  instagram: { label: "xlevelstores", href: "https://www.instagram.com/xlevelstores" },
  tiktok: { label: "@xlevelstores", href: "https://www.tiktok.com/@xlevelstores" },
};

export const quoteUrl = contact.whatsapp.href;
