import type { Metadata } from "next";
import { adminSql } from "@/admin/db/sql";
import { requireSession } from "@/admin/auth/session";
import { getT } from "@/admin/i18n/server";
import { setReviewStatus } from "@/admin/reviews/actions";
import { EmptyState, PageHeader } from "@/admin/ui/primitives";

export const metadata: Metadata = { title: "Reviews" };

export default async function Page() {
  await requireSession("trips.manage");
  const t = await getT();
  const rows = await adminSql()`
    SELECT id, author, email, country, rating, body, status, created_at FROM site_reviews
    ORDER BY (status = 'pending') DESC, created_at DESC LIMIT 100`;

  return (
    <>
      <PageHeader
        title={t("Reviews")}
        description={t("Approve only reviews from real travelers.")}
      />
      {rows.length === 0 ? (
        <EmptyState title={t("No reviews yet")}>
          {t("Reviews sent from the website appear here.")}
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-lg border border-current/15 p-4">
              <p className="font-semibold">
                {"★".repeat(r.rating)} {r.author} ({r.country}), {r.status}
              </p>
              <p className="text-sm opacity-70">
                {r.email}, {new Date(r.created_at).toISOString().slice(0, 10)}
              </p>
              <p className="mt-2 whitespace-pre-line">{r.body}</p>
              <form action={setReviewStatus} className="mt-3 flex gap-2">
                <input type="hidden" name="id" value={r.id} />
                <button name="status" value="approved" className="rounded border px-3 py-1">
                  {t("Approve")}
                </button>
                <button name="status" value="rejected" className="rounded border px-3 py-1">
                  {t("Reject")}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
