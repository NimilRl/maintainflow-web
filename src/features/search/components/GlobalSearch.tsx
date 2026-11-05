"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { useSearchControllerSearch } from "@/lib/api/generated/search/search";
import { useSiteStore } from "@/stores/siteStore";
import { useEffectivePermissions } from "@/features/auth/hooks/useCan";
import { filterHitsByPermission } from "../searchAccess";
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
  part: "Parts",
  vendor: "Vendors",
};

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
  const { keys: permissions } = useEffectivePermissions();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce input by 300 ms
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(id);
  }, [query]);

  // Keyboard shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const { data, isLoading } = useSearchControllerSearch(
    { q: debouncedQuery, limit: 20, siteId: activeSiteId ?? undefined },
    { query: { enabled: debouncedQuery.trim().length >= 2 } }
  );

  const results: SearchHitDto[] = filterHitsByPermission(
    (data as { data?: { results?: SearchHitDto[] } })?.data?.results ?? [],
    permissions
  );
  const grouped = groupByType(results);

  const handleSelect = useCallback(
    (hit: SearchHitDto) => {
      const buildHref = TYPE_HREFS[hit.type as string];
      if (buildHref) router.push(buildHref(hit.id));
      setOpen(false);
      setQuery("");
    },
    [router]
  );

  return (
    <>
      <button
        type="button"
        aria-label="Open global search"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Search…</span>
        <kbd className="hidden sm:inline-flex h-4 items-center rounded border border-border bg-background px-1 text-[9px] font-mono text-muted-foreground ml-1">
          ⌘K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search assets, work orders, parts, vendors…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {debouncedQuery.trim().length < 2 ? (
            <CommandEmpty>Type at least 2 characters to search.</CommandEmpty>
          ) : isLoading ? (
            <CommandEmpty>Searching…</CommandEmpty>
          ) : results.length === 0 ? (
            <CommandEmpty>No results for &quot;{debouncedQuery}&quot;.</CommandEmpty>
          ) : (
            Object.entries(grouped).map(([type, hits]) => (
              <CommandGroup key={type} heading={TYPE_LABELS[type] ?? type}>
                {hits.map((hit) => (
                  <CommandItem
                    key={hit.id}
                    value={`${type}-${hit.id}-${hit.title}`}
                    onSelect={() => handleSelect(hit)}
                    className="flex flex-col items-start gap-0.5 py-2"
                  >
                    <span className="text-sm font-medium">{hit.title}</span>
                    {hit.subtitle && (
                      <span className="text-xs text-muted-foreground font-mono">{hit.subtitle}</span>
                    )}
                    {hit.snippet && (
                      <span className="text-xs text-muted-foreground line-clamp-1">{hit.snippet}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}

export default GlobalSearch;
