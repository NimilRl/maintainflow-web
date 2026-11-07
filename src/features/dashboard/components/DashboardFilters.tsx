import React from "react";
import { Building2, Calendar, RefreshCw, Eye, ShieldCheck, Wrench, BarChart2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSiteStore } from "@/stores/siteStore";
import { useAuthStore } from "@/stores/authStore";
import { DashboardFilterState } from "../types";
import { cn } from "@/lib/utils";

interface DashboardFiltersProps {
  filters: DashboardFilterState;
  onFilterChange: (updated: Partial<DashboardFilterState>) => void;
  activePerspective: "admin" | "manager" | "technician";
  onPerspectiveChange: (p: "admin" | "manager" | "technician") => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export function DashboardFilters({
  filters,
  onFilterChange,
  activePerspective,
  onPerspectiveChange,
  onRefresh,
  isRefreshing,
}: DashboardFiltersProps) {
  const { sites, activeSiteId, setActiveSiteId } = useSiteStore();
  const { user } = useAuthStore();
  const userRole = (user?.role || "technician").toLowerCase();
  const canSwitchPerspective = ["admin", "owner", "manager"].includes(userRole);

  const datePresets: Array<{ id: "7d" | "30d" | "90d" | "year"; label: string }> = [
    { id: "7d", label: "7D" },
    { id: "30d", label: "30D" },
    { id: "90d", label: "90D" },
    { id: "year", label: "1Y" },
  ];

  const handleSiteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    const siteVal = val === "all" ? null : val;
    onFilterChange({ siteId: siteVal });
    if (siteVal) setActiveSiteId(siteVal);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border">
      {/* Left side: Role Perspective Tabs */}
      {canSwitchPerspective ? (
        <div className="flex items-center gap-1 p-1 bg-muted/60 rounded-lg border border-border/60 self-start">
          {["admin", "owner"].includes(userRole) && (
            <button
              type="button"
              onClick={() => onPerspectiveChange("admin")}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors",
                activePerspective === "admin"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => onPerspectiveChange("manager")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors",
              activePerspective === "manager"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BarChart2 className="h-3.5 w-3.5 text-blue-500" />
            Manager
          </button>

          <button
            type="button"
            onClick={() => onPerspectiveChange("technician")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors",
              activePerspective === "technician"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Wrench className="h-3.5 w-3.5 text-amber-500" />
            My tasks (technician view)
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Wrench className="h-4 w-4 text-primary" />
          <span>My tasks (technician view)</span>
        </div>
      )}

      {/* Right side: Site Selector, Date Preset Buttons, Refresh */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Site picker */}
        {sites && sites.length > 0 && activePerspective !== "technician" && (
          <div className="relative inline-flex items-center">
            <Building2 className="absolute left-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <select
              value={filters.siteId || activeSiteId || "all"}
              onChange={handleSiteChange}
              className="pl-8 pr-7 py-1.5 text-xs rounded-md border border-border bg-card text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
            >
              <option value="all">All Facilities</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Date presets (Admin & Manager) */}
        {activePerspective !== "technician" && (
          <div className="inline-flex rounded-md border border-border bg-card p-0.5">
            {datePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onFilterChange({ dateRange: preset.id })}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded transition-colors",
                  filters.dateRange === preset.id
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {/* Refresh button */}
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-8 px-2.5 text-xs gap-1.5"
          title="Refresh cached metrics (60s TTL)"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>
    </div>
  );
}

