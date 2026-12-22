export const locales = ["en", "de", "es"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value);

export const localeLabels: Record<Locale, { short: string; full: string }> = {
  en: { short: "EN", full: "English" },
  de: { short: "DE", full: "Deutsch" },
  es: { short: "ES", full: "Español" },
};

// Trip content is written in these languages only (dashboard and database). Other locales show English.
export type ContentLocale = "en" | "de";
export const contentLocale = (locale: Locale): ContentLocale => (locale === "de" ? "de" : "en");
export const contentLocales = ["en", "de"] as const;
