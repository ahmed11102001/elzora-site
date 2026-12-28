import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/admin/auth/session";
import { getT } from "@/admin/i18n/server";
import { Badge, Card, PageHeader, buttonClass } from "@/admin/ui/primitives";
import { STATE_LABEL, tripState, type TripState } from "@/admin/trips/model";
import { getTripStore } from "@/admin/trips/store";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const { user, role } = await requireSession();
  const t = await getT();

  // Trip counts by status. A trip counts once, under its most advanced language.
  const counts: Record<TripState, number> = { draft: 0, review: 0, published: 0, archived: 0 };
  for (const trip of await getTripStore().list()) counts[tripState(trip)] += 1;

  // Booleans only: configuration values are never shown, not even to the Owner.
  const checks = [
    {
      label: t("Dashboard trips on the website"),
      ok: process.env.CONTENT_SOURCE === "database",
      note:
        process.env.CONTENT_SOURCE === "database"
          ? t("Published trips appear on the website")
          : t("Off: set CONTENT_SOURCE=database, or the website keeps showing the sample trips"),
    },
    { label: t("Sign-in (Supabase Auth)"), ok: true, note: t("Connected") },
    { label: t("Two-step verification"), ok: true, note: t("Verified for this session") },
    {
      label: t("Database (DATABASE_URL)"),
      ok: Boolean(process.env.DATABASE_URL),
      note: process.env.DATABASE_URL
        ? t("Configured")
        : t("Missing: sign-in rate limiting and leads need it"),
    },
    {
      label: t("Admin host (ADMIN_HOST)"),
      ok: Boolean(process.env.ADMIN_HOST),
      note: process.env.ADMIN_HOST
        ? t("Exact host set")
        : t("Not set: any admin.* host is accepted"),
    },
  ];

  return (
    <>
      <PageHeader
        title={t("Overview")}
        description={t(
          "Signed in as {email} ({role}). Manage the trips on your website, customer requests and reviews.",
          { email: user.email ?? "", role: t(role === "owner" ? "Owner" : "Admin") },
        )}
      />

      <section aria-labelledby="status-title" className="mb-8">
        <h2
          id="status-title"
          className="mb-3 text-sm font-semibold tracking-wide text-ink/70 uppercase"
        >
          {t("System status")}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {checks.map((check) => (
            <Card key={check.label} className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{check.label}</p>
                <p className="mt-0.5 text-sm text-ink/65">{check.note}</p>
              </div>
              <Badge tone={check.ok ? "ok" : "warn"}>{check.ok ? t("OK") : t("Check")}</Badge>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="trips-title" className="mb-8">
        <h2
          id="trips-title"
          className="mb-3 text-sm font-semibold tracking-wide text-ink/70 uppercase"
        >
          {t("Trips by status")}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["draft", "review", "published", "archived"] as const).map((key) => (
            <Link
              key={key}
              href={key === "archived" ? "/trips?status=archived" : `/trips?status=${key}`}
            >
              <Card className="h-full transition-colors hover:border-ink/30">
                <p className="font-display text-4xl font-semibold">{counts[key]}</p>
                <p className="mt-0.5 text-sm text-ink/65">{t(STATE_LABEL[key])}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="actions-title">
        <h2
          id="actions-title"
          className="mb-3 text-sm font-semibold tracking-wide text-ink/70 uppercase"
        >
          {t("Quick actions")}
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/trips/new" className={buttonClass()}>
            {t("New trip")}
          </Link>
          <Link href="/trips" className={buttonClass("ghost")}>
            {t("Open trips")}
          </Link>
          <Link href="/leads" className={buttonClass("ghost")}>
            {t("Customer requests")}
          </Link>
          <Link href="/reviews" className={buttonClass("ghost")}>
            {t("Reviews")}
          </Link>
        </div>
      </section>
    </>
  );
}
