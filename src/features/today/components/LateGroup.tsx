/**
 * @file LateGroup.tsx
 * @description One lateness group in "Needs attention": a coloured left bar, a header with icon,
 * label and (when the data set is complete) the group count, then the rows.
 * Colours follow design.md status semantics: 4+ days = danger, 1 to 3 days = warning,
 * late today = neutral-status. The label is always shown, so colour is never the only signal.
 */
import Link from "next/link";
import { Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import { TODAY_COPY, fill } from "../copy";
import type { LateGroupKey } from "../lateGroups";
import type { SiteDayBounds, TodayWorkOrder } from "../types";
import { TodayWorkOrderRow } from "./TodayWorkOrderRow";

const STYLE: Record<LateGroupKey, { bar: string; text: string; icon: LucideIcon }> = {
  late4: { bar: "border-danger", text: "text-danger", icon: TriangleAlert },
  late1to3: { bar: "border-warning", text: "text-warning", icon: TriangleAlert },
  lateToday: { bar: "border-neutral-status", text: "text-neutral-status", icon: Clock },
};

const MORE_TEMPLATE: Record<LateGroupKey, string> = {
  late4: TODAY_COPY.attention.moreLate4,
  late1to3: TODAY_COPY.attention.moreLate1to3,
  lateToday: TODAY_COPY.attention.moreLateToday,
};

const MAX_GROUP_ROWS = 4;

export interface LateGroupProps {
  groupKey: LateGroupKey;
  rows: TodayWorkOrder[];
  /** Full group size; omitted when the data set is capped (no invented counts). */
  total?: number;
  bounds: SiteDayBounds;
  siteZone: string;
}

export function LateGroup({ groupKey, rows, total, bounds, siteZone }: LateGroupProps) {
  const style = STYLE[groupKey];
  const Icon = style.icon;
  const visible = rows.slice(0, MAX_GROUP_ROWS);
  const remaining = rows.length - visible.length;

  return (
    <div
      id={`today-group-${groupKey}`}
      tabIndex={-1}
      data-testid={`today-group-${groupKey}`}
      className={`border-l-[3px] outline-none ${style.bar}`}
    >
      <p className={`flex items-center gap-1.5 px-4 pt-3 pb-1 text-xs font-semibold ${style.text}`}>
        <Icon className="size-3.5" aria-hidden="true" />
        {TODAY_COPY.attention[groupKey]}
        {total !== undefined && <span className="font-mono tabular-nums">({total})</span>}
      </p>
      <ul className="divide-y divide-border-subtle">
        {visible.map((wo) => (
          <TodayWorkOrderRow key={wo.id} wo={wo} lateToday={groupKey === "lateToday"} bounds={bounds} siteZone={siteZone} />
        ))}
      </ul>
      {remaining > 0 && (
        <div className="px-4 py-2 border-t border-border-subtle">
          <Link
            href="/work-orders"
            data-testid={`today-more-${groupKey}`}
            className="inline-flex min-h-11 items-center text-xs text-muted-foreground hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            {fill(MORE_TEMPLATE[groupKey], { count: remaining })}
          </Link>
        </div>
      )}
    </div>
  );
}

export default LateGroup;
