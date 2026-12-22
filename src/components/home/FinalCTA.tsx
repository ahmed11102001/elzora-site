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

// Closing call to action before the footer: a terracotta block, words beside a small stack of photos.
// Leads to the trip planner, like the header and hero.
export function FinalCTA({ lang, dict, whatsappUrl }: FinalCTAProps) {
  const t = dict.home.finalCta;
  const promises = [dict.hero.trust.reply, dict.hero.trust.free, dict.hero.trust.noCommitment];

  return (
    <section
      aria-labelledby="final-cta-title"
      className="terra-zone overflow-hidden bg-surface py-16 sm:py-24"
    >
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start">
          <p className="mb-4 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {t.eyebrow}
          </p>
          <h2
            id="final-cta-title"
            className="max-w-3xl font-display text-5xl leading-[1.05] text-balance sm:text-6xl"
          >
            {t.title}
          </h2>
          <p className="mt-5 max-w-xl text-lg text-fg/90 sm:text-xl">{t.text}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button href={plannerPath(lang)}>{dict.hero.primaryCta}</Button>
            {whatsappUrl && (
              <Button href={whatsappUrl} variant="ghost">
                {dict.cta.whatsapp}
              </Button>
            )}
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-fg/85">
            {promises.map((label) => (
              <li key={label} className="flex items-center gap-1.5">
                <Check className="size-4 shrink-0 text-accent" />
                {label}
              </li>
            ))}
          </ul>
        </div>
        {/* Two photos fanned out behind the main one, so only their edges show. */}
        <div className="relative isolate mx-4 my-6 h-72 sm:mx-8 sm:h-96">
          <Photo
            id="abu-simbel"
            alt=""
            sizes="(min-width: 1024px) 45vw, 90vw"
            className="absolute inset-0 -translate-x-4 -translate-y-6 -rotate-6 rounded-lg border-4 border-fg/80 sm:-translate-x-8"
          />
          <Photo
            id="aswan-nile"
            alt=""
            sizes="(min-width: 1024px) 45vw, 90vw"
            className="absolute inset-0 translate-x-4 translate-y-6 rotate-5 rounded-lg border-4 border-fg/80 sm:translate-x-8"
          />
          <Photo
            id="luxor-balloons"
            alt=""
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="absolute inset-0 rounded-lg border-4 border-fg shadow-2xl"
          />
        </div>
      </Container>
    </section>
  );
}
