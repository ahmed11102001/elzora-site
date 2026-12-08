"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card, buttonClass } from "../ui/primitives";
import { HOME_SLOTS } from "./ordering";
import { reorderTrips } from "./list-actions";

// The trip list of the dashboard (7.10): thumbnail, state per language, last change and a "view on site"
// link, with drag-and-drop ordering. Dragging uses the browser's own drag events (mouse); every row also has
// Up and Down buttons, which work with a keyboard, a screen reader and a touch screen.

type LangState = { status: "draft" | "review" | "published"; slug: string } | null;

export type BoardRow = {
  id: string;
  title: string;
  durationDays: number;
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

function LangBadge({ code, state }: { code: "EN" | "DE"; state: LangState }) {
  if (!state) return <Badge tone="soon">{code} –</Badge>;
  return (
    <Badge tone={TONE[state.status]}>
      {code} {WORD[state.status]}
    </Badge>
  );
}

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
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
          ? "Drag a trip by its handle to change the order, or use the arrow buttons. The public trip list follows this order."
          : reorderHint}
      </p>
      <p role="status" aria-live="polite" className="mb-3 min-h-5 text-sm font-semibold">
        {busy && <span className="text-ink/70">Saving the order…</span>}
        {status.ok && (
          <span className="text-green-800">Order saved. The public site is updated.</span>
        )}
        {status.error && <span className="text-red-700">{status.error}</span>}
      </p>

      <ul className="grid gap-3">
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
              <Card className="flex flex-wrap items-center gap-4 p-4">
                {reorderEnabled && (
                  <span
                    aria-hidden
                    title="Drag to reorder"
                    className="cursor-grab text-xl leading-none text-ink/40 select-none"
                  >
                    ⠿
                  </span>
                )}
                {trip.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={trip.thumb}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="h-14 w-20 shrink-0 rounded-lg bg-ink/10 object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-ink/10 text-xs text-ink/50"
                  >
                    No photo
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/trips/${encodeURIComponent(trip.id)}`}
                    className="font-display text-xl font-semibold text-ink underline-offset-4 hover:underline"
                  >
                    {trip.title}
                  </Link>
                  <p className="mt-0.5 truncate text-sm text-ink/60">
                    {trip.durationDays} days
                    {trip.en?.slug && ` · /${trip.en.slug}`}
                  </p>
                  <p className="mt-0.5 text-xs text-ink/55" title={trip.updatedAt}>
                    Last change {day(trip.updatedAt)} by {trip.updatedBy}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {trip.archived ? (
                    <Badge>Archived</Badge>
                  ) : (
                    <>
                      <LangBadge code="EN" state={trip.en} />
                      <LangBadge code="DE" state={trip.de} />
                    </>
                  )}
                  {slot && <Badge tone="soon">Home slot {slot}</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {reorderEnabled && (
                    <>
                      <button
                        type="button"
                        className={buttonClass("ghost")}
                        disabled={busy || index === 0}
                        aria-label={`Move ${trip.title} up`}
                        onClick={() => void apply(move(items, index, index - 1))}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className={buttonClass("ghost")}
                        disabled={busy || index === items.length - 1}
                        aria-label={`Move ${trip.title} down`}
                        onClick={() => void apply(move(items, index, index + 1))}
                      >
                        ↓
                      </button>
                    </>
                  )}
                  {trip.liveUrl && (
                    <a
                      href={trip.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={buttonClass("ghost")}
                    >
                      View on site
                    </a>
                  )}
                  <Link
                    href={`/trips/${encodeURIComponent(trip.id)}`}
                    className={buttonClass("ghost")}
                  >
                    Edit
                  </Link>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
