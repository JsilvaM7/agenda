import { enUS, es, fr, it, ptBR } from "date-fns/locale";
import {
  enUS as dayPickerEn,
  es as dayPickerEs,
  fr as dayPickerFr,
  it as dayPickerIt,
  ptBR as dayPickerPt,
} from "react-day-picker/locale";

export type AppLocale = "pt" | "en" | "fr" | "es" | "it";

function matchLocaleTag(tag: string): AppLocale | null {
  const normalized = tag.trim().toLowerCase();
  if (normalized.startsWith("en")) return "en";
  if (normalized.startsWith("fr")) return "fr";
  if (normalized.startsWith("es")) return "es";
  if (normalized.startsWith("it")) return "it";
  if (normalized.startsWith("pt")) return "pt";
  return null;
}

/** Parses an HTTP Accept-Language header and selects PT, EN, FR, ES, or IT (defaults to PT). */
export function parseAcceptLanguage(headerValue: string | null | undefined): AppLocale {
  if (!headerValue) return "pt";

  const parsed = headerValue
    .split(",")
    .map((part, index) => {
      const [lang, qPart] = part.trim().split(";");
      const qMatch = qPart?.match(/q=([0-9.]+)/i);
      const q = qMatch ? parseFloat(qMatch[1]) : 1;
      return { lang: lang || "", q: Number.isNaN(q) ? 0 : q, index };
    })
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));

  for (const item of parsed) {
    const matched = matchLocaleTag(item.lang);
    if (matched) return matched;
  }

  return "pt";
}

/** Detects the preferred supported locale from the browser navigator languages. */
export function detectBrowserLocale(): AppLocale {
  if (typeof navigator === "undefined") return "pt";

  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
      ? [navigator.language]
      : [];

  for (const tag of candidates) {
    const matched = matchLocaleTag(tag);
    if (matched) return matched;
  }

  return "pt";
}

/** Maps AppLocale to HTML lang attribute value. */
export function getHtmlLang(locale: AppLocale): string {
  if (locale === "en") return "en";
  if (locale === "fr") return "fr";
  if (locale === "es") return "es";
  if (locale === "it") return "it";
  return "pt-BR";
}

/** Returns the corresponding date-fns locale object. */
export function getDateFnsLocale(locale: AppLocale) {
  if (locale === "en") return enUS;
  if (locale === "fr") return fr;
  if (locale === "es") return es;
  if (locale === "it") return it;
  return ptBR;
}

/** Returns the corresponding react-day-picker locale object. */
export function getDayPickerLocale(locale: AppLocale) {
  if (locale === "en") return dayPickerEn;
  if (locale === "fr") return dayPickerFr;
  if (locale === "es") return dayPickerEs;
  if (locale === "it") return dayPickerIt;
  return dayPickerPt;
}

/** Interpolates `{key}` placeholders in a translation template. */
export function formatMsg(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}
