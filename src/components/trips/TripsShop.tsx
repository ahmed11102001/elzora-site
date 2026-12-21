"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DURATION_FILTERS,
  SORTS,
  durationBucket,
  type DurationFilter,
  type Sort,
} from "@/content/trip-filter";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { plannerPath, routePath } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { TripCard, type CardTrip } from "./TripCard";

export type ShopTrip = CardTrip & { styleIds: string[] };

export type ShopFilter = {
  style: string;
  duration: DurationFilter | "";
  destination: string;
  sort: Sort;
};

type Option = { id: string; name: string };

type Props = {
  lang: Locale;
  labels: Dictionary["trips"];
  trips: ShopTrip[];
  styles: Option[];
  places: Option[];
  initial: ShopFilter;
};

const selectClass =
  "w-full rounded-full border border-fg/20 bg-card py-2 pr-8 pl-4 text-sm font-medium text-fg focus:border-accent";

function sortTrips(trips: ShopTrip[], sort: Sort): ShopTrip[] {
  if (sort === "recommended") return trips;
  const byPrice = (a: ShopTrip, b: ShopTrip) =>
    // A trip without a confirmed price always goes last, whichever way the list is sorted.
    (a.priceFromEUR ?? Infinity) - (b.priceFromEUR ?? Infinity);
  const priced = trips.filter((t) => t.priceFromEUR !== null);
  const unpriced = trips.filter((t) => t.priceFromEUR === null);
  switch (sort) {
    case "priceAsc":
      return [...priced.sort(byPrice), ...unpriced];
    case "priceDesc":
      return [...priced.sort((a, b) => byPrice(b, a)), ...unpriced];
    case "durationAsc":
      return [...trips].sort((a, b) => a.durationDays - b.durationDays);
    default:
      return [...trips].sort((a, b) => b.durationDays - a.durationDays);
  }
}

// The trips page as a shop: filter chips and selects on top (they stay in view while scrolling), a grid of
// compact cards below. The catalog is small, so everything is filtered in the browser, instantly. The
// choice is written to the address (without a navigation), so a filtered view can be shared or reloaded.
export function TripsShop({ lang, labels, trips, styles, places, initial }: Props) {
  const l = labels.list;
  const f = l.filters;
  const [filter, setFilter] = useState<ShopFilter>(initial);
  // The cards animate in only after the visitor changes something, never on the first paint.
  const [touched, setTouched] = useState(false);
  const first = useRef(true);

  const update = (patch: Partial<ShopFilter>) => {
    setTouched(true);
    setFilter((current) => ({ ...current, ...patch }));
  };
  const active = filter.style !== "" || filter.duration !== "" || filter.destination !== "";

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const query = new URLSearchParams();
    if (filter.style) query.set("style", filter.style);
    if (filter.duration) query.set("duration", filter.duration);
    if (filter.destination) query.set("destination", filter.destination);
    if (filter.sort !== "recommended") query.set("sort", filter.sort);
    const text = query.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${text ? `?${text}` : ""}`,
    );
  }, [filter]);

  // Only offer a choice that leads somewhere: a style or destination no trip has is not listed.
  const usedStyles = useMemo(
    () => styles.filter((style) => trips.some((t) => t.styleIds.includes(style.id))),
    [styles, trips],
  );
  const usedPlaces = useMemo(
    () => places.filter((place) => trips.some((t) => t.destinationIds.includes(place.id))),
    [places, trips],
  );
  const durations = useMemo(
    () => DURATION_FILTERS.filter((d) => trips.some((t) => durationBucket(t.durationDays) === d)),
    [trips],
  );

  const shown = useMemo(
    () =>
      sortTrips(
        trips.filter(
          (t) =>
            (!filter.style || t.styleIds.includes(filter.style)) &&
            (!filter.destination || t.destinationIds.includes(filter.destination)) &&
            (!filter.duration || durationBucket(t.durationDays) === filter.duration),
        ),
        filter.sort,
      ),
    [trips, filter],
  );

  const count = (shown.length === 1 ? l.count.one : l.count.other).replace(
    "{count}",
    String(shown.length),
  );
  const clear = () => {
    setTouched(true);
    setFilter((current) => ({ ...current, style: "", duration: "", destination: "" }));
  };
  const chip = (selected: boolean) =>
    cn(
      "shrink-0 cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
      selected
        ? "border-accent bg-accent text-on-accent"
        : "border-fg/20 bg-card text-fg hover:border-accent hover:text-accent",
    );

  return (
    <>
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 border-y border-fg/10 bg-surface/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div
            role="group"
            aria-label={f.style}
            className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
          >
            <button
              type="button"
              aria-pressed={filter.style === ""}
              onClick={() => update({ style: "" })}
              className={chip(filter.style === "")}
            >
              {f.all}
            </button>
            {usedStyles.map((style) => (
              <button
                key={style.id}
                type="button"
                aria-pressed={filter.style === style.id}
                onClick={() => update({ style: filter.style === style.id ? "" : style.id })}
                className={chip(filter.style === style.id)}
              >
                {style.name}
              </button>
            ))}
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2 lg:w-[22rem]">
            <label>
              <span className="sr-only">{f.destination}</span>
              <select
                value={filter.destination}
                onChange={(event) => update({ destination: event.target.value })}
                className={selectClass}
              >
                <option value="">{f.destination}</option>
                {usedPlaces.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">{f.duration}</span>
              <select
                value={filter.duration}
                onChange={(event) =>
                  update({ duration: event.target.value as DurationFilter | "" })
                }
                className={selectClass}
              >
                <option value="">{f.duration}</option>
                {durations.map((value) => (
                  <option key={value} value={value}>
                    {f.durations[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <section aria-label={l.title} className="py-8 sm:py-10">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <p
              aria-live="polite"
              className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg/80"
            >
              <span className="font-medium">{count}</span>
              {active && (
                <button
                  type="button"
                  onClick={clear}
                  className="cursor-pointer font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
                >
                  {f.clear}
                </button>
              )}
            </p>
            <label className="flex shrink-0 items-center gap-2 text-sm text-fg/80">
              <span className="hidden sm:inline">{f.sort}</span>
              <select
                value={filter.sort}
                onChange={(event) => update({ sort: event.target.value as Sort })}
                aria-label={f.sort}
                className="rounded-full border border-fg/20 bg-card py-2 pr-8 pl-4 text-sm font-medium text-fg focus:border-accent"
              >
                {SORTS.map((value) => (
                  <option key={value} value={value}>
                    {f.sorts[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {shown.length === 0 ? (
            <div className="rounded-2xl border border-fg/15 bg-card p-8 text-center sm:p-12">
              <h2 className="font-display text-3xl font-semibold">{l.emptyFiltered.title}</h2>
              <p className="mx-auto mt-3 max-w-xl text-fg/80">{l.emptyFiltered.text}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={clear}
                  className="cursor-pointer rounded-full border border-fg/40 px-6 py-3 font-semibold hover:border-accent hover:text-accent"
                >
                  {f.clear}
                </button>
                <Link
                  href={plannerPath(lang)}
                  className="rounded-full bg-accent px-6 py-3 font-semibold text-on-accent hover:bg-accent-strong"
                >
                  {labels.shop.custom.button}
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {shown.map((trip, index) => (
                <li
                  key={trip.id}
                  className={touched ? "motion-safe:animate-shop-in" : undefined}
                  style={touched ? { animationDelay: `${Math.min(index, 8) * 45}ms` } : undefined}
                >
                  <TripCard
                    trip={trip}
                    lang={lang}
                    labels={labels}
                    href={routePath(lang, "trips", `/${trip.slug}`)}
                    places={places}
                    priority={index < 3 && !touched}
                  />
                </li>
              ))}
              <li>
                <div className="flex h-full min-h-72 flex-col justify-between gap-6 rounded-2xl border border-dashed border-fg/35 p-6">
                  <div>
                    <h2 className="font-display text-3xl leading-tight font-semibold text-balance">
                      {labels.shop.custom.title}
                    </h2>
                    <p className="mt-3 text-fg/80">{labels.shop.custom.text}</p>
                  </div>
                  <Link
                    href={plannerPath(lang)}
                    className="inline-flex w-fit rounded-full bg-accent px-6 py-3 font-semibold text-on-accent transition-colors hover:bg-accent-strong"
                  >
                    {labels.shop.custom.button}
                  </Link>
                </div>
              </li>
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
