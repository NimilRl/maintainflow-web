/**
 * @file InviteUserForm.tsx
 * @description React Hook Form + Zod form component for inviting a new teammate.
 * Integrates FormSelect for Role selection and EntityCombobox for Site Access.
 * Follows rules.md: strictly typed, zero 'any', WCAG AA accessibility.
 */
"use client";

import React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormSelect } from "@/components/shared/FormSelect";
import { EntityCombobox } from "@/components/shared/EntityCombobox";
import { unwrapArray } from "@/lib/api/unwrap";
import { inviteUserSchema, InviteUserFormValues, Role } from "../types";
import type { UserSiteOption } from "../hooks/useUsers";

export interface InviteUserFormProps {
  roles: Role[];
  sites: UserSiteOption[];
  defaultSiteId?: string | null;
  defaultRoleId?: string | null;
  onSubmit: (values: InviteUserFormValues) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function InviteUserForm({
  roles = [],
  sites = [],
  defaultSiteId,
  defaultRoleId,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: InviteUserFormProps) {
  // Find initial default role if not explicitly provided (e.g. technician or first role)
  const initialRole =
    defaultRoleId ||
    roles.find((r) => r.id === "system-role-technician")?.id ||
    roles[0]?.id ||
    "";

  // Find initial default site if not provided
  const initialSite = defaultSiteId || sites[0]?.id || "";

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<InviteUserFormValues>({
    mode: "onBlur",
    resolver: zodResolver(inviteUserSchema),
    defaultValues: {
      email: "",
      firstName: "",
      lastName: "",
      roleId: initialRole,
      siteId: initialSite,
    },
  });

  // Defensive array normalization for props using centralized unwrapArray helper
  const safeRoles = unwrapArray<Role>(roles);
  const safeSites = unwrapArray<UserSiteOption>(sites);

  const roleOptions = safeRoles.map((role) => ({
    label: role.name,
    value: role.id,
  }));

  const siteOptions = safeSites.map((site) => ({
    id: site.id,
    name: site.name,
  }));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
      {/* Email */}
      <div className="space-y-1.5">
        <label
          htmlFor="invite-email"
          className="text-xs font-medium text-foreground select-none"
        >
          Email address <span className="text-destructive">*</span>
        </label>
        <Input
          id="invite-email"
          type="email"
          placeholder="colleague@company.com"
          {...register("email")}
          aria-invalid={!!errors.email}
          className="h-8 text-xs bg-card border-border"
          autoFocus
        />
        {errors.email && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* First Name & Last Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label
            htmlFor="invite-first-name"
            className="text-xs font-medium text-foreground select-none"
          >
            First name <span className="text-destructive">*</span>
          </label>
          <Input
            id="invite-first-name"
            placeholder="e.g. Alex"
            {...register("firstName")}
            aria-invalid={!!errors.firstName}
            className="h-8 text-xs bg-card border-border"
          />
          {errors.firstName && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.firstName.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="invite-last-name"
            className="text-xs font-medium text-foreground select-none"
          >
            Last name <span className="text-destructive">*</span>
          </label>
          <Input
            id="invite-last-name"
            placeholder="e.g. Mercer"
            {...register("lastName")}
            aria-invalid={!!errors.lastName}
            className="h-8 text-xs bg-card border-border"
          />
          {errors.lastName && (
            <p className="text-[11px] text-destructive font-medium">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      {/* Role Selection */}
      <div className="space-y-1.5">
        <label
          htmlFor="invite-role"
          className="text-xs font-medium text-foreground select-none"
        >
          Role & permissions <span className="text-destructive">*</span>
        </label>
        <Controller
          control={control}
          name="roleId"
          render={({ field }) => (
            <FormSelect
              id="invite-role"
              placeholder="Select a role..."
              value={field.value}
              onValueChange={field.onChange}
              options={roleOptions}
              error={errors.roleId?.message}
            />
          )}
        />
      </div>

      {/* Facility / Site Access */}
      <div className="space-y-1.5">
        <label
          htmlFor="invite-site"
          className="text-xs font-medium text-foreground select-none"
        >
          Primary facility / site <span className="text-destructive">*</span>
        </label>
        <Controller
          control={control}
          name="siteId"
          render={({ field }) => (
            <EntityCombobox
              id="invite-site"
              placeholder="Select facility assignment..."
              searchPlaceholder="Search facilities..."
              options={siteOptions}
              value={field.value}
              onChange={(val) => field.onChange(val || "")}
              error={errors.siteId?.message}
              clearable={false}
            />
          )}
        />
        <p className="text-[11px] text-muted-foreground">
          Teammate will be granted access to this facility and its work orders.
        </p>
      </div>

      {/* Form Action Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isSubmitting}
          className="h-8 text-xs cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="default"
          size="sm"
          disabled={isSubmitting}
          className="h-8 text-xs gap-1.5 cursor-pointer font-semibold shadow-xs"
        >
          {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Send invitation</span>
        </Button>
      </div>
    </form>
  );
}

export default InviteUserForm;
