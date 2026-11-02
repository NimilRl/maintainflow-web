/**
 * @file permissions.ts
 * @description Permission and role-based access control (RBAC) engine.
 * Evaluates access based on the role × accountType matrix defined in MAINTAINX_FLOW §7.
 * Per rules.md §3: server is the ultimate source of truth; client gating is cosmetic/informational.
 */

export type UserRole =
  | "owner"
  | "admin"
  | "manager"
  | "technician"
  | "requester"
  | "operator";

export type AccountType = "Full User" | "Requester" | "Viewer";

export type PlanCode = "FREE" | "CORE" | "PREMIUM";

export interface PermissionContext {
  role: UserRole;
  accountType?: AccountType;
  planCode?: PlanCode;
}

/**
 * Checks whether the current user has permission to create or edit work orders.
 */
export function canManageWorkOrders(ctx: PermissionContext): boolean {
  if (ctx.accountType === "Viewer") return false;
  if (ctx.role === "operator") return false;
  return true;
}

/**
 * Checks whether the user can change system settings or manage company-wide resources.
 */
export function canManageSettings(ctx: PermissionContext): boolean {
  return ctx.role === "owner" || ctx.role === "admin";
}

/**
 * Checks whether the user can manage inventory parts and restock levels.
 */
export function canManageInventory(ctx: PermissionContext): boolean {
  if (ctx.accountType === "Viewer" || ctx.accountType === "Requester") return false;
  return ["owner", "admin", "manager", "technician"].includes(ctx.role);
}

/**
 * Checks whether the user can manage preventive maintenance plans.
 */
export function canManagePMPlans(ctx: PermissionContext): boolean {
  if (ctx.accountType === "Viewer" || ctx.accountType === "Requester") return false;
  return ["owner", "admin", "manager"].includes(ctx.role);
}

/**
 * Checks whether the user can manage the permissions matrix.
 * Visible and editable by owners and admins only (cosmetic, server enforces).
 */
export function canManagePermissions(ctx: PermissionContext): boolean {
  return ctx.role === "owner" || ctx.role === "admin";
}

