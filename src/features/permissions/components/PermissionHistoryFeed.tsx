/** Audit feed composes filtered streams; one directory page enriches names without per-row requests. */
"use client";
import { useTranslations } from "next-intl";
import { useUsersControllerFindAll } from "@/lib/api/generated/users/users";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { unwrapArray } from "@/lib/api/unwrap";
import type { User } from "@/features/users/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionHistoryRow } from "./PermissionHistoryRow";
import { usePermissionHistory } from "../hooks/usePermissionHistory";
export function PermissionHistoryFeed() {
  const t = useTranslations("permissionAccess");
  const history = usePermissionHistory();
  const users = useUsersControllerFindAll({ page: 1, pageSize: 100 });
  const { roles } = useRoles();
  const names: Record<string, string> = Object.fromEntries(unwrapArray<User>(users.data).map((user) => [user.id, `${user.firstName} ${user.lastName}`.trim() || user.email]));
  for (const role of roles) names[role.id] = role.name;
  return <section aria-label={t("history")} className="flex flex-col gap-4">
    {history.isLoading ? <div role="status">{t("historyLoading")}<Skeleton className="h-24 w-full" /></div> : <>
      {history.isError && <div role="alert"><p>{t("historyFailed")}</p><Button variant="outline" className="min-h-11" onClick={() => void history.refetch()}>{t("retry")}</Button></div>}
      {!history.isError && history.entries.length === 0 && <p role="status">{t("historyEmpty")}</p>}
      {history.entries.length > 0 && <>
        <p role="status">{history.total === undefined ? t("loadedCount", { count: history.entries.length }) : t("historyCount", { count: history.entries.length, total: history.total })}</p>
        <p className="text-sm text-muted-foreground">{t("historyPaging")}</p>
        <ul className="flex flex-col gap-3">{history.entries.map((entry) => <PermissionHistoryRow key={entry.id} entry={entry} names={names} />)}</ul>
      </>}
      {history.hasNextPage && <Button variant="outline" className="min-h-11" disabled={history.isFetching} onClick={() => void history.loadMore()}>{t(history.isFetching ? "loading" : "loadMore")}</Button>}
    </>}
  </section>;
}
