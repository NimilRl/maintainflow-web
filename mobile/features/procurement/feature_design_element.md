# Procurement — Mobile Design Spec

## 1. Purpose
The Procurement domain manages vendor purchase orders, requisition approvals, line item pricing, expected delivery dates, and parts receiving into warehouse stock. On mobile, maintenance supervisors and inventory managers can draft purchase orders, review and approve requisition requests in the field, and receive delivery packages directly at loading docks with automatic stock increments.

## 2. Users & permissions
- **Allowed Roles:** `owner`, `admin`, `manager` (source: `src/components/layout/navConfig.ts:217`).
- **Actions:**
  - Create & Edit PO: `owner`, `admin`, `manager`
  - Submit Requisition: `manager`
  - Approve PO: `owner`, `admin`
  - Cancel PO: `owner`, `admin`, `manager`
  - Receive Shipments: `owner`, `admin`, `manager` (dock clerks with manager permissions)
- **Restricted:** `technician`, `requester`, `viewer` cannot approve or create purchase orders.

## 3. Web reference
- **Web routes:** `/purchase-orders` (`src/app/(app)/purchase-orders/page.tsx`), `/vendors`, `/parts`
- **Key web components/files:**
  - `src/features/procurement/hooks/useProcurement.ts`
  - `src/app/(app)/purchase-orders/page.tsx` (`CreatePODialog`, `ReceiveDialog`, `StatusBadge`)
  - `src/lib/api/generated/procurement/procurement.ts`

## 4. Section & theme
- **Section:** `supply`
- **Section color tokens:**
  - `--section-supply-fg`: Warm amber text and shopping cart icons
  - `--section-supply-tint`: Soft amber surface for order cards
  - `--section-supply-solid`: Primary action buttons and approval badges
  - `--section-supply-on`: High-contrast foreground
- **Semantic tokens:** Strictly semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success` (received), `text-info` (approved), `text-warning` (pending approval), `text-danger` (cancelled)).

## 5. Screens

### 5.1 Purchase Orders Directory Screen (route: `/(tabs)/supply/purchase-orders`)
- **Maps to web:** `PurchaseOrdersPage` (`src/app/(app)/purchase-orders/page.tsx`)
- **Layout:**
  - Header: Back button, Title ("Purchase Orders"), Site filter pill, "+ New PO" button
  - Status Filter Carousel: `All` | `Draft` | `Pending Approval` | `Approved` | `Partially Received` | `Received` | `Cancelled`
  - FlashList of Purchase Order Cards:
    - PO Number (e.g. `PO-1084`) + Status Badge
    - Vendor Name (bold)
    - Total Order Value (e.g. `$3,450.00`)
    - Items count preview (e.g. `4 items`)
    - Expected Delivery Date (calendar icon + date)
    - Quick Action Buttons (based on state: "Approve", "Receive")
  - FAB button: "+ Create PO"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PurchaseOrderCard` | Web table row | `po: PurchaseOrder`, `onPress`, `onApprove`, `onReceive` | `p-4 bg-card border border-border rounded-xl mb-3 shadow-sm` |
  | `PoStatusBadge` | `StatusBadge` in web | `status: string` | `rounded px-2 py-0.5 text-[10px] font-bold border uppercase tracking-wider` |
  | `PoPriceTag` | Price display | `totalCost: number` | `text-base font-bold tabular-nums text-foreground` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | PO Number | string | Monospace bold | `poNumber` |
  | Status | enum | Colored badge | `status` |
  | Vendor Name | string | Bold text | `vendor.name` |
  | Total Cost | number | Currency `$#,##0.00` | Calculated sum of `items[].quantityOrdered * unitCost` |
  | Line Items Count | number | `N items` | `items.length` |
  | Expected Delivery | ISO date | Relative `In 2 days` / date | `expectedDate` |
- **Actions:**
  - Tap card: navigates to PO Detail & Workflow (`/supply/purchase-orders/[id]`)
  - Pull-to-refresh: refetches `GET /api/v1/procurement/purchase-orders`
- **Navigation:** Accessible from Supply tab; exit to detail or create sheet.

---

### 5.2 Purchase Order Detail & Workflow Screen (route: `/supply/purchase-orders/[id]`)
- **Maps to web:** Expanded PO drawer/view
- **Layout:**
  - Header: Back button, PO Number title, More Actions menu (Cancel, Delete)
  - Hero Card: Status Banner, Total Amount, Expected Date, Vendor Contact card
  - Line Items Card:
    - List of parts ordered: Part SKU, Name, Ordered Qty vs Received Qty, Unit Cost, Subtotal
  - Workflow State Action Bar (Sticky at bottom):
    - If `draft`: "Submit for Approval" button
    - If `pending_approval`: "Approve Purchase Order" button (for Admins/Owners)
    - If `approved` or `partially_received`: "Receive Shipment" primary CTA button
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PoLineItemRow` | Line item row | `item: PoItem` | `p-3 bg-card border-b border-border flex-row justify-between items-center` |
  | `WorkflowActionBar` | Bottom action bar | `status`, `onAction` | `p-4 bg-card border-t border-border flex-row gap-2` |
- **Actions:**
  - Tap "Submit": calls `POST /api/v1/procurement/purchase-orders/{id}/submit`
  - Tap "Approve": calls `POST /api/v1/procurement/purchase-orders/{id}/approve`
  - Tap "Receive Shipment": opens `/supply/purchase-orders/receive?id=[id]`
  - Tap "Cancel": calls `POST /api/v1/procurement/purchase-orders/{id}/cancel`
- **Navigation:** Deep-linked from orders list or push alerts; back returns to directory.

---

### 5.3 Create Purchase Order Form (route: `/supply/purchase-orders/create`)
- **Maps to web:** `CreatePODialog` (`src/app/(app)/purchase-orders/page.tsx:99-230`)
- **Layout:**
  - Header: Cancel, Title ("New Purchase Order"), Save button
  - Section 1 (Vendor & Terms):
    - Preferred Vendor picker*
    - Custom PO Number (optional, auto-generated if blank)
    - Expected Delivery Date (native date picker)
    - Order Notes / Instructions
  - Section 2 (Order Line Items):
    - Dynamic list of parts ordered
    - For each item: Part picker*, Quantity Ordered*, Unit Cost* ($)
    - "+ Add Part Line Item" button
  - Order Summary Bar: Subtotal, Estimated Tax, Grand Total ($)
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `vendorId` | BottomSheet select | yes | UUID | "Vendor required" |
  | `poNumber` | `TextInput` | no | Max 100 chars | — |
  | `expectedDate` | DatePicker | no | ISO date | — |
  | `items` | Dynamic rows | yes | Min 1 item | "At least one item required" |
  | `items[].partId` | Part picker | yes | UUID | "Part required" |
  | `items[].quantityOrdered` | Numeric input | yes | Float > 0 | "Must be > 0" |
  | `items[].unitCost` | Numeric input | yes | Float >= 0 | "Cost must be >= 0" |
- **Actions:** Submit calls `POST /api/v1/procurement/purchase-orders`.
- **Navigation:** Modal screen dismisses back to orders list upon success.

---

### 5.4 Receive Parts & Stock Increment Sheet (route: `/supply/purchase-orders/receive`)
- **Maps to web:** `ReceiveDialog` (`src/app/(app)/purchase-orders/page.tsx:232-315`)
- **Layout:**
  - Header: Title ("Receive Shipment"), Subtitle (PO Number)
  - Receiving Location picker* (which warehouse bin receives the parts)
  - Receiving Item Quantities:
    - Each line item displays: Ordered Qty, Previously Received Qty, "Receiving Now" input stepper
  - Delivery / Packing Slip Notes (optional)
  - Submit Button: "Confirm Receipt & Increment Inventory"
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `locationId` | Location picker | yes | Valid warehouse UUID | "Location required" |
  | `notes` | `TextInput` | no | Max 255 chars | — |
- **Actions:** Submit calls `POST /api/v1/procurement/purchase-orders/{id}/receive` -> atomically increments inventory.
- **Navigation:** Bottom sheet dismisses and updates PO status.

## 6. Mobile-native opportunities
- **Packing Slip Photo Attach:** Take a photo of the physical vendor packing slip or invoice and attach to the PO.
- **Barcode Receiving:** Scan barcodes on incoming shipment boxes to verify received parts without manual typing.
- **Haptic Confirmation:** Haptic feedback when purchase order is approved or received.

## 7. Offline & sync
- **Offline Reading:** Purchase orders cached locally.
- **Receiving Offline:** Receiving shipments updates local inventory cache immediately and syncs atomic ledger entries when network reconnects.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All status transitions have explicit screen reader announcements.
- Touch target minimum 44×44 pt on stepper buttons and line item additions.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/procurement/purchase-orders/{id}/receive` accept partial item quantities per line item or does it receive the entire remaining order quantity at once?
- `UNKNOWN — needs confirmation`: What is the auto-generated format for `poNumber` if left blank by the user (e.g. `PO-YYYYMMDD-####`)?
