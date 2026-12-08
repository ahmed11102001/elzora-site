import "server-only";
import { createClient } from "@supabase/supabase-js";

// Turns the user ids stored on trips (updated_by) into something a person can read. The signed-in user is
// "You". Others are looked up through Supabase Auth with the service key (the same one photo uploads use);
// without it they show as "Another admin". Lookups are few (one per editor) and made once per page load.

const MAX_LOOKUPS = 20;

export async function userLabels(
  ids: (string | null)[],
  current: { id: string; email?: string | null },
): Promise<Map<string, string>> {
  const labels = new Map<string, string>();
  const others = [...new Set(ids.filter((id): id is string => Boolean(id)))].filter(
    (id) => id !== current.id,
  );
  labels.set(current.id, "You");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    for (const id of others) labels.set(id, "Another admin");
    return labels;
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  await Promise.all(
    others.slice(0, MAX_LOOKUPS).map(async (id) => {
      try {
        const { data } = await client.auth.admin.getUserById(id);
        labels.set(id, data.user?.email ?? "Another admin");
      } catch {
        labels.set(id, "Another admin");
      }
    }),
  );
  for (const id of others.slice(MAX_LOOKUPS)) labels.set(id, "Another admin");
  return labels;
}
