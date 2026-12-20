import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDestinationViews, getPublicTrips } from "@/content/public";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { plannerPath, routePath } from "@/lib/routes";
import { routeAlternates } from "@/lib/seo";
import { TripCard, TripCardSkeleton } from "@/components/trips/TripCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export async function generateMetadata({ params }: PageProps<"/[lang]/trips">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.trips.list.meta.title,
    description: dict.trips.list.meta.description,
    // A link from the journey (?destination=) only reorders the same page: it points at the plain list.
    alternates: routeAlternates(lang, "trips"),
  };
}

// The trips page is a short, curated gallery: every trip is on it, nothing to filter. A trip opens its
// own page, where the request form is. The scroll journey on the home page links here; with a
// destination it puts the trips that pass through it first (they are never hidden).
export default async function TripsPage({ params, searchParams }: PageProps<"/[lang]/trips">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const l = dict.trips.list;

  return (
    <>
      <Breadcrumbs
        label={dict.trips.detail.breadcrumbs}
        items={[{ label: dict.trips.detail.home, href: `/${lang}` }, { label: dict.nav.trips }]}
      />
      <Container>
        <header className="max-w-2xl pt-12 pb-10 sm:pt-16">
          <p className="mb-3 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {l.eyebrow}
          </p>
          <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-6xl">
            {l.title}
          </h1>
          <p className="mt-4 text-lg text-fg/80">{l.description}</p>
        </header>
      </Container>
      {/* The destination comes from the query string, which is only known per request. */}
      <Suspense fallback={<GallerySkeleton />}>
        <Gallery lang={lang} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function GallerySkeleton() {
  return (
    <section aria-hidden className="pb-16 sm:pb-24">
      <Container>
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <TripCardSkeleton key={i} />
          ))}
        </div>
      </Container>
    </section>
  );
}

async function Gallery({
  lang,
  searchParams,
}: {
  lang: Locale;
  searchParams: PageProps<"/[lang]/trips">["searchParams"];
}) {
  const dict = await getDictionary(lang);
  const l = dict.trips.list;
  const [all, places] = await Promise.all([getPublicTrips(lang), getDestinationViews(lang)]);

  if (all.length === 0) {
    return (
      <section className="pb-16 sm:pb-24">
        <Container>
          <div className="rounded-[1.25rem] border border-fg/15 p-8 text-center sm:p-12">
            <h2 className="font-display text-3xl font-semibold">{l.empty.title}</h2>
            <p className="mx-auto mt-3 max-w-xl text-fg/80">{l.empty.text}</p>
            <div className="mt-6">
              <Button href={plannerPath(lang)}>{dict.cta.plan}</Button>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  // Trips through a destination come first; the rest follow in the editor's order. Nothing is hidden.
  const query = await searchParams;
  const asked = Array.isArray(query.destination) ? query.destination[0] : query.destination;
  const place = places.find((p) => p.id === asked);
  const through = place ? all.filter((trip) => trip.destinationIds.includes(place.id)) : [];
  const ordered =
    through.length > 0 && through.length < all.length
      ? [...through, ...all.filter((trip) => !through.includes(trip))]
      : all;
  const note =
    place && through.length > 0 && through.length < all.length
      ? (through.length === 1 ? dict.journey.peek.one : dict.journey.peek.other)
          .replace("{count}", String(through.length))
          .replace("{place}", place.name)
      : null;
  const custom = dict.trips.shop.custom;

  return (
    <section aria-label={l.title} className="pb-16 sm:pb-24">
      <Container>
        {note && <p className="mb-8 text-lg font-medium text-fg/85">{note}</p>}
        <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {ordered.map((trip, index) => (
            <li key={trip.id} className={index === 0 && ordered.length >= 3 ? "lg:col-span-2" : ""}>
              <TripCard
                trip={trip}
                lang={lang}
                labels={dict.trips}
                href={routePath(lang, "trips", `/${trip.slug}`)}
                places={places}
              />
            </li>
          ))}
          <li>
            <div className="flex h-full min-h-[22rem] flex-col justify-between gap-8 rounded-[1.25rem] border border-dashed border-fg/35 p-7">
              <div>
                <h2 className="font-display text-3xl leading-tight font-semibold text-balance">
                  {custom.title}
                </h2>
                <p className="mt-3 text-fg/80">{custom.text}</p>
              </div>
              <Link
                href={plannerPath(lang)}
                className="inline-flex w-fit rounded-full bg-accent px-6 py-3 font-semibold text-on-accent transition-colors hover:bg-accent-strong"
              >
                {custom.button}
              </Link>
            </div>
          </li>
        </ul>
      </Container>
    </section>
  );
}
