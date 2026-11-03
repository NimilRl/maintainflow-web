/** Expandable who/when/what audit record, with translated verbs and safe name fallbacks. */
"use client";
import { useFormatter, useTranslations } from "next-intl";
import type { PermissionAuditEntry } from "../hooks/usePermissionHistory";
import { diffOverrides } from "../permissionsOverridesRules";
import { readOverrideSnapshot, readRoleSnapshot } from "../permissionsHistoryRules";
import { diffRolePermissions } from "../permissionsRules";
import { usePermissionLabel } from "../hooks/usePermissionLabel";

export function PermissionHistoryRow({ entry, names }: { entry: PermissionAuditEntry; names: Record<string, string> }) {
  const t = useTranslations("permissionAccess");
  const format = useFormatter();
  const { permissionLabel } = usePermissionLabel();
  const actor = entry.user?.name || `${entry.user?.firstName ?? ""} ${entry.user?.lastName ?? ""}`.trim() || entry.user?.email || entry.userEmail || names[entry.userId ?? ""] || t("unknownActor");
  const target = names[entry.entityId] || t(entry.entityType === "role" ? "aRole" : "aTeammate");
  const details = entry.details ?? entry.metadata ?? entry.diff;
  const before = details?.before ?? entry.oldValues;
  const after = details?.after ?? entry.newValues;
  const diff = diffOverrides(readOverrideSnapshot(before), readOverrideSnapshot(after));
  const roleDiff = diffRolePermissions(readRoleSnapshot(before), readRoleSnapshot(after));
  const changes = [
    ...roleDiff.granted.map((key) => ({ key, text: t("historyAllowed", { actor, permission: permissionLabel(key), target }), reason: undefined })),
    ...roleDiff.revoked.map((key) => ({ key, text: t("historyBlocked", { actor, permission: permissionLabel(key), target }), reason: undefined })),
    ...diff.added.map((item) => ({ key: item.permissionKey, text: t(item.effect === "deny" ? "historyBlocked" : "historyAllowed", { actor, permission: permissionLabel(item.permissionKey), target }), reason: item.reason })),
    ...diff.changed.map(({ after }) => ({ key: after.permissionKey, text: t(after.effect === "deny" ? "historyBlocked" : "historyAllowed", { actor, permission: permissionLabel(after.permissionKey), target }), reason: after.reason })),
    ...diff.removed.map((item) => ({ key: item.permissionKey, text: t("historyInherited", { actor, permission: permissionLabel(item.permissionKey), target }), reason: item.reason })),
  ];
  const roleVerb = entry.action.includes("delete") ? "historyRoleDeleted" : entry.action.includes("create") ? "historyRoleCreated" : "historyRoleUpdated";
  const summary = entry.entityType === "role" ? t(roleVerb, { actor, target }) : changes[0]?.text ?? t("historyOverridesUpdated", { actor, target });
  const date = new Date(entry.createdAt);
  return <li className="rounded-lg border border-border bg-card p-4">
    <p className="break-words font-medium">{summary}</p>
    <p className="text-sm text-muted-foreground">{actor} · <time dateTime={entry.createdAt}>{Number.isNaN(date.getTime()) ? t("unknownTime") : format.dateTime(date, { dateStyle: "medium", timeStyle: "short" })}</time></p>
    <details><summary className="flex min-h-11 cursor-pointer items-center text-sm text-primary">{t("details")}</summary>
      {changes.length > 0 ? <ul className="flex flex-col gap-2">{changes.map((change) => <li key={change.key}>{change.text}{change.reason && <p className="break-words text-muted-foreground">{t("reason")}: {change.reason}</p>}</li>)}</ul> : <p>{t("noDetails")}</p>}
    </details>
  </li>;
}
