/** Flag/role gate mounts no override hooks until an authorized user opens a person. */
"use client";
import { useAuthStore } from "@/stores/authStore";
import { canManagePermissions } from "@/lib/permissions";
import { isPermissionOverridesEnabled } from "../flag";
import { UserOverridesEditor } from "./UserOverridesEditor";
import type { User } from "@/features/users/types";
export interface UserOverridesDialogProps {
  open: boolean; onOpenChange: (open: boolean) => void; user: User; siteId: string;
  onCount: (userId: string, count: number) => void;
}
export function UserOverridesDialog(props: UserOverridesDialogProps) {
  const user = useAuthStore((state) => state.user);
  if (!isPermissionOverridesEnabled() || !props.open || !canManagePermissions({ role: user?.role ?? "operator" })) return null;
  return <UserOverridesEditor key={`${props.user.id}:${props.siteId}`} {...props} />;
}
