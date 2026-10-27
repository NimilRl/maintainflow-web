# Parts — Mobile Design Spec

## 1. Purpose
The Parts feature manages the master spare parts catalog, manufacturer part numbers (SKUs), barcodes, unit costs, preferred vendors, and reorder levels. On mobile, technicians use the Parts catalog to scan physical spare parts, verify stockroom availability before starting repairs, check replacement compatibility, and add consumed materials to active work orders.

## 2. Users & permissions
- **View Parts Catalog & Availability:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:197`).
- **Create & Edit Parts:** `owner`, `admin`, `manager`, `technician` (source: `canManageInventory` in `src/lib/permissions.ts:45`).
- **Delete Parts:** `owner`, `admin`.
- **Restricted:** `requester`, `operator` have view-only access or cannot view parts inventory.

## 3. Web reference
- **Web routes:** `/parts` (`src/app/(app)/parts/page.tsx`), `/purchase-orders`
- **Key web components/files:**
  - `src/features/parts/components/PartsTable.tsx`
  - `src/features/parts/components/PartDialog.tsx`
  - `src/features/parts/components/PartForm.tsx`
  - `src/features/parts/components/LowStockBadge.tsx`
  - `src/features/parts/hooks/useParts.ts`
  - `src/features/parts/types.ts`

## 4. Section & theme
- **Section:** `supply`
- **Section color tokens:**
  - `--section-supply-fg`: Warm amber text and package icons
  - `--section-supply-tint`: Soft amber surface for part cards
  - `--section-supply-solid`: Primary action buttons and reorder highlights
  - `--section-supply-on`: High-contrast foreground
- **Semantic tokens:** Strictly semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-danger`, `text-warning`, `text-success`).

## 5. Screens

### 5.1 Parts Catalog Directory Screen (route: `/(tabs)/supply/parts`)
- **Maps to web:** `PartsTable.tsx` (`src/features/parts/components/PartsTable.tsx`)
- **Layout:**
  - Header: Back button, Title ("Parts Catalog"), Barcode Scan icon, "+ New Part" button
  - Search & Filter bar: Search input ("Search name, SKU, barcode..."), Category filter pills, Low-Stock Only toggle switch
  - FlashList of Part Cards:
    - Part SKU badge (e.g. `SKF-6205`)
    - Part Name (bold)
    - Category pill (e.g. `Bearings`)
    - Unit Cost (e.g. `$18.50 / pcs`)
    - Quantity on Hand with LowStockBadge (`2 in stock — Reorder at 10`)
  - Floating Action Button (FAB): "+ Create Part"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PartCatalogCard` | `PartsTable` row | `part: Part`, `onPress` | `p-4 bg-card border border-border rounded-xl mb-3 shadow-sm` |
  | `LowStockIndicator` | `LowStockBadge.tsx` | `qty: number`, `min: number` | `px-2 py-0.5 rounded text-xs font-bold` |
  | `SkuMonospaceChip` | Monospace SKU chip | `sku?: string` | `font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Part Name | string | Bold text | `name` |
  | SKU / Part # | string | Monospace tag | `sku` |
  | Cost per Unit | number | Currency `$#,##0.00` | `costPerUnit` |
  | Quantity on Hand | number | Integer | `quantityOnHand` |
  | Minimum Threshold | number | Integer | `minimumQuantity` |
  | Category | object | Badge | `category.name` |
- **Actions:**
  - Tap card: navigates to Part Detail (`/supply/parts/[id]`)
  - Tap Barcode Scanner: opens native camera scanner
  - Pull-to-refresh: refetches `GET /api/v1/inventory/parts`
- **Navigation:** Accessible from Supply tab; exit to detail or scanner.

---

### 5.2 Part Profile & Stock Locations Screen (route: `/supply/parts/[id]`)
- **Maps to web:** Expanded part modal/drawer
- **Layout:**
  - Header: Back button, SKU / Name title, Barcode icon, Edit pencil
  - Hero Card: Stock Overview (Total on hand, Unit cost, Inventory asset value), Low stock warning banner
  - Specifications Card: Category, Unit of measure, Description, Assigned Vendors
  - Storage Locations Card: List of all warehouse bins holding this part with local stock counts
  - Bottom Action: "+ Add to Work Order" or "Adjust Stock"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PartHeroCard` | Detail banner | `part: Part` | `bg-card border border-border rounded-xl p-4 mb-4` |
  | `BinStockRow` | Bin list row | `inventory: PartInventory` | `flex-row justify-between items-center p-3 border-b border-border` |
- **Actions:**
  - Tap "Adjust Stock": opens `/supply/inventory/adjust?partId=[id]`
  - Tap "Add to Work Order": prompts work order selection to consume part
- **Navigation:** Comes from catalog or barcode scan.

---

### 5.3 Create / Edit Part Sheet (route: `/supply/parts/create-edit`)
- **Maps to web:** `PartDialog.tsx` & `PartForm.tsx` (`src/features/parts/components/PartForm.tsx`)
- **Layout:**
  - Header: Drag handle, Title ("New Part" / "Edit Part")
  - Section 1 (Identification): Name*, SKU / Part Number, Barcode, Description
  - Section 2 (Categorization & Pricing): Category picker, Unit of measure (`pcs`, `kg`, `meters`), Cost per unit ($)
  - Section 3 (Inventory Targets): Initial quantity on hand, Minimum reorder point, Maximum capacity
  - Section 4 (Location & Vendor): Initial stockroom location, Preferred vendor
  - Submit Button: "Save Part"
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `name` | `TextInput` | yes | 1–255 characters | "Part name is required" |
  | `sku` | `TextInput` | no | Max 100 characters | — |
  | `unitOfMeasure` | `TextInput` | no | Defaults to "pcs" | — |
  | `costPerUnit` | Numeric keypad | yes | Non-negative number | "Cost must be a valid number" |
  | `quantityOnHand` | Numeric input | no | Integer | — |
  | `minimumQuantity` | Numeric input | no | Integer | — |
  | `categoryId` | BottomSheet picker | no | UUID | — |
  | `locationId` | BottomSheet picker | no | UUID | — |
  | `vendorId` | BottomSheet picker | no | UUID | — |
- **Actions:** Submit calls `POST /api/v1/inventory/parts` or `PATCH /api/v1/inventory/parts/{id}`.
- **Navigation:** Modal sheet dismisses back to catalog.

---

### 5.4 Part Barcode Scanner Screen (route: `/supply/parts/scan`)
- **Maps to web:** Barcode search integration
- **Layout:** Full-screen camera viewfinder, scanning target reticle, flashlight toggle, manual SKU input fallback.
- **Actions:** Barcode detected -> finds matching SKU -> navigates to `/supply/parts/[id]`.

## 6. Mobile-native opportunities
- **Camera Barcode & QR Scanner:** Fast recognition of standard manufacturer UPC, EAN, Code 128, and QR barcodes on spare parts packaging.
- **Offline Part Search:** Instant client-side search across downloaded parts catalog without network latency.

## 7. Offline & sync
- **Offline Reading:** Full parts directory is cached locally.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- Low-stock warnings combine high-contrast red/amber colors with explicit text icons.
- Minimum 44×44 pt touch targets on all interactive elements.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the barcode scanner query an external parts database (e.g. Grainger, McMaster-Carr) or strictly match internal tenant SKUs?
