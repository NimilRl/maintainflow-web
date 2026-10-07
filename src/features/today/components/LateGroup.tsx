/**
 * @file LateGroup.tsx
 * @description One lateness group in "Needs attention": a coloured left bar, a header with icon,
 * label and (when the data set is complete) the group count, then the rows.
 * Colours follow design.md status semantics: 4+ days = danger, 1 to 3 days = warning,
 * late today = neutral-status. The label is always shown, so colour is never the only signal.
 */
import { Clock, TriangleAlert, type LucideIcon } from "lucide-react";
import { TODAY_COPY } from "../copy";
import type { LateGroupKey } from "../lateGroups";
import type { SiteDayBounds, TodayWorkOrder } from "../types";
import { TodayWorkOrderRow } from "./TodayWorkOrderRow";

const STYLE: Record<LateGroupKey, { bar: string; text: string; icon: LucideIcon }> = {
  late4: { bar: "border-danger", text: "text-danger", icon: TriangleAlert },
  late1to3: { bar: "border-warning", text: "text-warning", icon: TriangleAlert },
  lateToday: { bar: "border-neutral-status", text: "text-neutral-status", icon: Clock },
};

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
  return (
    <div data-testid={`today-group-${groupKey}`} className={`border-l-[3px] ${style.bar}`}>
      <p className={`flex items-center gap-1.5 px-4 pt-3 pb-1 text-xs font-semibold ${style.text}`}>
        <Icon className="size-3.5" aria-hidden="true" />
        {TODAY_COPY.attention[groupKey]}
        {total !== undefined && <span className="font-mono tabular-nums">({total})</span>}
      </p>
      <ul className="divide-y divide-border-subtle">
        {rows.map((wo) => (
          <TodayWorkOrderRow key={wo.id} wo={wo} lateToday={groupKey === "lateToday"} bounds={bounds} siteZone={siteZone} />
        ))}
      </ul>
    </div>
  );
}

export default LateGroup;
