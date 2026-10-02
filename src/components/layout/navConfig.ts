/**
 * @file navConfig.ts
 * @description Single source of truth for application navigation, section colors,
 * roles, and build status per design.md §3 & §4.
 *
 * All pages are registered here with their owning section:
 * - Work       (--section-work-*)
 * - Equipment  (--section-equipment-*)
 * - Supply     (--section-supply-*)
 * - Insights   (--section-insights-*)
 * - Admin      (--section-admin-*)
 *
 * Pages with `built: false` are NOT rendered in the navigation.
 */

import {
  ClipboardList,
  Inbox,
  CalendarCheck,
  Boxes,
  MapPin,
  Gauge,
  Package,
  Building2,
  BarChart3,
  Users,
  Tag,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavSectionKey = "work" | "equipment" | "supply" | "insights" | "admin";

export type UserRole =
  | "owner"
  | "admin"
  | "manager"
  | "technician"
  | "requester"
  | "operator"
  | "viewer";

export interface NavItemConfig {
  id: string;
  labelKey: string;
  label: string;
  icon: LucideIcon;
  href: string;
  section: NavSectionKey;
  roles: UserRole[];
  built: boolean;
}

export const NAV_SECTIONS_ORDER: NavSectionKey[] = [
  "work",
  "equipment",
  "supply",
  "insights",
  "admin",
];

export const SECTION_LABELS: Record<NavSectionKey, string> = {
  work: "Work",
  equipment: "Equipment",
  supply: "Supply",
  insights: "Insights",
  admin: "Admin",
};

export const NAV_ITEMS: NavItemConfig[] = [
  // ─── Work ──────────────────────────────────────────────────
  {
    id: "work-orders",
    labelKey: "workOrders",
    label: "Work orders",
    icon: ClipboardList,
    href: "/work-orders",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    built: true,
  },
  {
    id: "requests",
    labelKey: "requests",
    label: "Requests",
    icon: Inbox,
    href: "/requests",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "requester", "operator", "viewer"],
    built: true,
  },
  {
    id: "plans",
    labelKey: "plans",
    label: "Planned maintenance",
    icon: CalendarCheck,
    href: "/plans",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    built: false,
  },

  // ─── Equipment ─────────────────────────────────────────────
  {
    id: "assets",
    labelKey: "assets",
    label: "Assets",
    icon: Boxes,
    href: "/assets",
    section: "equipment",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    built: true,
  },
  {
    id: "locations",
    labelKey: "locations",
    label: "Locations",
    icon: MapPin,
    href: "/locations",
    section: "equipment",
    roles: ["owner", "admin", "manager", "viewer"],
    built: true,
  },
  {
    id: "meters",
    labelKey: "meters",
    label: "Meters",
    icon: Gauge,
    href: "/meters",
    section: "equipment",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    built: false,
  },

  // ─── Supply ────────────────────────────────────────────────
  {
    id: "parts",
    labelKey: "parts",
    label: "Parts",
    icon: Package,
    href: "/parts",
    section: "supply",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    built: true,
  },
  {
    id: "vendors",
    labelKey: "vendors",
    label: "Vendors",
    icon: Building2,
    href: "/vendors",
    section: "supply",
    roles: ["owner", "admin", "manager", "viewer"],
    built: true,
  },

  // ─── Insights ──────────────────────────────────────────────
  {
    id: "reporting",
    labelKey: "reporting",
    label: "Reporting",
    icon: BarChart3,
    href: "/reporting",
    section: "insights",
    roles: ["owner", "admin", "manager", "viewer"],
    built: true,
  },

  // ─── Admin (collapsible, pinned to bottom) ─────────────────
  {
    id: "users",
    labelKey: "users",
    label: "People",
    icon: Users,
    href: "/users",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    built: true,
  },
  {
    id: "categories",
    labelKey: "categories",
    label: "Categories",
    icon: Tag,
    href: "/categories",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    built: true,
  },
  {
    id: "settings",
    labelKey: "settings",
    label: "Settings",
    icon: Settings,
    href: "/settings",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    built: false,
  },
];

/**
 * Returns the section key for a given route pathname.
 * Used by AppShell to set data-section on <main>.
 */
export function getSectionForPath(pathname: string): NavSectionKey {
  if (!pathname) return "work";

  // Exact match or prefix match from registered nav items
  for (const item of NAV_ITEMS) {
    if (pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`))) {
      return item.section;
    }
  }

  // Fallback pattern matching for dynamic / nested paths
  if (
    pathname.startsWith("/work-orders") ||
    pathname.startsWith("/requests") ||
    pathname.startsWith("/plans")
  ) {
    return "work";
  }
  if (
    pathname.startsWith("/assets") ||
    pathname.startsWith("/locations") ||
    pathname.startsWith("/meters")
  ) {
    return "equipment";
  }
  if (pathname.startsWith("/parts") || pathname.startsWith("/vendors")) {
    return "supply";
  }
  if (pathname.startsWith("/reporting")) {
    return "insights";
  }
  if (
    pathname.startsWith("/users") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/settings")
  ) {
    return "admin";
  }

  return "work";
}

/**
 * Returns navigation items for a specific section, filtered by built status
 * and cosmetic role permissions.
 */
export function getNavItemsForSection(
  section: NavSectionKey,
  userRole?: UserRole | null
): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => {
    if (item.section !== section) return false;
    if (!item.built) return false;

    // Role-aware visibility: if a userRole is present, gate items
    if (userRole && !item.roles.includes(userRole)) {
      return false;
    }
    return true;
  });
}
