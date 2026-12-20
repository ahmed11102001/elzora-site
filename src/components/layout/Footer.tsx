import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { routePath, plannerPath, type RouteKey } from "@/lib/routes";
import { siteName, whatsappNumber } from "@/lib/site";
import { CookieSettingsButton } from "@/components/consent/CookieSettingsButton";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { trackingEnabled } from "@/lib/analytics/config";

const browse: { key: "trips" | "destinations" | "about" | "contact"; route: RouteKey }[] = [
  { key: "trips", route: "trips" },
  { key: "destinations", route: "destinations" },
  { key: "about", route: "about" },
  { key: "contact", route: "contact" },
];
const legal: { key: "privacy" | "terms" | "cookies"; route: RouteKey }[] = [
  { key: "privacy", route: "privacy" },
  { key: "terms", route: "terms" },
  { key: "cookies", route: "cookies" },
];

// Deep indigo, so it continues the dark closing call to action above it without a seam. Brand and one
// button on the left, the two link lists in the middle, a short "questions?" block on the right.
export function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.footer;
  const linkClass = "text-fg/70 transition-colors hover:text-accent";
  const headingClass = "mb-4 text-xs font-semibold tracking-[0.25em] text-accent uppercase";
  const whatsappUrl = whatsappNumber ? `https://wa.me/${whatsappNumber}` : null;

  return (
    <footer className="dark-zone bg-surface-2 text-sm">
      <Container className="grid gap-10 pt-14 pb-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
        <div className="sm:col-span-2 lg:col-span-5">
          <p className="font-display text-3xl font-semibold tracking-[0.18em] text-fg">
            {siteName}
          </p>
          <p className="mt-3 max-w-sm text-base text-fg/75">{t.tagline}</p>
          <div className="mt-6">
            <Button href={plannerPath(lang)}>{dict.hero.primaryCta}</Button>
          </div>
        </div>

        <nav aria-label={t.browse} className="lg:col-span-2">
          <p className={headingClass}>{t.browse}</p>
          <ul className="space-y-3">
            {browse.map(({ key, route }) => (
              <li key={key}>
                <Link href={routePath(lang, route)} className={linkClass}>
                  {dict.nav[key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label={t.legal.label} className="lg:col-span-2">
          <p className={headingClass}>{t.legal.label}</p>
          <ul className="space-y-3">
            {legal.map(({ key, route }) => (
              <li key={key}>
                <Link href={routePath(lang, route)} className={linkClass}>
                  {t.legal[key]}
                </Link>
              </li>
            ))}
            {trackingEnabled && (
              <li>
                <CookieSettingsButton
                  label={t.cookieSettings}
                  className={`${linkClass} cursor-pointer`}
                />
              </li>
            )}
          </ul>
        </nav>

        <div className="sm:col-span-2 lg:col-span-3">
          <p className={headingClass}>{t.helpTitle}</p>
          <p className="text-fg/75">{t.helpText}</p>
          <ul className="mt-4 space-y-3">
            <li>
              <Link href={routePath(lang, "contact")} className={linkClass}>
                {t.helpLink}
              </Link>
            </li>
            {whatsappUrl && (
              <li>
                <a href={whatsappUrl} className={linkClass}>
                  {dict.cta.whatsapp}
                </a>
              </li>
            )}
          </ul>
        </div>
      </Container>

      <div className="border-t border-fg/10 pb-[env(safe-area-inset-bottom)]">
        <Container className="py-6 text-fg/60">
          <p>
            © {siteName}. {t.rights}
          </p>
        </Container>
      </div>
    </footer>
  );
}
