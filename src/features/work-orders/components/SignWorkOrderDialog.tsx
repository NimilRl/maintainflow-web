"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, PenLine } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect } from "@/components/shared/FormSelect";
import { Controller } from "react-hook-form";
import { SignatureRole } from "@/lib/api/generated/model";
import type { SignWorkOrderDto } from "@/lib/api/generated/model";

const schema = z.object({
  signatureImageUrl: z.string().url("Must be a valid URL to an uploaded signature image"),
  signedByName: z.string().max(255).optional(),
  role: z.enum(["technician", "supervisor", "customer"] as const).optional(),
});

type FormValues = z.infer<typeof schema>;

interface SignWorkOrderDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSign: (dto: SignWorkOrderDto) => void;
  isSigning?: boolean;
}

const ROLE_OPTIONS = [
  { label: "Technician", value: SignatureRole.technician },
  { label: "Supervisor", value: SignatureRole.supervisor },
  { label: "Customer", value: SignatureRole.customer },
];

export function SignWorkOrderDialog({
  open,
  onOpenChange,
  onSign,
  isSigning = false,
}: SignWorkOrderDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { signatureImageUrl: "", signedByName: "", role: undefined },
  });

  function handleClose(v: boolean) {
    if (!v) reset();
    onOpenChange(v);
  }

  function onSubmit(values: FormValues) {
    const dto: SignWorkOrderDto = {
      signatureImageUrl: values.signatureImageUrl,
      signedByName: values.signedByName || undefined,
      role: values.role,
    };
    onSign(dto);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenLine className="h-4 w-4" />
            Sign work order
          </DialogTitle>
          <DialogDescription>
            Upload a signature image first (via attachments), then paste the URL below to confirm sign-off.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Signature image URL <span className="text-danger">*</span></label>
            <Input
              {...register("signatureImageUrl")}
              placeholder="https://…/signature.png"
              disabled={isSigning}
            />
            {errors.signatureImageUrl && (
              <p role="alert" className="text-xs text-danger">{errors.signatureImageUrl.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Signed by name</label>
            <Input
              {...register("signedByName")}
              placeholder="Full name (leave blank to use your account name)"
              disabled={isSigning}
            />
          </div>

          <Controller
            name="role"
            control={control}
            render={({ field }) => (
              <FormSelect
                label="Role"
                placeholder="Select role…"
                value={field.value ?? ""}
                onValueChange={field.onChange}
                options={ROLE_OPTIONS}
                disabled={isSigning}
              />
            )}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => handleClose(false)} disabled={isSigning}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSigning} className="gap-1.5 font-semibold">
              {isSigning && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSigning ? "Signing…" : "Sign work order"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default SignWorkOrderDialog;
