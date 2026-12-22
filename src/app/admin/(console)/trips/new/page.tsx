import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/admin/auth/session";
import { getT } from "@/admin/i18n/server";
import { PageHeader, buttonClass } from "@/admin/ui/primitives";
import { editorEnvironment } from "@/admin/trips/editor-env";
import { emptyDraft } from "@/admin/trips/model";
import { NEW_TRIP } from "@/admin/trips/new-trip";
import { TripEditor } from "@/admin/trips/TripEditor";

export const metadata: Metadata = { title: "New trip" };

export default async function Page() {
  await requireSession("trips.manage");
  const t = await getT();
  const env = await editorEnvironment();
  return (
    <>
      <PageHeader
        title={t("New trip")}
        description={t(
          "Add photos, write the basics and save. Nothing is public until you publish it.",
        )}
        actions={
          <Link href="/trips" className={buttonClass("ghost")}>
            {t("Back to trips")}
          </Link>
        }
      />
      <TripEditor
        tripId={NEW_TRIP}
        initial={emptyDraft()}
        statuses={{ en: null, de: null }}
        initialTab="en"
        manage={null}
        previewHref={() => null}
        {...env}
      />
    </>
  );
}
