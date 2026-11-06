/**
 * @file navConfig.ts
 * @description Single source of truth for application navigation, section colors,
 * roles, and feature status per design.md §3 & §4.
 *
 * All pages are registered here with their owning section:
 * - Work       (--section-work-*)
 * - Equipment  (--section-equipment-*)
 * - Supply     (--section-supply-*)
 * - Insights   (--section-insights-*)
 * - Admin      (--section-admin-*)
 *
 * Roadmap pages not yet built have `status: 'soon'`. They render in the sidebar as
 * non-clickable, muted items with a "Soon" chip and tooltip, never as dead links.
 */

import {
  Sunrise,
  ClipboardList,
  Inbox,
  CalendarCheck,
  Zap,
  MessageSquare,
  Boxes,
  MapPin,
  Gauge,
  Package,
  Building2,
  ShoppingCart,
  BarChart3,
  Users,
  UsersRound,
  Tag,
  Settings,
  LayoutTemplate,
  ScrollText,
  Shield,
  ShieldCheck,
  FolderOpen,
  Webhook,
  Bell,
  type LucideIcon,
} from "lucide-react";
import { isMessagesEnabled } from "@/features/messages/flag";

export type NavSectionKey = "work" | "equipment" | "supply" | "insights" | "admin";

export type UserRole =
  | "owner"
  | "admin"
  | "manager"
  | "technician"
  | "requester"
  | "operator"
  | "viewer";

export type NavItemStatus = "live" | "soon";

export interface NavItemConfig {
  id: string;
  labelKey: string;
  label: string;
  icon: LucideIcon;
  href: string;
  section: NavSectionKey;
  roles: UserRole[];
  /**
   * Optional permission key (e.g. "messages.read"). The item is hidden only when the effective
   * permission list is KNOWN and lacks this key; when unknown, the role check alone decides.
   */
  permission?: string;
  status: NavItemStatus;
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
  // Today home ("/"): requesters and operators are redirected to /requests, so no nav item for them.
  {
    id: "today",
    labelKey: "today",
    label: "Today",
    icon: Sunrise,
    href: "/",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    status: "live",
  },
  {
    id: "work-orders",
    labelKey: "workOrders",
    label: "Work orders",
    icon: ClipboardList,
    href: "/work-orders",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    permission: "work_orders.read",
    status: "live",
  },
  {
    id: "requests",
    labelKey: "requests",
    label: "Requests",
    icon: Inbox,
    href: "/requests",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "requester", "operator", "viewer"],
    permission: "work_requests.read",
    status: "live",
  },
  {
    id: "plans",
    labelKey: "plans",
    label: "Planned maintenance",
    icon: CalendarCheck,
    href: "/plans",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    permission: "preventive_maintenance.read",
    status: "live",
  },
  {
    id: "wo-templates",
    labelKey: "woTemplates",
    label: "WO Templates",
    icon: LayoutTemplate,
    href: "/work-orders/templates",
    section: "work",
    roles: ["owner", "admin", "manager"],
    // Templates live under work orders: a person denied work_orders.read must not reach them either.
    permission: "work_orders.read",
    status: "live",
  },
  {
    id: "automations",
    labelKey: "automations",
    label: "Automations",
    icon: Zap,
    href: "/automations",
    section: "work",
    roles: ["owner", "admin", "manager"],
    status: "soon",
  },
  {
    id: "messages",
    labelKey: "messages",
    label: "Messages",
    icon: MessageSquare,
    href: "/messages",
    section: "work",
    roles: ["owner", "admin", "manager", "technician", "requester", "operator", "viewer"],
    permission: "messages.read",
    status: "live",
  },

  // ─── Equipment ─────────────────────────────────────────────
  {
    id: "asset-collections",
    labelKey: "assetCollections",
    label: "Asset collections",
    icon: FolderOpen,
    href: "/asset-collections",
    section: "equipment",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    permission: "asset_collections.manage",
    status: "live",
  },
  {
    id: "assets",
    labelKey: "assets",
    label: "Assets",
    icon: Boxes,
    href: "/assets",
    section: "equipment",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    permission: "assets.read",
    status: "live",
  },
  {
    id: "locations",
    labelKey: "locations",
    label: "Locations",
    icon: MapPin,
    href: "/locations",
    section: "equipment",
    roles: ["owner", "admin", "manager", "viewer"],
    status: "live",
  },
  {
    id: "meters",
    labelKey: "meters",
    label: "Meters",
    icon: Gauge,
    href: "/meters",
    section: "equipment",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    permission: "meters.read",
    status: "live",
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
    permission: "inventory.read",
    status: "live",
  },
  {
    id: "vendors",
    labelKey: "vendors",
    label: "Vendors",
    icon: Building2,
    href: "/vendors",
    section: "supply",
    roles: ["owner", "admin", "manager", "viewer"],
    status: "live",
  },
  {
    id: "purchase-orders",
    labelKey: "purchaseOrders",
    label: "Purchase orders",
    icon: ShoppingCart,
    href: "/purchase-orders",
    section: "supply",
    roles: ["owner", "admin", "manager"],
    permission: "procurement.read",
    status: "live",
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
    permission: "reports.read",
    status: "live",
  },

  // ─── Admin (collapsible, pinned to bottom, open by default)
  {
    id: "users",
    labelKey: "users",
    label: "People",
    icon: Users,
    href: "/users",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    permission: "users.read",
    status: "live",
  },
  {
    id: "teams",
    labelKey: "teams",
    label: "Teams",
    icon: UsersRound,
    href: "/teams",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    status: "live",
  },
  {
    id: "categories",
    labelKey: "categories",
    label: "Categories",
    icon: Tag,
    href: "/categories",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    status: "live",
  },
  {
    id: "roles",
    labelKey: "roles",
    label: "Roles",
    icon: ShieldCheck,
    href: "/roles",
    section: "admin",
    roles: ["owner", "admin"],
    permission: "roles.manage",
    status: "live",
  },
  {
    id: "permissions",
    labelKey: "permissions",
    label: "Permissions",
    icon: ShieldCheck,
    href: "/permissions",
    section: "admin",
    roles: ["owner", "admin"],
    permission: "roles.manage",
    status: "live",
  },
  {
    id: "security",
    labelKey: "security",
    label: "Security",
    icon: Shield,
    href: "/security",
    section: "admin",
    roles: ["owner", "admin", "manager", "technician", "viewer"],
    status: "live",
  },
  {
    id: "audit-log",
    labelKey: "auditLog",
    label: "Audit log",
    icon: ScrollText,
    href: "/audit-log",
    section: "admin",
    roles: ["owner", "admin"],
    permission: "audit.read",
    status: "live",
  },
  {
    id: "company-settings",
    labelKey: "companySettings",
    label: "Company",
    icon: Building2,
    href: "/company-settings",
    section: "admin",
    roles: ["owner", "admin"],
    status: "live",
  },
  {
    id: "webhooks",
    labelKey: "webhooks",
    label: "Webhooks",
    icon: Webhook,
    href: "/webhooks",
    section: "admin",
    roles: ["owner", "admin"],
    permission: "webhooks.manage",
    status: "live",
  },
  {
    id: "escalation-rules",
    labelKey: "escalationRules",
    label: "Escalations",
    icon: Bell,
    href: "/escalation-rules",
    section: "admin",
    roles: ["owner", "admin"],
    permission: "escalation.manage",
    status: "live",
  },
  {
    id: "settings",
    labelKey: "settings",
    label: "Settings",
    icon: Settings,
    href: "/settings",
    section: "admin",
    roles: ["owner", "admin", "manager"],
    status: "live",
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
    pathname.startsWith("/plans") ||
    pathname.startsWith("/automations") ||
    pathname.startsWith("/messages")
  ) {
    return "work";
  }
  if (
    pathname.startsWith("/assets") ||
    pathname.startsWith("/locations") ||
    pathname.startsWith("/meters") ||
    pathname.startsWith("/asset-collections")
  ) {
    return "equipment";
  }
  if (pathname.startsWith("/parts") || pathname.startsWith("/vendors") || pathname.startsWith("/purchase-orders")) {
    return "supply";
  }
  if (pathname.startsWith("/reporting")) {
    return "insights";
  }
  if (
    pathname.startsWith("/users") ||
    pathname.startsWith("/teams") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/audit-log") ||
    pathname.startsWith("/security") ||
    pathname.startsWith("/roles") ||
    pathname.startsWith("/company-settings") ||
    pathname.startsWith("/webhooks") ||
    pathname.startsWith("/escalation-rules")
  ) {
    return "admin";
  }

  return "work";
}

/**
 * Returns navigation items for a specific section, filtered by cosmetic role permissions.
 * Both 'live' and 'soon' items are returned so roadmap items remain visible.
 * `permissions` is the effective permission set for the active facility (useEffectivePermissions().keys):
 * an item with a `permission` is hidden only when the set is known (not null/undefined) and lacks the key.
 */
export function getNavItemsForSection(
  section: NavSectionKey,
  userRole?: UserRole | null,
  permissions?: ReadonlySet<string> | null
): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => {
    if (item.section !== section) return false;

    // Messages backend is not live yet: hide the nav item unless NEXT_PUBLIC_MESSAGES_ENABLED=true
    if (item.id === "messages" && !isMessagesEnabled()) return false;

    // Role-aware visibility: if a userRole is present, gate items
    if (userRole && !item.roles.includes(userRole)) {
      return false;
    }

    // Effective-permission visibility: known list without the key hides the item; unknown keeps it.
    if (item.permission && permissions && !permissions.has(item.permission)) {
      return false;
    }
    return true;
  });
}

/**
 * The registered nav item that owns a pathname (longest href prefix wins; "/" matches only itself).
 * Used by the route gate so a page and its sidebar entry share one permission source.
 */
export function getNavItemForPath(pathname: string): NavItemConfig | undefined {
  let best: NavItemConfig | undefined;
  for (const item of NAV_ITEMS) {
    const hit = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (hit && (!best || item.href.length > best.href.length)) best = item;
  }
  return best;
}
