// Dashboard language. English is the source text in the code; Arabic comes from ar.ts. The choice lives in a
// cookie on the admin host, so it is the same on every page and survives sign-out.
export const ADMIN_LANGS = ["en", "ar"] as const;
export type AdminLang = (typeof ADMIN_LANGS)[number];
export const ADMIN_LANG_COOKIE = "elzora-admin-lang";

export const parseLang = (value: string | null | undefined): AdminLang =>
  value === "ar" ? "ar" : "en";

export const dirOf = (lang: AdminLang) => (lang === "ar" ? "rtl" : "ltr");
