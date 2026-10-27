# Meters — Mobile Design Spec

## 1. Purpose
The Meters feature monitors operating hours, mileage, pressure, cycle counts, and energy usage on machinery to drive condition-based maintenance. On mobile, field technicians can inspect current machine gauge levels, record manual readings during physical rounds, verify cumulative odometer values, and trigger maintenance procedures when operational thresholds are reached.

## 2. Users & permissions
- **View Meters & Historical Readings:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:185`).
- **Submit Meter Readings:** `owner`, `admin`, `manager`, `technician` (source: `src/app/(app)/meters/page.tsx:156-200`).
- **Create & Configure Meters:** `owner`, `admin`, `manager`.
- **Restricted:** `requester`, `operator` have no configuration or reading submission access.

## 3. Web reference
- **Web routes:** `/meters` (`src/app/(app)/meters/page.tsx`), `/assets`
- **Key web components/files:**
  - `src/features/meters/hooks/useMeters.ts`
  - `src/app/(app)/meters/page.tsx` (`CreateMeterDialog`, `SubmitReadingDialog`)
  - `src/lib/api/generated/meters/meters.ts`

## 4. Section & theme
- **Section:** `equipment`
- **Section color tokens:**
  - `--section-equipment-fg`: Equipment blue text and gauge icons
  - `--section-equipment-tint`: Soft blue container background for gauge cards
  - `--section-equipment-solid`: Primary action triggers and reading submit buttons
  - `--section-equipment-on`: High-contrast foreground
- **Semantic tokens:** Fully themed via `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-danger`.

## 5. Screens

### 5.1 Meters & Gauges Directory Screen (route: `/(tabs)/equipment/meters`)
- **Maps to web:** `MetersPage` (`src/app/(app)/meters/page.tsx`)
- **Layout:**
  - Header: Back button, Title ("Equipment Meters"), Site selector pill, Barcode Scanner button
  - Search & Filter bar: Search meter name or asset, Filter `Manual` vs `Automated`
  - FlashList of Meter Cards:
    - Gauge icon + Meter Name
    - Attached Equipment Asset Tag & Name
    - Latest Reading value + Unit of Measure (large font, e.g. `1,420.5 hrs`)
    - Cumulative indicator badge ("Cumulative: cannot decrease")
    - Last logged timestamp + User name
    - Quick Action Button: "Log Reading"
  - FAB button: "+ New Meter" (for managers/admins)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `MeterGaugeCard` | Web meter list item | `meter: Meter`, `onPress`, `onLogReading` | `p-4 bg-card border border-border rounded-xl mb-3 shadow-sm` |
  | `ReadingValueDisplay` | Large metric display | `value: number`, `unit: string` | `text-2xl font-bold tabular-nums text-foreground` |
  | `LogReadingQuickBtn` | Action trigger | `onPress` | `h-9 px-3 bg-primary text-primary-foreground rounded-lg flex-row items-center gap-1.5` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Meter Name | string | Bold text | `name` |
  | Unit of Measure | string | Text `hrs`, `PSI`, `kWh` | `unitOfMeasure` |
  | Meter Type | enum | Badge (`MANUAL`, `AUTOMATED`) | `type` |
  | Latest Reading | number | Formatted decimal | `latestReading.value` |
  | Reading Timestamp | ISO date | Relative `2h ago` | `latestReading.createdAt` |
  | Cumulative Flag | boolean | Badge | `isCumulative` |
- **Actions:**
  - Tap "Log Reading": opens Submit Reading BottomSheet (`/equipment/meters/submit-reading?id=[id]`)
  - Tap Card: navigates to Meter Detail & Historical Trend (`/equipment/meters/[id]`)
  - Pull-to-refresh: refetches meter list
- **Navigation:** Accessible from Equipment section tab; exit to reading sheet or meter detail.

---

### 5.2 Meter Detail & Historical Readings Screen (route: `/equipment/meters/[id]`)
- **Maps to web:** Expanded meter view
- **Layout:**
  - Header: Back button, Meter Name, Attached Asset link, "Log Reading" button
  - Hero Gauge Card: Latest reading, measurement unit, recording cadence
  - Trend Chart: Native SVG line chart of readings over time
  - FlashList of Past Readings: Reading value, recorded date, technician name, notes
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ReadingHistoryRow` | Past reading row | `reading` | `flex-row justify-between items-center p-3 border-b border-border` |
  | `MeterTrendLineChart` | Trend chart | `readings` | `w-full h-48 bg-card rounded-xl p-3 border border-border mb-4` |
- **Navigation:** Comes from meters list; back returns to directory.

---

### 5.3 Submit Meter Reading Sheet (route: `/equipment/meters/submit-reading`)
- **Maps to web:** `SubmitReadingDialog` (`src/app/(app)/meters/page.tsx:165-200`)
- **Layout:**
  - Header: Drag handle, Title ("Submit Reading"), Meter Name subtitle
  - Previous Reading callout (e.g. `Last recorded: 1,420.0 hrs`)
  - Large Value Input (`TextInput`, numeric keypad, large 28pt tabular font)
  - Date & Time picker (defaults to now)
  - Technician Notes input (optional)
  - Bottom Buttons: Cancel (outline), Submit ("Save Reading")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `LargeNumericKeypadInput` | `Input` numeric | `value`, `onChangeText`, `unit` | `text-3xl font-mono text-center h-16 bg-background border border-border rounded-xl` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `value` | Numeric keypad | yes | Must be number (and >= previous if cumulative) | "Value cannot decrease for cumulative meters" |
  | `recordedAt` | DatePicker | no | ISO timestamp | — |
  | `notes` | `TextInput` | no | Max 255 chars | — |
- **Actions:** Submit calls `POST /api/v1/meters/{id}/readings`.
- **States:** Idle, submitting, validation error, success toast with haptic feedback.
- **Navigation:** Bottom sheet dismisses back to calling screen.

---

### 5.4 Create Meter Sheet (route: `/equipment/meters/create`)
- **Maps to web:** `CreateMeterDialog` (`src/app/(app)/meters/page.tsx:67-152`)
- **Layout:**
  - Header: "New Equipment Meter"
  - Name* (`TextInput`, max 255 chars)
  - Unit of Measure* (`TextInput`, e.g. `hours`, `PSI`, `km`)
  - Type (Segmented control: `Manual` vs `Automated`)
  - Frequency (TextInput, e.g. `daily`, `weekly`)
  - Cumulative switch ("Readings cannot decrease")
  - Asset picker (optional equipment association)
  - Submit Button: "Create Meter"
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `name` | `TextInput` | yes | 1–255 characters | "Name is required (max 255)" |
  | `unitOfMeasure` | `TextInput` | yes | 1–50 characters | "Unit is required (max 50)" |
  | `type` | Segment control | yes | `MANUAL` \| `AUTOMATED` | — |
  | `isCumulative` | Switch | no | boolean | — |
  | `frequency` | `TextInput` | no | Max 100 characters | — |
- **Actions:** Submit calls `POST /api/v1/meters`.
- **Navigation:** Bottom sheet dismisses upon creation.

## 6. Mobile-native opportunities
- **Camera Barcode Scan:** Scan equipment QR tag to immediately open the meter reading logger for that machine during rounds.
- **Haptic Keypad Feedback:** Haptic feedback on each numeric input press when entering dial readings.
- **Voice Notes:** Dictate meter readings and observation notes using native voice-to-text.

## 7. Offline & sync
- **Offline Reading Submission:** Technicians working in isolated plant basements can record readings offline; cached locally and synced with idempotent timestamps.
- **Conflict Rule:** Server-wins on cumulative validation (if an offline reading is lower than a newly recorded server reading, client is warned).

## 8. Accessibility
- High-contrast 28pt numbers for gauge reading input.
- Clear screen-reader readout of previous reading vs. new reading.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does submitting a meter reading automatically evaluate and trigger meter-based preventive maintenance work orders in the backend?
- `UNKNOWN — needs confirmation`: Are automated meter readings pushed via webhooks or polled from IoT sensors?
