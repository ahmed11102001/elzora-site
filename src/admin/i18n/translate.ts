import { AR } from "./ar";
import type { AdminLang } from "./lang";

export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

const fill = (text: string, vars?: Vars) =>
  vars
    ? text.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m))
    : text;

/** English text in, text in the chosen language out. Unknown text falls back to English, never to nothing. */
export function translate(lang: AdminLang, text: string, vars?: Vars): string {
  return fill(lang === "ar" ? (AR[text] ?? text) : text, vars);
}

export const makeT =
  (lang: AdminLang): T =>
  (text, vars) =>
    translate(lang, text, vars);
