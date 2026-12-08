"use server";

import { z } from "zod";
import { recordAudit } from "../audit";
import { requireSession } from "../auth/session";
import { refreshPublicSite } from "../publishing/revalidate";
import { HOME_SLOTS, planHomeSlots, planReorder, type Plan } from "./ordering";
import { getTripStore } from "./store";

// Server Actions of the trip list (7.10): drag-and-drop order and the home page slots. Like every action,
// each one starts with requireSession("trips.manage") and validates its input again.

export type ListResult = { ok: true; message: string } | { ok: false; error: string };

const Id = z.string().trim().min(1).max(100);

async function apply(
  plan: Plan,
  userId: string,
  audit: "trip.reorder" | "trip.home",
): Promise<ListResult> {
  if (!plan.ok) return { ok: false, error: plan.error };
  if (plan.updates.length === 0) return { ok: true, message: "Nothing to change." };
  try {
    await getTripStore().updateOrdering(plan.updates, userId);
  } catch (error) {
    console.error("updateOrdering failed", error);
    return { ok: false, error: "Could not save. Try again." };
  }
  recordAudit({ action: audit, userId, detail: { trips: plan.updates.length } });
  // One refresh is enough: it expires the shared "trips" tag that every listing and the home page use.
  refreshPublicSite(plan.updates[0].id);
  return { ok: true, message: "Saved." };
}

/** Saves a new order for every active trip. The list must be exactly the active trips. */
export async function reorderTrips(input: unknown): Promise<ListResult> {
  const { user } = await requireSession("trips.manage");
  const ids = z.array(Id).max(500).safeParse(input);
  if (!ids.success) return { ok: false, error: "The order is not valid." };
  const records = await getTripStore().list();
  return apply(planReorder(records, ids.data), user.id, "trip.reorder");
}

/** Chooses the trips of the home page, one id (or null) per slot. */
export async function saveHomeSlots(input: unknown): Promise<ListResult> {
  const { user } = await requireSession("trips.manage");
  const slots = z.array(Id.nullable()).max(HOME_SLOTS).safeParse(input);
  if (!slots.success) return { ok: false, error: "The home page slots are not valid." };
  const records = await getTripStore().list();
  return apply(planHomeSlots(records, slots.data), user.id, "trip.home");
}
