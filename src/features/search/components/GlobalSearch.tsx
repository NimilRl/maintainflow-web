"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  ArrowRight,
  ExternalLink,
  ClipboardList,
  Boxes,
  Package,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import { useSearchControllerSearch } from "@/lib/api/generated/search/search";
import { useSiteStore } from "@/stores/siteStore";
import { useAuthStore } from "@/stores/authStore";
import { NAV_ITEMS, type NavItemConfig } from "@/components/layout/navConfig";
import type { SearchHitDto } from "@/lib/api/generated/model";

/* ─── Helpers ─────────────────────────────────────────────── */

const TYPE_HREFS: Record<string, (id: string) => string> = {
  asset: (id) => `/assets?highlight=${id}`,
  work_order: (id) => `/work-orders/${id}`,
  part: (id) => `/parts?highlight=${id}`,
  vendor: (id) => `/vendors/${id}`,
};

const TYPE_LABELS: Record<string, string> = {
  asset: "Assets",
  work_order: "Work Orders",
  part: "Parts & Inventory",
  vendor: "Vendors",
};

interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  category: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: "action-new-wo",
    title: "Create new work order",
    subtitle: "Open work order creation form",
    href: "/work-orders?create=true",
    category: "Work",
  },
  {
    id: "action-new-request",
    title: "Submit maintenance request",
    subtitle: "Report a breakdown or equipment issue",
    href: "/requests?create=true",
    category: "Work",
  },
  {
    id: "action-new-asset",
    title: "Register new asset",
    subtitle: "Add machine or component to plant inventory",
    href: "/assets?create=true",
    category: "Equipment",
  },
  {
    id: "action-new-part",
    title: "Add inventory spare part",
    subtitle: "Register SKU, stock counts, and unit costs",
    href: "/parts?create=true",
    category: "Supply",
  },
  {
    id: "action-new-po",
    title: "Create purchase order",
    subtitle: "Draft procurement order for vendor supplies",
    href: "/purchase-orders?create=true",
    category: "Supply",
  },
  {
    id: "action-submit-reading",
    title: "Submit meter reading",
    subtitle: "Log runtime hours or condition sensor data",
    href: "/meters",
    category: "Equipment",
  },
];

function groupByType(hits: SearchHitDto[]): Record<string, SearchHitDto[]> {
  const groups: Record<string, SearchHitDto[]> = {};
  for (const hit of hits) {
    const key = hit.type as string;
    if (!groups[key]) groups[key] = [];
    groups[key].push(hit);
  }
  return groups;
}

/* ─── Component ───────────────────────────────────────────── */

export function GlobalSearch() {
  const router = useRouter();
  const { activeSiteId } = useSiteStore();
  const { user } = useAuthStore();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce input by 200 ms for backend search
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query), 200);
    return () => clearTimeout(id);
  }, [query]);

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Filter navigation items accessible to the active user role
  const accessibleNavItems = useMemo(() => {
    return NAV_ITEMS.filter((item) => {
      if (!user?.role) return true;
      return item.roles.includes(user.role as never);
    });
  }, [user]);

  // Backend search for records
  const { data, isLoading } = useSearchControllerSearch(
    { q: debouncedQuery, limit: 15, siteId: activeSiteId ?? undefined },
    { query: { enabled: debouncedQuery.trim().length >= 2 } }
  );

  const results: SearchHitDto[] =
    (data as { data?: { results?: SearchHitDto[] } })?.data?.results ?? [];
  const groupedHits = groupByType(results);

  const handleNavigate = useCallback(
    (href: string) => {
      router.push(href);
      setOpen(false);
      setQuery("");
    },
    [router]
  );

  const handleSelectRecord = useCallback(
    (hit: SearchHitDto) => {
      const buildHref = TYPE_HREFS[hit.type as string];
      if (buildHref) {
        router.push(buildHref(hit.id));
      }
      setOpen(false);
      setQuery("");
    },
    [router]
  );

  return (
    <>
      <button
        type="button"
        aria-label="Search"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Search…</span>
        <kbd className="hidden sm:inline-flex h-4 items-center rounded border border-border bg-background px-1 text-[9px] font-mono text-muted-foreground ml-1">
          ⌘K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search pages, work orders, assets, parts, actions… (⌘K)"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[360px] overflow-y-auto">
          <CommandEmpty>No matching pages, actions, or records found.</CommandEmpty>

          {/* 1. Quick Actions */}
          <CommandGroup heading="Actions">
            {QUICK_ACTIONS.map((action) => (
              <CommandItem
                key={action.id}
                value={`${action.title} ${action.subtitle} ${action.category} new create`}
                onSelect={() => handleNavigate(action.href)}
                className="flex items-center justify-between py-2 px-3 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-5 h-5 rounded flex items-center justify-center bg-primary/10 text-primary shrink-0">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-medium text-foreground">
                      {action.title}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate">
                      {action.subtitle}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">
                  {action.category}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          {/* 2. Navigation Pages */}
          <CommandGroup heading="Navigation">
            {accessibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.id}
                  value={`${item.label} ${item.section} ${item.href}`}
                  onSelect={() => handleNavigate(item.href)}
                  className="flex items-center justify-between py-2 px-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `var(--section-${item.section}-tint)`,
                        color: `var(--section-${item.section}-fg)`,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-medium text-foreground truncate">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] capitalize text-muted-foreground">
                      {item.section}
                    </span>
                    <ArrowRight className="w-3 h-3 text-muted-foreground/60" />
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>

          {/* 3. Database Records (when user searches) */}
          {debouncedQuery.trim().length >= 2 && (
            <>
              <CommandSeparator />
              {isLoading && results.length === 0 ? (
                <div className="py-4 text-center text-xs text-muted-foreground">
                  Searching database records…
                </div>
              ) : (
                Object.entries(groupedHits).map(([type, hits]) => (
                  <CommandGroup key={type} heading={TYPE_LABELS[type] ?? type}>
                    {hits.map((hit) => (
                      <CommandItem
                        key={hit.id}
                        value={`${TYPE_LABELS[type] ?? type} ${hit.title} ${hit.subtitle ?? ""} ${hit.snippet ?? ""}`}
                        onSelect={() => handleSelectRecord(hit)}
                        className="flex flex-col items-start gap-0.5 py-2 px-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5 w-full">
                          <span className="text-xs font-medium text-foreground">
                            {hit.title}
                          </span>
                          <span className="ml-auto text-[10px] font-mono text-muted-foreground">
                            {TYPE_LABELS[type] ?? type}
                          </span>
                        </div>
                        {hit.subtitle && (
                          <span className="text-[11px] text-muted-foreground font-mono">
                            {hit.subtitle}
                          </span>
                        )}
                        {hit.snippet && (
                          <span className="text-[11px] text-muted-foreground line-clamp-1">
                            {hit.snippet}
                          </span>
                        )}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))
              )}
            </>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}

export default GlobalSearch;
