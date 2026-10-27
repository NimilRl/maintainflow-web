# Public Portal — Mobile Design Spec

## 1. Purpose
Enables unauthenticated users, facility occupants, guests, and kiosk operators to quickly submit maintenance requests without logging into the CMMS. By scanning an on-machine QR code or entering a site public key, users can report issues, specify priorities, and receive an instant tracking code for status monitoring.

## 2. Users & permissions
- **Public / Guest / Kiosk Operator:** No authentication or account required. Can submit requests scoped by site `publicKey`. Rate-limited to 5 requests per minute per IP address.
- **Requester:** Receives a public tracking code upon submission to check request status.

## 3. Web reference
- Web routes: Not yet mounted to a dedicated web route (planned for `/portal/[publicKey]` or standalone kiosk mode).
- Key web components/files:
  - [usePublicWorkRequest.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/public-portal/hooks/usePublicWorkRequest.ts)
  - Generated API: `src/lib/api/generated/public-work-requests/public-work-requests.ts`

## 4. Section & theme
- Section color token: work (`--section-work-base`, `--section-work-accent`, `--section-work-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Public Request Submission (`/(public)/submit-request`)
- **Maps to web:** Public work request form / kiosk submission entry point.
- **Layout:** Scrollable mobile form with branded header banner, site/asset scan button, requester contact section, problem details section, and fixed submit button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `PublicRequestHeader` | None (new mobile component) | `title: string, subtitle: string` | `p-4 bg-card border-b border-border` |
  | `KeyOrScannerInput` | Input with camera scan trigger | `value: string, onScan: () => void` | `flex-row items-center border border-border rounded-lg bg-background p-3` |
  | `FormField` | Input / Textarea / Picker | `label: string, error?: string` | `mb-4` |
  | `PrioritySelector` | Priority pill selector | `selected: WorkOrderPriority, onSelect` | `flex-row gap-2 py-2` |
  | `SubmitBar` | Bottom sticky action bar | `onSubmit: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Site Key / QR Code | String | Text / UUID (max 64 chars) | `publicKey` |
  | Asset ID | String | UUID (optional, populated via QR) | `assetId` |
  | Location ID | String | UUID (optional, populated via QR) | `locationId` |
  | Request Title | String | Single-line text (max 255 chars) | `title` |
  | Description | String | Multi-line text (max 5000 chars) | `description` |
  | Priority | Enum | `NONE` \| `LOW` \| `MEDIUM` \| `HIGH` \| `URGENT` | `priority` |
  | Requester Name | String | Text (max 100 chars) | `requesterName` |
  | Requester Email | String | Email format (max 255 chars) | `requesterEmail` |
  | Requester Phone | String | Phone number format (max 50 chars) | `requesterPhone` |
  | CAPTCHA Token | String | Turnstile / reCAPTCHA token string | `captchaToken` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Public Key | TextInput / Camera scan | Yes | String length 1–64 | "Site key or QR code is required" |
  | Title | TextInput | Yes | Min 3 chars, max 255 | "Please enter a descriptive title" |
  | Description | TextInput (multiline) | No | Max 5000 chars | "Description cannot exceed 5000 characters" |
  | Priority | BottomSheet select / Pills | No | Valid `WorkOrderPriority` enum | "Invalid priority selected" |
  | Requester Name | TextInput | No | Max 100 chars | "Name too long" |
  | Requester Email | TextInput (email-address) | No | Valid email format | "Please enter a valid email address" |
  | Requester Phone | TextInput (phone-pad) | No | Valid phone format | "Please enter a valid phone number" |
  | CAPTCHA | Embedded Webview / Native Widget | No (conditional) | Valid challenge token | "CAPTCHA verification failed" |
- **Actions:**
  - Tap "Scan QR Code": Opens native camera modal to scan asset/site QR sticker.
  - Tap "Select Priority": Opens action sheet/pills with priority choices.
  - Tap "Submit Request": Validates inputs, executes `POST /api/v1/public/work-requests`, navigates to confirmation screen.
  - Pull-to-refresh: Clears form state.
- **States:**
  - Loading: Submitting spinner and disabled submit button.
  - Error: Inline validation errors and banner for 429 rate limit or 400 invalid key.
  - Offline: Toast message notifying that internet is required for public submissions.
- **Navigation:** Deep-link or scanner launch → `/(public)/submit-request` → on success navigates to `/(public)/request-submitted`.
- **Mobile adaptation notes:** Integrates native camera QR scanner to instantly auto-fill `publicKey`, `assetId`, and `locationId` from physical asset tags.

---

### 5.2 Request Confirmation (`/(public)/request-submitted`)
- **Maps to web:** Submission confirmation modal / thank you page.
- **Layout:** Centered success card with animated checkmark, large tracking code pill, copy tracking code button, instructions, and "Submit Another" button.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `SuccessHero` | Success banner | `trackingCode: string` | `items-center justify-center p-6 bg-card rounded-2xl` |
  | `TrackingCodeCard` | Copyable code card | `code: string` | `flex-row items-center justify-between p-4 bg-muted/30 rounded-xl my-4 border border-border` |
  | `PrimaryButton` | Button | `title: string, onPress` | `w-full py-3 bg-primary rounded-xl items-center` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Tracking Code | String | Formatted tracking string (e.g. `REQ-8942-X`) | `trackingCode` |
- **Actions:**
  - Tap "Copy Code": Copies tracking code to system clipboard and triggers haptic feedback.
  - Tap "Submit Another Request": Resets form and navigates back to `/(public)/submit-request`.
- **States:**
  - Success: Displays tracking code and copy confirmation.
- **Navigation:** Arrives from `/(public)/submit-request`. Back button disabled or routes to fresh submission.
- **Mobile adaptation notes:** Native clipboard copy with toast and haptic feedback.

---

## 6. Mobile-native opportunities
- **Camera / QR Scanner:** Scan machine tags to auto-populate site public key, asset ID, and location.
- **Clipboard & Share Sheet:** Quick share of the public tracking code via SMS, email, or messaging apps.
- **Haptics:** Success haptic notification upon submission; error buzz on invalid inputs.

## 7. Offline & sync
- **Online required:** Public requests require immediate server processing for rate limiting, validation, and tracking code generation.
- **Offline state:** In offline mode, the submit button is disabled with an explanatory banner: "Internet connection required to submit public requests."

## 8. Accessibility
- 44pt minimum touch targets for all form inputs and priority pills.
- High contrast compliant with all color themes.
- Clear error labels tied to `accessibilityLiveRegion`.
- Screen reader accessibility labels for QR scan trigger and copy button.

## 9. Open questions
- `UNKNOWN — needs confirmation`: What captcha provider will be used on mobile (Cloudflare Turnstile webview or native Google reCAPTCHA SDK)?
- `UNKNOWN — needs confirmation`: Is there a public tracking lookup API planned to allow guests to check status by `trackingCode` without logging in?
