"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getMessages, type Messages } from "@/lib/i18n/dictionaries";
import {
  detectBrowserLocale,
  getDateFnsLocale,
  getDayPickerLocale,
  getHtmlLang,
  type AppLocale,
} from "@/lib/i18n/types";

interface I18nContextValue {
  locale: AppLocale;
  messages: Messages;
  dateLocale: ReturnType<typeof getDateFnsLocale>;
  dayPickerLocale: ReturnType<typeof getDayPickerLocale>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLocale = "pt",
  children,
}: {
  initialLocale?: AppLocale;
  children: React.ReactNode;
}) {
  const [locale, setLocale] = useState<AppLocale>(initialLocale);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const browserLocale = detectBrowserLocale();
      setLocale((prev) => (prev !== browserLocale ? browserLocale : prev));
      document.documentElement.lang = getHtmlLang(browserLocale);
    });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      messages: getMessages(locale),
      dateLocale: getDateFnsLocale(locale),
      dayPickerLocale: getDayPickerLocale(locale),
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Accesses current locale, localized dictionary, and date-fns/DayPicker locales. */
export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: "pt",
      messages: getMessages("pt"),
      dateLocale: getDateFnsLocale("pt"),
      dayPickerLocale: getDayPickerLocale("pt"),
    };
  }
  return ctx;
}
