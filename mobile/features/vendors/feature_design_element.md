# Vendors — Mobile Design Spec

## 1. Purpose
Manages parts suppliers, external contractor firms, and equipment manufacturers. Mobile maintenance technicians and procurement clerks can look up vendor contact information, launch phone calls or emails directly from the plant floor, maintain contractor directory records, and associate vendors with purchase orders.

## 2. Users & permissions
- **Procurement Specialist / Maintenance Manager / Admin:** Full CRUD permissions on vendors (`POST`, `PATCH`, `DELETE`) and their specialized contact representatives.
- **Technicians:** View-only access to vendor directory and contacts for emergency equipment parts support.
- **Requesters:** No access.

## 3. Web reference
- Web routes: `/vendors` (Vendors management page)
- Key web components/files:
  - [VendorsPage](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/vendors/page.tsx)
  - [VendorsTable.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/vendors/components/VendorsTable.tsx)
  - [VendorDialog.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/vendors/components/VendorDialog.tsx)
  - [VendorForm.tsx](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/vendors/components/VendorForm.tsx)
  - [useVendors.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/vendors/hooks/useVendors.ts)
  - Generated API: `src/lib/api/generated/vendors/vendors.ts`

## 4. Section & theme
- Section color token: supply (`--section-supply-base`, `--section-supply-accent`, `--section-supply-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Vendors Directory (`/(tabs)/procurement/vendors`)
- **Maps to web:** `src/app/(app)/vendors/page.tsx` & `VendorsTable.tsx`.
- **Layout:** Search bar across company name, contact, email, phone; FlatList of vendor cards showing supplier name, primary contact name, phone/email buttons, and FAB `+` to add a new vendor.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `VendorSearchBar` | FilterBar | `query: string, onChange: (s: string) => void` | `p-3 bg-card border-b border-border` |
  | `VendorCard` | Table row | `vendor: Vendor, onPress, onEdit, onDelete` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `QuickContactButtons` | Action buttons | `phone?: string, email?: string` | `flex-row gap-2 mt-2` |
  | `FloatingActionButton` | FAB | `icon: Plus, onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Vendor Name | String | Bold heading | `name` |
  | Primary Contact | String | Person name with user icon | `contact` |
  | Email Address | String | Email format | `email` |
  | Phone Number | String | 10-digit formatted `(XXX) XXX-XXXX` | `phone` |
  | Created Date | String | Relative date | `createdAt` |
- **Actions:**
  - Tap card: Navigates to vendor detail `/(vendors)/[id]`.
  - Tap Phone icon: Launches native OS phone dialer.
  - Tap Email icon: Launches mail composer.
  - Swipe Right: Quick trigger to edit vendor.
  - Swipe Left: Quick trigger to delete vendor (with confirmation dialog).
  - Tap FAB: Navigates to `/(vendors)/new`.
  - Pull-to-refresh: Refetches vendors.
- **States:**
  - Loading: 4-row skeleton cards.
  - Empty: "No vendors yet" with "Add Vendor" button.
  - Error: Error state with retry button.
- **Navigation:** Arrives from Procurement tab. Routes to `/(vendors)/[id]` and `/(vendors)/new`.
- **Mobile adaptation notes:** Table columns transformed into cards with direct phone/email dialer integration.

---

### 5.2 Vendor Detail & Contact Roster (`/(vendors)/[id]`)
- **Maps to web:** Vendor detail view / drawer.
- **Layout:** Hero header with company name, primary phone/email, address card, and a dedicated Contacts section showing sales reps, field engineers, and support desk reps with "+ Add Contact" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `VendorHero` | Hero section | `vendor: Vendor` | `p-5 bg-card border-b border-border` |
  | `ContactPersonCard` | Contact row | `contact: VendorContactResponseDto, onCall, onDelete` | `p-3.5 bg-card rounded-xl border border-border mb-2 flex-row items-center justify-between` |
  | `AddContactButton` | Outline button | `onPress: () => void` | `w-full py-2.5 border border-dashed border-primary rounded-xl items-center my-3` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Company Name | String | Large heading | `name` |
  | Contact Name | String | Bold text | `contacts[].name` |
  | Role / Title | String | Text (e.g. `Field Service Tech`) | `contacts[].title` |
  | Contact Phone | String | Phone | `contacts[].phone` |
  | Contact Email | String | Email | `contacts[].email` |
- **Actions:**
  - Tap Phone / Email on contact row: Launches phone dialer or email client.
  - Tap "+ Add Contact": Opens `/(vendors)/[id]/contacts/new` bottom sheet.
  - Tap Delete Contact: Calls `DELETE /api/v1/vendors/{id}/contacts/{contactId}`.
- **Navigation:** Back button returns to `/(tabs)/procurement/vendors`.
- **Mobile adaptation notes:** Lets technicians call specific field technicians rather than just the general company number.

---

### 5.3 Create / Edit Vendor Form (`/(vendors)/new`, `/(vendors)/[id]/edit`)
- **Maps to web:** `VendorDialog.tsx` & `VendorForm.tsx`.
- **Layout:** Form with vendor company name, primary contact name, email, 10-digit phone number, and sticky "Save Vendor" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-3` |
  | `SaveActionBar` | Bottom sticky bar | `onSave: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Vendor Name | TextInput | Yes | 1–100 characters | "Vendor name is required" |
  | Contact Name | TextInput | No | Max 100 characters | "Contact name too long" |
  | Email | TextInput (email-address) | No | Valid email format, max 100 | "Please enter a valid email address" |
  | Phone | TextInput (phone-pad) | No | Regex `^\d{10}$` | "Phone number must be exactly 10 digits" |
- **Actions:**
  - Tap "Save Vendor": Submits `POST /api/v1/vendors` or `PATCH /api/v1/vendors/{id}`, displays toast, and returns to list.
- **States:**
  - Submitting: Loading spinner on save button.
- **Navigation:** Dismisses back to vendors list.

---

### 5.4 Add Vendor Contact Sheet (`/(vendors)/[id]/contacts/new`)
- **Maps to web:** Vendor contact dialog.
- **Layout:** Bottom sheet modal with contact name, title/role (Sales, Technical Support, Account Manager), email, phone, and "Add Contact" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `BottomSheetModal` | Modal wrapper | `isOpen: boolean, onClose: () => void` | `p-5 bg-card rounded-t-3xl` |
  | `FormField` | Input | `label: string` | `mb-3` |
- **Actions:**
  - Tap "Add Contact": Executes `POST /api/v1/vendors/{id}/contacts`, updates contacts cache, closes sheet.
- **Navigation:** Modal overlay on vendor detail.

---

## 6. Mobile-native opportunities
- **Direct Phone & Email:** 1-tap dialer for rapid ordering and emergency equipment service.
- **Business Card Camera Scanner:** Optical character recognition (OCR) / camera capture to auto-populate vendor contact details.
- **Haptics:** Haptic feedback on vendor creation and contact removal.

## 7. Offline & sync
- **Vendors catalog cached:** Stored in TanStack Query for 15 minutes for offline purchase order and part creation.
- **Mutations require online:** Vendor creation and contact updates require internet connectivity.

## 8. Accessibility
- Minimum 44pt touch targets on all phone/email icons and form fields.
- Clear error labels tied to accessibility attributes.
- VoiceOver / TalkBack announcements for contact deletions.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does phone validation strictly enforce 10 digits globally or should international phone prefixes (`+country code`) be supported for multinational suppliers?
- `UNKNOWN — needs confirmation`: Can a vendor be associated with multiple warehouse sites or are vendors tenant-wide?
