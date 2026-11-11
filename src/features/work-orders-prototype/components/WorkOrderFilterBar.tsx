/**
 * @file WorkOrderFilterBar.tsx
 * @description Advanced multi-dimensional filtering for manufacturing work orders:
 * Search, Status, Priority, Work Type, Assigned Technician, Asset, Location, Date Range.
 */
"use client";

import React from "react";
import { Search, X, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MOCK_ASSETS, MOCK_LOCATIONS, MOCK_TECHNICIANS } from "../mock-data";

export interface WorkOrderFilterState {
  search: string;
  status: string;
  priority: string;
  workType: string;
  technicianId: string;
  assetId: string;
  location: string;
  dateFilter: string;
}

export interface WorkOrderFilterBarProps {
  filters: WorkOrderFilterState;
  onFilterChange: (key: keyof WorkOrderFilterState, value: string) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  totalFiltered: number;
}

export function WorkOrderFilterBar({
  filters,
  onFilterChange,
  onResetFilters,
  hasActiveFilters,
  totalFiltered,
}: WorkOrderFilterBarProps) {
  return (
    <div className="space-y-3">
      {/* Primary Row: Search and Quick Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => onFilterChange("search", e.target.value)}
            placeholder="Search by WO#, title, asset, technician, or problem..."
            className="pl-8 h-9 text-xs sm:text-sm bg-card border-border"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onFilterChange("search", "")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status */}
        <div className="w-[140px]">
          <Select
            value={filters.status}
            onValueChange={(val) => onFilterChange("status", val || "all")}
          >
            <SelectTrigger className="h-9 text-xs bg-card border-border">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="completed_pending_review">Pending Review</SelectItem>
              <SelectItem value="closed">Closed</SelectItem>
              <SelectItem value="reopened">Reopened</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Priority */}
        <div className="w-[130px]">
          <Select
            value={filters.priority}
            onValueChange={(val) => onFilterChange("priority", val || "all")}
          >
            <SelectTrigger className="h-9 text-xs bg-card border-border">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Work Type */}
        <div className="w-[140px]">
          <Select
            value={filters.workType}
            onValueChange={(val) => onFilterChange("workType", val || "all")}
          >
            <SelectTrigger className="h-9 text-xs bg-card border-border">
              <SelectValue placeholder="Work Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Work Types</SelectItem>
              <SelectItem value="corrective">Corrective</SelectItem>
              <SelectItem value="preventive">Preventive</SelectItem>
              <SelectItem value="predictive">Predictive</SelectItem>
              <SelectItem value="inspection">Inspection</SelectItem>
              <SelectItem value="emergency">Emergency</SelectItem>
              <SelectItem value="calibration">Calibration</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Reset button */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-3.5 h-3.5 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Secondary Row: Specific Manufacturing Dimensions */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle text-xs">
        <span className="text-muted-foreground font-medium flex items-center gap-1 shrink-0 mr-1">
          <Filter className="w-3 h-3" />
          Refine:
        </span>

        {/* Technician Filter */}
        <div className="w-[160px]">
          <Select
            value={filters.technicianId}
            onValueChange={(val) => onFilterChange("technicianId", val || "all")}
          >
            <SelectTrigger className="h-8 text-xs bg-card border-border">
              <SelectValue placeholder="All Technicians" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Technicians</SelectItem>
              {MOCK_TECHNICIANS.map((tech) => (
                <SelectItem key={tech.id} value={tech.id}>
                  {tech.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Asset Filter */}
        <div className="w-[180px]">
          <Select
            value={filters.assetId}
            onValueChange={(val) => onFilterChange("assetId", val || "all")}
          >
            <SelectTrigger className="h-8 text-xs bg-card border-border">
              <SelectValue placeholder="All Equipment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Equipment</SelectItem>
              {MOCK_ASSETS.map((asset) => (
                <SelectItem key={asset.id} value={asset.id}>
                  {asset.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Location Filter */}
        <div className="w-[170px]">
          <Select
            value={filters.location}
            onValueChange={(val) => onFilterChange("location", val || "all")}
          >
            <SelectTrigger className="h-8 text-xs bg-card border-border">
              <SelectValue placeholder="All Locations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {MOCK_LOCATIONS.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Date Filter */}
        <div className="w-[140px]">
          <Select
            value={filters.dateFilter}
            onValueChange={(val) => onFilterChange("dateFilter", val || "all")}
          >
            <SelectTrigger className="h-8 text-xs bg-card border-border">
              <SelectValue placeholder="Due Date" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any Due Date</SelectItem>
              <SelectItem value="today">Due Today</SelectItem>
              <SelectItem value="next_7_days">Next 7 Days</SelectItem>
              <SelectItem value="overdue">Overdue Only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="ml-auto text-muted-foreground font-mono tabular-nums text-xs">
          Showing {totalFiltered} records
        </div>
      </div>
    </div>
  );
}
