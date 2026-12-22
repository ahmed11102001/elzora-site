"use client";

import { createContext, useContext, useMemo } from "react";
import type { AdminLang } from "./lang";
import { makeT, type T } from "./translate";

const Ctx = createContext<AdminLang>("en");

export function AdminI18nProvider({
  lang,
  children,
}: {
  lang: AdminLang;
  children: React.ReactNode;
}) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function useT(): T {
  const lang = useContext(Ctx);
  return useMemo(() => makeT(lang), [lang]);
}
