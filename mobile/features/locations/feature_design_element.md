# Locations — Mobile Design Spec

## 1. Purpose
The Locations feature defines physical facility hierarchy, buildings, production floors, maintenance shops, and storage bin rooms. On mobile, field technicians and managers use Locations to browse equipment geographically, scan barcode location tags, and navigate physical facilities during on-site inspections.

## 2. Users & permissions
- **View Locations:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:175`).
- **Create & Edit Locations:** `owner`, `admin`, `manager`.
- **Delete Locations:** `owner`, `admin`.
- **Restricted:** `requester`, `operator` have read-only access when geotagging work requests.

## 3. Web reference
- **Web routes:** `/locations` (`src/app/(app)/locations/page.tsx`), `/assets`, `/parts`
- **Key web components/files:**
  - `src/features/locations/components/LocationsTable.tsx`
  - `src/features/locations/components/LocationForm.tsx`
  - `src/features/locations/components/LocationDialog.tsx`
  - `src/features/locations/hooks/useLocations.ts`
  - `src/features/locations/types.ts`

## 4. Section & theme
- **Section:** `equipment`
- **Section color tokens:**
  - `--section-equipment-fg`: Blue map pin icons and title accents
  - `--section-equipment-tint`: Soft blue container surface
  - `--section-equipment-solid`: Primary action triggers and tree node connectors
  - `--section-equipment-on`: High-contrast foreground
- **Semantic tokens:** Strictly semantic tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-danger`).

## 5. Screens

### 5.1 Facility Locations Directory & Hierarchy (route: `/(tabs)/equipment/locations`)
- **Maps to web:** `LocationsTable.tsx` (`src/features/locations/components/LocationsTable.tsx`)
- **Layout:**
  - Header: Back button, Title ("Locations & Facilities"), Site filter pill, View Switcher (`List` / `Hierarchy Tree`)
  - Search input ("Search locations by name, address, or barcode...")
  - FlashList of Location Cards:
    - MapPin icon
    - Location Name (bold)
    - Physical Address or Building Number
    - Parent Location link (e.g. `Inside: Plant 1`)
    - Sub-location counter chip (`3 sub-areas`)
  - FAB button: "+ New Location"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `LocationCard` | `LocationsTable` row | `location: Location`, `onPress`, `onEdit`, `onDelete` | `p-4 bg-card border border-border rounded-xl mb-3 shadow-sm` |
  | `HierarchyPathPill` | Parent reference | `parentName?: string` | `text-xs text-muted-foreground bg-muted/50 px-2 py-0.5 rounded` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Location Name | string | Bold text | `name` |
  | Address | string | Pin icon + address | `address` |
  | Barcode | string | Monospace tag | `barcode` |
  | Description | string | Secondary text | `description` |
  | Sub-locations Count | number | Integer | `children.length` |
- **Actions:**
  - Tap card: navigates to Location Detail (`/equipment/locations/[id]`)
  - Long press / swipe: opens Edit/Delete options
  - Pull-to-refresh: refetches `GET /api/v1/locations`
- **Navigation:** Accessible from Equipment section tab; exit to detail or create sheet.

---

### 5.2 Location Detail Screen (route: `/equipment/locations/[id]`)
- **Maps to web:** Expanded location view with child assets and parts
- **Layout:**
  - Header: Back button, Location Name, Barcode icon, Edit pencil
  - Location Info Card: Address, Description, GPS coordinates (if set), Barcode tag
  - Sub-tabs: `Sub-Areas` | `Assets Installed` | `Spare Parts Stored`
  - Content Tab 1: List of child locations (rooms, lines)
  - Content Tab 2: Assets installed at this location (with status badges)
  - Content Tab 3: Inventory parts stored at this location (with quantities on hand)
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `LocationHero` | Detail header | `location: Location` | `bg-card border border-border rounded-xl p-4 mb-4` |
  | `ChildLocationRow` | Child list row | `child: Location`, `onPress` | `flex-row items-center justify-between p-3 border-b border-border` |
- **Actions:**
  - Tap Asset: navigates to `/equipment/assets/[id]`
  - Tap Sub-location: pushes nested `/equipment/locations/[id]`
- **Navigation:** Deep-linked from Location Directory, Asset Profile, or Part Inventory.

---

### 5.3 Create / Edit Location Sheet (route: `/equipment/locations/create-edit`)
- **Maps to web:** `LocationDialog.tsx` & `LocationForm.tsx`
- **Layout:**
  - Header: "New Location" or "Edit Location"
  - Form Fields:
    - Name* (`TextInput`, max 100 chars)
    - Parent Location picker (BottomSheet select or "None - Top Level")
    - Address (`TextInput`, max 200 chars)
    - Description (`TextInput`, multiline, max 500 chars)
  - Submit Button: "Save Location"
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `name` | `TextInput` | yes | 1–100 characters | "Location name is required (max 100)" |
  | `parentLocationId` | BottomSheet picker | no | UUID | — |
  | `address` | `TextInput` | no | Max 200 characters | "Max 200 characters" |
  | `description` | Multiline `TextInput` | no | Max 500 characters | "Max 500 characters" |
- **Actions:** Submit calls `POST /api/v1/locations` or `PATCH /api/v1/locations/{id}`.
- **Navigation:** Bottom sheet dismisses back to locations list.

## 6. Mobile-native opportunities
- **Barcode & QR Tag Scanning:** Scan location tags attached to doors or electrical rooms to immediately pull up that location's installed equipment.
- **GPS Location Geotagging:** Use device GPS to pinpoint facility coordinates.
- **Turn-by-turn Directions:** Launch native Apple Maps / Google Maps for off-site facility addresses.

## 7. Offline & sync
- **Offline Cache:** Entire location tree is cached locally in TanStack Query for offline Work Order filtering.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All location hierarchy chevrons and map icons provide explicit screen-reader labels.
- Minimum 44×44 pt touch target on all list rows and selector triggers.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does `DELETE /api/v1/locations/{id}` cascade-delete child locations or orphan them to top-level?
