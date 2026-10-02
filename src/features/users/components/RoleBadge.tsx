/**
 * @file RoleBadge.tsx
 * @description Accessible role pill badge per design.md §6.
 * Uses semantic tokens only — no raw palette classes (indigo-, emerald-, etc.).
 * Roles: owner, admin, manager, technician, requester, viewer (plus unknown fallback).
 */
import React from "react";
import {
  ShieldCheck,
  Briefcase,
  Wrench,
  HelpCircle,
  Eye,
  UserCheck,
  Crown,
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

  if (normalized.includes("owner")) {
    return {
      label: "Owner",
      icon: Crown,
      style: "bg-primary/10 text-primary border-primary/20",
    };
  }

  if (normalized.includes("admin")) {
    return {
      label: "Admin",
      icon: ShieldCheck,
      style: "bg-primary/10 text-primary border-primary/20",
    };
  }

  if (normalized.includes("manager")) {
    return {
      label: "Manager",
      icon: Briefcase,
      style: "bg-info/10 text-info border-info/20",
    };
  }

  if (normalized.includes("technician")) {
    return {
      label: "Technician",
      icon: Wrench,
      // Uses progress token (indigo-family in warm palette) — no palette classes
      style: "bg-progress/10 text-progress border-progress/20",
    };
  }

  if (normalized.includes("requester")) {
    return {
      label: "Requester",
      icon: HelpCircle,
      style: "bg-warning/10 text-warning border-warning/20",
    };
  }

  if (normalized.includes("viewer")) {
    return {
      label: "Viewer",
      icon: Eye,
      style: "bg-muted text-muted-foreground border-border",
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
