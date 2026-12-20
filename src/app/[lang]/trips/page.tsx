import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTripStyles } from "@/content";
import { localize } from "@/content/schema";
import { getDestinationViews, getPublicTrips } from "@/content/public";
import { parseFilter } from "@/content/trips-public";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { BUDGETS, type Budget } from "@/lib/leads/options";
import { plannerPath, routePath } from "@/lib/routes";
import { routeAlternates } from "@/lib/seo";
import { ROUTE_ORDER } from "@/components/trips/route";
import { parseSort } from "@/components/trips/shop-state";
import { TripCard, TripCardSkeleton } from "@/components/trips/TripCard";
import { TripShop, type ShopItem } from "@/components/trips/TripShop";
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
    // Filtered views are not separate pages for search engines: they all point at the plain list.
    alternates: routeAlternates(lang, "trips"),
  };
}

// The trips page is the shop: every trip, filters, and a way to ask for one that is not listed. The scroll
// journey that introduces Egypt lives on the home page and links here, filtered to a destination.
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
      {/* The filters live in the query string, which is only known per request. */}
      <Suspense fallback={<ShopSkeleton />}>
        <Shop lang={lang} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function ShopSkeleton() {
  return (
    <section aria-hidden>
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

async function Shop({
  lang,
  searchParams,
}: {
  lang: Locale;
  searchParams: PageProps<"/[lang]/trips">["searchParams"];
}) {
  const dict = await getDictionary(lang);
  const l = dict.trips.list;
  const [all, styles, places] = await Promise.all([
    getPublicTrips(lang),
    getTripStyles(),
    getDestinationViews(lang),
  ]);

  if (all.length === 0) {
    return (
      <section className="py-16 sm:py-24">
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

  // Only offer choices that exist among the visible trips. Destinations follow the route, north to south.
  const usedStyles = styles.filter((s) => all.some((t) => t.styleIds.includes(s.id)));
  const usedPlaces = ROUTE_ORDER.flatMap((id) => {
    const place = places.find((p) => p.id === id);
    return place && all.some((t) => t.destinationIds.includes(id)) ? [place] : [];
  });
  const usedBudgets = BUDGETS.filter((b): b is Exclude<Budget, "unsure"> => b !== "unsure").filter(
    (b) => all.some((t) => t.budgetCategory === b),
  );
  const query = await searchParams;
  const filter = parseFilter(query, {
    styles: usedStyles.map((s) => s.id),
    destinations: usedPlaces.map((p) => p.id),
    budgets: usedBudgets,
  });
  const sort = parseSort(Array.isArray(query.sort) ? query.sort[0] : query.sort);

  const items: ShopItem[] = all.map((trip) => ({
    id: trip.id,
    meta: {
      styleIds: trip.styleIds,
      destinationIds: trip.destinationIds,
      durationDays: trip.durationDays,
      budgetCategory: trip.budgetCategory,
      priceFromEUR: trip.priceFromEUR,
    },
    node: (
      <TripCard
        trip={trip}
        lang={lang}
        labels={dict.trips}
        href={routePath(lang, "trips", `/${trip.slug}`)}
        places={places}
      />
    ),
  }));

  return (
    <div className="pb-16 sm:pb-24">
      <TripShop
        items={items}
        labels={dict.trips}
        places={usedPlaces.map((p) => ({ value: p.id, label: p.name }))}
        styles={usedStyles.map((s) => ({ value: s.id, label: localize(s.title, lang) }))}
        budgets={usedBudgets.map((b) => ({ value: b, label: l.filters.budgets[b] }))}
        initialFilter={filter}
        initialSort={sort}
        basePath={routePath(lang, "trips")}
        plannerHref={plannerPath(lang)}
      />
    </div>
  );
}
