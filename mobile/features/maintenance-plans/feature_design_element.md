# Maintenance Plans — Mobile Design Spec

## 1. Purpose
Maintenance Plans (Preventive Maintenance / PM) automate recurring inspection, servicing, and lubrication routines. It supports flexible recurring intervals (hours, days, weeks, months, years, specific weekdays, or end-of-month schedules), automated work order generation, trigger controls, and SLA due windows. On mobile, supervisors and lead technicians can inspect upcoming preventive schedules, pause or activate PM routines, skip upcoming occurrences, and trigger on-demand "Run Now" work orders directly in the field.

## 2. Users & permissions
- **View PM Plans & Generated Orders:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:113`).
- **Create, Edit, Toggle, Skip, & "Run Now":** `owner`, `admin`, `manager` (source: `canManagePMPlans` in `src/lib/permissions.ts:53`).
- **Restricted:** `requester`, `operator` have no access to preventive maintenance schedules.

## 3. Web reference
- **Web routes:** `/plans` (`src/app/(app)/plans/page.tsx`), `/assets`
- **Key web components/files:**
  - `src/features/maintenance-plans/components/MaintenancePlansTable.tsx`
  - `src/features/maintenance-plans/components/PlanDetailsDrawer.tsx`
  - `src/features/maintenance-plans/components/PlanFormDialog.tsx`
  - `src/features/maintenance-plans/components/ScheduleBuilder.tsx`
  - `src/features/maintenance-plans/components/SchedulePreview.tsx`
  - `src/features/maintenance-plans/components/NextRunsPreview.tsx`
  - `src/features/maintenance-plans/components/GeneratedWorkOrdersTab.tsx`
  - `src/features/maintenance-plans/hooks/useMaintenancePlans.ts`
  - `src/features/maintenance-plans/types.ts`

## 4. Section & theme
- **Section:** `work`
- **Section color tokens:**
  - `--section-work-fg`: Teal/emerald text and calendar icons
  - `--section-work-tint`: Soft teal container background
  - `--section-work-solid`: Primary trigger buttons and recurrence badges
  - `--section-work-on`: High-contrast foreground
- **Semantic tokens:** Strictly semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`).

## 5. Screens

### 5.1 Preventive Maintenance Directory Screen (route: `/(tabs)/work/plans`)
- **Maps to web:** `MaintenancePlansTable.tsx` (`src/features/maintenance-plans/components/MaintenancePlansTable.tsx`)
- **Layout:**
  - Header: Back button, Title ("Planned Maintenance"), Site selector, "+ New Plan" button
  - Filter Bar: Status pills (`All`, `Active`, `Paused`), Asset filter chip
  - FlashList of PM Plan Cards:
    - Status Indicator: Active green dot / Paused gray dot
    - Plan Title & Priority badge (`High`, `Medium`, `Low`, `None`)
    - Schedule cadence chip (e.g. `Every 2 weeks on Monday`, `Monthly on last day`)
    - Associated Equipment Asset chip
    - Assigned Lead Technician avatar + name
    - Next Scheduled Run countdown (e.g. `In 3 days — Oct 19`)
    - Action buttons: "Run Now" (lightning bolt), Quick Pause toggle switch
  - Floating Action Button (FAB): "+ Create Plan"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `MaintenancePlanCard` | `MaintenancePlansTable` row | `plan: MaintenancePlan`, `onPress`, `onRunNow`, `onToggle` | `p-4 bg-card border border-border rounded-xl mb-3 shadow-sm` |
  | `ScheduleCadencePill` | `scheduleSummary.ts` helper | `schedule: PmScheduleDto` | `text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-md font-medium` |
  | `RunNowQuickButton` | Action trigger | `onPress`, `isPending` | `h-8 px-2.5 bg-muted rounded-lg border border-border flex-row items-center gap-1` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Title | string | Bold header text | `title` |
  | Priority | enum | Badge (`none`, `low`, `medium`, `high`) | `priority` |
  | Target Asset | object | Tag + Name | `asset.name`, `asset.assetTag` |
  | Recurrence Cadence | string | Human readable text | Derived from `schedule` |
  | Next Run Date | ISO date | Relative + exact formatted date | `nextRunAt` |
  | Active State | boolean | Toggle switch state | `isActive` |
  | Assignee | object | Name + initials | `assignee.firstName` + `lastName` |
- **Actions:**
  - Tap card: navigates to Plan Detail & History (`/work/plans/[id]`)
  - Tap "Run Now": prompts confirmation -> calls `POST /api/v1/preventive-maintenance/{id}/run-now`
  - Tap Toggle: calls `PATCH /api/v1/preventive-maintenance/{id}/toggle`
  - Pull-to-refresh: refetches list
- **Navigation:** Accessible from Work section tab; exit to detail or builder sheet.

---

### 5.2 Plan Detail & Execution History Screen (route: `/work/plans/[id]`)
- **Maps to web:** `PlanDetailsDrawer.tsx` & `GeneratedWorkOrdersTab.tsx`
- **Layout:**
  - Header: Back button, Plan Title, Edit button, More actions menu
  - Hero Card: Next Run countdown banner, "Skip Next Occurrence" button, "Generate Work Order Now" button
  - Tab Controller: `Overview & Cadence` | `Upcoming Occurrences (5)` | `Generated Work Orders`
  - Content Tab 1: Full schedule parameters, target asset specs, due-in hours, skip-if-open setting
  - Content Tab 2: `NextRunsPreview.tsx` projected run dates list
  - Content Tab 3: List of historic work orders generated by this plan with their completion status
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `NextOccurrencesList` | `NextRunsPreview.tsx` | `dates: string[]` | `space-y-2 p-3 bg-card border border-border rounded-xl` |
  | `GeneratedWoRow` | `GeneratedWorkOrdersTab.tsx` | `workOrder`, `onPress` | `flex-row items-center justify-between p-3 border-b border-border` |
- **Actions:**
  - Tap "Skip Next": calls `POST /api/v1/preventive-maintenance/{id}/skip`
  - Tap "Run Now": calls `POST /api/v1/preventive-maintenance/{id}/run-now`
  - Tap Generated Work Order: deep-links to `/(tabs)/work-orders/[id]`
- **Navigation:** Comes from plans list; back returns to directory.

---

### 5.3 PM Schedule Builder & Form Sheet (route: `/work/plans/builder`)
- **Maps to web:** `PlanFormDialog.tsx` & `ScheduleBuilder.tsx`
- **Layout:**
  - Header: Drag handle, Title ("New Maintenance Plan" / "Edit Plan")
  - Section 1 (Basics): Title*, Description, Priority (Pills: None, Low, Med, High), Asset picker, Assignee picker
  - Section 2 (Recurrence Schedule):
    - Unit picker: `Hours` | `Days` | `Weeks` | `Months` | `Years`
    - Interval stepper (e.g. Every `2` weeks)
    - Weekday selector chips (`M`, `Tu`, `W`, `Th`, `F`, `Sa`, `Su`) if unit is Weeks
    - Monthly mode (`Same day of month` vs `Last day of month`) if unit is Months
    - Start Date & Time picker
  - Section 3 (SLA & Constraints):
    - Due within: `168` hours (7 days default)
    - "Skip occurrence if previous work order is still open" switch
  - Live Recurrence Preview banner (`SchedulePreview.tsx`): "Will generate on Mondays every 2 weeks starting Nov 1"
  - Bottom Bar: Cancel, Submit ("Save Maintenance Plan")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `RecurrenceUnitPicker` | Segment buttons | `value`, `onChange` | `flex-row bg-muted p-1 rounded-lg mb-3` |
  | `WeekdaySelector` | Day circular pills | `selectedDays: string[]`, `onToggleDay` | `flex-row justify-between py-2` |
  | `LiveScheduleSummary` | `SchedulePreview.tsx` | `scheduleState` | `p-3 bg-primary/10 border border-primary/20 rounded-xl mb-4 text-xs text-primary` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `title` | `TextInput` | yes | 1–255 characters | "Title is required (max 255)" |
  | `assetId` | BottomSheet picker | no | UUID | — |
  | `assignedToUserId` | BottomSheet picker | no | UUID | — |
  | `scheduleUnit` | Segment control | yes | `hour` \| `day` \| `week` \| `month` \| `year` | — |
  | `scheduleInterval` | Numeric stepper | yes | Min 1 integer | "Interval must be at least 1" |
  | `startDate` | DatePicker | yes | ISO date | "Start date required" |
  | `dueInHours` | Numeric input | no | 1–8760 (default 168) | "Must be between 1 and 8760 hours" |
  | `skipIfOpen` | Switch | no | boolean | — |
- **Actions:** Submit calls `POST /api/v1/preventive-maintenance` or `PATCH /api/v1/preventive-maintenance/{id}`.
- **Navigation:** Modal sheet dismisses back to plans directory.

## 6. Mobile-native opportunities
- **Haptics:** Selection haptic tick when toggling recurrence days or pause switch.
- **Calendar Synchronization:** Option to export future PM occurrences to native device calendar (`expo-calendar`).

## 7. Offline & sync
- **Offline Reading:** Plans and upcoming schedules cached locally in TanStack Query.
- **Offline Mutations:** "Run Now" and "Skip Next" require server confirmation to avoid duplicate work order generation.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All recurrence day chips have full voice labels (e.g. `accessibilityLabel="Select Monday"`).
- Large 44×44 pt touch targets on all stepper controls and action buttons.

## 9. Open questions
- `UNKNOWN — needs confirmation`: What is the maximum number of future occurrences returned by the schedule calculation algorithm?
- `UNKNOWN — needs confirmation`: When `run-now` is invoked, does it immediately trigger a push notification to the assigned technician?
