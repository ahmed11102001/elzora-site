import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { cormorant, inter } from "../fonts";
import "../globals.css";
import { getAdminLang } from "@/admin/i18n/server";
import { dirOf } from "@/admin/i18n/lang";

// Root layout of the dashboard (a second root layout next to app/[lang]/layout.tsx). It is only ever
// reached through the admin host, and it is never indexed.
export const metadata: Metadata = {
  title: { default: "ELZORA Dashboard", template: "%s | ELZORA Dashboard" },
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

// <html lang dir> depends on the language cookie, so this layout cannot be prerendered into a static
// shell. The dashboard is private and dynamic anyway: let it block. This is a second root layout, so the
// public site keeps its static-shell validation.
export const instant = false;

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getAdminLang();
  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${inter.variable} ${cormorant.variable}`}
      style={{ colorScheme: "light" }}
    >
      <body
        className={`min-h-dvh bg-[#f7f4ee] text-ink ${lang === "ar" ? "font-[Tahoma,'Segoe_UI',system-ui,sans-serif]" : ""}`}
      >
        <Suspense fallback={<p className="p-8 text-sm text-ink/60">Loading…</p>}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}
