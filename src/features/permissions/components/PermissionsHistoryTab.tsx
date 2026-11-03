/** Owner/admin-only history gate, including partial read failures and honest cursor counts. */
"use client";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/stores/authStore";
import { canManagePermissions } from "@/lib/permissions";
import { PermissionHistoryFeed } from "./PermissionHistoryFeed";
export function PermissionsHistoryTab() {
  const user = useAuthStore((state) => state.user);
  const t = useTranslations("permissionAccess");
  if (!canManagePermissions({ role: user?.role ?? "operator" })) return <p role="status">{t("restricted")}</p>;
  return <PermissionHistoryFeed />;
}
