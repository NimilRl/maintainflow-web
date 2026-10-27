"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CreateTeamDto, UpdateTeamDto } from "@/lib/api/generated/model";

const schema = z.object({
  name: z.string().min(1, "Name is required").max(255, "Max 255 characters"),
});

type FormValues = z.infer<typeof schema>;

interface TeamFormProps {
  defaultValues?: Partial<FormValues>;
  onSubmit: (dto: CreateTeamDto | UpdateTeamDto) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function TeamForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = "Save",
}: TeamFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    mode: "onBlur",
    resolver: zodResolver(schema),
    defaultValues: { name: "", ...defaultValues },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-1">
      <div className="space-y-1.5">
        <label className="text-xs font-medium">
          Team name <span className="text-danger">*</span>
        </label>
        <Input {...register("name")} placeholder="e.g. Electricals Team" disabled={isSubmitting} />
        {errors.name && (
          <p role="alert" className="text-xs text-danger">{errors.name.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5 font-semibold">
          {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
