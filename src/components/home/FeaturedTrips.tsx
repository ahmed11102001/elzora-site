import Link from "next/link";
import type { TripView } from "@/content/trips-public";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { TripCard, TripCardSkeleton } from "@/components/trips/TripCard";
import { Button } from "@/components/ui/Button";
import { plannerPath, routePath } from "@/lib/routes";
import { Container } from "@/components/ui/Container";
import { QuickRequestProvider } from "@/components/trips/QuickRequest";
import { FEATURED_TRIPS_LIMIT, featuredTrips } from "./home-data";

type FeaturedTripsProps = {
  lang: Locale;
  dict: Dictionary;
  trips: TripView[];
  /** Destination names by id, for the route on each card. */
  places?: { id: string; name: string }[];
  /** Trip styles that have at least one trip: each is a shortcut into the filtered shop. */
  styles?: { id: string; name: string }[];
};

// A row you swipe on phones (each card snaps), a three-column grid from the tablet size up.
const gridClassName =
  "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden";

// The one trips section of the home page: a few trips, and the way into the whole shop. Each card links
// to its trip page.
export function FeaturedTrips({ lang, dict, trips, places, styles = [] }: FeaturedTripsProps) {
  const featured = featuredTrips(trips);
  if (featured.length === 0) return null;
  const t = dict.home.trips;

  return (
    <section
      id="trips"
      aria-labelledby="trips-title"
      className="dark-zone bg-surface py-16 sm:py-24"
    >
      <Container>
        <header className="mb-10 max-w-2xl sm:mb-14">
          <p className="mb-3 text-xs font-semibold tracking-[0.3em] text-accent uppercase">
            {t.eyebrow}
          </p>
          <h2
            id="trips-title"
            className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl"
          >
            {t.title}
          </h2>
          <p className="mt-4 text-lg text-fg/80">{t.description}</p>
        </header>

        {styles.length > 0 && (
          <nav
            aria-label={t.browse}
            className="-mx-4 mb-6 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
          >
            <span className="mr-1 shrink-0 text-sm font-medium whitespace-nowrap text-fg/70">
              {t.browse}
            </span>
            {styles.map((style) => (
              <Link
                key={style.id}
                href={`${routePath(lang, "trips")}?style=${encodeURIComponent(style.id)}`}
                className="shrink-0 rounded-full border border-fg/20 bg-card px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors hover:border-accent hover:text-accent"
              >
                {style.name}
              </Link>
            ))}
          </nav>
        )}

        <QuickRequestProvider
          lang={lang}
          planner={dict.planner}
          trips={dict.trips}
          closeLabel={dict.common.close}
          turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined}
        >
          <ul className={gridClassName}>
            {featured.map((trip) => (
              <li
                key={trip.id}
                id={`trip-${trip.id}`}
                className="w-[82%] shrink-0 snap-start sm:w-auto"
              >
                <TripCard
                  trip={trip}
                  lang={lang}
                  labels={dict.trips}
                  href={routePath(lang, "trips", `/${trip.slug}`)}
                  places={places}
                />
              </li>
            ))}
          </ul>
        </QuickRequestProvider>

        <div className="mt-10 flex justify-center sm:mt-14">
          <Button href={routePath(lang, "trips")} variant="ghost">
            {dict.trips.shop.seeAll}
          </Button>
          <Button href={plannerPath(lang)} className="ml-3">
            {dict.cta.plan}
          </Button>
        </div>
      </Container>
    </section>
  );
}

// Same grid as FeaturedTrips, for a loading state once the trips come from a remote CMS.
export function FeaturedTripsSkeleton() {
  return (
    <div className={gridClassName} aria-hidden>
      {Array.from({ length: FEATURED_TRIPS_LIMIT }, (_, i) => (
        <div key={i} className="w-[82%] shrink-0 snap-start sm:w-auto">
          <TripCardSkeleton />
        </div>
      ))}
    </div>
  );
}
