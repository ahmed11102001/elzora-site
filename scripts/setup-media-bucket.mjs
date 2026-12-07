// Creates (or updates) the public Supabase Storage bucket that holds photos uploaded from the dashboard.
//
//   npm run media:setup
//
// Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (Supabase > Project Settings > API keys).
// Safe to run again. The bucket is PUBLIC for reading (the site shows the photos), and only the service
// key can write: the dashboard hands the browser one-time upload addresses for single files.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const name = process.env.TRIP_MEDIA_BUCKET?.trim() || "trip-media";
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local), then run again.");
  process.exit(1);
}

const options = {
  public: true,
  fileSizeLimit: 25 * 1024 * 1024,
  allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
};

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: existing, error: listError } = await supabase.storage.listBuckets();
if (listError) {
  console.error(`Could not reach Storage: ${listError.message}`);
  process.exit(1);
}

const result = existing.some((bucket) => bucket.name === name)
  ? await supabase.storage.updateBucket(name, options)
  : await supabase.storage.createBucket(name, options);
if (result.error) {
  console.error(`Could not set up the bucket "${name}": ${result.error.message}`);
  process.exit(1);
}
console.log(`Bucket "${name}" is ready (public read, images only, 25 MB per file).`);
