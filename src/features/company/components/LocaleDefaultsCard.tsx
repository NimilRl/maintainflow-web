/**
 * @file LocaleDefaultsCard.tsx
 * @description Organization locale defaults: timezone selector with UTC offsets,
 * locale / language selection, and real-time live date/time format preview.
 */
"use client";

import React, { useState, useMemo } from "react";
import { UseFormReturn } from "react-hook-form";
import { Globe, Clock, Check, ChevronDown, Search } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  TIMEZONE_OPTIONS,
  LOCALE_OPTIONS,
  type CompanyFormValues,
} from "../types";

interface LocaleDefaultsCardProps {
  form: UseFormReturn<CompanyFormValues>;
  disabled?: boolean;
}

export function LocaleDefaultsCard({ form, disabled = false }: LocaleDefaultsCardProps) {
  const { watch, setValue, formState: { errors } } = form;

  const selectedTimezone = watch("defaultTimezone") || "UTC";
  const selectedLocale = watch("defaultLocale") || "en-US";

  // Timezone search & popover state
  const [tzOpen, setTzOpen] = useState(false);
  const [tzSearch, setTzSearch] = useState("");

  const filteredTimezones = useMemo(() => {
    const q = tzSearch.trim().toLowerCase();
    if (!q) return TIMEZONE_OPTIONS;
    return TIMEZONE_OPTIONS.filter(
      (tz) =>
        tz.value.toLowerCase().includes(q) ||
        tz.label.toLowerCase().includes(q) ||
        tz.offset.toLowerCase().includes(q) ||
        tz.region.toLowerCase().includes(q)
    );
  }, [tzSearch]);

  const activeTzObj = useMemo(
    () => TIMEZONE_OPTIONS.find((t) => t.value === selectedTimezone) || {
      value: selectedTimezone,
      label: selectedTimezone,
      offset: "Custom",
      region: "Custom",
    },
    [selectedTimezone]
  );

  const activeLocaleObj = useMemo(
    () => LOCALE_OPTIONS.find((l) => l.value === selectedLocale) || {
      value: selectedLocale,
      name: selectedLocale,
      nativeName: selectedLocale,
      flag: "🌐",
    },
    [selectedLocale]
  );

  // Live formatted timestamp preview
  const livePreview = useMemo(() => {
    const now = new Date();
    try {
      const fullDate = new Intl.DateTimeFormat(selectedLocale, {
        timeZone: selectedTimezone,
        dateStyle: "full",
      }).format(now);

      const timeWithZone = new Intl.DateTimeFormat(selectedLocale, {
        timeZone: selectedTimezone,
        timeStyle: "medium",
      }).format(now);

      const shortDateTime = new Intl.DateTimeFormat(selectedLocale, {
        timeZone: selectedTimezone,
        dateStyle: "short",
        timeStyle: "short",
      }).format(now);

      return { fullDate, timeWithZone, shortDateTime, error: null };
    } catch (e: any) {
      return {
        fullDate: now.toDateString(),
        timeWithZone: now.toTimeString(),
        shortDateTime: now.toISOString(),
        error: e?.message || "Invalid locale/timezone combination",
      };
    }
  }, [selectedTimezone, selectedLocale]);

  const handleSelectTimezone = (tzValue: string) => {
    setValue("defaultTimezone", tzValue, { shouldDirty: true, shouldValidate: true });
    setTzOpen(false);
    setTzSearch("");
  };

  const handleSelectLocale = (locValue: string) => {
    setValue("defaultLocale", locValue, { shouldDirty: true, shouldValidate: true });
  };

  // Quick timezone pills
  const quickTimezones = [
    { label: "Eastern", val: "America/New_York" },
    { label: "Central", val: "America/Chicago" },
    { label: "Pacific", val: "America/Los_Angeles" },
    { label: "UTC", val: "UTC" },
    { label: "London", val: "Europe/London" },
    { label: "CET / Paris", val: "Europe/Paris" },
    { label: "Tokyo", val: "Asia/Tokyo" },
  ];

  return (
    <Card className="rounded-xl border border-border shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-primary shrink-0" />
          <CardTitle className="text-sm font-semibold">Regional & Locale Defaults</CardTitle>
        </div>
        <CardDescription className="text-xs">
          Establish organization-wide fallback timezone and language preferences used when facility site-level overrides are absent.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Timezone Selection */}
          <div className="space-y-2">
            <Label htmlFor="timezoneSelect" className="text-xs font-medium">
              Default Organization Timezone <span className="text-destructive">*</span>
            </Label>

            <Popover open={tzOpen} onOpenChange={setTzOpen}>
              <PopoverTrigger
                id="timezoneSelect"
                disabled={disabled}
                className="flex h-9 w-full items-center justify-between rounded-lg border border-border bg-card px-3 text-xs sm:text-sm text-foreground shadow-2xs hover:bg-muted/40 focus:border-ring focus:outline-none transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                <div className="flex items-center gap-2 truncate">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="font-medium truncate">{activeTzObj.label}</span>
                  <span className="text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {activeTzObj.offset}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0 ml-1.5" />
              </PopoverTrigger>

              <PopoverContent className="w-[320px] sm:w-[380px] p-2" align="start">
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search timezone, city, or UTC offset..."
                      value={tzSearch}
                      onChange={(e) => setTzSearch(e.target.value)}
                      className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none"
                      autoFocus
                    />
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-0.5 pr-1">
                    {filteredTimezones.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        No timezones match &ldquo;{tzSearch}&rdquo;
                      </p>
                    ) : (
                      filteredTimezones.map((tz) => {
                        const isSelected = selectedTimezone === tz.value;
                        return (
                          <button
                            key={tz.value}
                            type="button"
                            onClick={() => handleSelectTimezone(tz.value)}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-primary text-primary-foreground font-medium"
                                : "hover:bg-muted text-foreground"
                            }`}
                          >
                            <div className="truncate pr-2">
                              <p className="truncate font-medium">{tz.label}</p>
                              <p
                                className={`text-[10px] truncate ${
                                  isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                                }`}
                              >
                                {tz.value} · {tz.region}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-[10px] font-mono px-1 py-0.5 rounded ${
                                  isSelected ? "bg-black/20 text-white" : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {tz.offset}
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-primary-foreground" />}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            {errors.defaultTimezone && (
              <p className="text-xs text-destructive mt-1">{errors.defaultTimezone.message}</p>
            )}

            {/* Quick Timezone Select Pills */}
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[10px] text-muted-foreground select-none">Quick:</span>
              {quickTimezones.map((qt) => {
                const isSelected = selectedTimezone === qt.val;
                return (
                  <button
                    key={qt.val}
                    type="button"
                    onClick={() => handleSelectTimezone(qt.val)}
                    disabled={disabled}
                    className={`text-[10px] h-5 px-1.5 rounded border font-mono transition-all cursor-pointer select-none ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary font-semibold shadow-2xs"
                        : "bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border-border"
                    }`}
                  >
                    {qt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Locale / Language Selection */}
          <div className="space-y-2">
            <Label htmlFor="localeSelect" className="text-xs font-medium">
              Default System Language & Format <span className="text-destructive">*</span>
            </Label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LOCALE_OPTIONS.map((loc) => {
                const isSelected = selectedLocale === loc.value;
                return (
                  <button
                    key={loc.value}
                    type="button"
                    onClick={() => handleSelectLocale(loc.value)}
                    disabled={disabled}
                    className={`flex flex-col items-start p-2 rounded-lg border text-left transition-all cursor-pointer select-none ${
                      isSelected
                        ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30 shadow-2xs"
                        : "border-border bg-card hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-base select-none">{loc.flag}</span>
                      {isSelected && <Check className="w-3 h-3 text-primary" />}
                    </div>
                    <span className="text-xs font-semibold text-foreground mt-1 truncate w-full">
                      {loc.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono truncate w-full">
                      {loc.value}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.defaultLocale && (
              <p className="text-xs text-destructive mt-1">{errors.defaultLocale.message}</p>
            )}
          </div>
        </div>

        {/* Live Date / Time Format Preview Box */}
        <div className="rounded-xl border border-border/80 bg-muted/30 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span>Real-Time Timestamp Display Format</span>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">
              Locale: {activeLocaleObj.value} · Timezone: {activeTzObj.value}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-card p-3 rounded-lg border border-border/60">
            <div>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Full Date</p>
              <p className="font-medium text-foreground mt-0.5 truncate">{livePreview.fullDate}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Standard Time</p>
              <p className="font-mono text-foreground mt-0.5 truncate">{livePreview.timeWithZone}</p>
            </div>
            <div>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Compact Audit Stamp</p>
              <p className="font-mono text-foreground mt-0.5 truncate">{livePreview.shortDateTime}</p>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Work order scheduled dates, downtime logs, and CSV exports will format according to these regional rules.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
