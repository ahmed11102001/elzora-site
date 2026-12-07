import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/admin/auth/session";
import { supabaseConfig } from "@/admin/config";
import { adminDatabaseConfigured } from "@/admin/db/sql";
import { getLibraryPhoto } from "@/admin/media/library";
import { CropPanel, DeletePanel, DetailsPanel, ReplacePanel } from "@/admin/media/MediaPanels";
import { mediaConfig } from "@/admin/media/storage";
import { photoThumb } from "@/admin/trips/taxonomy";
import { Card, PageHeader, buttonClass } from "@/admin/ui/primitives";

export const metadata: Metadata = { title: "Photo" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireSession("trips.manage");
  const { id } = await params;
  if (!adminDatabaseConfigured()) notFound();
  const photo = await getLibraryPhoto(id);
  if (!photo) notFound();

  const upload = { supabase: supabaseConfig(), enabled: mediaConfig() !== null };

  return (
    <>
      <PageHeader
        title="Photo"
        description={photo.alt.en || "No alt text yet"}
        actions={
          <Link href="/media" className={buttonClass("ghost")}>
            Back to media
          </Link>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid content-start gap-4">
          <Card className="overflow-hidden p-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoThumb(photo.id)} alt={photo.alt.en} className="w-full bg-ink/10" />
          </Card>
          <Card className="grid gap-2 text-sm text-ink/75">
            <p>
              {photo.width && photo.height ? `${photo.width} × ${photo.height} px` : "Size unknown"}
              {photo.originalName ? ` · ${photo.originalName}` : ""}
            </p>
            <p>Added {photo.createdAt.slice(0, 10)}</p>
            <div>
              <p className="font-semibold text-ink">Used in</p>
              {photo.usedIn.length === 0 ? (
                <p>No trip uses this photo.</p>
              ) : (
                <ul className="mt-1 grid gap-1">
                  {photo.usedIn.map((use) => (
                    <li key={use.tripId}>
                      <Link href={`/trips/${use.tripId}`} className="underline">
                        {use.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>
        <div className="grid content-start gap-6">
          <DetailsPanel photo={photo} />
          <ReplacePanel photo={photo} upload={upload} />
          <CropPanel photo={photo} />
          <DeletePanel photo={photo} />
        </div>
      </div>
    </>
  );
}
