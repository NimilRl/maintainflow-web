# Analytics — Mobile Design Spec

## 1. Purpose
The Analytics domain provides real-time operational intelligence, equipment reliability metrics, workload distribution, and financial spend tracking. On mobile, it equips maintenance leaders, plant managers, and supervisors with a high-level "Maintenance Pulse", immediate operational anomaly alerts, work order completion velocity, and cost breakdowns directly from the shop floor.

## 2. Users & permissions
- **Allowed Roles:** `owner`, `admin`, `manager`, `viewer` (source: `src/components/layout/navConfig.ts:229`).
- **Restricted Roles:** `technician`, `requester`, `operator` do not have access to executive analytics dashboards by default.
- **Actions:**
  - View KPI dashboard & pulse metrics: `owner`, `admin`, `manager`, `viewer`
  - Toggle observation windows (7d, 30d, 90d, 12M): `owner`, `admin`, `manager`, `viewer`
  - Filter by site / asset category: `owner`, `admin`, `manager`, `viewer`
  - Export PDF / CSV summary sheet: `owner`, `admin`, `manager`

## 3. Web reference
- **Web routes:** `/reporting` (`src/app/(app)/reporting/page.tsx`)
- **Key web components/files:**
  - `src/features/analytics/components/MaintenancePulse.tsx`
  - `src/features/analytics/components/OperationalSignals.tsx`
  - `src/features/analytics/components/WorkOrdersStatusDistribution.tsx`
  - `src/features/analytics/components/AssetReadinessCard.tsx`
  - `src/features/analytics/components/CostsOverTimeChart.tsx`
  - `src/features/analytics/components/CostsByTypeChart.tsx`
  - `src/features/analytics/components/ReportingSkeleton.tsx`
  - `src/features/analytics/hooks/useAnalytics.ts`
  - `src/features/analytics/types.ts`

## 4. Section & theme
- **Section:** `insights`
- **Section color tokens:**
  - `--section-insights-fg`: Text / icon accent for insights header and active tabs
  - `--section-insights-tint`: Tinted card backgrounds and badge containers
  - `--section-insights-solid`: Dominant metric highlights and active chart lines
  - `--section-insights-on`: Text color on top of solid insights background
- **Semantic tokens:** Strictly semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`). Supports all 7 themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) across Light and Dark modes.

## 5. Screens

### 5.1 Analytics Pulse Overview (route: `/(tabs)/insights`)
- **Maps to web:** `ReportingPage` (`src/app/(app)/reporting/page.tsx`) Overview tab
- **Layout:**
  - Screen Header: Title ("Maintenance Pulse"), Site selector chip, Time-range selector chip, Refresh button
  - Layer A: Maintenance Pulse KPI carousel (Backlog pressure, Asset readiness, Spend concentration, Monthly run-rate)
  - Layer B: Operational Signals vertical stack (Actionable alert cards with priority badges and quick-nav links)
  - Layer C: Operational Breakdowns (Horizontal work order status pipeline bar + Asset readiness availability ring)
  - Layer D: Spending Highlights (Monthly expenditure trend preview + Cost by type donut summary)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PulseKpiCard` | `MaintenancePulse.tsx` | `label`, `value`, `sub`, `status`, `onPress` | `bg-card border border-border rounded-xl p-4 shadow-sm min-w-[160px]` |
  | `OperationalSignalCard` | `OperationalSignals.tsx` | `signal: OperationalSignal`, `onPressCta` | `bg-card border border-border rounded-xl p-3 mb-2 flex-row items-start gap-3` |
  | `StatusDistributionBar` | `WorkOrdersStatusDistribution.tsx` | `items: WoStatusItem[]`, `total: number` | `bg-card border border-border rounded-xl p-4 space-y-3` |
  | `AssetReadinessGauge` | `AssetReadinessCard.tsx` | `onlineRate: number`, `breakdown: AssetStatusItem[]` | `bg-card border border-border rounded-xl p-4 flex-col items-center` |
  | `CostsSummaryCard` | `CostsByTypeChart.tsx` | `data: CostByTypeItem[]`, `dominant: DominantCostType` | `bg-card border border-border rounded-xl p-4` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Total Work Orders | number | Integer | Calculated from `woStatus` count sum |
  | Active Work Orders | number | Integer | Sum of `open` + `in_progress` |
  | Backlog Pressure | number | Percentage `0.0%` | `activeWorkOrders / totalWorkOrders` |
  | Asset Availability Rate | number | Percentage `0.0%` | `onlineAssets / totalAssets` |
  | Dominant Cost Category | string | Capitalized text | `dominantCostType.label` |
  | Total Spent YTD | number | Currency `$#,##0.00` | `totalCosts` from `costs-by-type` |
  | Peak Spend Month | string | Short month `'YY` | `peakSpendMonth.formattedMonth` |
  | Operational Signals | array | List of cards | Derived from backlog/offline asset alerts |
- **Form fields (if any):** None (read-only analytical view with filter selectors).
- **Actions:**
  - Pull-to-refresh: re-executes all 4 analytics query endpoints
  - Tap Signal card CTA: navigates directly to filtered Work Orders list or Offline Assets list
  - Tap Time-Range chip: opens bottom sheet filter (7 days, 30 days, 90 days, 12 months)
  - Tap Site selector: opens site-picker modal
- **States:**
  - Loading: `ReportingSkeleton` pulse placeholders mimicking card dimensions
  - Empty: `EmptyState` ("No maintenance activity recorded for this period")
  - Error: `ErrorState` with backend error message and "Retry" button
  - Offline: Cached TanStack Query snapshot with "Offline Snapshot" badge
  - No-permission: Muted screen with ShieldAlert icon and "Reporting restricted to Managers & Admins"
  - Success: Full interactive pulse dashboard
- **Navigation:**
  - Entry: Bottom tab bar "Insights"
  - Exit to Work Orders: `/(tabs)/work-orders?status=open`
  - Exit to Assets: `/(tabs)/equipment/assets?status=offline_unplanned`
- **Mobile adaptation notes:** Replaces web 2-column flex grid with a responsive vertical scroll container. Replaces desktop tooltips with touchable breakdown cards and bottom sheet details.

---

### 5.2 Cost & Financial Detail Screen (route: `/insights/costs`)
- **Maps to web:** `CostsOverTimeChart.tsx` & `CostsByTypeChart.tsx` expanded view
- **Layout:**
  - Header: Back button, Title ("Spend Analysis"), Currency indicator
  - Time horizon selector pills (3M, 6M, 12M, All)
  - Monthly Spend chart (Native SVG or Victory-Native bar chart with pan/zoom)
  - Cost Type Breakdown list (Labor, Parts, Contractor, Other) with spend bars and percentage share
  - Highlight callout card: Peak spend month vs. Average monthly run-rate
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `MonthlySpendBarChart` | `CostsOverTimeChart.tsx` | `data: CostOverTimeItem[]`, `onSelectBar` | `w-full h-64 bg-card rounded-xl p-3 border border-border` |
  | `CostCategoryRow` | `CostsByTypeChart.tsx` | `item: CostByTypeItem`, `percentage: number` | `flex-row justify-between items-center py-3 border-b border-border` |
  | `SpendInsightBanner` | `CostsOverTimeChart.tsx` | `peak: PeakSpendMonth`, `average: number` | `bg-muted/40 rounded-xl p-3 border border-border mt-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Month | string | `YYYY-MM` -> `MMM 'YY` | `costs-over-time.month` |
  | Monthly Total | number | Currency `$#,##0` | `costs-over-time.total` |
  | Cost Category | string | Title case | `costs-by-type.type` |
  | Category Total | number | Currency `$#,##0.00` | `costs-by-type.total` |
  | Share of Spend | number | Percentage `0.0%` | `total / grandTotal * 100` |
- **Form fields:** None.
- **Actions:**
  - Tap on Bar: reveals popover with month name and exact cost breakdown
  - Pull-to-refresh: refetches financial rollups
- **States:** Loading skeleton, empty state, error state, offline cache.
- **Navigation:** Comes from `/(tabs)/insights` Spend Card tap; back button returns to overview.
- **Mobile adaptation notes:** Switched from web Recharts SVG responsive container to native SVG bar renderer optimized for 60fps scrolling.

---

### 5.3 Reliability & Asset Health Screen (route: `/insights/reliability`)
- **Maps to web:** `AssetReadinessCard.tsx` + `useReportsControllerGetPmCompliance`
- **Layout:**
  - Header: Back button, Title ("Asset Reliability & Health")
  - Overall fleet uptime badge (e.g. `96.4% Uptime`)
  - Status Breakdown cards: Online, Planned Downtime, Unplanned Downtime, Decommissioned
  - Unplanned Downtime Alert Banner with link to impacted critical equipment
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FleetUptimeHeader` | `AssetReadinessCard.tsx` | `rate: number`, `totalAssets: number` | `bg-card border border-border rounded-xl p-4 items-center` |
  | `AssetStatusTile` | `AssetReadinessCard.tsx` | `status: AssetStatusType`, `count: number` | `bg-card border border-border rounded-lg p-3 flex-1 m-1` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Total Fleet Assets | number | Integer | `totalAssets` |
  | Online Assets | number | Integer | `onlineAssets` |
  | Offline Unplanned | number | Integer | `offlineAssets` |
  | Decommissioned | number | Integer | `decommissionedAssets` |
  | Uptime Availability | number | Percentage `0.0%` | `assetOnlineRate` |
- **Actions:** Tap on "Offline Unplanned" navigates directly to Asset Directory filtered by `status=offline_unplanned`.
- **States:** Standard loading, empty, error, offline cached.
- **Navigation:** Comes from `/(tabs)/insights` Asset Readiness Card; back button returns to overview.
- **Mobile adaptation notes:** Converts web multi-segment progress bar into large touchable metric tiles.

## 6. Mobile-native opportunities
- **Haptics:** Light haptic feedback (`expo-haptics`) when tapping chart data bars, switching date filters, or triggering pull-to-refresh.
- **Share Sheet:** Native share sheet integration (`expo-sharing`) to export formatted PDF or image snapshot of the Maintenance Pulse card directly to messaging apps or email.
- **Push Notification Integration:** Tapping critical downtime push notifications deep links directly into `/insights/reliability`.

## 7. Offline & sync
- **Offline Behavior:** Read-only cached snapshot. Query data is stored in `AsyncStorage` via TanStack Query persister with a 24-hour cache time and 5-minute stale time.
- **Offline Banner:** Shows "Showing cached data from [timestamp]" when `NetInfo.isConnected === false`.
- **Conflict Rule:** Server-wins (analytics are strictly server-computed aggregations; no offline mutations).

## 8. Accessibility
- All metric cards have explicit `accessibilityRole="button"` and `accessibilityLabel` (e.g., "Active work orders: 14 out of 28, 50% backlog pressure").
- Minimum touch target 44×44 pt on all filter pills, back buttons, and chart points.
- High-contrast compliance across all 7 themes in both light and dark modes. Dynamic font scaling supported via NativeWind font size presets (`text-base`, `text-lg`, `text-2xl`).

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the backend support dynamic date range query parameters (`startDate`, `endDate`) on `GET /api/v1/analytics/costs-by-type` and `GET /api/v1/analytics/costs-over-time`, or are they fixed to active fiscal year / rolling 12 months?
- `UNKNOWN — needs confirmation`: Are mobile technicians expected to see their personal productivity statistics (e.g. personal MTTR, completed orders) under an alternate mobile route, given the executive analytics route is restricted?
