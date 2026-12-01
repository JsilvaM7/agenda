"use client";

import { SessionProvider } from "next-auth/react";
import { ReactNode } from "react";
import { I18nProvider } from "@/components/I18nProvider";
import type { AppLocale } from "@/lib/i18n/types";

export function Providers({
  children,
  initialLocale = "pt",
}: {
  children: ReactNode;
  initialLocale?: AppLocale;
}) {
  return (
    <SessionProvider>
      <I18nProvider initialLocale={initialLocale}>{children}</I18nProvider>
    </SessionProvider>
  );
}
