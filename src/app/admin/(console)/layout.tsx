import { can } from "@/admin/auth/permissions";
import { requireSession } from "@/admin/auth/session";
import { NAV } from "@/admin/shell/nav";
import { AdminI18nProvider } from "@/admin/i18n/client";
import { getAdminLang, getT } from "@/admin/i18n/server";
import { Shell } from "@/admin/shell/Shell";

// First line of defence only: layouts do not re-run on client navigation, so every page and every
// server action calls requireSession(permission) again.
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const { user, role } = await requireSession();
  const lang = await getAdminLang();
  const t = await getT();
  const items = NAV.filter((item) => !item.permission || can(role, item.permission));
  return (
    <AdminI18nProvider lang={lang}>
      <Shell
        items={items}
        email={user.email ?? t("Unknown")}
        roleLabel={role === "owner" ? t("Owner") : t("Admin")}
      >
        {children}
      </Shell>
    </AdminI18nProvider>
  );
}
