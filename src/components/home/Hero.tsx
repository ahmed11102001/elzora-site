import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Check } from "@/components/ui/icons";
import { plannerPath, routePath } from "@/lib/routes";
import { HeroTiles } from "./HeroTiles";

// Interests offered as one-tap chips. Each opens the trip planner with that interest preselected
// (see TripPlanner). The keys are the planner's own interest keys.
const CHIPS = ["history", "nile", "redsea", "family", "romantic"] as const;

// The first screen. A full-bleed wall of drifting photo cards (HeroTiles, pure CSS) behind the message;
// a dark fade on the text side keeps the words readable. No client JavaScript. The 6rem is the header
// (4rem) plus the trust ticker (2rem), so the hero fills what is left of the first screen.
export function Hero({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.hero;
  const planner = plannerPath(lang);
  const trust = [t.trust.reply, t.trust.free, t.trust.noCommitment];

  return (
    <section
      aria-labelledby="hero-title"
      className="dark-zone relative isolate flex min-h-[calc(100svh-6rem-env(safe-area-inset-top,0px))] items-end overflow-hidden sm:items-center"
    >
      <HeroTiles />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 max-sm:bg-surface-2/80 sm:bg-linear-to-r sm:from-surface-2 sm:via-surface-2/85 sm:to-surface-2/10"
      />

      <Container className="py-8 sm:py-16">
        <div className="max-w-xl">
          <p className="mb-3 text-xs font-semibold tracking-[0.25em] text-accent uppercase">
            {t.eyebrow}
          </p>
          <h1
            id="hero-title"
            className="font-display text-4xl leading-[1.05] font-semibold text-balance sm:text-5xl lg:text-6xl"
          >
            {t.title}
          </h1>
          <p className="mt-4 text-base text-fg/90 sm:text-lg">{t.subtitle}</p>

          <p className="mt-6 mb-2 text-sm text-fg/80">{t.interestsLabel}</p>
          <ul className="flex flex-wrap gap-2">
            {CHIPS.map((key) => (
              <li key={key}>
                <Link
                  href={`${planner}?interest=${key}`}
                  className="inline-flex rounded-full border border-fg/40 px-3.5 py-1.5 text-sm text-fg transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
                >
                  {t.interests[key]}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button href={planner}>{t.primaryCta}</Button>
            <Button href={routePath(lang, "trips")} variant="ghost">
              {t.tripsCta}
            </Button>
          </div>

          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-fg/85">
            {trust.map((label) => (
              <li key={label} className="flex items-center gap-1.5">
                <Check className="size-4 shrink-0 text-accent" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
