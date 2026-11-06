/**
 * @file UnitOfMeasureSelect.tsx
 * @description Dynamic & searchable Unit of Measure selector for meters, parts, and maintenance readings.
 * Features categorized industrial standard presets (Hours, PSI, °C, RPM, Cycles, etc.),
 * dynamic custom unit creation ("Use custom unit..."), and quick-select suggestion pills.
 */
"use client";

import React, { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Sparkles, X, Plus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface UnitOption {
  value: string;
  label: string;
  category:
    | "Runtime & Time"
    | "Cycles & Counts"
    | "Pressure"
    | "Temperature"
    | "Speed & Vibration"
    | "Electrical"
    | "Flow & Fluid"
    | "Distance";
  description?: string;
}

export const COMMON_UNITS_OF_MEASURE: UnitOption[] = [
  // Runtime & Time
  { value: "Hours", label: "Hours (hrs)", category: "Runtime & Time", description: "Equipment operating / runtime hours" },
  { value: "Minutes", label: "Minutes (min)", category: "Runtime & Time", description: "Short duration / cycle time" },
  { value: "Days", label: "Days", category: "Runtime & Time", description: "Calendar elapsed days" },

  // Cycles & Counts
  { value: "Cycles", label: "Cycles", category: "Cycles & Counts", description: "Press strokes, valve actuations, door cycles" },
  { value: "Revolutions", label: "Revolutions (rev)", category: "Cycles & Counts", description: "Shaft / motor revolutions" },
  { value: "Pieces", label: "Pieces (pcs)", category: "Cycles & Counts", description: "Part count / production items" },
  { value: "Strokes", label: "Strokes", category: "Cycles & Counts", description: "Piston / hydraulic cylinder strokes" },

  // Pressure
  { value: "PSI", label: "PSI (psi)", category: "Pressure", description: "Pounds per sq inch (compressors, hydraulics)" },
  { value: "Bar", label: "Bar", category: "Pressure", description: "Metric pneumatic & hydraulic pressure" },
  { value: "kPa", label: "Kilopascals (kPa)", category: "Pressure", description: "Low pressure / vacuum systems" },
  { value: "MPa", label: "Megapascals (MPa)", category: "Pressure", description: "High pressure hydraulic systems" },

  // Temperature
  { value: "°C", label: "Celsius (°C)", category: "Temperature", description: "Bearing, motor winding, or chiller temp" },
  { value: "°F", label: "Fahrenheit (°F)", category: "Temperature", description: "Imperial temperature monitoring" },

  // Speed & Vibration
  { value: "RPM", label: "RPM", category: "Speed & Vibration", description: "Revolutions per minute (motors, spindles)" },
  { value: "mm/s", label: "Velocity (mm/s)", category: "Speed & Vibration", description: "ISO 10816 vibration severity velocity" },
  { value: "g", label: "Acceleration (g)", category: "Speed & Vibration", description: "Vibration peak acceleration" },
  { value: "Hz", label: "Frequency (Hz)", category: "Speed & Vibration", description: "Hertz / electrical or oscillation frequency" },

  // Electrical
  { value: "Amps", label: "Amperes (A)", category: "Electrical", description: "Current load on electrical motors" },
  { value: "Volts", label: "Volts (V)", category: "Electrical", description: "AC/DC supply voltage" },
  { value: "kW", label: "Kilowatts (kW)", category: "Electrical", description: "Active power consumption" },
  { value: "kWh", label: "Kilowatt-Hours (kWh)", category: "Electrical", description: "Cumulative energy consumption" },

  // Flow & Fluid
  { value: "GPM", label: "Gallons/min (GPM)", category: "Flow & Fluid", description: "Liquid coolant or water flow rate" },
  { value: "LPM", label: "Liters/min (L/min)", category: "Flow & Fluid", description: "Metric fluid flow rate" },
  { value: "CFM", label: "CFM (cu ft/min)", category: "Flow & Fluid", description: "Compressed air volumetric flow" },
  { value: "Gallons", label: "Gallons (gal)", category: "Flow & Fluid", description: "Fluid volume" },
  { value: "Liters", label: "Liters (L)", category: "Flow & Fluid", description: "Metric fluid volume" },

  // Distance
  { value: "Miles", label: "Miles (mi)", category: "Distance", description: "Fleet / vehicle distance" },
  { value: "Kilometers", label: "Kilometers (km)", category: "Distance", description: "Metric vehicle odometer" },
];

export const POPULAR_QUICK_UNITS = [
  "Hours",
  "PSI",
  "°C",
  "RPM",
  "Cycles",
  "Bar",
  "Amps",
  "CFM",
];

export interface UnitOfMeasureSelectProps {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  error?: string;
  description?: string;
  placeholder?: string;
  value?: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  showQuickPills?: boolean;
}

export function UnitOfMeasureSelect({
  id = "unitOfMeasure",
  label = "Unit of Measure",
  required = false,
  error,
  description,
  placeholder = "Select or enter unit...",
  value = "",
  onChange,
  disabled = false,
  className = "",
  showQuickPills = true,
}: UnitOfMeasureSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Normalize search query
  const trimmedQuery = searchQuery.trim();

  // Filter options by search query
  const filteredOptions = useMemo(() => {
    if (!trimmedQuery) return COMMON_UNITS_OF_MEASURE;
    const q = trimmedQuery.toLowerCase();
    return COMMON_UNITS_OF_MEASURE.filter(
      (opt) =>
        opt.value.toLowerCase().includes(q) ||
        opt.label.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q) ||
        (opt.description && opt.description.toLowerCase().includes(q))
    );
  }, [trimmedQuery]);

  // Group filtered options by category
  const groupedOptions = useMemo(() => {
    const groups: Record<string, UnitOption[]> = {};
    for (const opt of filteredOptions) {
      if (!groups[opt.category]) {
        groups[opt.category] = [];
      }
      groups[opt.category].push(opt);
    }
    return groups;
  }, [filteredOptions]);

  // Check if current value matches one of the standard options
  const matchedStandardOption = useMemo(() => {
    return COMMON_UNITS_OF_MEASURE.find(
      (opt) => opt.value.toLowerCase() === value?.toLowerCase()
    );
  }, [value]);

  // Check if search query exactly matches an existing standard unit
  const exactMatchExists = useMemo(() => {
    if (!trimmedQuery) return false;
    return COMMON_UNITS_OF_MEASURE.some(
      (opt) =>
        opt.value.toLowerCase() === trimmedQuery.toLowerCase() ||
        opt.label.toLowerCase() === trimmedQuery.toLowerCase()
    );
  }, [trimmedQuery]);

  const handleSelect = (unitVal: string) => {
    onChange(unitVal);
    setSearchQuery("");
    setOpen(false);
  };

  const handleCustomUnitSubmit = () => {
    if (!trimmedQuery) return;
    onChange(trimmedQuery);
    setSearchQuery("");
    setOpen(false);
  };

  return (
    <div className={cn("space-y-1.5 text-left", className)}>
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="text-xs font-medium text-foreground select-none flex items-center gap-1"
          >
            <span>{label}</span>
            {required && <span className="text-destructive">*</span>}
          </label>
          {value && (
            <span className="text-[10px] text-muted-foreground font-mono">
              Selected: <strong className="text-primary">{value}</strong>
            </span>
          )}
        </div>
      )}

      {/* Combobox Trigger Popover */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-invalid={!!error}
          disabled={disabled}
          className={cn(
            "flex w-full h-8 items-center justify-between rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs text-foreground transition-colors outline-none select-none hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-destructive ring-1 ring-destructive/30",
            !value && "text-muted-foreground"
          )}
        >
          <span className="truncate flex items-center gap-2">
            {value ? (
              <>
                <Badge variant="outline" className="text-[10px] h-4 font-mono px-1.5 bg-primary/5 text-primary border-primary/20">
                  {value}
                </Badge>
                {matchedStandardOption ? (
                  <span className="text-xs text-foreground font-medium truncate">
                    {matchedStandardOption.label}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground italic truncate">
                    (Custom unit)
                  </span>
                )}
              </>
            ) : (
              placeholder
            )}
          </span>
          <ChevronsUpDown className="w-3.5 h-3.5 shrink-0 opacity-50 ml-1" />
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="w-80 p-0 rounded-xl shadow-lg border border-border bg-popover text-popover-foreground z-50 overflow-hidden"
        >
          {/* Search & Custom Input Bar */}
          <div className="p-2 border-b border-border bg-muted/20">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (filteredOptions.length === 1) {
                      handleSelect(filteredOptions[0].value);
                    } else if (trimmedQuery) {
                      handleCustomUnitSubmit();
                    }
                  }
                }}
                placeholder="Search unit or type custom..."
                className="w-full h-8 pl-2.5 pr-8 rounded-md border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-ring focus:ring-1 focus:ring-ring"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Dynamic Custom Unit Prompt */}
            {trimmedQuery && !exactMatchExists && (
              <button
                type="button"
                onClick={handleCustomUnitSubmit}
                className="w-full mt-2 flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs text-left bg-primary/10 hover:bg-primary/20 text-primary font-medium rounded-md border border-primary/20 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-primary" />
                  Use custom unit: <strong className="underline">&quot;{trimmedQuery}&quot;</strong>
                </span>
                <span className="text-[10px] shrink-0 font-normal opacity-80">Enter ↵</span>
              </button>
            )}
          </div>

          {/* Categorized Options List */}
          <div className="max-h-64 overflow-y-auto p-1.5 space-y-2">
            {Object.keys(groupedOptions).length === 0 ? (
              <div className="py-4 text-center text-xs text-muted-foreground space-y-2">
                <p>No standard unit matches &quot;{trimmedQuery}&quot;.</p>
                {trimmedQuery && (
                  <button
                    type="button"
                    onClick={handleCustomUnitSubmit}
                    className="inline-flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
                  >
                    <Plus className="w-3 h-3" />
                    Set &quot;{trimmedQuery}&quot; as custom unit
                  </button>
                )}
              </div>
            ) : (
              Object.entries(groupedOptions).map(([category, items]) => (
                <div key={category} className="space-y-0.5">
                  <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {category}
                  </div>
                  {items.map((opt) => {
                    const isSelected = value?.toLowerCase() === opt.value.toLowerCase();
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={cn(
                          "w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer",
                          isSelected
                            ? "bg-primary text-primary-foreground font-medium"
                            : "hover:bg-muted text-foreground"
                        )}
                      >
                        <div className="flex flex-col min-w-0 pr-2">
                          <span className="font-medium truncate">{opt.label}</span>
                          {opt.description && (
                            <span
                              className={cn(
                                "text-[10px] truncate",
                                isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                              )}
                            >
                              {opt.description}
                            </span>
                          )}
                        </div>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 shrink-0 ml-1.5 text-primary-foreground" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Quick-Select Suggestion Pills */}
      {showQuickPills && (
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          <span className="text-[10px] text-muted-foreground select-none">Quick:</span>
          {POPULAR_QUICK_UNITS.map((u) => {
            const isSelected = value?.toLowerCase() === u.toLowerCase();
            return (
              <button
                key={u}
                type="button"
                disabled={disabled}
                onClick={() => onChange(u)}
                className={cn(
                  "text-[10px] h-5 px-1.5 rounded border font-mono transition-all cursor-pointer select-none",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary font-semibold shadow-2xs"
                    : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border-border"
                )}
              >
                {u}
              </button>
            );
          })}
        </div>
      )}

      {/* Description or Error */}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : description ? (
        <p className="text-[11px] text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

