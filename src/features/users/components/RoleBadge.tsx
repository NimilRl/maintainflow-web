/**
 * @file RoleBadge.tsx
 * @description Accessible role pill badge per design.md §3 and Industrial Precision token rules.
 * Pairs icon + label + semantic token styling (never color alone) for WCAG AA compliance.
 * Handles Admin, Manager, Technician, Requester, and Viewer roles.
 */
import React from "react";
import {
  ShieldCheck,
  Briefcase,
  Wrench,
  HelpCircle,
  Eye,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface RoleBadgeProps {
  roleName?: string | null;
  roleId?: string | null;
  className?: string;
}

interface RoleConfig {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  style: string;
}

function getRoleConfig(nameOrId?: string | null): RoleConfig {
  const normalized = (nameOrId || "").toLowerCase().trim();

  if (normalized.includes("admin")) {
    return {
      label: "Admin",
      icon: ShieldCheck,
      style:
        "bg-primary/10 text-primary border-primary/20 dark:bg-primary/20 dark:text-primary dark:border-primary/30",
    };
  }

  if (normalized.includes("manager")) {
    return {
      label: "Manager",
      icon: Briefcase,
      style:
        "bg-info/10 text-info border-info/20 dark:bg-info/20 dark:text-info dark:border-info/30",
    };
  }

  if (normalized.includes("technician")) {
    return {
      label: "Technician",
      icon: Wrench,
      style:
        "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800",
    };
  }

  if (normalized.includes("requester")) {
    return {
      label: "Requester",
      icon: HelpCircle,
      style:
        "bg-warning/10 text-warning border-warning/20 dark:bg-warning/20 dark:text-warning dark:border-warning/30",
    };
  }

  if (normalized.includes("viewer")) {
    return {
      label: "Viewer",
      icon: Eye,
      style:
        "bg-muted text-muted-foreground border-border dark:bg-muted/50 dark:text-muted-foreground",
    };
  }

  return {
    label: nameOrId || "User",
    icon: UserCheck,
    style: "bg-muted text-foreground border-border",
  };
}

export function RoleBadge({
  roleName,
  roleId,
  className = "",
}: RoleBadgeProps) {
  const config = getRoleConfig(roleName || roleId);
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium border select-none shrink-0",
        config.style,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}

export default RoleBadge;
