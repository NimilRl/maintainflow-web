"use client";

import React, { useState } from "react";
import { Building, MapPin, Globe, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSites } from "../hooks/useSites";
import { useSiteStore, type Site } from "@/stores/siteStore";
import { unwrapData } from "@/lib/api/unwrap";

export interface CreateFacilityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (newSite: Site) => void;
}

const COMMON_TIMEZONES = [
  { value: "America/New_York", label: "Eastern Time (America/New_York)" },
  { value: "America/Chicago", label: "Central Time (America/Chicago)" },
  { value: "America/Denver", label: "Mountain Time (America/Denver)" },
  { value: "America/Los_Angeles", label: "Pacific Time (America/Los_Angeles)" },
  { value: "America/Toronto", label: "Toronto / Montreal (America/Toronto)" },
  { value: "America/Detroit", label: "Detroit (America/Detroit)" },
  { value: "America/Vancouver", label: "Vancouver (America/Vancouver)" },
  { value: "America/Phoenix", label: "Arizona (America/Phoenix, no DST)" },
  { value: "America/Anchorage", label: "Alaska (America/Anchorage)" },
  { value: "Pacific/Honolulu", label: "Hawaii (Pacific/Honolulu)" },
  { value: "Europe/London", label: "London / Edinburgh (Europe/London)" },
  { value: "Europe/Paris", label: "Paris / Berlin / Rome (Europe/Paris)" },
  { value: "Asia/Dubai", label: "Dubai (Asia/Dubai, UTC+4)" },
  { value: "Asia/Kolkata", label: "India Standard Time (Asia/Kolkata)" },
  { value: "Asia/Singapore", label: "Singapore (Asia/Singapore, UTC+8)" },
  { value: "Asia/Tokyo", label: "Tokyo (Asia/Tokyo, UTC+9)" },
  { value: "Australia/Sydney", label: "Sydney / Melbourne (Australia/Sydney)" },
  { value: "UTC", label: "Coordinated Universal Time (UTC)" },
];

export function CreateFacilityDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateFacilityDialogProps) {
  const { createSite, isCreating } = useSites();
  const { addSite, getActiveSiteTimezone } = useSiteStore();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [timezone, setTimezone] = useState(() => getActiveSiteTimezone() || "America/New_York");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Facility name is required.");
      return;
    }

    setErrorMessage(null);

    try {
      const rawRes = await createSite({
        name: trimmedName,
        address: address.trim() || undefined,
        timezone: timezone || undefined,
      });

      const data = unwrapData<Record<string, unknown>>(rawRes);
      const newSite: Site = {
        id: (data?.id as string) || (data?.data as Record<string, unknown>)?.id as string || crypto.randomUUID(),
        name: (data?.name as string) || (data?.data as Record<string, unknown>)?.name as string || trimmedName,
        timezone: (data?.timezone as string) || timezone,
        isDefault: false,
      };

      addSite(newSite);
      onCreated?.(newSite);
      toast.success(`Facility "${newSite.name}" created and set as active.`);

      // Reset & close
      setName("");
      setAddress("");
      onOpenChange(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create facility.";
      setErrorMessage(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <Building className="w-5 h-5" />
              </div>
              <DialogTitle className="text-base font-semibold">
                Add New Facility
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Define a new physical operating site. Facilities scope work orders, assets, meters, and sub-locations.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {errorMessage && (
              <div className="p-2.5 rounded-lg text-xs bg-destructive/10 border border-destructive/30 text-destructive">
                {errorMessage}
              </div>
            )}

            {/* Facility Name */}
            <div className="space-y-1.5">
              <Label htmlFor="facility-name" className="text-xs font-medium">
                Facility Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="facility-name"
                placeholder="e.g. West Coast Assembly Plant"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={isCreating}
                autoFocus
                required
                className="text-xs"
              />
            </div>

            {/* Street Address */}
            <div className="space-y-1.5">
              <Label htmlFor="facility-address" className="text-xs font-medium flex items-center gap-1">
                <MapPin className="w-3 h-3 text-muted-foreground" />
                Physical Address <span className="text-[11px] text-muted-foreground">(Optional)</span>
              </Label>
              <Input
                id="facility-address"
                placeholder="e.g. 1040 Automation Way, Bldg 4"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={isCreating}
                className="text-xs"
              />
            </div>

            {/* Timezone */}
            <div className="space-y-1.5">
              <Label htmlFor="facility-timezone" className="text-xs font-medium flex items-center gap-1">
                <Globe className="w-3 h-3 text-muted-foreground" />
                Operating Timezone
              </Label>
              <Select
                value={timezone}
                onValueChange={(val) => setTimezone(val || "America/New_York")}
                disabled={isCreating}
              >
                <SelectTrigger id="facility-timezone" className="text-xs">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {COMMON_TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value} className="text-xs">
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isCreating}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isCreating || !name.trim()}
              className="text-xs gap-1.5"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Facility"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default CreateFacilityDialog;
