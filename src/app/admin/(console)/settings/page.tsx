import type { Metadata } from "next";
import { requireSession } from "@/admin/auth/session";
import { signOut } from "@/admin/auth/actions";
import { getT } from "@/admin/i18n/server";
import { Badge, Card, PageHeader, buttonClass } from "@/admin/ui/primitives";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user, role } = await requireSession();
  const t = await getT();
  return (
    <>
      <PageHeader
        title={t("Settings")}
        description={t("Your account. Team management arrives with the Admin role.")}
      />
      <Card className="grid gap-4 sm:max-w-xl">
        <div>
          <p className="text-xs font-semibold tracking-wide text-ink/60 uppercase">{t("E-mail")}</p>
          <p>{user.email}</p>
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-ink/60 uppercase">{t("Role")}</p>
          <p>{t(role === "owner" ? "Owner" : "Admin")}</p>
        </div>
        <div>
          <p className="text-xs font-semibold tracking-wide text-ink/60 uppercase">
            {t("Two-step verification")}
          </p>
          <Badge tone="ok">{t("On")}</Badge>
        </div>
        <form action={signOut}>
          <button type="submit" className={buttonClass("ghost")}>
            {t("Sign out")}
          </button>
        </form>
      </Card>
    </>
  );
}
