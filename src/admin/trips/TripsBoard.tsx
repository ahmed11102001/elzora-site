"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card, buttonClass } from "../ui/primitives";
import { useLang, useT } from "../i18n/client";
import type { T } from "../i18n/translate";
import { HOME_SLOTS } from "./ordering";
import { reorderTrips } from "./list-actions";

// The trip list of the dashboard: a card per trip (photo, price, state per language, what is still missing,
// edit / preview / view on site), with drag-and-drop ordering. Dragging uses the browser's own drag events (mouse); every row also has
// Up and Down buttons, which work with a keyboard, a screen reader and a touch screen.

type LangState = { status: "draft" | "review" | "published"; slug: string } | null;

export type BoardRow = {
  id: string;
  title: string;
  durationDays: number;
  priceFromEUR: number | null;
  missing: string[]; // plain words, what still blocks publishing the English version
  thumb: string;
  archived: boolean;
  featured: boolean;
  en: LangState;
  de: LangState;
  updatedAt: string; // ISO
  updatedBy: string; // already readable ("You", an email, "Another admin")
  liveUrl: string | null;
};

const TONE = { draft: "neutral", review: "warn", published: "ok" } as const;
const WORD = { draft: "draft", review: "review", published: "live" } as const;

function LangBadge({ code, state, t }: { code: "EN" | "DE"; state: LangState; t: T }) {
  if (!state) return <Badge tone="soon">{code} –</Badge>;
  return (
    <Badge tone={TONE[state.status]}>
      {code} {t(WORD[state.status])}
    </Badge>
  );
}

const day = (iso: string, lang: string) =>
  new Date(iso).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function TripsBoard({
  rows,
  reorderEnabled,
  reorderHint,
}: {
  rows: BoardRow[];
  reorderEnabled: boolean;
  reorderHint: string;
}) {
  const t = useT();
  const lang = useLang();
  const [items, setItems] = useState(rows);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ error?: string; ok?: string }>({});
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  // Home slot number = rank among the featured trips, in the current order.
  const slotOf = new Map<string, number>();
  items
    .filter((r) => r.featured && !r.archived)
    .slice(0, HOME_SLOTS)
    .forEach((r, i) => slotOf.set(r.id, i + 1));

  async function apply(next: typeof items) {
    if (!reorderEnabled || busy || next === items) return;
    const before = items;
    setItems(next);
    setBusy(true);
    setStatus({});
    const result = await reorderTrips(next.map((r) => r.id));
    setBusy(false);
    if (result.ok) setStatus({ ok: result.message });
    else {
      setItems(before); // show what is really saved
      setStatus({ error: result.error });
    }
  }

  return (
    <div>
      <p className="mb-3 text-sm text-ink/65">
        {reorderEnabled
          ? t(
              "Drag a trip by its handle to change the order, or use the arrow buttons. The public trip list follows this order.",
            )
          : reorderHint}
      </p>
      <p role="status" aria-live="polite" className="mb-3 min-h-5 text-sm font-semibold">
        {busy && <span className="text-ink/70">{t("Saving the order…")}</span>}
        {status.ok && (
          <span className="text-green-800">{t("Order saved. The public site is updated.")}</span>
        )}
        {status.error && <span className="text-red-700">{t(status.error)}</span>}
      </p>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((trip, index) => {
          const slot = slotOf.get(trip.id);
          return (
            <li
              key={trip.id}
              draggable={reorderEnabled && !busy}
              onDragStart={(e) => {
                setDragFrom(index);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", trip.id);
              }}
              onDragOver={(e) => {
                if (dragFrom === null) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setDragOver(index);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null) void apply(move(items, dragFrom, index));
                setDragFrom(null);
                setDragOver(null);
              }}
              onDragEnd={() => {
                setDragFrom(null);
                setDragOver(null);
              }}
              className={`rounded-2xl ${
                dragOver === index && dragFrom !== null && dragFrom !== index
                  ? "outline outline-2 outline-gold"
                  : ""
              } ${dragFrom === index ? "opacity-50" : ""}`}
            >
              <Card className="flex h-full flex-col overflow-hidden p-0">
                <div className="relative">
                  {trip.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={trip.thumb}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="aspect-[16/10] w-full bg-ink/10 object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="flex aspect-[16/10] w-full items-center justify-center bg-ink/10 text-sm text-ink/50"
                    >
                      {t("No photo")}
                    </span>
                  )}
                  <div className="absolute start-2 top-2 flex flex-wrap gap-1.5">
                    {trip.archived ? (
                      <Badge>{t("Archived")}</Badge>
                    ) : (
                      <>
                        <LangBadge code="EN" state={trip.en} t={t} />
                        <LangBadge code="DE" state={trip.de} t={t} />
                      </>
                    )}
                    {slot && <Badge tone="soon">{t("Home slot {n}", { n: slot })}</Badge>}
                  </div>
                  {reorderEnabled && (
                    <span
                      aria-hidden
                      title={t("Drag to reorder")}
                      className="absolute end-2 top-2 cursor-grab rounded-md bg-white/90 px-2 py-0.5 text-lg leading-none text-ink/60 select-none"
                    >
                      ⠿
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2 p-4">
                  <Link
                    href={`/trips/${encodeURIComponent(trip.id)}`}
                    className="font-display text-xl leading-snug font-semibold text-ink underline-offset-4 hover:underline"
                  >
                    {trip.title}
                  </Link>
                  <p className="text-sm text-ink/70">
                    {t("{n} days", { n: trip.durationDays })} ·{" "}
                    {trip.priceFromEUR ? (
                      <span className="font-semibold text-ink">
                        {t("from €{price}", { price: trip.priceFromEUR })}
                      </span>
                    ) : (
                      <span className="font-semibold text-amber-800">{t("no price yet")}</span>
                    )}
                  </p>
                  {!trip.archived && trip.missing.length > 0 && (
                    <ul
                      className="flex flex-wrap gap-1.5"
                      aria-label={t("Still missing to publish")}
                    >
                      {trip.missing.slice(0, 3).map((text) => (
                        <li
                          key={text}
                          className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                        >
                          {text}
                        </li>
                      ))}
                      {trip.missing.length > 3 && (
                        <li className="px-1 text-xs font-semibold text-amber-900">
                          {t("+{n} more", { n: trip.missing.length - 3 })}
                        </li>
                      )}
                    </ul>
                  )}
                  <p className="mt-auto pt-1 text-xs text-ink/55" title={trip.updatedAt}>
                    {t("Last change {date} by {who}", {
                      date: day(trip.updatedAt, lang),
                      who: trip.updatedBy,
                    })}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 p-3">
                  <Link href={`/trips/${encodeURIComponent(trip.id)}`} className={buttonClass()}>
                    {t("Edit")}
                  </Link>
                  <Link
                    href={`/trips/${encodeURIComponent(trip.id)}/preview`}
                    className={buttonClass("ghost")}
                  >
                    {t("Preview")}
                  </Link>
                  {trip.liveUrl && (
                    <a
                      href={trip.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClass("ghost")}
                    >
                      {t("View on site")}
                    </a>
                  )}
                  {reorderEnabled && (
                    <span className="ms-auto flex gap-1">
                      <button
                        type="button"
                        className={buttonClass("ghost")}
                        disabled={busy || index === 0}
                        aria-label={t("Move {title} earlier", { title: trip.title })}
                        onClick={() => void apply(move(items, index, index - 1))}
                      >
                        {lang === "ar" ? "→" : "←"}
                      </button>
                      <button
                        type="button"
                        className={buttonClass("ghost")}
                        disabled={busy || index === items.length - 1}
                        aria-label={t("Move {title} later", { title: trip.title })}
                        onClick={() => void apply(move(items, index, index + 1))}
                      >
                        {lang === "ar" ? "←" : "→"}
                      </button>
                    </span>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
