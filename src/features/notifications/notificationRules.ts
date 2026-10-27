/**
 * @file notificationRules.ts
 * @description Pure rule for the bell's unread badge (FIX-CAP-3). The exact number comes from the server:
 * `GET /notifications?unreadOnly=true&pageSize=1` -> `meta.total`. Counting `isRead === false` inside the
 * 20-row list page would under-count once there are more than 20 notifications, so it is only a fallback,
 * and then it is shown as a lower bound ("20+"), never as a total.
 */
import { readMetaTotal, type HonestCount } from "@/lib/api/counts";

export function deriveUnreadCount(
  unreadResponse: unknown,
  listItems: ReadonlyArray<{ isRead: boolean }>,
  listPageSize: number,
  listTotal: number | null
): HonestCount {
  const serverTotal = readMetaTotal(unreadResponse);
  if (serverTotal !== null) return { kind: "exact", value: serverTotal };

  // Fallback: the unread query is missing or carried no meta.total.
  const unreadOnPage = listItems.filter((n) => !n.isRead).length;
  const listIsComplete = listTotal !== null ? listTotal <= listItems.length : listItems.length < listPageSize;
  return listIsComplete
    ? { kind: "exact", value: unreadOnPage }
    : { kind: "atLeast", value: unreadOnPage };
}
