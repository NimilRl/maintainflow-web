# Assets — Mobile Design Spec

## 1. Purpose
The Assets feature is the operational backbone for equipment maintenance. It tracks machinery, production lines, HVAC units, fleet vehicles, and critical components throughout their lifecycle. On mobile, field technicians and facility managers use Assets to scan equipment QR codes on the shop floor, instantly pull up maintenance records and manuals, inspect parent-child component hierarchies, log machine downtime in real-time, and execute status changes during breakdown events.

## 2. Users & permissions
- **View Assets, Hierarchy, QR Lookup, & History:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:165`).
- **Create & Edit Assets:** `owner`, `admin`, `manager`.
- **Change Status & Log/End Downtime:** `owner`, `admin`, `manager`, `technician` (field engineers can mark equipment offline and start repairs).
- **Delete Asset:** `owner`, `admin`.
- **Restricted:** `requester`, `operator` have view-only access or submit requests referencing assets.

## 3. Web reference
- **Web routes:** `/assets` (`src/app/(app)/assets/page.tsx`), `/plans` (for PM plan linkages).
- **Key web components/files:**
  - `src/features/assets/components/AssetsTable.tsx`
  - `src/features/assets/components/AssetDetailDrawer.tsx`
  - `src/features/assets/components/AssetForm.tsx`
  - `src/features/assets/components/AssetDialog.tsx`
  - `src/features/assets/components/AssetStatusDialog.tsx`
  - `src/features/assets/components/AssetDowntimePanel.tsx`
  - `src/features/assets/components/AssetHistoryPanel.tsx`
  - `src/features/assets/components/AssetHierarchyView.tsx`
  - `src/features/assets/components/AssetStatusBadge.tsx`
  - `src/features/assets/components/CriticalityBadge.tsx`
  - `src/features/assets/hooks/useAssets.ts`
  - `src/features/assets/hooks/useAssetStatus.ts`
  - `src/features/assets/hooks/useAssetHistory.ts`
  - `src/features/assets/types.ts`

## 4. Section & theme
- **Section:** `equipment`
- **Section color tokens:**
  - `--section-equipment-fg`: Equipment blue text and active icons
  - `--section-equipment-tint`: Soft blue container backgrounds for asset cards and hierarchy lines
  - `--section-equipment-solid`: Primary action buttons and status highlight rings
  - `--section-equipment-on`: High-contrast foreground on solid equipment surfaces
- **Semantic tokens:** Exclusively uses `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. Full theme adaptability across all 7 themes in light/dark modes.

## 5. Screens

### 5.1 Asset Directory & Filter List (route: `/(tabs)/equipment/assets`)
- **Maps to web:** `AssetsTable.tsx` (`src/features/assets/components/AssetsTable.tsx`)
- **Layout:**
  - Header: Title ("Assets"), Site context pill, QR Scanner icon button, View Switcher (List / Tree Hierarchy)
  - Search & Quick Filter bar: Search input ("Search by name, tag, model..."), Status filter pills (`All`, `Online`, `Offline`, `High Criticality`)
  - FlashList of Asset Cards: Asset Tag chip, Name, Location pin, Status badge, Criticality indicator
  - Floating Action Button (FAB): "+ New Asset" (for Admin/Manager roles)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `AssetCard` | `AssetsTable` row | `asset: Asset`, `onPress`, `onStatusPress` | `bg-card border border-border rounded-xl p-4 mb-3 shadow-sm` |
  | `AssetStatusPill` | `AssetStatusBadge.tsx` | `status: AssetStatus` | `px-2.5 py-1 rounded-full text-xs font-semibold` |
  | `CriticalityChip` | `CriticalityBadge.tsx` | `criticality: AssetCriticality` | `text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border` |
  | `ScanHeaderButton` | Header action | `onPress` | `h-10 w-10 items-center justify-center rounded-lg bg-card border border-border` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Asset Name | string | Bold text | `name` |
  | Asset Tag | string | Monospace chip `#TAG-01` | `assetTag` |
  | Location | string | Pin icon + text | `location.name` |
  | Operational Status | enum | Color badge (`online`, `offline_planned`, `offline_unplanned`, `decommissioned`) | `status` |
  | Criticality | enum | `low` (gray), `medium` (amber), `high` (danger red) | `criticality` |
  | Model / Serial | string | Secondary text | `model` / `serialNumber` |
- **Form fields (if any):** Search `TextInput` with clear button; Filter sheet trigger.
- **Actions:**
  - Tap card: navigates to Asset Profile screen (`/equipment/assets/[id]`)
  - Tap status pill: opens quick Change Status bottom sheet (`/equipment/assets/change-status`)
  - Pull-to-refresh: re-executes `GET /api/v1/assets`
  - Tap QR icon in header: opens native Camera Barcode Scanner
- **States:** Loading skeleton cards, empty state ("No assets found matching filters"), error state with retry.
- **Navigation:**
  - Entry: Equipment section root
  - Exit to Detail: `/equipment/assets/[id]`
  - Exit to Scan: `/equipment/assets/scan`
  - Exit to Hierarchy: `/equipment/assets/hierarchy`

---

### 5.2 Asset Profile & Detail Screen (route: `/equipment/assets/[id]`)
- **Maps to web:** `AssetDetailDrawer.tsx` (`src/features/assets/components/AssetDetailDrawer.tsx`)
- **Layout:**
  - Header: Back button, Asset Tag title, Share/QR code icon, Edit button (pencil)
  - Hero Status Card: Large status banner (`ONLINE` / `UNPLANNED DOWNTIME`), "Change Status / Log Downtime" CTA button
  - Tabbed Segment Controller: `Overview` | `Downtime Log` | `Work Orders` | `Hierarchy`
  - Content Tab A (Overview): Specifications card (Model, Serial, Manufacturer, Purchase Date/Cost, Category, Location)
  - Content Tab B (Downtime Log): Chronological downtime events list (`AssetDowntimePanel.tsx`)
  - Content Tab C (Work Orders): Active & historical work orders linked to this asset
  - Bottom Bar: "+ Create Work Order for this Asset"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `AssetHeroBanner` | `AssetDetailDrawer` header | `asset`, `onChangeStatus` | `bg-card border border-border rounded-xl p-4 mb-4` |
  | `DowntimeEventRow` | `AssetDowntimePanel.tsx` | `log: AssetDowntimeLog`, `onEndDowntime` | `bg-card border border-border rounded-lg p-3 mb-2` |
  | `AssetSpecItem` | `AssetDetailDrawer` spec row | `label`, `value` | `flex-row justify-between py-2 border-b border-border/50 text-xs` |
  | `CreateWoStickyButton` | Action bar | `onPress` | `bg-primary text-primary-foreground h-12 rounded-xl items-center justify-center mx-4 my-2` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Asset ID | uuid | Hidden identifier | `id` |
  | Name & Tag | string | Header text | `name`, `assetTag` |
  | Status & Criticality | enums | Badges | `status`, `criticality` |
  | Location & Area | string | Linkable text | `location.name` |
  | Parent Equipment | string | Tapable reference | `parentAssetId` |
  | Manufacturer & Model | string | Text | `manufacturer`, `model` |
  | Serial Number | string | Monospace text | `serialNumber` |
  | Purchase Date & Cost | date / currency | `MM/DD/YYYY` & `$#,##0.00` | `purchaseDate`, `purchaseCost` |
  | Total Downtime Hours | number | `##.0 hrs` | Calculated from downtime logs |
- **Form fields:** None (actions trigger modal sheets).
- **Actions:**
  - Tap "Change Status": opens status transition modal
  - Tap "End Downtime": prompts to record end-time and repair costs
  - Tap "+ Create Work Order": navigates to `/(tabs)/work-orders/create?assetId=[id]`
  - Tap QR Code: displays full-screen high-res printable QR code modal
- **States:** Loading skeleton, asset not found error (404), offline cached view.
- **Navigation:** Comes from asset list or QR scan result.

---

### 5.3 Asset Create & Edit Form (route: `/equipment/assets/create-edit`)
- **Maps to web:** `AssetForm.tsx` & `AssetDialog.tsx` (`src/features/assets/components/AssetForm.tsx`)
- **Layout:**
  - Header: Cancel button, Title ("New Asset" / "Edit Asset"), Save button
  - Scrollable Form Section 1 (Identification): Name*, Asset Tag*, Category, Location picker
  - Section 2 (Criticality & Hierarchy): Criticality selector (Low, Medium, High pills), Parent Asset picker
  - Section 3 (Technical Details): Manufacturer, Model, Serial Number
  - Section 4 (Financial): Purchase Date (native date picker), Purchase Cost (numeric currency input)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormFieldInput` | `Input` | `control`, `name`, `label`, `required` | `h-11 px-3 bg-card border border-border rounded-lg text-sm mb-3` |
  | `CriticalitySegmentPicker` | `assetCriticalityEnum` selector | `value`, `onChange` | `flex-row gap-2 my-2` |
  | `LocationSelectTrigger` | Location dropdown trigger | `value`, `onPress` | `h-11 px-3 bg-card border border-border rounded-lg flex-row justify-between items-center` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `name` | `TextInput` | yes | 1–100 characters | "Asset name is required (max 100)" |
  | `assetTag` | `TextInput` | yes | 1–50 characters, unique | "Asset tag is required (max 50)" |
  | `category` | BottomSheet picker | no | string | — |
  | `locationId` | BottomSheet picker | no | UUID | — |
  | `parentAssetId` | BottomSheet picker | no | UUID | — |
  | `criticality` | Segment button | yes | `low` \| `medium` \| `high` | "Criticality selection required" |
  | `model` | `TextInput` | no | max 100 chars | — |
  | `serialNumber` | `TextInput` | no | max 100 chars | — |
  | `manufacturer` | `TextInput` | no | max 100 chars | — |
  | `purchaseDate` | DatePicker | no | ISO date string | — |
  | `purchaseCost` | `TextInput` (numeric) | no | Positive number | "Cost must be a valid number" |
- **Actions:** Submit form -> calls `POST /api/v1/assets` or `PATCH /api/v1/assets/{id}`.
- **States:** Idle, validating, submitting spinner, error banner on duplicate asset tag (409).
- **Navigation:** Modal stack; dismisses back to asset list or asset detail upon success.

---

### 5.4 QR & Barcode Scanner Screen (route: `/equipment/assets/scan`)
- **Maps to web:** QR code lookup API integration (`assetsControllerLookupByQr`)
- **Layout:**
  - Full-screen Camera viewfinder (`expo-camera` / BarCodeScanner)
  - Target reticle box overlay with pulsing scan line
  - Flashlight toggle button (top right), Close button (top left)
  - Bottom instruction card: "Align equipment QR code or barcode inside frame"
  - Manual search fallback input ("Or type asset tag manually...")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `BarcodeCameraView` | `expo-camera` | `onBarcodeScanned`, `torch` | `flex-1 w-full bg-black` |
  | `ScannerReticle` | Custom SVG overlay | `isScanning` | `border-2 border-primary rounded-2xl w-64 h-64` |
  | `ManualTagFallback` | Input bar | `onSubmit` | `bg-card/90 rounded-xl p-3 mx-4 mb-8 border border-border` |
- **Actions:**
  - Barcode detected: triggers audio/haptic beep -> calls `GET /api/v1/assets/lookup/qr?code=[scanned_value]`
  - If asset found: immediately navigates to `/equipment/assets/[id]`
  - If asset not found: displays BottomSheet prompt: "Asset not found. Would you like to create a new asset with tag [tag]?"
- **States:** Camera permissions requesting, permission denied banner, scanning active, resolving.
- **Navigation:** Returns to calling screen or pushes directly to `/equipment/assets/[id]`.

---

### 5.5 Change Status & Downtime Logger Sheet (route: `/equipment/assets/change-status`)
- **Maps to web:** `AssetStatusDialog.tsx` (`src/features/assets/components/AssetStatusDialog.tsx`)
- **Layout:**
  - Header: "Change Asset Status"
  - Radio options: `Online`, `Offline (Planned)`, `Offline (Unplanned / Breakdown)`, `Decommissioned`
  - Required Reason input (TextInput, multiline)
  - Optional Linked Work Order picker
  - Optional Downtime Cost input (when ending downtime)
  - Submit Button: "Update Status & Log Downtime"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `StatusRadioOption` | `AssetStatusDialog` radio | `status`, `selected`, `onSelect` | `flex-row items-center p-3 rounded-lg border border-border mb-2` |
  | `ReasonInput` | `AssetStatusDialog` text | `value`, `onChangeText`, `error` | `bg-background border border-border rounded-lg p-2.5 h-20 text-sm` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Status | Radio group | yes | Valid status enum | "Status required" |
  | Reason | Multiline TextInput | yes | Min 1 character | "A reason is required to update status" |
  | Linked Work Order | BottomSheet select | no | UUID | — |
- **Actions:** Submit calls `PATCH /api/v1/assets/{id}/status` or `POST /api/v1/assets/{id}/downtime`.
- **States:** Idle, submitting, success toast with haptic feedback.
- **Navigation:** Bottom sheet dismisses and updates parent asset view.

---

### 5.6 Asset Hierarchy View Screen (route: `/equipment/assets/hierarchy`)
- **Maps to web:** `AssetHierarchyView.tsx` (`src/features/assets/components/AssetHierarchyView.tsx`)
- **Layout:**
  - Header: Back button, Title ("Equipment Hierarchy Tree"), Collapse/Expand All toggle
  - Recursive collapsible tree view: Parent facilities -> Production units -> Machines -> Sub-assemblies
  - Each node shows: Indentation guidelines, Chevron toggle, Asset Name, Status dot, Tag chip
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `HierarchyTreeNode` | `AssetHierarchyView` item | `node: AssetHierarchyNode`, `depth`, `onPress` | `flex-row items-center py-2.5 pl-4 pr-3 border-b border-border/40` |
- **Actions:** Tap node navigates to `/equipment/assets/[id]`; tap chevron toggles branch expansion.
- **States:** Loading hierarchy tree, empty hierarchy, error state.
- **Navigation:** Pushed from Asset Directory header switcher.

## 6. Mobile-native opportunities
- **Camera Barcode & QR Scanner:** Native hardware camera scanner for physical asset identification in under 200ms.
- **Offline Downtime Logging:** Record breakdown timestamps locally even in zero-cell basement mechanical rooms.
- **GPS Geotagging:** Option to capture current device GPS coordinates when creating or verifying an asset location.
- **Haptics:** Haptic feedback when barcode is successfully recognized and when toggling machinery status.

## 7. Offline & sync
- **Offline Read:** Download entire asset directory for the active site locally for offline scanning and specifications viewing.
- **Offline Mutations:** Status updates and downtime logs are written to SQLite/TanStack offline mutation queue.
- **Conflict Rule:** Server-wins on metadata edits; Last-write-wins on status timestamp transitions with device timestamp preservation.

## 8. Accessibility
- Minimum 44×44 pt touch targets on all tree hierarchy chevrons and status buttons.
- VoiceOver / TalkBack announcements for asset status changes and camera barcode detection.
- Distinct color and icon shape differentiation for each status (never color alone).

## 9. Open questions
- `UNKNOWN — needs confirmation`: When calling `GET /api/v1/assets/lookup/qr?code=...`, does `code` represent the raw QR string, or must it match the `assetTag` exactly?
- `UNKNOWN — needs confirmation`: Is `ImportAssetsDto` (`POST /api/v1/assets/import`) intended for mobile bulk imports (e.g. CSV upload) or web admin only?
