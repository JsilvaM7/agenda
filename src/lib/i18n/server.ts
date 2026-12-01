import { headers } from "next/headers";
import { parseAcceptLanguage, type AppLocale } from "./types";

/** Detects the visitor's preferred locale from the incoming request headers. */
export async function getRequestLocale(): Promise<AppLocale> {
  const headerStore = await headers();
  return parseAcceptLanguage(headerStore.get("accept-language"));
}
