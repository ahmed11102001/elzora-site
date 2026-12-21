import "server-only";
import { supabaseConfig } from "../config";
import { can } from "../auth/permissions";
import { requireSession } from "../auth/session";
import { adminDatabaseConfigured } from "../db/sql";
import { listUploadedPhotos } from "../media/library";
import { mediaConfig } from "../media/storage";
import { BUDGET_CATEGORIES } from "./model";
import { getTripStore } from "./store";
import { DESTINATION_OPTIONS, PHOTO_OPTIONS, knownChips } from "./taxonomy";

/** Everything the trip editor needs besides the trip itself. Shared by the "new trip" and "edit trip" pages. */
export async function editorEnvironment() {
  const { role } = await requireSession("trips.manage");
  const store = getTripStore();
  const [uploaded, all] = await Promise.all([listUploadedPhotos().catch(() => []), store.list()]);
  return {
    chips: knownChips(all),
    destinations: DESTINATION_OPTIONS,
    photos: [...uploaded, ...PHOTO_OPTIONS],
    upload: {
      supabase: supabaseConfig(),
      enabled: mediaConfig() !== null && adminDatabaseConfigured(),
    },
    budgetCategories: [...BUDGET_CATEGORIES],
    persistent: store.persistent,
    canPublish: can(role, "trips.publish"),
  };
}
