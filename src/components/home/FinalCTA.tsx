import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Check } from "@/components/ui/icons";
import { Photo } from "@/components/ui/Photo";
import { plannerPath } from "@/lib/routes";

type FinalCTAProps = {
  lang: Locale;
  dict: Dictionary;
  /** Set only when NEXT_PUBLIC_WHATSAPP_NUMBER is configured. */
  whatsappUrl: string | null;
};

// Closing call to action before the footer: one big photo (hot-air balloons at sunrise), centred
// words, the same button as the hero, and the three promises. It fades into the deep indigo of the
// footer below. Leads to the trip planner, like the header and hero.
export function FinalCTA({ lang, dict, whatsappUrl }: FinalCTAProps) {
  const t = dict.home.finalCta;
  const promises = [dict.hero.trust.reply, dict.hero.trust.free, dict.hero.trust.noCommitment];

  return (
    <section
      aria-labelledby="final-cta-title"
      className="dark-zone relative isolate overflow-hidden py-24 text-center sm:py-40"
    >
      <Photo
        id="luxor-balloons"
        alt=""
        sizes="100vw"
        className="absolute inset-0 -z-20"
        imgClassName="object-[50%_45%]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-t from-surface-2 via-surface-2/70 to-surface-2/30"
      />

      <Container className="flex flex-col items-center">
        <p className="mb-4 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
          {t.eyebrow}
        </p>
        <h2
          id="final-cta-title"
          className="max-w-3xl font-display text-5xl leading-[1.05] font-semibold text-balance sm:text-7xl"
        >
          {t.title}
        </h2>
        <p className="mt-5 max-w-xl text-lg text-fg/90 sm:text-xl">{t.text}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button href={plannerPath(lang)}>{dict.hero.primaryCta}</Button>
          {whatsappUrl && (
            <Button href={whatsappUrl} variant="ghost">
              {dict.cta.whatsapp}
            </Button>
          )}
        </div>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-1.5 text-sm text-fg/85">
          {promises.map((label) => (
            <li key={label} className="flex items-center gap-1.5">
              <Check className="size-4 shrink-0 text-accent" />
              {label}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
