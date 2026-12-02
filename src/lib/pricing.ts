import type { AppLocale } from "@/lib/i18n/types";

export interface LocalePricingConfig {
  currency: "BRL" | "USD" | "EUR";
  unitCents: number;
  unitFormatted: string;
}

const FREE_LABELS: Record<AppLocale, string> = {
  pt: "Grátis",
  en: "Free",
  fr: "Gratuit",
  es: "Gratis",
  it: "Gratuito",
};

const LOCALE_PRICING: Record<AppLocale, LocalePricingConfig> = {
  pt: { currency: "BRL", unitCents: 0, unitFormatted: FREE_LABELS.pt },
  en: { currency: "USD", unitCents: 0, unitFormatted: FREE_LABELS.en },
  fr: { currency: "EUR", unitCents: 0, unitFormatted: FREE_LABELS.fr },
  es: { currency: "EUR", unitCents: 0, unitFormatted: FREE_LABELS.es },
  it: { currency: "EUR", unitCents: 0, unitFormatted: FREE_LABELS.it },
};

/** Booking price in cents (app is 100% free). */
export const BOOKING_PRICE_CENTS = 0;

export const BOOKING_PRICE_FORMATTED = FREE_LABELS.pt;

/** Returns pricing configuration (free across all locales). */
export function getPricingForLocale(locale: AppLocale): LocalePricingConfig {
  return LOCALE_PRICING[locale] ?? LOCALE_PRICING.pt;
}

/** Returns the localized formatted unit label per confirmed booking ("Grátis" / "Free" / etc.). */
export function getUnitBookingPriceFormatted(locale: AppLocale): string {
  return getPricingForLocale(locale).unitFormatted;
}

/** Calculates the total billing amount in cents (always 0 since the app is free). */
export function calculateBookingsAmountCents(
  bookingCount: number,
  locale: AppLocale = "pt"
): number {
  return bookingCount * getPricingForLocale(locale).unitCents;
}

/** Formats an integer amount in cents in BRL. */
export function formatBRLFromCents(cents: number): string {
  return formatCurrencyForLocale(cents, "pt");
}

/** Formats an integer amount in cents according to the given locale's currency. */
export function formatCurrencyForLocale(cents: number, locale: AppLocale): string {
  const value = cents / 100;
  if (locale === "en") {
    return `$${value.toFixed(2)}`;
  }
  const commaDecimal = value.toFixed(2).replace(".", ",");
  if (locale === "fr") {
    return `${commaDecimal} €`;
  }
  if (locale === "es" || locale === "it") {
    return `€${commaDecimal}`;
  }
  return `R$ ${commaDecimal}`;
}
