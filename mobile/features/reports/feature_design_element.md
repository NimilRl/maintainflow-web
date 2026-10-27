# Reports — Mobile Design Spec

## 1. Purpose
Provides maintenance executives, plant managers, and reliability engineers with on-the-go operational intelligence, reliability metrics (MTTR, MTBF, Availability), PM schedule compliance tracking, technician labor and productivity metrics, and detailed cost expenditure breakdowns.

## 2. Users & permissions
- **Admin / Plant Manager / Maintenance Manager:** Full access to all executive KPIs, technician productivity scorecards, compliance percentages, and cost summaries across sites. Can filter by date ranges and export CSV data.
- **Technician:** View-only access to individual productivity metrics or site-level PM compliance (if permitted by tenant role permissions).
- **Requester:** No access to reports.

## 3. Web reference
- Web routes: `/reporting` (Maintenance pulse & reporting dashboard)
- Key web components/files:
  - [ReportingPage](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/reporting/page.tsx)
  - [useReports.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/reports/hooks/useReports.ts)
  - Generated API: `src/lib/api/generated/reports/reports.ts`

## 4. Section & theme
- Section color token: insights (`--section-insights-base`, `--section-insights-accent`, `--section-insights-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Reports Overview & KPIs (`/(tabs)/reports`)
- **Maps to web:** `src/app/(app)/reporting/page.tsx` (Executive KPIs & pulse cards).
- **Layout:** Sticky header with site switcher and date range button (Last 7d, 30d, 90d, Year), horizontal carousel of core KPI cards (MTTR, MTBF, Availability %, PM Compliance %, Spend), report section navigation cards, and operational alerts summary.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `DateRangeHeader` | Custom date header | `range: string, onOpenRangeSheet: () => void` | `flex-row items-center justify-between p-4 bg-card border-b border-border` |
  | `KpiMetricCard` | `KpiCard` | `label: string, value: string, sub?: string, status?: 'good'|'bad'` | `p-4 rounded-xl border border-border bg-card flex-1 min-w-[140px]` |
  | `ReportNavCard` | Navigation card | `title: string, subtitle: string, icon: LucideIcon, onPress` | `flex-row items-center p-4 rounded-xl bg-card border border-border mb-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | MTTR | Number | Decimal (e.g. `2.4 hrs`) | `summary.mttrHours` |
  | MTBF | Number | Integer (e.g. `340 hrs`) | `summary.mtbfHours` |
  | Availability | Number | Percentage (e.g. `98.2%`) | `summary.availabilityPercent` |
  | PM Compliance | Number | Percentage (e.g. `91.5%`) | `summary.pmCompliancePercent` |
  | Fleet Downtime | Number | Hours (e.g. `48.0 hrs`) | `summary.totalDowntimeHours` |
  | Downtime Incidents | Number | Count (e.g. `12`) | `summary.downtimeIncidentsCount` |
  | Total Spend | Number | Currency (e.g. `$38,450`) | `summary.totalMaintenanceCost` |
  | Completed WOs | Number | Count (e.g. `142 / 158`) | `summary.completedWorkOrders`, `summary.totalWorkOrders` |
- **Actions:**
  - Tap date range button: Opens bottom sheet date range picker (Last 7 days, 30 days, 90 days, Year-to-date, Custom).
  - Tap KPI card: Expands trend chart interval breakdown.
  - Tap "PM Compliance" card: Navigates to `/(tabs)/reports/pm-compliance`.
  - Tap "Technician Productivity" card: Navigates to `/(tabs)/reports/tech-productivity`.
  - Tap "Cost Summary" card: Navigates to `/(tabs)/reports/cost-summary`.
  - Pull-to-refresh: Refetches all 4 report endpoints in parallel.
- **States:**
  - Loading: 4-slot skeleton cards.
  - Empty: Empty illustration with prompt to generate and log work order activities.
  - Error: Error banner with retry button.
- **Navigation:** Arrives from tab bar `/(tabs)/reports`. Navigates to sub-report screens.
- **Mobile adaptation notes:** Converts multi-column dashboard into stacked KPI swipeable pills and dedicated detail sub-screens.

---

### 5.2 PM Compliance Report (`/(tabs)/reports/pm-compliance`)
- **Maps to web:** `src/app/(app)/reporting/page.tsx` (PM compliance section).
- **Layout:** Summary gauge / donut progress card (Overall compliance %), 4 KPI counter pills (Scheduled, Completed, On-time, Overdue), and a FlatList of maintenance schedules with individual compliance rates and next trigger dates.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ComplianceSummaryCard` | PM Summary | `rate: number, scheduled: number, completed: number, overdue: number` | `p-5 bg-card rounded-2xl border border-border mb-4` |
  | `ScheduleComplianceItem` | Schedule row | `title: string, compliance: number, nextDue: string` | `p-4 bg-card rounded-xl border border-border mb-2 flex-row justify-between items-center` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Compliance Rate | Number | Percentage with color badge | `summary.complianceRate` |
  | Scheduled Count | Number | Integer | `summary.scheduledCount` |
  | Completed Count | Number | Integer | `summary.completedCount` |
  | Completed On Time | Number | Integer | `summary.completedOnTimeCount` |
  | Overdue Count | Number | Integer with alert color | `summary.overdueCount` |
  | Schedule Name | String | Text | `bySchedule[].scheduleName` |
  | Schedule Compliance | Number | Percentage | `bySchedule[].complianceRate` |
- **Actions:**
  - Pull-to-refresh: Reloads compliance metrics.
  - Tap schedule item: Navigates to the corresponding maintenance plan detail.
- **States:**
  - Loading: Skeleton list items.
  - Empty: "No PM schedules active".
- **Navigation:** Back button returns to `/(tabs)/reports`.
- **Mobile adaptation notes:** Highlights overdue PM items with prominent red badges for mobile technician managers.

---

### 5.3 Technician Productivity (`/(tabs)/reports/tech-productivity`)
- **Maps to web:** `src/app/(app)/reporting/page.tsx` (Technician productivity section).
- **Layout:** Fleet summary header (Fleet on-time rate %, Total hours logged, Total technicians, Avg hours/WO) followed by a ranked FlatList of technician scorecards.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ProductivityFleetHeader` | Fleet stats card | `fleetRate: number, totalHours: number, totalCompleted: number` | `p-4 bg-card rounded-2xl border border-border mb-4` |
  | `TechnicianCard` | Tech scorecard | `name: string, completedWos: number, hours: number, onTimeRate: number` | `p-4 bg-card rounded-xl border border-border mb-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Fleet On-Time Rate | Number | Percentage | `summary.fleetOnTimeRate` |
  | Total Technicians | Number | Count | `summary.totalTechnicians` |
  | Total Hours Logged | Number | Decimal (e.g. `482.5 hrs`) | `summary.totalHoursLogged` |
  | Total WOs Completed | Number | Count | `summary.totalWorkOrdersCompleted` |
  | Fleet Avg Hours / WO | Number | Decimal (e.g. `3.2 hrs`) | `summary.fleetAvgCompletionHours` |
  | Technician Name | String | Text | `technicians[].technicianName` |
  | Technician WOs Completed | Number | Count | `technicians[].workOrdersCompleted` |
  | Technician Hours Logged | Number | Decimal | `technicians[].hoursLogged` |
  | Technician On-Time Rate | Number | Percentage | `technicians[].onTimeRate` |
- **Actions:**
  - Pull-to-refresh: Refetches productivity.
  - Tap technician card: Filters work order list by that technician.
- **States:**
  - Loading: Skeleton cards.
  - Empty: "No technician labor logged in this period".
- **Navigation:** Back button returns to `/(tabs)/reports`.
- **Mobile adaptation notes:** Ranked leaderboard view with avatar chips and on-time percentage bars.

---

### 5.4 Cost Summary (`/(tabs)/reports/cost-summary`)
- **Maps to web:** `src/app/(app)/reporting/page.tsx` (Cost summary section).
- **Layout:** Total expenditure hero card, expense category breakdown chips (Labor, Parts, Downtime, Other), Group-by toggle (By Asset / By Category / By Time), and FlatList of cost items with export button in header.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `CostGrandTotalHero` | Hero card | `total: number` | `p-5 bg-card rounded-2xl border border-border mb-4 items-center` |
  | `CostDistributionPills` | Category cards | `labor: number, parts: number, downtime: number, other: number` | `grid grid-cols-2 gap-2 mb-4` |
  | `CostItemRow` | Cost item row | `label: string, amount: number, percentage: number` | `p-3 bg-card rounded-lg border border-border mb-2 flex-row justify-between` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Grand Total Spend | Number | Currency (e.g. `$94,200.00`) | `summary.grandTotalCost` |
  | Labor Cost | Number | Currency | `summary.totalLaborCost` |
  | Parts Cost | Number | Currency | `summary.totalPartsCost` |
  | Downtime Cost | Number | Currency | `summary.totalDowntimeCost` |
  | Other Cost | Number | Currency | `summary.totalOtherCost` |
  | Cost Item Label | String | Asset or Category name | `items[].label` |
  | Cost Item Amount | Number | Currency | `items[].totalCost` |
- **Actions:**
  - Tap "Export CSV": Calls CSV format endpoint and opens native share sheet.
  - Pull-to-refresh: Refetches cost data.
- **States:**
  - Loading: Skeleton expense breakdown.
  - Empty: "No maintenance costs recorded in selected timeframe".
- **Navigation:** Back button returns to `/(tabs)/reports`.
- **Mobile adaptation notes:** Uses native OS share sheet (`expo-sharing` / `expo-file-system`) for CSV downloads.

---

## 6. Mobile-native opportunities
- **Share Sheet:** One-tap export of CSV report files to email, Slack, or Google Drive via `expo-sharing`.
- **Haptics:** Haptic feedback when switching date ranges or pulling to refresh.
- **Push Notification Deep-links:** Tap on a weekly PM compliance summary push notification navigates straight to `/(tabs)/reports/pm-compliance`.

## 7. Offline & sync
- **Read-only cached:** TanStack Query caches report results for 5 minutes (`staleTime: 1000 * 60 * 5`).
- **Offline indicator:** If offline, a badge indicates "Showing cached report data from [timestamp]". Cannot fetch new date ranges without connectivity.

## 8. Accessibility
- All charts accompanied by accessible numerical labels and data tables.
- Minimum 44pt touch targets on date filters and export buttons.
- VoiceOver / TalkBack announcements for KPI percentages and financial totals.

## 9. Open questions
- `UNKNOWN — needs confirmation`: What default date range should mobile load on startup (Last 30 days vs Current Month)?
- `UNKNOWN — needs confirmation`: Does mobile have permission to view technician hourly cost rates or are rates redacted for non-admin users?
