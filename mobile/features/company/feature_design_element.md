# Company — Mobile Design Spec

## 1. Purpose
The Company feature manages the organization's overarching tenant profile, corporate identity branding, default facility timezone, and locale settings. On mobile, it allows tenant owners and executive administrators to configure company details and brand customization on the go.

## 2. Users & permissions
- **View Company Profile (`GET /api/v1/company`):** Available to all authenticated users (`owner`, `admin`, `manager`, `technician`, `viewer`, `requester`).
- **Update Company Profile (`PATCH /api/v1/company`):** Restricted to `owner`, `admin` (requires `org.manage` / `canManageSettings` in `src/app/(app)/company-settings/page.tsx:46`).

## 3. Web reference
- **Web routes:** `/company-settings` (`src/app/(app)/company-settings/page.tsx`)
- **Key web components/files:**
  - `src/features/company/hooks/useCompany.ts`
  - `src/app/(app)/company-settings/page.tsx`
  - `src/lib/api/generated/company/company.ts`

## 4. Section & theme
- **Section:** `admin`
- **Section color tokens:**
  - `--section-admin-fg`: Warm stone icons and title text
  - `--section-admin-tint`: Background surface for branding preview card
  - `--section-admin-solid`: Save button and primary action accents
  - `--section-admin-on`: High-contrast foreground
- **Semantic tokens:** Designed using `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-danger`.

## 5. Screens

### 5.1 Company Settings Screen (route: `/(tabs)/admin/company-settings`)
- **Maps to web:** `CompanySettingsContent` (`src/app/(app)/company-settings/page.tsx`)
- **Layout:**
  - Header: Back button, Title ("Company Settings"), Save button (disabled until form is dirty)
  - Section 1 (Organization Identity):
    - Company Logo Avatar & Upload trigger ("Change Logo")
    - Company Name input (`TextInput`, max 255 chars)
  - Section 2 (Branding):
    - Brand Color Hex input with live color preview swatch
  - Section 3 (Regional Defaults):
    - Default Timezone picker (`America/New_York`, `Europe/London`, etc.)
    - Default Locale picker (`en-US`, `es-ES`, etc.)
  - Bottom Action: "Save Changes" sticky button
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `CompanyLogoUploader` | Web logo avatar | `logoUrl`, `onPickImage` | `h-20 w-20 rounded-xl bg-muted border border-border items-center justify-center mb-4` |
  | `BrandColorSwatchInput` | Color input | `value`, `onChange` | `flex-row items-center gap-3 p-2 bg-card border border-border rounded-lg` |
  | `TimezoneSelectTrigger` | Dropdown trigger | `value`, `onPress` | `h-11 px-3 bg-card border border-border rounded-lg flex-row justify-between items-center mb-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Company Name | string | Text | `name` |
  | Logo URL | string | Image source | `logoUrl` |
  | Brand Color | string | CSS Hex `#FF5500` | `brandColor` |
  | Default Timezone | string | IANA code | `defaultTimezone` |
  | Default Locale | string | BCP-47 tag | `defaultLocale` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `name` | `TextInput` | no | Max 255 chars | "Name must be under 255 characters" |
  | `logoUrl` | ImagePicker / URL | no | Valid URL | "Must be a valid URL" |
  | `brandColor` | `TextInput` / Swatch | no | Hex regex `/^#[0-9A-Fa-f]{3,8}$/` | "Must be a CSS hex color (e.g. #FF5500)" |
  | `defaultTimezone` | BottomSheet picker | no | Max 50 chars | — |
  | `defaultLocale` | BottomSheet picker | no | Max 10 chars | — |
- **Actions:**
  - Tap "Save Changes": calls `PATCH /api/v1/company` -> toast success
  - Tap "Change Logo": launches camera / image library -> uploads via attachments service -> sets `logoUrl`
- **States:** Loading skeleton, idle, saving spinner, restricted access view (for non-admins).
- **Navigation:** Accessible from Admin navigation section.

## 6. Mobile-native opportunities
- **Camera / Photo Library:** Direct logo capture and cropping via `expo-image-picker`.
- **Haptics:** Haptic confirmation upon successfully saving company profile updates.

## 7. Offline & sync
- **Offline Behavior:** Company metadata is cached in persistent query store so workspace name and branding display offline. Mutations are queued or disabled when offline.
- **Conflict Rule:** Server-wins.

## 8. Accessibility
- All color inputs have descriptive voice labels.
- Minimum 44×44 pt touch targets on logo upload button and form selectors.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does changing `brandColor` alter the mobile app's primary theme dynamically, or is it reserved for email templates and web headers?
