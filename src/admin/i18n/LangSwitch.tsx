"use client";

import { useTransition } from "react";
import { setAdminLang } from "./actions";
import { useLang } from "./client";

// EN | العربية. Both names are always written in their own language.
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const [pending, start] = useTransition();
  const item = (code: "en" | "ar", label: string) => (
    <button
      type="button"
      lang={code}
      disabled={pending}
      aria-pressed={lang === code}
      onClick={() => lang !== code && start(() => void setAdminLang(code))}
      className={`min-h-9 flex-1 rounded-md px-3 text-sm font-semibold ${
        lang === code ? "bg-gold text-ink" : "text-sand/80 hover:text-gold"
      }`}
    >
      {label}
    </button>
  );
  return (
    <div
      role="group"
      aria-label="Language / اللغة"
      className={`flex gap-1 rounded-lg border border-white/20 p-1 ${className}`}
    >
      {item("en", "English")}
      {item("ar", "العربية")}
    </div>
  );
}
