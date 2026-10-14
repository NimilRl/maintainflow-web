/**
 * @file types.ts
 * @description Domain types and Zod validation schemas for Teams & Users.
 * Matches live CMMS backend responses from GET /api/v1/users, GET /api/v1/users/roles,
 * and POST /api/v1/users/invite. Follows rules.md: strictly typed, zero 'any'.
 */
import { z } from "zod";

export interface UserRole {
  id: string;
  name: string;
  tenantId?: string | null;
  isSystemRole?: boolean;
}

export interface UserSite {
  id: string;
  tenantId?: string;
  name: string;
  address?: string | null;
  timezone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserSiteAccess {
  userId: string;
  siteId: string;
  roleId: string;
  site: UserSite;
  role: UserRole;
}

export type UserStatus = "active" | "invited" | "suspended";

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: UserStatus | string;
  lastLoginAt?: string | null;
  siteAccess?: UserSiteAccess[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UsersResponse {
  data: User[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
  };
}

export interface Role {
  id: string;
  name: string;
  tenantId?: string | null;
  isSystemRole?: boolean;
  description?: string;
}

/** Re-exports spec DTO shape for UI consumers */
export interface InviteUserPayload {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  roleId: string;
  siteId: string;
}

export const inviteUserSchema = z.object({
  email: z
    .string()
    .min(1, "Email address is required")
    .email("Please enter a valid email address")
    .max(100, "Email must be less than 100 characters"),
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name must be less than 50 characters"),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name must be less than 50 characters"),
  roleId: z.string().min(1, "Please select a role"),
  siteId: z.string().min(1, "Please select site access"),
});

export type InviteUserFormValues = z.infer<typeof inviteUserSchema>;
