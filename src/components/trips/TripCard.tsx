import Link from "next/link";
import type { TripView } from "@/content/trips-public";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Check, Clock } from "@/components/ui/icons";
import { Photo } from "@/components/ui/Photo";
import { Skeleton } from "@/components/ui/Skeleton";
import { plannerPath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { RouteStrip } from "./RouteStrip";
import { ROUTE_ORDER } from "./route";

type TripCardProps = {
  trip: TripView;
  lang: Locale;
  labels: Dictionary["trips"];
  /** Link to the trip page. Omit to render a card without links. */
  href?: string;
  /** Destination names by id. With them the card shows the route; without them it leaves the route out. */
  places?: { id: string; name: string }[];
  /** Always list the first highlights. By default only a wide card (two columns of the shop) shows them. */
  showHighlights?: boolean;
};

// A shop card: the picture first, then where it goes, what it is called and what it costs. The whole
// card opens the trip (the title link is stretched over it); "Request an offer" sits above that link and
// goes straight to the planner with the trip filled in. The card adapts to the width it is given
// (container query): a narrow slot is a column, a wide one puts the picture beside the text.
export function TripCard({
  trip,
  lang,
  labels,
  href,
  places,
  showHighlights = false,
}: TripCardProps) {
  const c = labels.card;
  const days = `${trip.durationDays} ${trip.durationDays === 1 ? labels.day : labels.days}`;
  const price = trip.priceFromEUR ? `€${trip.priceFromEUR.toLocaleString(lang)}` : null;
  const visited = places
    ? ROUTE_ORDER.flatMap((id) =>
        trip.destinationIds.includes(id) ? (places.find((p) => p.id === id)?.name ?? []) : [],
      )
    : [];
  const second = trip.gallery.find((photo) => photo.photoId !== trip.image?.photoId);
  const plan = `${plannerPath(lang)}?trip=${encodeURIComponent(trip.slug)}`;
  const sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";

  const title = href ? (
    <Link href={href} className="after:absolute after:inset-0 after:z-0 after:content-['']">
      {trip.title}
    </Link>
  ) : (
    trip.title
  );

  return (
    <article className="group/card @container relative flex h-full flex-col gap-5 @xl:grid @xl:grid-cols-[1.1fr_1fr] @xl:gap-8">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-indigo to-teal/30 @xl:aspect-auto @xl:min-h-[28rem]">
        {trip.image && (
          <Photo
            id={trip.image.photoId}
            alt={trip.image.alt}
            sizes={sizes}
            className="absolute inset-0 h-full transition-transform duration-700 ease-out group-hover/card:scale-[1.05] motion-reduce:transition-none"
          />
        )}
        {second && (
          // Only on devices that can hover, so phones never download it.
          <Photo
            id={second.photoId}
            alt=""
            sizes={sizes}
            className="absolute inset-0 hidden h-full opacity-0 transition-[opacity,transform] duration-700 ease-out group-hover/card:scale-[1.05] group-hover/card:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:block"
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1 text-xs font-medium text-fg backdrop-blur">
            <Check className="size-3.5 text-accent" />
            {c.verified}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1 text-xs font-medium text-fg backdrop-blur">
            <Clock className="size-3.5" />
            {days}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 @xl:py-2">
        {visited.length > 0 && (
          <p className="flex items-center gap-3 text-sm text-fg/75">
            <RouteStrip visits={trip.destinationIds} />
            <span className="sr-only">{c.routeLabel.replace("{places}", visited.join(", "))}</span>
            <span aria-hidden>{visited.join(", ")}</span>
          </p>
        )}
        <h3 className="font-display text-[1.7rem] leading-[1.1] font-semibold text-balance @xl:text-[2.6rem]">
          {title}
        </h3>
        <p className="line-clamp-2 text-fg/75 @xl:line-clamp-4 @xl:text-lg">{trip.summary}</p>
        {trip.highlights.length > 0 && (
          <ul
            className={cn(
              "space-y-2 text-sm text-fg/80",
              showHighlights ? "block" : "hidden @xl:block",
            )}
          >
            {trip.highlights.slice(0, 3).map((highlight) => (
              <li key={highlight} className="flex gap-2">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                {highlight}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex items-end justify-between gap-4 border-t border-fg/15 pt-4">
          <div>
            {price ? (
              <>
                <p className="text-sm text-fg/70">{labels.from}</p>
                <p className="font-display text-3xl leading-none font-semibold tabular-nums">
                  {price}{" "}
                  <span className="font-sans text-sm font-normal text-fg/70">{c.perPerson}</span>
                </p>
                <p className="mt-1.5 text-xs text-fg/65">{c.startingPrice}</p>
              </>
            ) : (
              <p className="font-display text-2xl leading-none font-semibold">
                {labels.priceOnRequest}
              </p>
            )}
          </div>
          {href && (
            <Link
              href={plan}
              className="relative z-10 rounded-full border border-fg/40 px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
            >
              {c.request}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

// Same shape as TripCard, shown while CMS data loads.
export function TripCardSkeleton() {
  return (
    <div className="flex h-full flex-col gap-5" aria-hidden>
      <Skeleton className="aspect-[4/5] rounded-[1.25rem]" />
      <div className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/5" />
        <div className="mt-4 flex items-end justify-between border-t border-fg/15 pt-4">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-32 rounded-full" />
        </div>
      </div>
    </div>
  );
}
