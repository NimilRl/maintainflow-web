# Sites — Mobile Design Spec

## 1. Purpose
Manages multi-site organizational facilities, physical locations, and regional operational scopes. Enables mobile users to switch active site context on the fly (updating the `X-Site-Id` header for all requests) and enables administrators to configure plant facilities, manage timezones, and issue public kiosk submission keys.

## 2. Users & permissions
- **All Users (Technicians, Managers, Requesters):** Can view permitted sites and switch their active operating site via the header site switcher.
- **Admin / Super Admin:** Can create new facility sites (`POST /api/v1/sites`), modify site name/address/timezone (`PATCH /api/v1/sites/{id}`), view assigned users per site, and regenerate the site's public kiosk key (`/regenerate-public-key`).

## 3. Web reference
- Web routes: Active site selector in top navigation bar; site management in `/settings/sites` and `/users`.
- Key web components/files:
  - [useSites.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/sites/hooks/useSites.ts)
  - [siteStore.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/stores/siteStore.ts)
  - Generated API: `src/lib/api/generated/sites/sites.ts`

## 4. Section & theme
- Section color token: admin (`--section-admin-base`, `--section-admin-accent`, `--section-admin-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Sites List & Context Switcher (`/(settings)/sites`)
- **Maps to web:** Facility switcher dropdown & Sites management table.
- **Layout:** Header with page title and active site indicator banner, search input for filtering sites, FlatList of site facility cards displaying address, timezone, asset/user counters, active site radio indicator, and FAB `+` button to create a site (admins only).
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `ActiveSiteBanner` | Site indicator | `activeSiteName: string` | `p-4 bg-primary/10 rounded-xl border border-primary/30 mx-4 mb-3 flex-row items-center justify-between` |
  | `SiteCard` | Site card | `site: SiteResponseDto, isActive: boolean, onSelect, onManage` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `ActiveBadge` | Active pill | `isActive: boolean` | `px-2 py-0.5 rounded-full text-xs font-semibold` |
  | `SiteMetricPills` | Metric badges | `users: number, assets: number` | `flex-row gap-2 mt-2` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Site Name | String | Bold heading | `name` |
  | Street Address | String | Text with map pin icon | `address` |
  | Timezone | String | IANA format (e.g. `America/New_York`) | `timezone` |
  | Asset Count | Number | "X assets" | `_count.assets` |
  | Active Users | Number | "X users assigned" | `_count.userSiteAccess` |
  | Public Key | String | Truncated key (e.g. `pk_site_...`) | `publicKey` |
- **Actions:**
  - Tap "Set as Active Site": Sets active site in Zustand `siteStore`, dispatches haptic tick, updates `X-Site-Id` header for subsequent requests.
  - Tap Site Card: Navigates to `/(settings)/sites/[id]`.
  - Tap FAB `+`: Navigates to `/(settings)/sites/new`.
  - Pull-to-refresh: Refetches all sites.
- **States:**
  - Loading: 3 skeleton cards.
  - Empty: "No sites configured for this organization".
  - Error: Error state with retry button.
- **Navigation:** Arrives from `/(tabs)/settings`. Routes to `/(settings)/sites/[id]` and `/(settings)/sites/new`.
- **Mobile adaptation notes:** Prominent radio button makes site switching an effortless 1-tap operation.

---

### 5.2 Site Detail & Public Portal Management (`/(settings)/sites/[id]`)
- **Maps to web:** Site settings & public key generator modal.
- **Layout:** Scrollable detail page. Header with site name, address card with map trigger, timezone display, assigned staff member cards, and a dedicated "Public Request Portal & Kiosk" card showing the site public key, copy button, QR code preview modal, and "Regenerate Key" danger button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `SiteDetailHero` | Hero header | `site: SiteDetailResponseDto` | `p-5 bg-card border-b border-border` |
  | `PublicKeyCard` | Portal key display | `publicKey: string, onCopy, onRegenerate` | `p-4 bg-muted/30 rounded-xl border border-border mb-4` |
  | `AssignedStaffList` | Staff list | `members: SiteUserAccessDto[]` | `space-y-2` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Site Name | String | Text | `name` |
  | Address | String | Address format | `address` |
  | Timezone | String | Text | `timezone` |
  | Public Kiosk Key | String | Monospace string with copy button | `publicKey` |
  | Created At | String | Date string | `createdAt` |
  | Assigned Users | Array | User name + role badge | `userSiteAccess[].user` |
- **Actions:**
  - Tap "Copy Public Key": Copies key to clipboard with haptic feedback.
  - Tap "Regenerate Public Key": Shows alert modal warning that previous kiosk QR codes will be invalidated; executes `POST /api/v1/sites/{id}/regenerate-public-key`.
  - Tap "Edit Site Details": Opens `/(settings)/sites/[id]/edit`.
- **States:**
  - Loading: Skeleton placeholders.
  - Regenerating: Spinner on regenerate button.
- **Navigation:** Back button returns to `/(settings)/sites`.
- **Mobile adaptation notes:** QR code generator built into public key card for immediate kiosk setup.

---

### 5.3 Create / Edit Site Form (`/(settings)/sites/new`, `/(settings)/sites/[id]/edit`)
- **Maps to web:** Site creation modal dialog.
- **Layout:** Vertical form with site name input, physical street address input, timezone picker (searchable IANA picker modal), and "Save Site" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-4` |
  | `TimezonePicker` | BottomSheet select | `selected: string, onSelect: (tz: string) => void` | `border border-border rounded-lg p-3 bg-card` |
  | `SaveActionBar` | Bottom sticky bar | `onSave: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Facility Name | TextInput | Yes | Min 2 chars, max 100 | "Site name is required" |
  | Address | TextInput | No | Max 255 chars | "Address too long" |
  | Timezone | BottomSheet select | No | Valid IANA timezone | "Invalid timezone" |
- **Actions:**
  - Tap "Save Site": Submits `POST /api/v1/sites` or `PATCH /api/v1/sites/{id}`, updates site list, dismisses screen.
- **Navigation:** Modal screen, returns to sites list upon success.
- **Mobile adaptation notes:** Native timezone picker searchable by major cities.

---

## 6. Mobile-native opportunities
- **Clipboard & Share:** Instant copy of public portal key and direct share of site address to Google Maps / Apple Maps.
- **Haptics:** Haptic tick upon switching active site; warning buzz when regenerating public key.
- **Location Services (GPS):** Suggests nearest facility site based on device GPS coordinates.

## 7. Offline & sync
- **Site store persisted:** Active site ID and site catalog are persisted locally in `expo-secure-store` / AsyncStorage via Zustand persist middleware.
- **Offline mutations blocked:** Site creation and public key regeneration require online connection.

## 8. Accessibility
- Minimum 44pt touch targets on site selection cards and copy buttons.
- Accessible radio button states announced for screen readers.
- High-contrast visual cues for the currently active site.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Can a user be restricted to a single site, or does every user have multi-site switching privileges?
- `UNKNOWN — needs confirmation`: Does regenerating a site's public key automatically email site managers with the new key?
