import Link from "next/link";
import type { TripView } from "@/content/trips-public";
import type { Destination, TripStyle } from "@/content/schema";
import { localize } from "@/content/schema";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Chip } from "@/components/ui/Chip";
import { Container } from "@/components/ui/Container";
import { Check, Clock } from "@/components/ui/icons";
import { Photo } from "@/components/ui/Photo";
import { StickyTripBar } from "@/components/trips/StickyTripBar";
import { TripCard } from "@/components/trips/TripCard";
import { QuickRequestProvider, RequestTripButton } from "@/components/trips/QuickRequest";
import { absolutePhotoUrl } from "@/lib/media/uploaded";
import { routePath } from "@/lib/routes";
import { siteUrl } from "@/lib/site";
import { tripPublicPath } from "@/lib/trip-paths";

type Props = {
  trip: TripView;
  lang: Locale;
  dict: Dictionary;
  styles: TripStyle[];
  destinations: Destination[];
  related: TripView[];
  /** Preview of a saved draft: shows a banner, no structured data. */
  preview?: boolean;
};

const h2 = "font-display text-3xl font-semibold sm:text-4xl";

// One trip page, used by the public page and by the signed draft preview. Everything shown comes from the
// trip in this language only; no price or availability is promised unless a price was confirmed.
export function TripDetail({ trip, lang, dict, styles, destinations, related, preview }: Props) {
  const t = dict.trips;
  const d = t.detail;
  const days = `${trip.durationDays} ${trip.durationDays === 1 ? t.day : t.days}`;
  const price = trip.priceFromEUR
    ? `${t.from} €${trip.priceFromEUR.toLocaleString(lang)}`
    : t.priceOnRequest;
  const styleNames = trip.styleIds.flatMap((id) => {
    const style = styles.find((s) => s.id === id);
    return style ? [localize(style.title, lang)] : [];
  });
  const places = trip.destinationIds.flatMap((id) => {
    const place = destinations.find((x) => x.id === id);
    return place?.name[lang] ? [{ id, name: place.name[lang] as string }] : [];
  });
  const url = `${siteUrl}${tripPublicPath(lang, trip.slug)}`;

  const structuredImage = trip.image ? absolutePhotoUrl(trip.image.photoId, 1280, siteUrl) : null;
  const structured = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: trip.title,
    description: trip.summary,
    url,
    inLanguage: lang,
    ...(structuredImage ? { image: structuredImage } : {}),
    ...(trip.itinerary.length > 0
      ? {
          itinerary: {
            "@type": "ItemList",
            itemListElement: trip.itinerary.map((day) => ({
              "@type": "ListItem",
              position: day.day,
              name: day.title,
            })),
          },
        }
      : {}),
  };

  const page = (
    <article>
      {preview && (
        <aside
          role="status"
          className="sticky top-16 z-30 border-b border-accent/40 bg-accent/15 px-4 py-2 text-center text-sm text-fg backdrop-blur"
        >
          {d.previewBanner}{" "}
          {/* A form, not a link: <Link> would prefetch the route and end the preview by itself. */}
          <form action="/api/preview/exit" method="get" className="inline">
            <button type="submit" className="font-semibold underline hover:text-accent">
              {d.exitPreview}
            </button>
          </form>
        </aside>
      )}
      {!preview && <JsonLd data={structured} />}
      <Breadcrumbs
        label={d.breadcrumbs}
        items={[
          { label: d.home, href: `/${lang}` },
          { label: dict.nav.trips, href: routePath(lang, "trips") },
          { label: trip.title },
        ]}
      />

      <Container className="pt-6 sm:pt-8">
        <PhotoMosaic trip={trip} />
      </Container>

      <Container className="grid gap-10 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
        <div className="min-w-0 space-y-12 sm:space-y-16">
          <header>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Chip tone="neutral">
                <Clock className="size-3.5" />
                {days}
              </Chip>
              {styleNames.map((name) => (
                <Chip key={name}>{name}</Chip>
              ))}
            </div>
            <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
              {trip.title}
            </h1>
            {trip.subtitle && <p className="mt-3 text-xl text-accent">{trip.subtitle}</p>}
            <p className="mt-4 text-lg text-fg/85">{trip.summary}</p>
            {places.length > 0 && (
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg/80">
                <span className="text-xs font-semibold tracking-wider text-fg/70 uppercase">
                  {d.destinations}
                </span>
                {places.map((place) => (
                  <Link
                    key={place.id}
                    href={`${routePath(lang, "explore")}#${place.id}`}
                    className="font-medium underline decoration-accent/50 hover:text-accent"
                  >
                    {place.name}
                  </Link>
                ))}
              </p>
            )}
            {/* On phones the price and the button live in the bar fixed to the bottom of the screen. */}
            {!preview && (
              <div id="trip-hero-cta" className="mt-6 lg:hidden">
                <RequestTripButton
                  slug={trip.slug}
                  title={trip.title}
                  fallbackHref={`#request`}
                  className={ctaClass}
                >
                  {t.request.submit}
                </RequestTripButton>
              </div>
            )}
          </header>

          {trip.description && (
            <section aria-labelledby="overview">
              <h2 id="overview" className={h2}>
                {d.overview}
              </h2>
              <div className="mt-4 max-w-3xl space-y-4 text-fg/85">
                {trip.description.split(/\n{2,}/).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          )}

          {trip.highlights.length > 0 && (
            <section aria-labelledby="highlights">
              <h2 id="highlights" className={h2}>
                {d.highlights}
              </h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {trip.highlights.map((item) => (
                  <li key={item} className="flex gap-2 text-fg/85">
                    <Check className="mt-1 size-4 shrink-0 text-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {trip.itinerary.length > 0 && (
            <section aria-labelledby="itinerary">
              <h2 id="itinerary" className={h2}>
                {d.itinerary}
              </h2>
              <ol className="mt-6 space-y-3">
                {trip.itinerary.map((day) => (
                  <li
                    key={day.day}
                    className="flex gap-4 rounded-2xl border border-fg/10 bg-card p-4 sm:p-5"
                  >
                    <span
                      aria-hidden
                      className="flex size-11 shrink-0 flex-col items-center justify-center rounded-full bg-accent/10 text-accent"
                    >
                      <span className="text-[0.6rem] leading-none font-semibold tracking-wider uppercase">
                        {d.day}
                      </span>
                      <span className="font-display text-xl leading-none font-semibold">
                        {day.day}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl leading-tight font-semibold">
                        <span className="sr-only">
                          {d.day} {day.day}:{" "}
                        </span>
                        {day.title}
                      </h3>
                      <p className="mt-1 text-fg/85">{day.description}</p>
                      {day.highlights.length > 0 && (
                        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-fg/75 marker:text-accent">
                          {day.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(trip.inclusions.length > 0 || trip.exclusions.length > 0) && (
            <div className="grid gap-6 sm:grid-cols-2">
              {trip.inclusions.length > 0 && (
                <section
                  aria-labelledby="included"
                  className="rounded-2xl border border-fg/10 bg-card p-5"
                >
                  <h2 id="included" className="font-display text-2xl font-semibold">
                    {d.included}
                  </h2>
                  <ul className="mt-4 space-y-2 text-fg/85">
                    {trip.inclusions.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Check className="mt-1 size-4 shrink-0 text-accent" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {trip.exclusions.length > 0 && (
                <section
                  aria-labelledby="not-included"
                  className="rounded-2xl border border-fg/10 p-5"
                >
                  <h2 id="not-included" className="font-display text-2xl font-semibold">
                    {d.notIncluded}
                  </h2>
                  <ul className="mt-4 list-disc space-y-2 pl-5 text-fg/75 marker:text-fg/40">
                    {trip.exclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {mosaicRest(trip).length > 0 && (
            <section aria-labelledby="gallery">
              <h2 id="gallery" className={h2}>
                {d.gallery}
              </h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {mosaicRest(trip).map((image) => (
                  <li key={image.photoId}>
                    <Photo
                      id={image.photoId}
                      alt={image.alt}
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="aspect-[4/3] rounded-xl"
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside aria-label={d.price} className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-fg/10 bg-card p-6 shadow-sm">
            {trip.priceFromEUR ? (
              <>
                <p className="text-sm text-fg/70">{t.from}</p>
                <p className="font-display text-5xl leading-none font-semibold tabular-nums">
                  €{trip.priceFromEUR.toLocaleString(lang)}
                </p>
                <p className="mt-2 text-sm text-fg/70">
                  {t.card.perPerson} · {t.card.startingPrice}
                </p>
              </>
            ) : (
              <p className="font-display text-3xl font-semibold">{t.priceOnRequest}</p>
            )}
            <p className="mt-4 text-sm text-fg/70">{trip.priceNote || d.priceNoteDefault}</p>
            {!preview && (
              <>
                <RequestTripButton
                  slug={trip.slug}
                  title={trip.title}
                  fallbackHref="#request"
                  className={`${ctaClass} mt-5 hidden w-full lg:inline-flex`}
                >
                  {t.request.submit}
                </RequestTripButton>
                <ul className="mt-5 space-y-2 text-sm text-fg/85">
                  {[t.request.pointReply, t.request.pointFree].map((point) => (
                    <li key={point} className="flex gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                      {point}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
      </Container>

      {!preview && (
        <StickyTripBar
          slug={trip.slug}
          title={trip.title}
          price={price}
          perPerson={trip.priceFromEUR ? t.card.perPerson : null}
          label={t.request.submit}
        />
      )}

      {related.length > 0 && (
        <Container className="pb-16 sm:pb-24">
          <section aria-labelledby="related">
            <h2 id="related" className={h2}>
              {d.related}
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {related.map((other) => (
                <li key={other.id}>
                  <TripCard
                    trip={other}
                    lang={lang}
                    labels={t}
                    href={routePath(lang, "trips", `/${other.slug}`)}
                  />
                </li>
              ))}
            </ul>
          </section>
        </Container>
      )}
    </article>
  );

  if (preview) return page;
  return (
    <QuickRequestProvider
      lang={lang}
      planner={dict.planner}
      trips={t}
      closeLabel={dict.common.close}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined}
      hashTarget={{ slug: trip.slug, title: trip.title }}
    >
      {page}
    </QuickRequestProvider>
  );
}

const ctaClass =
  "inline-flex cursor-pointer items-center justify-center rounded-full bg-accent px-6 py-3.5 text-base font-semibold whitespace-nowrap text-on-accent transition-colors hover:bg-accent-strong";

type Shot = { photoId: TripView["gallery"][number]["photoId"]; alt: string };

// The main photo first, then the gallery without a repeat of it.
const allPhotos = (trip: TripView): Shot[] => {
  const rest = trip.gallery.filter((photo) => photo.photoId !== trip.image?.photoId);
  return trip.image ? [trip.image, ...rest] : rest;
};
// How many small photos sit beside the main one: 4, 2 or none, so the grid never has a hole.
const thumbCount = (trip: TripView) => {
  const others = allPhotos(trip).length - 1;
  return others >= 4 ? 4 : others >= 2 ? 2 : 0;
};
/** The photos that did not fit the mosaic. They are listed lower on the page. */
const mosaicRest = (trip: TripView): Shot[] => allPhotos(trip).slice(1 + thumbCount(trip));

// One large photo with up to four small ones beside it (a row under it on phones).
function PhotoMosaic({ trip }: { trip: TripView }) {
  const photos = allPhotos(trip);
  if (photos.length === 0) return null;
  const [main, ...others] = photos;
  const thumbs = others.slice(0, thumbCount(trip));
  const thumbSpan = thumbs.length === 2 ? "col-span-2" : "col-span-1";
  return (
    <div
      className={`grid grid-cols-4 gap-2 sm:gap-3 ${
        thumbs.length > 0 ? "lg:h-[30rem] lg:grid-rows-2" : ""
      }`}
    >
      <Photo
        id={main.photoId}
        alt={main.alt}
        sizes={thumbs.length > 0 ? "(min-width: 1024px) 50vw, 100vw" : "100vw"}
        priority
        className={`col-span-4 aspect-[4/3] rounded-2xl ${
          thumbs.length > 0 ? "lg:col-span-2 lg:row-span-2 lg:aspect-auto" : "sm:aspect-[21/9]"
        }`}
      />
      {thumbs.map((photo) => (
        <Photo
          key={photo.photoId}
          id={photo.photoId}
          alt={photo.alt}
          sizes="(min-width: 1024px) 25vw, 25vw"
          className={`${thumbSpan} aspect-[4/3] rounded-xl lg:aspect-auto`}
        />
      ))}
    </div>
  );
}

/** Up to three other trips that share a style or a destination with this one. */
export function relatedTrips(trip: TripView, all: TripView[]): TripView[] {
  const score = (other: TripView) =>
    other.styleIds.filter((s) => trip.styleIds.includes(s)).length +
    other.destinationIds.filter((x) => trip.destinationIds.includes(x)).length;
  return all
    .filter((other) => other.id !== trip.id && score(other) > 0)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 3);
}
