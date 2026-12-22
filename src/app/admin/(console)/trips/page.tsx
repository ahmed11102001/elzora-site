import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/admin/auth/session";
import { getT } from "@/admin/i18n/server";
import { userLabels } from "@/admin/auth/user-labels";
import { EmptyState, PageHeader, buttonClass } from "@/admin/ui/primitives";
import { ERRORS, NOTICES } from "@/admin/trips/messages";
import {
  displayTitle,
  toDraft,
  tripState,
  type TripRecord,
  type TripState,
} from "@/admin/trips/model";
import { getTripStore } from "@/admin/trips/store";
import { DESTINATION_OPTIONS, knownChips, photoThumb } from "@/admin/trips/taxonomy";
import { missingToPublish } from "@/admin/trips/quick-check";
import { homeSlots } from "@/admin/trips/ordering";
import { TripsBoard, type BoardRow } from "@/admin/trips/TripsBoard";
import { HomeSlots, type SlotOption } from "@/admin/trips/HomeSlots";
import { routePath } from "@/lib/routes";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Trips" };

const FILTERS: { key: "all" | TripState; label: string }[] = [
  { key: "all", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "review", label: "In review" },
  { key: "published", label: "Published" },
  { key: "archived", label: "Archived" },
];

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const selectClass =
  "min-h-11 rounded-lg border border-ink/25 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-gold/60";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requireSession("trips.manage");
  const t = await getT();
  const params = await searchParams;
  const q = (first(params.q) ?? "").trim().toLowerCase().slice(0, 80);
  const requested = first(params.status);
  const filter = FILTERS.some((f) => f.key === requested)
    ? (requested as "all" | TripState)
    : "all";
  const styleParam = first(params.style) ?? "";
  const destParam = first(params.dest) ?? "";
  const dest = DESTINATION_OPTIONS.some((o) => o.id === destParam) ? destParam : "";
  const noticeText = NOTICES[first(params.msg) ?? ""];
  const notice = noticeText ? t(noticeText) : undefined;
  const errorText = ERRORS[first(params.err) ?? ""];
  const error = errorText ? t(errorText) : undefined;

  const store = getTripStore();
  const all = await store.list();
  const chips = knownChips(all);
  const style = chips.some((o) => o.id === styleParam) ? styleParam : "";

  const counts: Record<TripState, number> = { draft: 0, review: 0, published: 0, archived: 0 };
  for (const trip of all) counts[tripState(trip)] += 1;

  const matches = (trip: TripRecord) => {
    if (style && !trip.styleIds.includes(style)) return false;
    if (dest && !trip.destinationIds.includes(dest)) return false;
    if (!q) return true;
    const haystack = [
      displayTitle(trip),
      trip.translations.de?.title ?? "",
      trip.translations.en.slug,
      trip.translations.de?.slug ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  };
  const byOrder = (a: TripRecord, b: TripRecord) =>
    a.sortOrder - b.sortOrder || displayTitle(a).localeCompare(displayTitle(b));
  const visible = all
    .filter((trip) => (filter === "all" ? !trip.archivedAt : tripState(trip) === filter))
    .filter(matches)
    .sort(byOrder);

  // Ordering is only possible on the full list of active trips: a filtered list would hide trips.
  const filtered = Boolean(q || style || dest || filter !== "all");

  const labels = await userLabels(
    visible.map((t) => t.updatedBy),
    { id: user.id, email: user.email },
  );

  const liveUrl = (trip: TripRecord) => {
    for (const locale of ["en", "de"] as const) {
      const tr = trip.translations[locale];
      if (tr && tr.status === "published" && !trip.archivedAt)
        return `${siteUrl}${routePath(locale, "trips", `/${tr.slug}`)}`;
    }
    return null;
  };
  const lang = (trip: TripRecord, locale: "en" | "de") => {
    const tr = trip.translations[locale];
    return tr ? { status: tr.status, slug: tr.slug } : null;
  };

  const rows: BoardRow[] = visible.map((trip) => ({
    id: trip.id,
    title: displayTitle(trip),
    durationDays: trip.durationDays,
    priceFromEUR: trip.priceFromEUR,
    missing: trip.archivedAt ? [] : missingToPublish(toDraft(trip), "en").map((m) => t(m.text)),
    thumb: trip.mainImage?.photoId ? photoThumb(trip.mainImage.photoId) : "",
    archived: Boolean(trip.archivedAt),
    featured: trip.featured,
    en: lang(trip, "en"),
    de: lang(trip, "de"),
    updatedAt: trip.updatedAt,
    updatedBy: trip.updatedBy ? (labels.get(trip.updatedBy) ?? "Another admin") : "System",
    liveUrl: liveUrl(trip),
  }));

  const active = all.filter((t) => !t.archivedAt).sort(byOrder);
  const slotOptions: SlotOption[] = active.map((trip) => ({
    id: trip.id,
    title: displayTitle(trip),
    thumb: trip.mainImage?.photoId ? photoThumb(trip.mainImage.photoId) : "",
    live: (["en", "de"] as const).filter((l) => trip.translations[l]?.status === "published"),
  }));
  const initialSlots = homeSlots(all).map((t) => t?.id ?? null);

  const href = (next: { status?: string; style?: string; dest?: string }) => {
    const query = new URLSearchParams();
    const s = next.status ?? filter;
    const st = next.style ?? style;
    const d = next.dest ?? dest;
    if (s !== "all") query.set("status", s);
    if (st) query.set("style", st);
    if (d) query.set("dest", d);
    if (q) query.set("q", q);
    const text = query.toString();
    return text ? `/trips?${text}` : "/trips";
  };

  return (
    <>
      <PageHeader
        title={t("Trips")}
        description={t(
          "Create and manage trips. Each language has its own content, slug and status.",
        )}
        actions={
          <Link href="/trips/new" className={buttonClass()}>
            {t("New trip")}
          </Link>
        }
      />

      {!store.persistent && (
        <p role="note" className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t(
            "Preview storage: trips are kept in the server’s memory until the database step (7.4C).",
          )}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {!filtered && active.length > 0 && <HomeSlots options={slotOptions} initial={initialSlots} />}

      <div className="mb-5 grid gap-4">
        <nav aria-label={t("Filter by status")} className="flex flex-wrap gap-2">
          {FILTERS.map((item) => {
            const isActive = filter === item.key;
            const total =
              item.key === "all" ? all.length - counts.archived : counts[item.key as TripState];
            return (
              <Link
                key={item.key}
                href={href({ status: item.key })}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${
                  isActive ? "border-ink bg-ink text-sand" : "border-ink/25 bg-white text-ink"
                }`}
              >
                {t(item.label)}
                <span className="text-xs opacity-70">{total}</span>
              </Link>
            );
          })}
        </nav>
        <form action="/trips" method="get" role="search" className="flex flex-wrap items-end gap-2">
          {filter !== "all" && <input type="hidden" name="status" value={filter} />}
          <div className="grid gap-1">
            <label htmlFor="q" className="text-xs font-semibold text-ink/70">
              {t("Search")}
            </label>
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={q}
              placeholder={t("Title or slug")}
              className={`${selectClass} w-56`}
            />
          </div>
          <div className="grid gap-1">
            <label htmlFor="style" className="text-xs font-semibold text-ink/70">
              {t("Style")}
            </label>
            <select id="style" name="style" defaultValue={style} className={selectClass}>
              <option value="">{t("All chips")}</option>
              {chips.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1">
            <label htmlFor="dest" className="text-xs font-semibold text-ink/70">
              {t("Destination")}
            </label>
            <select id="dest" name="dest" defaultValue={dest} className={selectClass}>
              <option value="">{t("All destinations")}</option>
              {DESTINATION_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className={buttonClass("ghost")}>
            {t("Apply")}
          </button>
          {(q || style || dest) && (
            <Link
              href={filter === "all" ? "/trips" : `/trips?status=${filter}`}
              className={buttonClass("ghost")}
            >
              {t("Clear")}
            </Link>
          )}
        </form>
      </div>

      {visible.length === 0 ? (
        <EmptyState title={all.length === 0 ? t("No trips yet") : t("No trips match")}>
          {all.length === 0
            ? t("Create the first trip to get started.")
            : t("Try another status, filter or search.")}
        </EmptyState>
      ) : (
        <TripsBoard
          key={visible.map((v) => `${v.id}:${v.sortOrder}`).join("|")}
          rows={rows}
          reorderEnabled={!filtered && visible.length > 1}
          reorderHint={t(
            "Ordering is available on the full Active list. Clear the search and filters to drag trips.",
          )}
        />
      )}
    </>
  );
}
