import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { plannerPath } from "@/lib/routes";

// Second section of the home page: what happens after the visitor taps "Get my offer". Three numbered
// steps joined by a dashed line on wide screens, a short note that "starting from" prices are not final
// prices, and one call to action. All copy lives in the dictionaries.
export function HowItWorks({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.how;

  return (
    <section id="how-it-works" aria-labelledby="how-title" className="bg-surface-2 py-16 sm:py-24">
      <Container>
        <header className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {t.eyebrow}
          </p>
          <h2
            id="how-title"
            className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl"
          >
            {t.title}
          </h2>
        </header>

        <ol className="relative mt-12 grid gap-10 sm:mt-16 md:grid-cols-3 md:gap-8">
          <div
            aria-hidden
            className="absolute top-7 right-[16.67%] left-[16.67%] hidden border-t border-dashed border-fg/30 md:block"
          />
          {t.steps.map((step, index) => (
            <li key={step.title} className="relative flex flex-col items-center text-center">
              <span
                aria-hidden
                className="relative grid size-14 place-items-center rounded-full bg-accent font-display text-2xl font-semibold text-on-accent"
              >
                {index + 1}
              </span>
              <h3 className="mt-5 font-display text-2xl font-semibold">{step.title}</h3>
              <p className="mt-2 max-w-xs text-fg/80">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="mx-auto mt-12 max-w-2xl rounded-2xl border border-fg/15 bg-card p-5 text-center sm:mt-16 sm:p-6">
          <p className="font-medium">{t.noteTitle}</p>
          <p className="mt-1 text-sm text-fg/80">{t.noteText}</p>
        </div>

        <div className="mt-10 flex justify-center">
          <Button href={plannerPath(lang)}>{t.cta}</Button>
        </div>
      </Container>
    </section>
  );
}
