import { isDevPreview } from "@/content";
import { localize, type Review, type Trip } from "@/content/schema";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/Container";
import { Star } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { publicReviews, ratingSummary } from "./home-data";

type ReviewsSectionProps = { lang: Locale; dict: Dictionary; reviews: Review[]; trips: Trip[] };

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="flex gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={cn("size-4", i < rating ? "fill-gold text-gold" : "text-fg/30")} />
      ))}
    </div>
  );
}

// Development only (never rendered in production): marks where the reviews will go. It is
// deliberately not styled like a testimonial, so it cannot be mistaken for a real review.
function ReviewsDevPlaceholder() {
  return (
    <section
      id="reviews"
      aria-label="Reviews (development placeholder)"
      className="bg-surface-2 py-16"
    >
      <Container>
        <div className="rounded-2xl border border-dashed border-accent/50 p-8 text-center">
          <p className="text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            Development preview only
          </p>
          <p className="mt-3 text-fg/80">
            Reviews section: no published, verified reviews exist yet. This block is hidden in
            production, where the section renders nothing until real reviews are added.
          </p>
        </div>
      </Container>
    </section>
  );
}

// Real travelers only. With no published, verified review the section renders nothing (no empty
// cards, no placeholder that could suggest customers who do not exist). The review schema has no
// photo field, so traveler photos are not shown.
export function ReviewsSection({ lang, dict, reviews, trips }: ReviewsSectionProps) {
  const list = publicReviews(reviews);
  if (list.length === 0) return isDevPreview ? <ReviewsDevPlaceholder /> : null;

  const t = dict.home.reviews;
  const summary = ratingSummary(list);
  const regionNames = new Intl.DisplayNames([lang], { type: "region" });
  const dateFormat = new Intl.DateTimeFormat(lang, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const countryName = (code: string) => {
    try {
      return regionNames.of(code.toUpperCase()) ?? code;
    } catch {
      return code;
    }
  };
  const tripTitle = (id?: string) => {
    const trip = id ? trips.find((candidate) => candidate.id === id) : undefined;
    return trip ? localize(trip.title, lang) : null;
  };

  const meta = (review: Review) => {
    const trip = tripTitle(review.tripId);
    return {
      place: countryName(review.country),
      trip,
      when: dateFormat.format(new Date(`${review.date}T00:00:00Z`)),
      stars: t.starsLabel.replace("{rating}", String(review.rating)),
    };
  };

  // Five card shapes, cycled by position, so neighbouring cards never look alike.
  const renderCard = (review: Review, index: number) => {
    const m = meta(review);
    const text = localize(review.text, lang);
    const initial = review.author.charAt(0).toUpperCase();
    const variant = index % 5;
    const base = "relative shrink-0 whitespace-normal transition-transform duration-500";

    if (variant === 0) {
      // Postcard: a stamp with the country code, a slight tilt.
      return (
        <figure
          className={cn(
            base,
            "w-[21rem] -rotate-1 rounded-sm border border-fg/10 bg-card p-7 shadow-[0_18px_40px_-24px_rgba(27,42,99,0.45)] hover:rotate-0",
          )}
        >
          <div className="absolute end-5 top-5 flex size-14 -rotate-3 flex-col items-center justify-center border-2 border-dashed border-accent/60 text-accent">
            <span className="font-display text-xl leading-none font-semibold">
              {review.country.toUpperCase()}
            </span>
            <span className="mt-0.5 text-[0.55rem] tracking-[0.2em] uppercase">Egypt</span>
          </div>
          <Stars rating={review.rating} label={m.stars} />
          <blockquote className="mt-5 pe-14 font-display text-xl leading-snug text-fg/90">
            {text}
          </blockquote>
          <figcaption className="mt-6 border-t border-fg/10 pt-4 text-sm text-fg/70">
            <span className="font-semibold text-fg">{review.author}</span>, {m.place}
            {m.trip && <span className="block">{m.trip}</span>}
          </figcaption>
        </figure>
      );
    }

    if (variant === 1) {
      // Night card: deep indigo with an oversized gold quotation mark.
      return (
        <figure
          className={cn(
            base,
            "dark-zone w-[22rem] overflow-hidden rounded-3xl bg-deep p-8 hover:-translate-y-1",
          )}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute end-4 -top-6 font-display text-[9rem] leading-none text-accent/25"
          >
            &rdquo;
          </span>
          <Stars rating={review.rating} label={m.stars} />
          <blockquote className="relative mt-5 font-display text-2xl leading-snug text-fg">
            {text}
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3 text-sm text-fg/70">
            <span className="flex size-10 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-on-accent">
              {initial}
            </span>
            <span>
              <span className="block font-semibold text-fg">{review.author}</span>
              {m.place} · {m.when}
            </span>
          </figcaption>
        </figure>
      );
    }

    if (variant === 2) {
      // Ticket: big rating on a tear-off stub, dashed perforation.
      return (
        <figure
          className={cn(
            base,
            "flex w-[25rem] overflow-hidden rounded-2xl border border-accent/30 bg-card hover:-translate-y-1",
          )}
        >
          <div className="flex w-24 shrink-0 flex-col items-center justify-center gap-1 bg-accent/10 text-accent">
            <span className="font-display text-5xl leading-none font-semibold">
              {review.rating}
            </span>
            <span className="text-[0.6rem] tracking-[0.25em] uppercase">/ 5</span>
            <Star className="mt-2 size-5 fill-accent" />
          </div>
          <div className="relative flex-1 border-s-2 border-dashed border-accent/40 p-6">
            <span
              aria-hidden
              className="absolute -start-[11px] -top-3 size-5 rounded-full bg-surface-2"
            />
            <span
              aria-hidden
              className="absolute -start-[11px] -bottom-3 size-5 rounded-full bg-surface-2"
            />
            <span className="sr-only">{m.stars}</span>
            <blockquote className="text-base leading-relaxed text-fg/90">{text}</blockquote>
            <figcaption className="mt-4 text-sm text-fg/70">
              <span className="font-semibold text-fg">{review.author}</span>, {m.place}
              <span className="block text-xs tracking-wide uppercase">{t.verified}</span>
            </figcaption>
          </div>
        </figure>
      );
    }

    if (variant === 3) {
      // Niche: an arched top like a temple doorway, with a medallion.
      return (
        <figure
          className={cn(
            base,
            "w-[19rem] rounded-t-[10rem] rounded-b-2xl bg-gradient-to-b from-accent/15 to-card px-8 pt-10 pb-8 text-center hover:-translate-y-1",
          )}
        >
          <span className="mx-auto flex size-14 items-center justify-center rounded-full border-2 border-accent/60 font-display text-2xl font-semibold text-accent">
            {initial}
          </span>
          <div className="mt-4 flex justify-center">
            <Stars rating={review.rating} label={m.stars} />
          </div>
          <blockquote className="mt-4 text-base leading-relaxed text-fg/90">{text}</blockquote>
          <figcaption className="mt-5 text-sm text-fg/70">
            <span className="block font-semibold text-fg">{review.author}</span>
            {m.place}
            {m.trip && <span className="block">{m.trip}</span>}
          </figcaption>
        </figure>
      );
    }

    // Papyrus scroll: warm sand, a thick gold spine and italic display type.
    return (
      <figure
        className={cn(
          base,
          "w-[23rem] rotate-1 rounded-xl border-s-[6px] border-gold bg-sand p-7 text-indigo shadow-[0_18px_40px_-26px_rgba(27,42,99,0.5)] hover:rotate-0",
        )}
      >
        <div className="flex items-center justify-between">
          <Stars rating={review.rating} label={m.stars} />
          <span className="text-[0.65rem] tracking-[0.2em] uppercase opacity-70">{m.when}</span>
        </div>
        <blockquote className="mt-4 font-display text-xl leading-snug italic">{text}</blockquote>
        <figcaption className="mt-5 text-sm opacity-80">
          <span className="font-semibold">{review.author}</span>, {m.place}
        </figcaption>
      </figure>
    );
  };

  // Two rows moving in opposite directions. Each half is repeated until it is wide enough to fill a
  // wide screen, then doubled for the seamless loop (the second copy is hidden from assistive tech).
  const rows = [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)].map(
    (row, rowIndex) => {
      const source = row.length > 0 ? row : list;
      const half = Array.from(
        { length: Math.max(1, Math.ceil(6 / source.length)) },
        () => source,
      ).flat();
      return { half, rowIndex };
    },
  );

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-title"
      className="overflow-hidden bg-surface-2 py-16 sm:py-24"
    >
      <Container>
        <header className="mb-10 max-w-2xl sm:mb-14">
          <p className="mb-3 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {t.eyebrow}
          </p>
          <h2
            id="reviews-title"
            className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl"
          >
            {t.title}
          </h2>
          {summary && (
            <p className="mt-4 text-lg text-fg/80">
              {t.summary
                .replace(
                  "{rating}",
                  summary.average.toLocaleString(lang, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  }),
                )
                .replace("{count}", summary.count.toLocaleString(lang))}
            </p>
          )}
        </header>
      </Container>

      <div className="mt-10 space-y-2 overflow-hidden sm:mt-14">
        {rows.map(({ half, rowIndex }) => (
          <div key={rowIndex} className="review-row overflow-hidden">
            <div
              className={cn(
                "review-track",
                rowIndex % 2 === 0 ? "review-track-left" : "review-track-right",
              )}
              style={{ animationDuration: `${half.length * (rowIndex % 2 === 0 ? 9 : 11)}s` }}
            >
              {[0, 1].map((copy) => (
                <div
                  key={copy}
                  aria-hidden={copy === 1 || undefined}
                  className={cn("flex gap-5", copy === 1 && "review-dup")}
                >
                  {half.map((review, i) => (
                    <div key={`${review.id}-${i}`} className="flex items-center">
                      {renderCard(review, i + rowIndex * 2)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
