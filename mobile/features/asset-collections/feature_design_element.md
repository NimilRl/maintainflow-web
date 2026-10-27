# Asset Collections — Mobile Design Spec

## 1. Purpose
Asset Collections provide logical grouping of equipment assets (e.g., "HVAC Units — Building A", "Assembly Line 3 Pumps") independent of physical location hierarchy. On mobile, this feature enables field engineers and supervisors to view grouped equipment systems, quickly perform batch health checks, inspect all assets in a production cell, and manage collection memberships directly on site.

## 2. Users & permissions
- **View Collections & Items:** `owner`, `admin`, `manager`, `technician`, `viewer` (source: `src/components/layout/navConfig.ts:155`).
- **Manage Collections (Create, Edit, Delete):** `owner`, `admin` (source: `canManageSettings` in `src/app/(app)/asset-collections/page.tsx:23`).
- **Add / Remove Assets:** `owner`, `admin`, `manager`.
- **Restricted:** `requester`, `operator` have no access to asset collections.

## 3. Web reference
- **Web routes:** `/asset-collections` (`src/app/(app)/asset-collections/page.tsx`)
- **Key web components/files:**
  - `src/features/asset-collections/hooks/useAssetCollections.ts`
  - `src/app/(app)/asset-collections/page.tsx` (`CollectionCard`, `CollectionDialog`, `AddItemDialog`)
  - `src/lib/api/generated/asset-collections/asset-collections.ts`

## 4. Section & theme
- **Section:** `equipment`
- **Section color tokens:**
  - `--section-equipment-fg`: Primary blue header text and folder icons
  - `--section-equipment-tint`: Soft blue container backgrounds for badges and collection stats
  - `--section-equipment-solid`: Primary action buttons and collection chips
  - `--section-equipment-on`: Text on solid equipment colored surfaces
- **Semantic tokens:** Fully theme-driven using `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-danger`. Compatible with all 7 system themes in light and dark modes.

## 5. Screens

### 5.1 Asset Collections Directory (route: `/(tabs)/equipment/collections`)
- **Maps to web:** `AssetCollectionsPage` (`src/app/(app)/asset-collections/page.tsx`)
- **Layout:**
  - Screen Header: Title ("Asset Collections"), Subtitle ("Grouped equipment units"), Search bar
  - Top action bar: Collection count summary pill, "+ New Collection" button (for admins/managers)
  - FlashList of Collection Cards (Folder icon, Name, Item count badge, Asset preview chips)
  - Bottom Bar / Floating Action Button (FAB) for quick collection creation
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `CollectionSummaryCard` | `CollectionCard` | `collection`, `canManage`, `onPress`, `onEdit`, `onDelete` | `bg-card border border-border rounded-xl p-4 mb-3 shadow-sm` |
  | `AssetTagPreviewBadge` | Web item row preview | `assetName`, `tag`, `status` | `bg-muted/50 rounded-md px-2 py-1 text-xs border border-border/50` |
  | `CreateCollectionFAB` | Web "+ New collection" button | `onPress`, `disabled` | `absolute bottom-6 right-6 bg-primary text-primary-foreground h-14 w-14 rounded-full items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Collection Name | string | Bold title | `name` |
  | Asset Count | number | `N assets` | `items.length` |
  | Created Timestamp | ISO date | Relative `MM/DD/YYYY` | `createdAt` |
  | Member Assets | array | Sub-list of up to 3 preview items | `items` |
- **Form fields (if any):** Search input (`TextInput`, placeholder "Search collections by name...").
- **Actions:**
  - Tap card: navigates to Collection Detail & Asset Management screen (`/equipment/collections/[id]`)
  - Long press card: opens Action Sheet (Edit Name, Delete Collection) for authorized managers
  - Pull-to-refresh: refetches `GET /api/v1/asset-collections`
- **States:**
  - Loading: 4 vertical card skeleton loaders (`ReportingSkeleton` style)
  - Empty: FolderPlus icon, "No asset collections yet", CTA "Create your first collection"
  - Error: ErrorState with retry button
  - Offline: Cached snapshot with "Offline mode" banner
- **Navigation:**
  - Entry: Equipment section sub-tab or header switcher
  - Exit to Detail: `/equipment/collections/[id]`
  - Exit to Create: BottomSheet form

---

### 5.2 Collection Detail & Member Assets Screen (route: `/equipment/collections/[id]`)
- **Maps to web:** Expanded `CollectionCard` with item list (`src/app/(app)/asset-collections/page.tsx:169-250`)
- **Layout:**
  - Header: Back button, Collection Name, More Menu (Edit name / Delete)
  - Action row: Total assets count, "+ Add Asset" button, "Scan Barcode to Add" button
  - FlashList of Member Assets: Asset name, Asset tag, Operational status badge (`online`/`offline`), Remove button
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `MemberAssetRow` | Web `li` row in `CollectionCard` | `item: AssetCollectionItem`, `onRemove`, `onPressAsset` | `flex-row items-center justify-between p-3.5 bg-card border-b border-border` |
  | `AssetStatusPill` | Web `Badge` variant | `status: AssetStatusType` | `px-2 py-0.5 rounded text-[10px] font-semibold` |
  | `AddAssetButton` | Web `AddItemDialog` trigger | `onPress` | `bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-lg flex-row items-center gap-1.5` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Asset Name | string | Regular text | `item.asset.name` |
  | Asset Tag | string | Monospace tag `#TAG-102` | `item.asset.assetTag` |
  | Operational Status | string | Colored badge | `item.asset.status` |
  | Model / Location | string | Secondary text | `item.asset.modelNumber` |
- **Form fields:** None directly on screen (handled via bottom sheet).
- **Actions:**
  - Tap Asset row: navigates to Asset Profile screen (`/(tabs)/equipment/assets/[id]`)
  - Swipe left on Asset row: reveals red "Remove" swipe action (`removeItem`)
  - Tap "+ Add Asset": opens Searchable Asset Picker bottom sheet
  - Tap "Scan QR": opens camera scanner to add equipment instantly
- **States:** Loading skeleton, empty state ("No assets in this collection yet. Add equipment or scan barcodes."), error banner.
- **Navigation:** Comes from `/(tabs)/equipment/collections`; back returns to list.

---

### 5.3 Create / Edit Collection Sheet (route: `/equipment/collections/manage-sheet`)
- **Maps to web:** `CollectionDialog` (`src/app/(app)/asset-collections/page.tsx:49-98`)
- **Layout:**
  - Drag handle & Sheet Header: "New Collection" or "Edit Collection"
  - Text input for Collection Name
  - Optional Description / Scope notes
  - Bottom action buttons: Cancel (outline), Submit ("Save" / "Create")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `BottomSheetModal` | `Dialog` from shadcn | `snapPoints={['40%']}` | `bg-card rounded-t-2xl p-4` |
  | `FormInput` | `Input` from shadcn | `control`, `name="name"`, `errors` | `h-11 px-3 bg-background border border-border rounded-lg text-foreground` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Name | `TextInput` | yes | 1 to 255 chars, trimmed | "Name required (max 255 characters)" |
- **Actions:**
  - Tap Submit: triggers `POST /api/v1/asset-collections` or `PATCH /api/v1/asset-collections/{id}`
  - Tap Cancel / Dismiss gesture: closes sheet with dirty check confirmation
- **States:** Idle, submitting (spinner inside primary button), validation error alert.
- **Navigation:** Opens as modal bottom sheet over `collections` or `collections/[id]`.

---

### 5.4 Add Asset to Collection Sheet (route: `/equipment/collections/add-asset-sheet`)
- **Maps to web:** `AddItemDialog` (`src/app/(app)/asset-collections/page.tsx:111-155`)
- **Layout:**
  - Sheet Header: "Add Asset to [Collection Name]"
  - Option A: Camera Barcode Scanner button ("Scan Asset Tag")
  - Option B: Search input with live autocomplete against Asset Catalog
  - Search results list with checkboxes/taps to select and attach asset
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `AssetSearchPicker` | Web `AddItemDialog` | `onSelectAsset`, `isSubmitting` | `flex-1 space-y-3` |
  | `BarcodeScanPrompt` | Native camera trigger | `onScanBarcode` | `flex-row items-center justify-center p-3 bg-muted rounded-lg border border-border gap-2` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Asset | BottomSheet search select or Camera scan | yes | Valid UUID belonging to tenant | "Please select a valid asset" |
- **Actions:** Tap item from list or scan barcode -> calls `POST /api/v1/asset-collections/{id}/items`.
- **States:** Searching, loading assets, adding asset, duplicate asset warning (HTTP 409).
- **Navigation:** Dismisses upon successful addition and refreshes collection details.

## 6. Mobile-native opportunities
- **Camera / QR & Barcode Scanner:** Scan physical barcode/QR asset labels to instantly add the scanned equipment into the active collection without manual UUID typing.
- **Haptic Feedback:** Light haptic tick on item addition, warning haptic on asset deletion.
- **Swipe-to-Remove Gestures:** Native swipeable table cell to remove assets from a collection in one motion.

## 7. Offline & sync
- **Read Access Offline:** Full list of collections and member assets cached locally in TanStack Query persister.
- **Mutations Offline:** Adding/removing items or renaming collections can be queued in the offline mutation queue.
- **Conflict Rule:** Server-wins (if a collection was deleted remotely by an admin, local edits fail gracefully with a notification).

## 8. Accessibility
- All swipeable actions and icon-only delete buttons provide explicit `accessibilityLabel` ("Remove asset Pump #2 from collection").
- Minimum 44×44 pt touch target on remove buttons and dialog actions.
- Full screen reader VoiceOver/TalkBack support for collection hierarchy announcements.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the backend support batch adding multiple assets to a collection in a single request (e.g. `POST /api/v1/asset-collections/{id}/items/bulk`), or must each asset be attached sequentially via `POST /api/v1/asset-collections/{id}/items`?
- `UNKNOWN — needs confirmation`: Are asset collections site-scoped via `X-Site-Id` or tenant-wide across all facilities?
