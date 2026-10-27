# Search — Mobile Design Spec

## 1. Purpose
Provides rapid, omni-present full-text search and barcode/QR resolution across all maintenance records (Assets, Work Orders, Inventory Parts, and Vendors). Technicians can jump directly to any record by typing a query, speaking via voice, or scanning an equipment tag.

## 2. Users & permissions
- **All Authenticated Roles (Admin, Manager, Technician, Requester):** Results are automatically tenant-isolated and permission-aware on the backend (e.g. requesters cannot see internal vendor rate cards or restricted work orders).
- **Public:** No access to global search API.

## 3. Web reference
- Web routes: Global `Cmd+K` / `Ctrl+K` command dialog in top navigation bar (`GlobalSearch.tsx`).
- Key web components/files:
  - [GlobalSearch.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/search/components/GlobalSearch.tsx)
  - [useSearch.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/search/hooks/useSearch.ts)
  - Generated API: `src/lib/api/generated/search/search.ts`

## 4. Section & theme
- Section color token: Neutral / primary backdrop, dynamically adopting entity section tokens:
  - Work Order results: `--section-work-*`
  - Asset results: `--section-equipment-*`
  - Part & Vendor results: `--section-supply-*`
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Global Search & Command Center (`/(tabs)/search` or `/(search)/index`)
- **Maps to web:** `GlobalSearch.tsx` (`CommandDialog`).
- **Layout:** Search header with autofocus text input, voice-to-text mic icon, QR scanner trigger, entity filter chips (`All`, `Work Orders`, `Assets`, `Parts`, `Vendors`), recent searches horizontal chip bar, and categorized FlashList of search hits grouped by entity type.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `SearchInputField` | `CommandInput` | `value: string, onChangeText, onClear` | `flex-row items-center bg-card rounded-xl border border-border px-3 py-2.5 mx-4 mt-2` |
  | `TypeFilterChips` | Category pills | `activeType?: string, onSelect: (t?: string) => void` | `flex-row gap-2 px-4 py-2` |
  | `RecentSearchesBar` | History chips | `items: string[], onSelect, onClearAll` | `flex-row flex-wrap gap-1.5 px-4 py-2 bg-muted/20` |
  | `SearchHitCard` | `CommandItem` | `hit: SearchHitDto, onPress: () => void` | `p-3.5 bg-card rounded-xl border border-border mb-2 flex-row items-center justify-between` |
  | `EntityTypeBadge` | Type badge | `type: SearchHitDtoType` | `px-2 py-0.5 rounded text-[10px] font-bold uppercase` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Matched Title | String | Bold title | `title` |
  | Identifier / Subtitle | String | Monospace code (e.g. `WO-1049`, `AST-009`) | `subtitle` |
  | Text Snippet | String | Context snippet with matched words highlighted | `snippet` |
  | Entity Type | Enum | `asset`, `work_order`, `part`, `vendor` | `type` |
  | Relevance Score | Number | Hidden / sorting rank | `score` |
- **Actions:**
  - Type query: Debounced 300ms call to `GET /api/v1/search?q={query}`.
  - Tap QR Scanner icon: Opens camera scanner `/(search)/scan-lookup`.
  - Tap Filter Chip: Restricts search to single entity type (`type=asset`, `type=work_order`, etc.).
  - Tap Search Result: Saves to recent searches and deep-links directly to target record:
    - `asset` ➔ `/(tabs)/assets/[id]`
    - `work_order` ➔ `/(tabs)/work-orders/[id]`
    - `part` ➔ `/(tabs)/inventory/parts/[id]`
    - `vendor` ➔ `/(tabs)/procurement/vendors/[id]`
  - Tap Recent Search chip: Sets query text and triggers immediate search.
- **States:**
  - Empty query: Shows recent searches history and quick navigation bookmarks.
  - Loading: Skeleton search results rows.
  - No results: Illustration with "No matches found for '{query}'" and suggestion to check spelling or scan barcode.
  - Error: Error notice with retry button.
- **Navigation:** Accessible from top search bar on all screens or dedicated search tab. Navigates to respective entity detail screens.
- **Mobile adaptation notes:** Converts desktop `Cmd+K` keyboard modal into a mobile-first search screen with quick filters and voice/barcode search triggers.

---

### 5.2 Barcode & QR Code Direct Resolver (`/(search)/scan-lookup`)
- **Maps to web:** Machine camera barcode scanner.
- **Layout:** Fullscreen camera viewport with animated scanning reticle, flash toggle button, manual input fallback button, and status prompt ("Point camera at asset tag or part barcode").
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `CameraViewport` | Expo CameraView | `onBarcodeScanned: (data: string) => void` | `flex-1 bg-black` |
  | `ScanOverlay` | Reticle overlay | `status: 'scanning'|'found'` | `absolute inset-0 items-center justify-center` |
  | `FlashlightToggle` | Icon button | `torchActive: boolean, onToggle: () => void` | `absolute top-12 right-6 p-3 bg-black/60 rounded-full` |
- **Actions:**
  - Detects Barcode / QR: Emits haptic tick, calls `GET /api/v1/search?q={scannedData}&limit=5`, automatically redirects to exact entity if single 100% match, or displays match sheet if multiple matches.
  - Tap Flashlight: Toggles device LED flash for dark machine rooms.
  - Tap Close: Dismisses scanner modal back to search screen.
- **States:**
  - Searching: Animated spinner in center of reticle.
  - Not found: Haptic error buzz, toast message: "No record matches tag {code}".
- **Navigation:** Modal screen presented over search or anywhere in the app.
- **Mobile adaptation notes:** Hardware-accelerated scanning with immediate deep-link navigation.

---

## 6. Mobile-native opportunities
- **Camera Barcode & QR Scanner:** Instantly reads UPC, QR, Code 128, DataMatrix tags on physical equipment.
- **Flashlight Control:** Hardware LED flashlight toggle for unlit industrial plant environments.
- **Voice-to-Text Input:** Speech recognition for dictating work order numbers or part descriptions while wearing gloves.
- **Haptics:** Success vibration on barcode match; distinct error haptic on unrecognized tags.

## 7. Offline & sync
- **Online search:** Global full-text search requires PostgreSQL backend GIN index execution.
- **Offline fallback:** When offline, search falls back to local TanStack Query cache / SQLite database of downloaded work orders, assets, and parts.

## 8. Accessibility
- VoiceOver / TalkBack announcements when search results update.
- Minimum 44pt touch targets on clear query button and filter pills.
- High-contrast visual reticle in barcode scanner screen.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does the search endpoint support fuzzy matching or spelling correction for typographical errors?
- `UNKNOWN — needs confirmation`: What is the maximum number of recent search terms stored in local device storage?
