import type { AppLocale } from "@/lib/i18n/types";

export interface LocalePricingConfig {
  currency: "BRL" | "USD" | "EUR";
  unitCents: number;
  unitFormatted: string;
}

const LOCALE_PRICING: Record<AppLocale, LocalePricingConfig> = {
  pt: { currency: "BRL", unitCents: 20, unitFormatted: "R$ 0,20" },
  en: { currency: "USD", unitCents: 15, unitFormatted: "$0.15" },
  fr: { currency: "EUR", unitCents: 15, unitFormatted: "0,15 €" },
  es: { currency: "EUR", unitCents: 15, unitFormatted: "€0,15" },
  it: { currency: "EUR", unitCents: 15, unitFormatted: "€0,15" },
};

/** Default BRL booking price in cents for backend invoice storage. */
export const BOOKING_PRICE_CENTS = LOCALE_PRICING.pt.unitCents;

export const BOOKING_PRICE_FORMATTED = LOCALE_PRICING.pt.unitFormatted;

/** Returns pricing configuration (currency, unit cents, formatted label) for a locale. */
export function getPricingForLocale(locale: AppLocale): LocalePricingConfig {
  return LOCALE_PRICING[locale] ?? LOCALE_PRICING.pt;
}

/** Returns the localized formatted unit price per confirmed booking. */
export function getUnitBookingPriceFormatted(locale: AppLocale): string {
  return getPricingForLocale(locale).unitFormatted;
}

/** Calculates the total billing amount in cents for a number of bookings in the given locale. */
export function calculateBookingsAmountCents(
  bookingCount: number,
  locale: AppLocale = "pt"
): number {
  return bookingCount * getPricingForLocale(locale).unitCents;
}

/** Formats an integer amount in cents in BRL ("R$ 0,20"). */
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
