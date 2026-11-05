/**
 * @file searchAccess.ts
 * @description Global search (Cmd+K) is a server entity search that does not filter by the caller's
 * permissions, so hits are filtered here with the same nav-item permission keys as the sidebar:
 * a hit whose area is known-denied never shows. Unknown permission set keeps everything.
 */
import { NAV_ITEMS } from "@/components/layout/navConfig";
import type { SearchHitDto } from "@/lib/api/generated/model";

const TYPE_TO_NAV_ID: Record<string, string> = {
  asset: "assets",
  work_order: "work-orders",
  part: "parts",
  vendor: "vendors",
};

export function filterHitsByPermission(
  hits: SearchHitDto[],
  permissions: ReadonlySet<string> | null | undefined
): SearchHitDto[] {
  if (!permissions) return hits;
  return hits.filter((hit) => {
    const navId = TYPE_TO_NAV_ID[hit.type as string];
    const key = NAV_ITEMS.find((i) => i.id === navId)?.permission;
    return !key || permissions.has(key);
  });
}
