"use client";

import { useState } from "react";
import { Card, buttonClass } from "../ui/primitives";
import { useT } from "../i18n/client";
import { HOME_SLOTS } from "./ordering";
import { saveHomeSlots } from "./list-actions";

// The three "featured on the home page" slots (7.10). One drop-down per slot. A trip can fill one slot only:
// picking it for another slot swaps the two. A slot left empty is filled automatically with the next trip of
// the list, so the home page is never half empty.

export type SlotOption = {
  id: string;
  title: string;
  thumb: string;
  /** Languages in which the trip is live. A trip that is live nowhere does not show on the site yet. */
  live: ("en" | "de")[];
};

export function HomeSlots({
  options,
  initial,
}: {
  options: SlotOption[];
  initial: (string | null)[];
}) {
  const t = useT();
  const start = Array.from({ length: HOME_SLOTS }, (_, i) => initial[i] ?? null);
  const [slots, setSlots] = useState<(string | null)[]>(start);
  const [saved, setSaved] = useState<(string | null)[]>(start);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ error?: string; ok?: string }>({});
  const byId = new Map(options.map((o) => [o.id, o]));
  const dirty = slots.some((id, i) => id !== saved[i]);

  function choose(slot: number, id: string | null) {
    setState({});
    setSlots((current) => {
      const next = [...current];
      if (id) {
        const other = next.indexOf(id);
        if (other !== -1 && other !== slot) next[other] = next[slot]; // swap
      }
      next[slot] = id;
      return next;
    });
  }

  async function save() {
    setBusy(true);
    setState({});
    const result = await saveHomeSlots(slots);
    setBusy(false);
    if (result.ok) {
      setSaved(slots);
      setState({ ok: t("Home page updated. The public site shows the new trips.") });
    } else setState({ error: result.error });
  }

  return (
    <Card className="mb-8 grid gap-4">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">{t("Home page")}</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink/65">
          {t(
            "Choose the {n} trips shown in “Featured trips” on the home page, in this order. A trip only appears once it is published in the visitor’s language. An empty slot is filled with the next trip of the list.",
            { n: HOME_SLOTS },
          )}
        </p>
      </div>

      <ol className="grid gap-3 md:grid-cols-3">
        {slots.map((id, i) => {
          const trip = id ? byId.get(id) : undefined;
          return (
            <li key={i} className="grid gap-2 rounded-xl border border-ink/15 p-3">
              <label htmlFor={`home-slot-${i}`} className="text-sm font-semibold text-ink">
                {t("Slot {n}", { n: i + 1 })}
              </label>
              <select
                id={`home-slot-${i}`}
                value={id ?? ""}
                disabled={busy}
                onChange={(e) => choose(i, e.target.value || null)}
                className="min-h-11 rounded-lg border border-ink/25 bg-white px-3 text-sm"
              >
                <option value="">{t("Automatic (next trip of the list)")}</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
              {trip ? (
                <div className="flex items-center gap-3">
                  {trip.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={trip.thumb}
                      alt=""
                      className="h-12 w-16 rounded-md bg-ink/10 object-cover"
                    />
                  ) : (
                    <span aria-hidden className="h-12 w-16 rounded-md bg-ink/10" />
                  )}
                  <p className="text-xs text-ink/65">
                    {trip.live.length > 0
                      ? t("Live in {langs}", {
                          langs: trip.live.map((l) => l.toUpperCase()).join(t(" and ")),
                        })
                      : t("Not published yet: it will not show until it is.")}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-ink/55">{t("No trip chosen.")}</p>
              )}
            </li>
          );
        })}
      </ol>

      <p role="status" aria-live="polite" className="min-h-5 text-sm font-semibold">
        {state.ok && <span className="text-green-800">{state.ok}</span>}
        {state.error && <span className="text-red-700">{t(state.error)}</span>}
      </p>
      <div>
        <button
          type="button"
          className={buttonClass("primary")}
          disabled={busy || !dirty}
          onClick={save}
        >
          {busy ? t("Saving…") : t("Save home page")}
        </button>
      </div>
    </Card>
  );
}
