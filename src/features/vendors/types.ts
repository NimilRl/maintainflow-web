/**
 * @file types.ts
 * @description Vendor domain types and Zod validation schema matching CreateVendorDto and live CMMS API.
 * Adheres to rules.md: strictly typed, zero 'any', phone validation ^\d{10}$.
 */
import { z } from "zod";

export interface Vendor {
  id: string;
  tenantId?: string;
  name: string;
  contact?: string | null;
  email?: string | null;
  phone?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const vendorSchema = z.object({
  name: z
    .string()
    .min(1, "Vendor name is required")
    .max(100, "Vendor name must be less than 100 characters"),
  contact: z
    .string()
    .max(100, "Contact name must be less than 100 characters")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .email("Please enter a valid email address")
    .max(100, "Email must be less than 100 characters")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .regex(/^\d{10}$/, "Phone number must be exactly 10 digits (e.g. 5551234567)")
    .optional()
    .or(z.literal("")),
});

export type VendorFormValues = z.infer<typeof vendorSchema>;
