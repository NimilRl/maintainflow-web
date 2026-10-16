/**
 * @file VendorForm.tsx
 * @description React Hook Form + Zod form component for creating and editing vendors.
 * Features visible labels, 10-digit phone validation, and Calm Precision styling.
 */
"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { vendorSchema, VendorFormValues } from "../types";

export interface VendorFormProps {
  initialValues?: Partial<VendorFormValues>;
  onSubmit: (values: VendorFormValues) => Promise<void> | void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function VendorForm({
  initialValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Save vendor",
}: VendorFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VendorFormValues>({
    mode: "onBlur",
    resolver: zodResolver(vendorSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      contact: initialValues?.contact ?? "",
      email: initialValues?.email ?? "",
      phone: initialValues?.phone ?? "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Vendor Name */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="vendor-name"
          className="text-xs font-medium text-foreground select-none"
        >
          Vendor name <span className="text-destructive">*</span>
        </label>
        <Input
          id="vendor-name"
          placeholder="e.g. Acme Industrial Parts, Grainger"
          {...register("name")}
          aria-invalid={!!errors.name}
          className="h-8 text-xs bg-card border-border"
          autoFocus
        />
        {errors.name && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* Contact Person */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="vendor-contact"
          className="text-xs font-medium text-foreground select-none"
        >
          Contact person
        </label>
        <Input
          id="vendor-contact"
          placeholder="e.g. Alice J. Smith"
          {...register("contact")}
          aria-invalid={!!errors.contact}
          className="h-8 text-xs bg-card border-border"
        />
        {errors.contact && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.contact.message}
          </p>
        )}
      </div>

      {/* Email Address */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="vendor-email"
          className="text-xs font-medium text-foreground select-none"
        >
          Email address
        </label>
        <Input
          id="vendor-email"
          type="email"
          placeholder="e.g. orders@acmeindustrial.com"
          {...register("email")}
          aria-invalid={!!errors.email}
          className="h-8 text-xs bg-card border-border"
        />
        {errors.email && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Phone Number */}
      <div className="space-y-1.5 text-left">
        <label
          htmlFor="vendor-phone"
          className="text-xs font-medium text-foreground select-none"
        >
          Phone number
        </label>
        <Input
          id="vendor-phone"
          type="tel"
          placeholder="e.g. 5551234567"
          {...register("phone")}
          aria-invalid={!!errors.phone}
          className="h-8 text-xs font-mono tabular-nums bg-card border-border"
        />
        <p className="text-[11px] text-muted-foreground">
          10-digit number without dashes or spaces (e.g. 5551234567)
        </p>
        {errors.phone && (
          <p className="text-[11px] text-destructive font-medium">
            {errors.phone.message}
          </p>
        )}
      </div>

      {/* Action Buttons */}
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
          size="sm"
          disabled={isSubmitting}
          className="h-8 gap-1.5 text-xs cursor-pointer font-medium"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}

export default VendorForm;
