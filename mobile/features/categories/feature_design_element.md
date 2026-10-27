# Categories — Mobile Design Spec

## 1. Purpose
Categories provide standardized classification tags used across Work Orders, Assets, PM Plans, and Parts (e.g. Electrical, HVAC, Plumbing, Mechanical, Safety). On mobile, this feature allows maintenance managers and leads to manage classification taxonomies, assign color dot identifiers, and organize operational filtering for field workers.

## 2. Users & permissions
- **Allowed Roles:** `owner`, `admin`, `manager` (source: `src/components/layout/navConfig.ts:261`).
- **Restricted Roles:** `technician`, `requester`, `operator`, `viewer` cannot edit the global category taxonomy; they only select categories within Work Order and Asset forms.

## 3. Web reference
- **Web routes:** `/categories` (`src/app/(app)/categories/page.tsx`), `/assets`
- **Key web components/files:**
  - `src/features/categories/components/CategoriesTable.tsx`
  - `src/features/categories/components/CategoryForm.tsx`
  - `src/features/categories/components/CategoryDialog.tsx`
  - `src/features/categories/components/CategoryColorDot.tsx`
  - `src/features/categories/hooks/useCategories.ts`
  - `src/features/categories/types.ts`

## 4. Section & theme
- **Section:** `admin`
- **Section color tokens:**
  - `--section-admin-fg`: Category tag icons and header accents
  - `--section-admin-tint`: Soft card tint
  - `--section-admin-solid`: Primary action triggers
  - `--section-admin-on`: High-contrast foreground
- **Semantic tokens:** Built with `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-danger`. Category color dots map to semantic or curated theme-neutral palette tokens.

## 5. Screens

### 5.1 Categories Directory Screen (route: `/(tabs)/admin/categories`)
- **Maps to web:** `CategoriesTable.tsx` (`src/features/categories/components/CategoriesTable.tsx`)
- **Layout:**
  - Header: Back button, Title ("Categories"), Search bar, "+ Add Category" button
  - Summary chip: Total active categories
  - FlashList of Category Cards:
    - Left: CategoryColorDot (colored indicator dot)
    - Center: Category Name, Description snippet, Associated items count
    - Right: Edit (pencil) & Delete (trash) action buttons
  - FAB button: "+ New Category"
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `CategoryItemCard` | `CategoriesTable` row | `category: Category`, `onEdit`, `onDelete` | `flex-row items-center justify-between p-3.5 bg-card border border-border rounded-xl mb-2.5` |
  | `CategoryDot` | `CategoryColorDot.tsx` | `color?: string` | `h-3 w-3 rounded-full mr-3 shrink-0` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Category Name | string | Bold text | `name` |
  | Color Value | string | Color dot swatch | `color` |
  | Description | string | Muted secondary text | `description` |
- **Form fields:** Search filter input.
- **Actions:**
  - Tap card / Edit button: opens Edit Category Sheet (`/admin/categories/manage-sheet?id=[id]`)
  - Swipe Left / Tap Delete: prompts confirmation alert -> calls `DELETE /api/v1/categories/{id}`
  - Pull-to-refresh: refetches `GET /api/v1/categories`
- **States:** Loading skeleton, empty state ("No categories defined yet"), error state.
- **Navigation:** Comes from Settings / Admin tab; exit to manage sheet.

---

### 5.2 Create / Edit Category Sheet (route: `/admin/categories/manage-sheet`)
- **Maps to web:** `CategoryDialog.tsx` & `CategoryForm.tsx`
- **Layout:**
  - Sheet Header: Drag handle, Title ("New Category" / "Edit Category")
  - Form Fields:
    - Name* (`TextInput`, max 100 chars)
    - Color Palette Swatch Picker (Horizontal scroll of 12 preset color dots: Emerald, Slate, Cyan, Indigo, Purple, Pink, Red, Orange, Amber, Green, Teal, Zinc)
    - Description (`TextInput`, multiline, max 500 chars)
  - Bottom Buttons: Cancel (outline), Submit ("Save Category")
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ColorPaletteSelector` | Web color circle buttons | `selectedColor`, `onSelectColor` | `flex-row flex-wrap gap-3 py-2` |
  | `CategoryNameInput` | `Input` | `control`, `name="name"` | `h-11 px-3 bg-card border border-border rounded-lg text-sm mb-3` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `name` | `TextInput` | yes | 1–100 characters | "Name is required (max 100 characters)" |
  | `color` | Color Swatch Picker | no | Valid color string | — |
  | `description` | Multiline `TextInput` | no | Max 500 characters | "Max 500 characters" |
- **Actions:** Submit form -> `POST /api/v1/categories` or `PATCH /api/v1/categories/{id}`.
- **States:** Idle, submitting spinner, error alert on duplicate category name (409).
- **Navigation:** BottomSheet dismisses back to categories directory.

## 6. Mobile-native opportunities
- **Color Picker Haptics:** Light haptic selection tick when tapping color swatch pills.
- **Swipe-to-Delete:** Native swipe-action gesture on category cards.

## 7. Offline & sync
- **Offline Cache:** Category taxonomy is cached in TanStack Query for offline dropdown selection during Work Order and Asset creation.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All color swatches include accessible text labels (e.g. `accessibilityLabel="Select Emerald color"`).
- Minimum 44×44 pt touch target for all palette swatches and action icons.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Are category names unique per tenant, or can duplicate names exist in different sites?
