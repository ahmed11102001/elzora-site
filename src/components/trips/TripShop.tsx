"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DURATION_FILTERS, type TripFilter } from "@/content/trip-filter";
import type { Dictionary } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils";
import { SHOP_ID } from "./route";
import {
  SHOP_QUERY_KEYS,
  SORTS,
  facetCounts,
  filterEntries,
  isFiltering,
  parseSort,
  sortEntries,
  toQuery,
  type ShopMeta,
  type Sort,
} from "./shop-state";

export type ShopItem = {
  id: string;
  meta: ShopMeta;
  /** The card, rendered on the server. The browser only decides which ones to show and in what order. */
  node: ReactNode;
};

type Option = { value: string; label: string };

type TripShopProps = {
  items: ShopItem[];
  labels: Dictionary["trips"];
  places: Option[];
  styles: Option[];
  budgets: Option[];
  initialFilter: TripFilter;
  initialSort: Sort;
  /** The path of the trips page, for the links that work without JavaScript. */
  basePath: string;
  plannerHref: string;
};

const selectClass =
  "rounded-full border border-fg/25 bg-surface px-4 py-2 text-sm text-fg focus:border-accent";

// The trip shop (the trips page). The server renders every card and the first state from the address; from there the
// browser filters and sorts instantly and keeps the address in sync (so a filtered view can be shared)
// without asking the server again. Every control is also a plain link or form, so with JavaScript off the
// same controls still work by loading the filtered page.
export function TripShop({
  items,
  labels,
  places,
  styles,
  budgets,
  initialFilter,
  initialSort,
  basePath,
  plannerHref,
}: TripShopProps) {
  const t = labels.shop;
  const f = labels.list.filters;
  const [filter, setFilter] = useState<TripFilter>(initialFilter);
  const [sort, setSort] = useState<Sort>(initialSort);
  // Cards only animate after the person has acted: the first paint is still.
  const [acted, setActed] = useState(0);
  const synced = useRef(false);

  const change = (patch: Partial<TripFilter>, nextSort: Sort = sort) => {
    setFilter((current) => ({ ...current, ...patch }));
    setSort(nextSort);
    setActed((n) => n + 1);
  };
  const clear = () => {
    setFilter({});
    setSort("featured");
    setActed((n) => n + 1);
  };

  // Keep the address in step with what is shown. Other parameters (campaign tags) are left alone.
  useEffect(() => {
    if (!synced.current) {
      synced.current = true;
      return;
    }
    const url = new URL(window.location.href);
    for (const key of SHOP_QUERY_KEYS) url.searchParams.delete(key);
    new URLSearchParams(toQuery(filter, sort)).forEach((value, key) =>
      url.searchParams.set(key, value),
    );
    window.history.replaceState(null, "", url);
  }, [filter, sort]);

  const visible = useMemo(
    () => sortEntries(filterEntries(items, filter), sort),
    [items, filter, sort],
  );
  const placeCounts = useMemo(
    () =>
      facetCounts(
        items,
        filter,
        "destination",
        places.map((place) => place.value),
      ),
    [items, filter, places],
  );
  const styleCounts = useMemo(
    () =>
      facetCounts(
        items,
        filter,
        "style",
        styles.map((style) => style.value),
      ),
    [items, filter, styles],
  );

  const filtering = isFiltering(filter) || sort !== "featured";
  // With enough results the first card gets two columns and shows its highlights.
  const wide = sort === "featured" && visible.length >= 4;
  const countText = (
    visible.length === 1 ? labels.list.count.one : labels.list.count.other
  ).replace("{count}", String(visible.length));
  const href = (patch: Partial<TripFilter>) => {
    const query = toQuery({ ...filter, ...patch }, sort);
    return `${basePath}${query ? `?${query}` : ""}#${SHOP_ID}`;
  };

  const durationOptions: Option[] = DURATION_FILTERS.map((value) => ({
    value,
    label: f.durations[value],
  }));

  return (
    <section id={SHOP_ID} aria-label={labels.list.title} className="scroll-mt-16">
      <div className="sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-30 border-y border-fg/10 bg-surface/95 backdrop-blur">
        <Container>
          <nav aria-label={t.routeNav}>
            <ol className="flex [scrollbar-width:none] items-center overflow-x-auto py-3">
              {[{ value: "", label: t.allPlaces }, ...places].map((place, index) => {
                const active = (filter.destination ?? "") === place.value;
                const count = place.value ? placeCounts[place.value] : visibleAll(items, filter);
                const empty = count === 0 && !active;
                return (
                  <li key={place.value || "all"} className="flex shrink-0 items-center">
                    {index > 0 && <span aria-hidden className="h-px w-3 bg-fg/25 sm:w-6" />}
                    <Link
                      href={href({ destination: place.value || undefined })}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      aria-disabled={empty || undefined}
                      onClick={(event) => {
                        event.preventDefault();
                        if (!empty) change({ destination: place.value || undefined });
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                        active
                          ? "border-fg bg-fg text-surface"
                          : "border-fg/25 hover:border-accent hover:text-accent",
                        empty && "pointer-events-none opacity-40",
                      )}
                    >
                      {place.value && (
                        <span
                          aria-hidden
                          className={cn(
                            "size-2 rounded-full",
                            active ? "bg-accent" : "border border-fg/40",
                          )}
                        />
                      )}
                      {place.label}
                      <span
                        className={cn("text-xs tabular-nums", active ? "opacity-70" : "text-fg/60")}
                      >
                        {count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
        </Container>
      </div>

      <Container className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          {styles.length > 0 && (
            <nav aria-label={t.stylesLabel}>
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {[{ value: "", label: t.allStyles }, ...styles].map((style) => {
                  const active = (filter.style ?? "") === style.value;
                  const count = style.value ? styleCounts[style.value] : null;
                  const empty = count === 0 && !active;
                  return (
                    <li key={style.value || "all"}>
                      <Link
                        href={href({ style: style.value || undefined })}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        aria-disabled={empty || undefined}
                        onClick={(event) => {
                          event.preventDefault();
                          if (!empty) change({ style: style.value || undefined });
                        }}
                        className={cn(
                          "border-b-2 pb-1 text-base transition-colors",
                          active
                            ? "border-accent font-semibold"
                            : "border-transparent text-fg/75 hover:text-accent",
                          empty && "pointer-events-none opacity-40",
                        )}
                      >
                        {style.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}

          <form
            method="get"
            action={`${basePath}#${SHOP_ID}`}
            className="flex flex-wrap items-center gap-3"
          >
            {filter.destination && (
              <input type="hidden" name="destination" value={filter.destination} />
            )}
            {filter.style && <input type="hidden" name="style" value={filter.style} />}
            <select
              name="duration"
              aria-label={t.length}
              value={filter.duration ?? ""}
              onChange={(event) =>
                change({ duration: DURATION_FILTERS.find((d) => d === event.target.value) })
              }
              className={selectClass}
            >
              <option value="">{t.length}</option>
              {durationOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {budgets.length > 0 && (
              <select
                name="budget"
                aria-label={t.budget}
                value={filter.budget ?? ""}
                onChange={(event) => change({ budget: event.target.value || undefined })}
                className={selectClass}
              >
                <option value="">{t.budget}</option>
                {budgets.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
            <select
              name="sort"
              aria-label={t.sort.label}
              value={sort}
              onChange={(event) => change({}, parseSort(event.target.value))}
              className={selectClass}
            >
              {SORTS.map((value) => (
                <option key={value} value={value}>
                  {t.sort[value]}
                </option>
              ))}
            </select>
            <noscript>
              <button
                type="submit"
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-on-accent"
              >
                {t.apply}
              </button>
            </noscript>
          </form>
        </div>

        <div className="mt-6 flex items-center gap-4 text-sm text-fg/75">
          <p aria-live="polite">{countText}</p>
          {filtering && (
            <Link
              href={`${basePath}#${SHOP_ID}`}
              scroll={false}
              onClick={(event) => {
                event.preventDefault();
                clear();
              }}
              className="underline hover:text-accent"
            >
              {f.clear}
            </Link>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="mt-8 rounded-[1.25rem] border border-fg/15 p-8 text-center sm:p-12">
            <h3 className="font-display text-3xl font-semibold">
              {labels.list.emptyFiltered.title}
            </h3>
            <p className="mx-auto mt-3 max-w-xl text-fg/80">{labels.list.emptyFiltered.text}</p>
            <Link
              href={plannerHref}
              className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 font-semibold text-on-accent hover:bg-accent-strong"
            >
              {t.custom.button}
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item, index) => (
              <li
                key={`${item.id}:${acted}`}
                className={cn(
                  wide && index === 0 && "lg:col-span-2",
                  acted > 0 && "motion-safe:animate-shop-in",
                )}
                style={acted > 0 ? { animationDelay: `${Math.min(index, 8) * 45}ms` } : undefined}
              >
                {item.node}
              </li>
            ))}
            <li
              key={`custom:${acted}`}
              className={cn(acted > 0 && "motion-safe:animate-shop-in")}
              style={
                acted > 0 ? { animationDelay: `${Math.min(visible.length, 8) * 45}ms` } : undefined
              }
            >
              <div className="flex h-full min-h-[22rem] flex-col justify-between gap-8 rounded-[1.25rem] border border-dashed border-fg/35 p-7">
                <div>
                  <h3 className="font-display text-3xl leading-tight font-semibold text-balance">
                    {t.custom.title}
                  </h3>
                  <p className="mt-3 text-fg/80">{t.custom.text}</p>
                </div>
                <Link
                  href={plannerHref}
                  className="inline-flex w-fit rounded-full bg-accent px-6 py-3 font-semibold text-on-accent transition-colors hover:bg-accent-strong"
                >
                  {t.custom.button}
                </Link>
              </div>
            </li>
          </ul>
        )}
      </Container>
    </section>
  );
}

// How many trips match everything except the destination: the number on "All of Egypt".
function visibleAll(items: ShopItem[], filter: TripFilter): number {
  return filterEntries(items, { ...filter, destination: undefined }).length;
}
