import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/admin/auth/session";
import { supabaseConfig } from "@/admin/config";
import { adminDatabaseConfigured } from "@/admin/db/sql";
import { listLibrary } from "@/admin/media/library";
import { LibraryUploadPanel } from "@/admin/media/MediaPanels";
import { mediaConfig } from "@/admin/media/storage";
import { photoThumb } from "@/admin/trips/taxonomy";
import { Badge, Card, EmptyState, PageHeader } from "@/admin/ui/primitives";

export const metadata: Metadata = { title: "Media" };

const size = (bytes: number | null) =>
  bytes === null
    ? ""
    : bytes > 1024 * 1024
      ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
      : `${Math.round(bytes / 1024)} KB`;

export default async function Page() {
  await requireSession("trips.manage");
  if (!adminDatabaseConfigured()) {
    return (
      <>
        <PageHeader title="Media" description="Photos you uploaded for trips." />
        <EmptyState title="Database not configured">
          Set DATABASE_URL (or ADMIN_DATABASE_URL) to manage photos here.
        </EmptyState>
      </>
    );
  }

  const photos = await listLibrary();
  const upload = {
    supabase: supabaseConfig(),
    enabled: mediaConfig() !== null,
  };

  return (
    <>
      <PageHeader
        title="Media"
        description="Photos you uploaded. Open one to edit its texts, replace the file, crop it or delete it."
      />
      <div className="mb-8">
        <LibraryUploadPanel upload={upload} />
      </div>

      {photos.length === 0 ? (
        <EmptyState title="No uploaded photos yet">
          Upload your first photo above. The photos that ship with the site are not listed here.
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo) => (
            <li key={photo.id}>
              <Link href={`/media/${photo.id}`} className="block h-full">
                <Card className="h-full overflow-hidden p-0 transition-shadow hover:shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoThumb(photo.id)}
                    alt={photo.alt.en}
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-ink/10 object-cover"
                  />
                  <div className="grid gap-2 p-4">
                    <p className="line-clamp-2 text-sm font-semibold text-ink">
                      {photo.alt.en || "No alt text"}
                    </p>
                    <p className="text-xs text-ink/60">
                      {photo.width && photo.height ? `${photo.width} × ${photo.height}` : ""}
                      {photo.bytes ? ` · ${size(photo.bytes)}` : ""}
                      {photo.credit ? ` · ${photo.credit}` : ""}
                    </p>
                    <div>
                      {photo.usedIn.length > 0 ? (
                        <Badge tone="ok">
                          Used in {photo.usedIn.length} trip{photo.usedIn.length === 1 ? "" : "s"}
                        </Badge>
                      ) : (
                        <Badge tone="warn">Not used</Badge>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
