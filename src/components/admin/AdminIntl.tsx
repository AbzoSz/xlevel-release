"use client";

import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";

/**
 * The admin's translations for its Client Components. The server flavour of NextIntlClientProvider would read the
 * store's request config (which needs the /en or /ar segment), so the admin passes everything in from here instead.
 */
export function AdminIntl({ locale, messages, children }: { locale: string; messages: AbstractIntlMessages; children: React.ReactNode }) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages} timeZone="Africa/Cairo">
      {children}
    </NextIntlClientProvider>
  );
}
