# Inventory — Mobile Design Spec

## 1. Purpose
The Inventory domain manages multi-location spare parts stock levels, bin/shelf warehouse locations, minimum safety thresholds, stock transfers, physical cycle count audits, and transaction ledger histories. On mobile, stockroom clerks and field technicians use Inventory to perform rapid bin-to-bin transfers, record inventory adjustments upon taking parts for work orders, scan shelf barcodes, and execute physical cycle counts directly in warehouse aisles.

## 2. Users & permissions
- **View Inventory & Transactions:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:197`).
- **Adjust Stock, Transfer, & Cycle Count:** `owner`, `admin`, `manager`, `technician` (source: `canManageInventory` in `src/lib/permissions.ts:45`).
- **Restricted:** `requester`, `operator` have no access to stock adjustments or inventory ledger.

## 3. Web reference
- **Web routes:** `/parts` (`src/app/(app)/parts/page.tsx`), TransferDialog
- **Key web components/files:**
  - `src/features/inventory/components/TransferDialog.tsx`
  - `src/features/inventory/hooks/useInventory.ts`
  - `src/lib/api/generated/inventory/inventory.ts`

## 4. Section & theme
- **Section:** `supply`
- **Section color tokens:**
  - `--section-supply-fg`: Warm amber text and package icons
  - `--section-supply-tint`: Soft amber/brown tinted container surfaces
  - `--section-supply-solid`: Primary action buttons and transfer highlights
  - `--section-supply-on`: High-contrast text on solid supply buttons
- **Semantic tokens:** Designed exclusively using `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success` (positive stock), `text-danger` (depleted/low stock), `text-warning` (below reorder point).

## 5. Screens

### 5.1 Stockroom & Bin Inventory Screen (route: `/(tabs)/supply/inventory`)
- **Maps to web:** Multi-location inventory view in parts catalog
- **Layout:**
  - Header: Title ("Inventory & Stock"), Location/Warehouse picker pill, Barcode Scanner icon
  - Low-stock warning banner (e.g. `3 parts below minimum reorder point`)
  - Search & Filter bar: Search parts, Filter by Bin/Aisle, Filter `Low Stock`
  - FlashList of Inventory Stock Cards:
    - Part SKU & Name
    - Current Quantity on Hand vs. Minimum threshold
    - Stockroom Location & Bin Tag (e.g. `Bin A-12`)
    - Quick Action Buttons: "Adjust Stock", "Transfer"
  - Bottom Action: "Start Cycle Count" sticky button
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `InventoryStockCard` | Web inventory row | `item: PartInventory`, `onAdjust`, `onTransfer` | `bg-card border border-border rounded-xl p-4 mb-3 shadow-sm` |
  | `StockLevelPill` | Web quantity badge | `qty: number`, `min: number` | `px-2.5 py-1 rounded-full text-xs font-bold border` |
  | `BinLocationTag` | Location chip | `locationName: string` | `flex-row items-center gap-1 text-xs text-muted-foreground` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Part Name & SKU | string | Bold text + Monospace | `part.name`, `part.sku` |
  | Quantity on Hand | number | Bold integer `42 units` | `quantityOnHand` |
  | Min / Max Threshold | number | `Min: 10 / Max: 100` | `minimumQuantity`, `maximumQuantity` |
  | Location / Bin | string | Pin icon + Text | `location.name` |
- **Actions:**
  - Tap "Adjust": opens Stock Adjustment BottomSheet (`/supply/inventory/adjust?partId=[id]`)
  - Tap "Transfer": opens Transfer Dialog Sheet (`/supply/inventory/transfer?partId=[id]`)
  - Tap Barcode Scanner: launches camera to scan shelf or bin label
  - Pull-to-refresh: refetches inventory list
- **States:** Loading shimmer, empty state ("No inventory items in this location"), low stock alert state.
- **Navigation:** Comes from Supply tab; exit to adjust, transfer, or cycle count.

---

### 5.2 Stock Adjustment Sheet (route: `/supply/inventory/adjust`)
- **Maps to web:** Stock adjustment flow (`AdjustInventoryDto`)
- **Layout:**
  - Header: Drag handle, "Adjust Stock Level"
  - Part Summary Card: Name, SKU, Current stock on hand
  - Adjustment Type Toggle: `Add (+)` | `Remove (-)` | `Set Exact (=)`
  - Quantity Input: Numeric stepper buttons (`-` / `+`) and direct numeric keypad input
  - New Resulting Stock preview (e.g. `Current 12 -> New 15`)
  - Reason Selector (Dropdown: `Received Shipment`, `Damaged / Scrapped`, `Found in Warehouse`, `Work Order Consumption`, `Physical Audit`)
  - Technician Notes input (optional)
  - Bottom Buttons: Cancel (outline), Submit ("Confirm Adjustment")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `QuantityStepperInput` | Numeric stepper | `value`, `onChange` | `flex-row items-center justify-center gap-4 py-3` |
  | `AdjustmentTypeSegment` | Segment controller | `type`, `onSelect` | `flex-row bg-muted p-1 rounded-lg mb-3` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Adjustment Type | Segmented control | yes | `increment`, `decrement`, `set` | — |
  | Quantity | Numeric keypad | yes | Positive number | "Quantity must be greater than 0" |
  | Reason | BottomSheet picker | yes | Min 1 char | "Adjustment reason required" |
  | Notes | `TextInput` | no | Max 255 chars | — |
- **Actions:** Submit calls `POST /api/v1/inventory/adjustments` -> immediately updates stock.
- **States:** Idle, submitting spinner, error alert.
- **Navigation:** Bottom sheet dismisses back to stockroom list.

---

### 5.3 Bin-to-Bin & Facility Transfer Sheet (route: `/supply/inventory/transfer`)
- **Maps to web:** `TransferDialog.tsx` (`src/features/inventory/components/TransferDialog.tsx`)
- **Layout:**
  - Header: Title ("Transfer Parts")
  - Part details: Part name, SKU
  - Source Location selector (shows available quantity at source bin)
  - Destination Location selector (prevents selecting identical source and destination)
  - Transfer Quantity stepper (max constrained to source quantity on hand)
  - Transfer Reason / Work Order link (optional)
  - Submit Button: "Execute Transfer"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `LocationPickerTrigger` | Web select | `label`, `location`, `onPress` | `h-11 px-3 bg-card border border-border rounded-lg flex-row justify-between items-center mb-3` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `fromLocationId` | Location picker | yes | Valid UUID | "Source location required" |
  | `toLocationId` | Location picker | yes | Valid UUID != source | "Destination must differ from source" |
  | `quantity` | Numeric input | yes | `1 <= qty <= available` | "Quantity exceeds stock on hand" |
- **Actions:** Submit calls `POST /api/v1/inventory/transfers` with `Idempotency-Key` header.
- **Navigation:** Bottom sheet dismisses upon success.

---

### 5.4 Physical Cycle Count Audit Screen (route: `/supply/inventory/cycle-count`)
- **Maps to web:** `inventoryControllerExecuteCycleCount` workflow
- **Layout:**
  - Header: Back button, Title ("Cycle Count Audit"), Warehouse Location chip
  - Top Bar: Progress counter (`14 of 48 counted`), Barcode Quick-Scanner toggle
  - List of Bin Items to Audit:
    - Item Name, SKU, Expected Stock on Hand
    - Physical Count input (`TextInput` with large numeric keypad)
    - Discrepancy indicator (Green check if matches, Red +/- discrepancy chip if variance detected)
  - Bottom Bar: "Review & Submit Discrepancies"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `CycleCountRow` | Audit row | `part`, `countedQty`, `onChangeCount` | `p-3.5 bg-card border-b border-border flex-row items-center justify-between` |
  | `VarianceChip` | Discrepancy tag | `variance: number` | `text-xs font-bold px-2 py-0.5 rounded` |
- **Actions:**
  - Scan Barcode: auto-focuses matching row and prompts for physical quantity
  - Tap Submit: calls `POST /api/v1/inventory/cycle-counts` -> atomic ledger adjustments
- **States:** Auditing active, submitting discrepancy adjustments, audit completed summary.
- **Navigation:** Deep-linked from inventory screen; back confirms exit without losing unsubmitted counts.

---

### 5.5 Stock Transaction Ledger Screen (route: `/supply/inventory/transactions`)
- **Maps to web:** `inventoryControllerGetTransactions` audit ledger
- **Layout:**
  - Header: Back button, Title ("Stock Transactions"), Filter button
  - FlashList of Ledger Rows:
    - Action type badge (`ADJUSTMENT`, `TRANSFER_IN`, `TRANSFER_OUT`, `CYCLE_COUNT`, `WO_CONSUMPTION`)
    - Part SKU, Quantity change (`+10` in green, `-4` in red)
    - User responsible, Timestamp, Reason
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TransactionLedgerCard` | Web ledger table row | `tx: InventoryTransaction` | `p-3.5 bg-card border border-border rounded-xl mb-2.5 shadow-sm` |
- **Navigation:** Accessible from Inventory header or Part Detail profile.

## 6. Mobile-native opportunities
- **Continuous Barcode Scanning:** Fast-scanning mode during cycle counts allows technicians to scan bin tags and part barcodes consecutively without touching the screen.
- **Haptic Confirmation:** Success haptic on zero-discrepancy count, warning haptic on variance detected.
- **Offline Count Caching:** Store in-progress cycle count values in local SQLite so inventory audits in dead-zone steel warehouses are not lost.

## 7. Offline & sync
- **Offline Reading:** Stock levels and bin locations are cached locally.
- **Offline Mutations:** Cycle counts and stock transfers are saved in local queue with idempotency keys and synced once connected.
- **Conflict Rule:** Server-wins on stock availability; transfers reject with HTTP 409 if source stock was consumed elsewhere while offline.

## 8. Accessibility
- All quantity steppers feature large 48×48 pt touch targets.
- Discrepancy states communicate with both color and +/- text symbols for color-blind accessibility.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the backend enforce strict serial number tracking per part during cycle counts, or are counts purely aggregate quantities?
- `UNKNOWN — needs confirmation`: Can cycle counts be saved as a draft on the backend before final atomic submission?
