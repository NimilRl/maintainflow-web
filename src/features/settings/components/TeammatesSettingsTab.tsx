/**
 * @file TeammatesSettingsTab.tsx
 * @description Organization teammates hub covering member defaults, capacity scheduling,
 * and direct management shortcuts to Users, Teams, and Roles & Permissions.
 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Users, Shield, UserCheck, Calendar, ArrowUpRight, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuthStore } from "@/stores/authStore";
import { canManageSettings } from "@/lib/permissions";

const TEAM_CARDS = [
  {
    title: "Teammates & Users",
    description: "Manage individual members, facility scopes, invite statuses, and contact details.",
    href: "/users",
    icon: Users,
    actionLabel: "Manage Users",
  },
  {
    title: "Functional Teams",
    description: "Group technicians by trade (Electrical, HVAC, Mechanical) for batch WO routing.",
    href: "/teams",
    icon: UserCheck,
    actionLabel: "Manage Teams",
  },
  {
    title: "Roles & Permissions",
    description: "Define granular permission sets across Administrator, Full User, and Requester tiers.",
    href: "/roles",
    icon: Shield,
    actionLabel: "Configure Roles",
  },
];

export function TeammatesSettingsTab() {
  const { user } = useAuthStore();
  const canManage = canManageSettings({ role: user?.role ?? ("viewer" as never) });

  const [hourlyRate, setHourlyRate] = useState("45.00");
  const [workingDays, setWorkingDays] = useState("mon-fri");
  const [hoursPerDay, setHoursPerDay] = useState("8");
  const [visibility, setVisibility] = useState("full");

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Teammate organization defaults saved");
  };

  return (
    <div className="space-y-6">
      {/* Directory Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TEAM_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <Link
                    href={card.href}
                    aria-label={`Open ${card.title}`}
                    className="inline-flex items-center justify-center h-7 w-7 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-foreground">{card.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {card.description}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-border/50">
                <Link
                  href={card.href}
                  className="inline-flex items-center justify-center w-full text-xs h-8 rounded-md border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground font-medium transition-colors"
                >
                  {card.actionLabel}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Organization Teammate Defaults Form */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Organization Capacity &amp; Rates Defaults</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Default operational parameters applied when new technicians are invited to the tenant.
          </p>
        </div>

        <form onSubmit={handleSaveDefaults} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-primary" />
              Default Hourly Rate
            </label>
            <Input
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              disabled={!canManage}
              placeholder="e.g. 50.00"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-primary" />
              Standard Working Days
            </label>
            <Select value={workingDays} onValueChange={(val) => setWorkingDays(val ?? "mon-fri")} disabled={!canManage}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Working days" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mon-fri" className="text-xs">Monday – Friday</SelectItem>
                <SelectItem value="mon-sat" className="text-xs">Monday – Saturday</SelectItem>
                <SelectItem value="sun-thu" className="text-xs">Sunday – Thursday</SelectItem>
                <SelectItem value="all-week" className="text-xs">All 7 Days (24/7 Ops)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Hours per Working Day
            </label>
            <Input
              type="number"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(e.target.value)}
              disabled={!canManage}
              min={1}
              max={24}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              WO Visibility Default
            </label>
            <Select value={visibility} onValueChange={(val) => setVisibility(val ?? "full")} disabled={!canManage}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Visibility" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full" className="text-xs">Full Visibility (All Jobs)</SelectItem>
                <SelectItem value="assigned" className="text-xs">Assigned Jobs Only</SelectItem>
                <SelectItem value="team" className="text-xs">Assigned &amp; Team Jobs</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {canManage && (
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end pt-2">
              <Button type="submit" size="sm" className="h-9 rounded-full px-5 text-xs">
                Save teammate defaults
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default TeammatesSettingsTab;
