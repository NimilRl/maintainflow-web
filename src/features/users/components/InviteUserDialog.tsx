/**
 * @file InviteUserDialog.tsx
 * @description Modal dialog wrapping InviteUserForm for inviting teammates.
 * Composes shadcn Dialog primitives per design.md.
 */
"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { InviteUserForm } from "./InviteUserForm";
import type { Role, InviteUserFormValues } from "../types";
import type { UserSiteOption } from "../hooks/useUsers";

export interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roles: Role[];
  sites: UserSiteOption[];
  defaultSiteId?: string | null;
  onSubmit: (values: InviteUserFormValues) => Promise<void> | void;
  isSubmitting?: boolean;
}

export function InviteUserDialog({
  open,
  onOpenChange,
  roles,
  sites,
  defaultSiteId,
  onSubmit,
  isSubmitting = false,
}: InviteUserDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite Teammate</DialogTitle>
          <DialogDescription>
            Send an email invitation to join your facility with assigned role and permissions.
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <InviteUserForm
            roles={roles}
            sites={sites}
            defaultSiteId={defaultSiteId}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
            isSubmitting={isSubmitting}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default InviteUserDialog;
