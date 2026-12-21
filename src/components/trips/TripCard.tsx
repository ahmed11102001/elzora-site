import Link from "next/link";
import type { TripView } from "@/content/trips-public";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { Clock } from "@/components/ui/icons";
import { Photo } from "@/components/ui/Photo";
import { Skeleton } from "@/components/ui/Skeleton";
import { RequestTripButton } from "./QuickRequest";

/** What a card needs from a trip. A full TripView satisfies it, and so does the slimmer shape the shop sends to the browser. */
export type CardTrip = Pick<
  TripView,
  "id" | "slug" | "title" | "summary" | "durationDays" | "priceFromEUR" | "destinationIds" | "image"
>;

type TripCardProps = {
  trip: CardTrip;
  lang: Locale;
  labels: Dictionary["trips"];
  /** Link to the trip page. */
  href: string;
  /** Destination names by id: the card names where the trip goes. */
  places?: { id: string; name: string }[];
  /** First card of a list: its photo loads right away. */
  priority?: boolean;
};

const sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw";

// A store card: photo, what it is, where it goes, "from" price and one clear action. The title link is
// stretched over the whole card, so the card opens the trip; the request button sits above that link and
// opens the quick request (a dialog when the page has one, the trip's form otherwise).
export function TripCard({ trip, lang, labels, href, places, priority = false }: TripCardProps) {
  const c = labels.card;
  const days = `${trip.durationDays} ${trip.durationDays === 1 ? labels.day : labels.days}`;
  const price = trip.priceFromEUR ? `€${trip.priceFromEUR.toLocaleString(lang)}` : null;
  const visited = places
    ? trip.destinationIds.flatMap((id) => places.find((place) => place.id === id)?.name ?? [])
    : [];

  return (
    <article className="group/card relative flex h-full flex-col overflow-hidden rounded-2xl border border-fg/10 bg-card shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-xl hover:shadow-fg/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-indigo to-teal/30">
        {trip.image && (
          <Photo
            id={trip.image.photoId}
            alt={trip.image.alt}
            sizes={sizes}
            priority={priority}
            className="absolute inset-0 h-full"
            imgClassName="transition-transform duration-700 ease-out group-hover/card:scale-[1.05] motion-reduce:transition-none"
          />
        )}
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold text-fg shadow-sm backdrop-blur">
          <Clock className="size-3.5 text-accent" />
          {days}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        {visited.length > 0 && (
          <p className="truncate text-xs font-medium tracking-wide text-accent uppercase">
            {visited.join(" · ")}
          </p>
        )}
        <h3 className="font-display text-2xl leading-[1.1] font-semibold text-balance">
          <Link href={href} className="after:absolute after:inset-0 after:z-0 after:content-['']">
            {trip.title}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-fg/75">{trip.summary}</p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-fg/10 pt-4">
          <div>
            {price ? (
              <>
                <p className="text-xs text-fg/70">{labels.from}</p>
                <p className="font-display text-3xl leading-none font-semibold tabular-nums">
                  {price}
                </p>
                <p className="mt-1 text-xs text-fg/65">{c.perPerson}</p>
              </>
            ) : (
              <p className="font-display text-xl leading-none font-semibold">
                {labels.priceOnRequest}
              </p>
            )}
          </div>
          <RequestTripButton
            slug={trip.slug}
            title={trip.title}
            fallbackHref={`${href}#request`}
            className="relative z-10 cursor-pointer rounded-full bg-accent px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-on-accent transition-colors hover:bg-accent-strong"
          >
            {c.request}
          </RequestTripButton>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-fg/65">
          <Clock className="size-3.5" />
          {c.reply}
        </p>
      </div>
    </article>
  );
}

// Same shape as TripCard, shown while CMS data loads.
export function TripCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-fg/10 bg-card"
      aria-hidden
    >
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/5" />
        <div className="mt-4 flex items-end justify-between border-t border-fg/10 pt-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-32 rounded-full" />
        </div>
      </div>
    </div>
  );
}
