/**
 * @file types.ts
 * @description Category domain types and Zod schemas matching CreateCategoryDto and live CMMS API.
 * Adheres to rules.md: strictly typed, zero 'any'.
 */
import { z } from "zod";

export interface Category {
  id: string;
  tenantId?: string;
  name: string;
  color?: string | null;
  iconUrl?: string | null;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const categorySchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(100, "Name must be less than 100 characters"),
  color: z.string().optional(),
  description: z
    .string()
    .max(500, "Description must be less than 500 characters")
    .optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const DEFAULT_CATEGORY_COLORS = [
  { name: "Emerald", value: "#059669" },
  { name: "Slate", value: "#334155" },
  { name: "Cyan", value: "#0891B2" },
  { name: "Indigo", value: "#6366F1" },
  { name: "Purple", value: "#9333EA" },
  { name: "Pink", value: "#EC4899" },
  { name: "Red", value: "#EF4444" },
  { name: "Orange", value: "#F97316" },
  { name: "Amber", value: "#F59E0B" },
  { name: "Green", value: "#10B981" },
  { name: "Teal", value: "#14B8A6" },
  { name: "Zinc", value: "#71717A" },
] as const;
