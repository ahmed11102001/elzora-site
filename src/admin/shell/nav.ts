// Dashboard navigation. Links are relative to the admin host (it is served at its own root).
import type { Permission } from "../auth/permissions";

export type NavItem = {
  href: string;
  label: string;
  permission?: Permission;
};

export const NAV: NavItem[] = [
  { href: "/", label: "Overview" },
  { href: "/trips", label: "Trips", permission: "trips.manage" },
  { href: "/leads", label: "Leads", permission: "leads.manage" },
  { href: "/reviews", label: "Reviews", permission: "trips.manage" },
  { href: "/kpis", label: "KPIs", permission: "kpi.read" },
];
