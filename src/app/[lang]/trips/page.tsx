import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTripStyles } from "@/content";
import { localize } from "@/content/schema";
import { getDestinationViews, getPublicTrips } from "@/content/public";
import { DURATION_FILTERS, SORTS } from "@/content/trip-filter";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { plannerPath } from "@/lib/routes";
import { routeAlternates } from "@/lib/seo";
import { QuickRequestProvider } from "@/components/trips/QuickRequest";
import { TripCardSkeleton } from "@/components/trips/TripCard";
import { TripsShop, type ShopFilter } from "@/components/trips/TripsShop";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Check } from "@/components/ui/icons";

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

// The trips page is the shop: every trip as a compact card, with filters and sorting on top. A card opens
// its trip page, or the quick request dialog. The home page journey links here with ?destination=, which
// opens the shop with that destination already chosen (one click on "All" clears it).
export default async function TripsPage({ params, searchParams }: PageProps<"/[lang]/trips">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const l = dict.trips.list;
  const trust = [dict.hero.trust.reply, dict.hero.trust.free, dict.hero.trust.noCommitment];

  return (
    <>
      <Breadcrumbs
        label={dict.trips.detail.breadcrumbs}
        items={[{ label: dict.trips.detail.home, href: `/${lang}` }, { label: dict.nav.trips }]}
      />
      <Container>
        <header className="max-w-3xl pt-6 pb-6 sm:pt-10 sm:pb-8">
          <p className="mb-2 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {l.eyebrow}
          </p>
          <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            {l.title}
          </h1>
          <p className="mt-3 text-lg text-fg/80">{l.description}</p>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm font-medium text-fg/85">
            {trust.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="size-4 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </header>
      </Container>
      {/* The initial filter comes from the query string, which is only known per request. */}
      <Suspense fallback={<GallerySkeleton />}>
        <Gallery lang={lang} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function GallerySkeleton() {
  return (
    <section aria-hidden className="py-10 sm:py-12">
      <Container>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <TripCardSkeleton key={i} />
          ))}
        </div>
      </Container>
    </section>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function Gallery({
  lang,
  searchParams,
}: {
  lang: Locale;
  searchParams: PageProps<"/[lang]/trips">["searchParams"];
}) {
  const dict = await getDictionary(lang);
  const l = dict.trips.list;
  const [all, places, styles] = await Promise.all([
    getPublicTrips(lang),
    getDestinationViews(lang),
    getTripStyles(),
  ]);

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

  const shopStyles = styles.flatMap((style) =>
    style.title[lang] ? [{ id: style.id, name: localize(style.title, lang) }] : [],
  );
  const shopPlaces = places.map((place) => ({ id: place.id, name: place.name }));

  // Unknown values in the address are dropped, never trusted.
  const query = await searchParams;
  const style = first(query.style);
  const destination = first(query.destination);
  const duration = first(query.duration);
  const sort = first(query.sort);
  const initial: ShopFilter = {
    style: shopStyles.some((s) => s.id === style) ? (style as string) : "",
    destination: shopPlaces.some((p) => p.id === destination) ? (destination as string) : "",
    duration: DURATION_FILTERS.find((d) => d === duration) ?? "",
    sort: SORTS.find((s) => s === sort) ?? "recommended",
  };

  return (
    <QuickRequestProvider
      lang={lang}
      planner={dict.planner}
      trips={dict.trips}
      closeLabel={dict.common.close}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined}
    >
      <TripsShop
        lang={lang}
        labels={dict.trips}
        trips={all.map((trip) => ({
          id: trip.id,
          slug: trip.slug,
          title: trip.title,
          summary: trip.summary,
          durationDays: trip.durationDays,
          priceFromEUR: trip.priceFromEUR,
          styleIds: trip.styleIds,
          destinationIds: trip.destinationIds,
          image: trip.image,
          gallery: trip.gallery,
        }))}
        styles={shopStyles}
        places={shopPlaces}
        initial={initial}
      />
    </QuickRequestProvider>
  );
}
