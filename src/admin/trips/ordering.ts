// Trip order and the home page slots (7.10). Pure functions: no database, no framework, so the rules are
// tested and both stores (memory and Postgres) apply the same plan.
//
// One source of truth, no new column:
//   - the ORDER of trips is `sortOrder` (what the public trip list shows, lowest first);
//   - the HOME PAGE shows the `featured` trips, at most HOME_SLOTS of them, in that same order.
// So "home slot 1, 2, 3" is simply the rank among the featured trips.

import type { TripRecord } from "./model";

export const HOME_SLOTS = 3;
export const SORT_STEP = 10;

export type OrderingUpdate = { id: string; sortOrder?: number; featured?: boolean };

type Orderable = Pick<TripRecord, "id" | "sortOrder" | "featured" | "archivedAt" | "createdAt">;

/** The order the public site and the dashboard use: sort order, then oldest first. */
export const byOrder = (a: Orderable, b: Orderable): number =>
  a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

/** Trips that can appear on the site (not archived), in order. */
export const activeTrips = <T extends Orderable>(records: T[]): T[] =>
  records.filter((r) => !r.archivedAt).sort(byOrder);

/** The home page slots: the first HOME_SLOTS featured active trips. Missing slots are null. */
export function homeSlots<T extends Orderable>(records: T[]): (T | null)[] {
  const featured = activeTrips(records)
    .filter((r) => r.featured)
    .slice(0, HOME_SLOTS);
  return Array.from({ length: HOME_SLOTS }, (_, i) => featured[i] ?? null);
}

export type Plan = { ok: true; updates: OrderingUpdate[] } | { ok: false; error: string };

/**
 * New order for ALL active trips. `orderedIds` must be exactly the active trips (no more, no less), so a
 * list that went stale while another admin added or archived a trip is refused instead of half applied.
 * Only trips whose number actually changes are returned.
 */
export function planReorder(records: Orderable[], orderedIds: string[]): Plan {
  const active = activeTrips(records);
  const wanted = new Set(orderedIds);
  if (
    wanted.size !== orderedIds.length ||
    wanted.size !== active.length ||
    !active.every((r) => wanted.has(r.id))
  )
    return { ok: false, error: "The list changed in the meantime. Reload the page and try again." };

  const current = new Map(active.map((r) => [r.id, r.sortOrder]));
  const updates: OrderingUpdate[] = [];
  orderedIds.forEach((id, index) => {
    const sortOrder = (index + 1) * SORT_STEP;
    if (current.get(id) !== sortOrder) updates.push({ id, sortOrder });
  });
  return { ok: true, updates };
}

/**
 * Sets the home page trips. `slotIds` has one entry per slot (an id, or null for an empty slot); empty slots
 * at the end are fine, gaps are closed (slot 2 empty and slot 3 filled means slot 3 moves up).
 * The chosen trips become the only featured ones and take each other's place in the order, in slot order,
 * so the rest of the list does not move.
 */
export function planHomeSlots(records: Orderable[], slotIds: (string | null)[]): Plan {
  if (slotIds.length > HOME_SLOTS)
    return { ok: false, error: `The home page has ${HOME_SLOTS} slots.` };
  const chosen = slotIds.filter((id): id is string => Boolean(id));
  if (new Set(chosen).size !== chosen.length)
    return { ok: false, error: "Each trip can fill only one slot." };

  const active = activeTrips(records);
  const byId = new Map(active.map((r) => [r.id, r]));
  if (!chosen.every((id) => byId.has(id)))
    return { ok: false, error: "One of the chosen trips no longer exists or is archived." };

  // The order values the chosen trips already hold, smallest first, handed out in slot order. Made strictly
  // increasing so two trips with the same number still keep their slot order.
  const values = chosen.map((id) => byId.get(id)!.sortOrder).sort((a, b) => a - b);
  for (let i = 1; i < values.length; i += 1) values[i] = Math.max(values[i], values[i - 1] + 1);

  const updates = new Map<string, OrderingUpdate>();
  const touch = (id: string, change: Omit<OrderingUpdate, "id">) =>
    updates.set(id, { ...updates.get(id), id, ...change });

  for (const r of active)
    if (r.featured && !chosen.includes(r.id)) touch(r.id, { featured: false });
  chosen.forEach((id, i) => {
    const r = byId.get(id)!;
    if (!r.featured) touch(id, { featured: true });
    if (r.sortOrder !== values[i]) touch(id, { sortOrder: values[i] });
  });
  return { ok: true, updates: [...updates.values()] };
}

/** Applies updates to records in memory (used by the in-memory store and the tests). */
export function applyUpdates<T extends Orderable>(records: T[], updates: OrderingUpdate[]): T[] {
  const byId = new Map(updates.map((u) => [u.id, u]));
  return records.map((r) => {
    const u = byId.get(r.id);
    if (!u) return r;
    return {
      ...r,
      ...(u.sortOrder !== undefined ? { sortOrder: u.sortOrder } : {}),
      ...(u.featured !== undefined ? { featured: u.featured } : {}),
    };
  });
}
