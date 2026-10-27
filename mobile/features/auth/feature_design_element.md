# Auth — Mobile Design Spec

## 1. Purpose
The Authentication feature manages user identity, multi-tenant credential verification, persistent session security via Expo SecureStore, workspace/company routing, and account lifecycle flows (signup, password recovery, invite acceptance, and active session revocation). On mobile, it enables fast biometric sign-in (FaceID/TouchID), multi-site switching, and automatic background JWT access token refreshing.

## 2. Users & permissions
- **Public unauthenticated routes:** Login (`/auth/login`), Signup (`/auth/signup`), Forgot Password (`/auth/forgot-password`), Reset Password (`/auth/reset-password`), Accept Invite (`/auth/accept-invite`).
- **Authenticated user actions:**
  - View own profile (`GET /api/v1/auth/me`): all authenticated roles.
  - Update own profile & change password (`PATCH /api/v1/auth/me`, `POST /api/v1/auth/change-password`): all authenticated roles.
  - View & revoke active device sessions: all authenticated roles (`owner`, `admin`, `manager`, `technician`, `viewer`, `requester`).
  - Organization signup: public visitor becomes `owner` of the newly provisioned tenant.

## 3. Web reference
- **Web routes:**
  - `/login` (`src/app/(auth)/login/page.tsx`)
  - `/signup` (`src/app/(auth)/signup/page.tsx`)
  - `/forgot-password` (`src/app/(auth)/forgot-password/page.tsx`)
  - `/reset-password` (`src/app/(auth)/reset-password/page.tsx`)
  - `/accept-invite` (`src/app/(auth)/accept-invite/page.tsx`)
  - `/security` (`src/app/(app)/security/page.tsx`)
- **Key web components/files:**
  - `src/features/auth/components/LoginForm.tsx`
  - `src/features/auth/components/SignupForm.tsx`
  - `src/features/auth/components/WorkspacePickerModal.tsx`
  - `src/features/auth/components/AuthGuard.tsx`
  - `src/features/auth/hooks/useLogin.ts`
  - `src/features/auth/hooks/useSignup.ts`
  - `src/features/auth/hooks/usePasswordFlow.ts`
  - `src/features/auth/hooks/useAcceptInvite.ts`
  - `src/features/auth/types.ts`
  - `src/stores/authStore.ts`

## 4. Section & theme
- **Section:** Neutral Auth / Admin (`--section-admin-*`).
- **Section color tokens:**
  - Uses default brand `--color-primary` for the primary submit action buttons.
  - Dynamic surface tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`).
  - Supports all 7 app color palettes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) across both light and dark modes.

## 5. Screens

### 5.1 Sign In Screen (route: `/auth/login`)
- **Maps to web:** `LoginForm.tsx` (`src/features/auth/components/LoginForm.tsx`)
- **Layout:**
  - Top: MaintainFlow Brand Logo, Headline ("Welcome back"), Subtitle ("Sign in to your maintenance account")
  - Workspace selector pill (shows active company slug if remembered or "Switch Workspace")
  - Form Fields:
    - Email address (`TextInput`, email keyboard, autocomplete)
    - Password (`TextInput`, secureTextEntry with show/hide eye toggle)
  - Options Row: "Remember me" checkbox, "Forgot password?" text button
  - Primary Action Button: "Sign in" (with loading spinner)
  - Biometric Quick Sign-in Button: "Sign in with Face ID / Fingerprint"
  - Bottom Footer: "Don't have an account? Sign up" link
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `AuthInput` | `Input` from shadcn | `control`, `name`, `label`, `secureTextEntry` | `h-12 px-3.5 bg-card border border-border rounded-xl text-foreground text-base mb-3` |
  | `PasswordInput` | `LoginForm` password field | `control`, `name` | `h-12 px-3.5 bg-card border border-border rounded-xl text-foreground flex-row items-center justify-between` |
  | `PrimarySubmitButton` | `Button` | `onPress`, `isLoading`, `label` | `h-12 bg-primary rounded-xl items-center justify-center shadow-md active:opacity-90` |
  | `BiometricAuthButton` | Native FaceID trigger | `onPress` | `h-12 border border-border rounded-xl items-center justify-center flex-row gap-2 mt-3 bg-card` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Active Workspace | string | Company slug | Stored in `expo-secure-store` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `email` | `TextInput` | yes | Valid email regex | "Please enter a valid email address" |
  | `password` | `TextInput` (secure) | yes | Min 8 characters | "Password must be at least 8 characters" |
  | `companySlug` | `TextInput` / Picker | no | Alphanumeric slug | — |
- **Actions:**
  - Tap "Sign in": submits credentials to `POST /api/v1/auth/login`. On success, writes tokens to `expo-secure-store` and navigates to `/(tabs)/work-orders`.
  - Tap "Face ID": prompts `expo-local-authentication` to read stored refresh token.
  - Tap "Forgot password?": navigates to `/auth/forgot-password`.
  - Tap "Sign up": navigates to `/auth/signup`.
- **States:** Idle, submitting, authentication error banner ("Invalid email or password"), network error.
- **Navigation:** Entry point for unauthenticated users; exit to `/(tabs)/work-orders`.

---

### 5.2 Organization Registration Screen (route: `/auth/signup`)
- **Maps to web:** `SignupForm.tsx` (`src/features/auth/components/SignupForm.tsx`)
- **Layout:**
  - Header: Back button, Title ("Create your organization"), Subtitle ("Start your 14-day free trial")
  - Step 1: Personal Info (First name, Last name, Work email)
  - Step 2: Security (Password with real-time 8-char validation badge)
  - Step 3: Organization Setup (Company name, Initial site name, Timezone dropdown)
  - Submit Button: "Create Account & Workspace"
  - Footer: Terms of service and privacy agreement notice
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `SignupFormField` | `SignupForm` inputs | `control`, `name`, `label` | `h-11 px-3 bg-card border border-border rounded-lg mb-2 text-sm` |
  | `PasswordCriteriaPill` | Validation indicators | `isValid`, `text` | `text-[10px] px-2 py-0.5 rounded-full border` |
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `firstName` | `TextInput` | yes | Min 1 char | "First name is required" |
  | `lastName` | `TextInput` | yes | Min 1 char | "Last name is required" |
  | `email` | `TextInput` | yes | Email regex | "Valid email required" |
  | `password` | `TextInput` (secure) | yes | Min 8 chars | "Password must be at least 8 characters" |
  | `companyName` | `TextInput` | yes | Min 1 char | "Company name is required" |
  | `siteName` | `TextInput` | no | Optional string | — |
  | `timezone` | BottomSheet select | no | Valid IANA timezone | — |
- **Actions:** Submit form -> `POST /api/v1/auth/signup` -> auto-login -> navigate to dashboard.
- **States:** Submitting, validation errors, email conflict error (409).
- **Navigation:** Comes from login; returns to login or dashboard.

---

### 5.3 Forgot & Reset Password Screens (routes: `/auth/forgot-password`, `/auth/reset-password`)
- **Maps to web:** `forgot-password/page.tsx` & `reset-password/page.tsx`
- **Layout:**
  - Forgot: Email input, "Send reset instructions" button, Back to login button
  - Reset: Token input (auto-populated if deep-linked via URL scheme), New password input, Confirm password input, "Update password" button
- **Actions:**
  - `POST /api/v1/auth/forgot-password` (returns generic 200 message to prevent enumeration)
  - `POST /api/v1/auth/reset-password` (applies token and navigates to login)
- **States:** Idle, email sent confirmation banner, token expired error.

---

### 5.4 Accept Team Invite Screen (route: `/auth/accept-invite`)
- **Maps to web:** `useAcceptInvite.ts` (`src/features/auth/hooks/useAcceptInvite.ts`)
- **Layout:**
  - Header: MailOpen icon, "You've been invited to join MaintainFlow"
  - Display invited email (read-only)
  - Set Password input + Confirm Password input
  - Action: "Join Team & Set Password" button
- **Form fields:**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | `password` | `TextInput` (secure) | yes | Min 8 characters | "Password must be at least 8 characters" |
- **Actions:** Calls `POST /api/v1/users/accept-invite` with `inviteToken` from deep link.
- **States:** Resolving invite token, token invalid/expired error, success redirecting to login.

---

### 5.5 Security & Active Sessions Screen (route: `/auth/security`)
- **Maps to web:** `src/app/(app)/security/page.tsx`
- **Layout:**
  - Header: Back button, Title ("Security & Sessions")
  - Section 1 (Change Password): Current password, New password, "Update password" button
  - Section 2 (Biometrics): "Face ID / Fingerprint Unlock" toggle switch
  - Section 3 (Active Sessions): List of active devices (Device name, Browser/App, IP address, Last active date, Current session badge, "Revoke" button)
  - Bottom Action: "Log out of all other sessions" button
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `SessionCard` | Web session row | `session: UserSession`, `onRevoke` | `bg-card border border-border rounded-xl p-3.5 mb-2` |
  | `BiometricToggleRow` | Settings switch | `enabled`, `onToggle` | `flex-row justify-between items-center p-3.5 bg-card border border-border rounded-xl mb-4` |
- **Actions:**
  - Tap Revoke Session: calls `DELETE /api/v1/auth/sessions/{id}`
  - Tap "Log out of all other sessions": calls `POST /api/v1/auth/logout-all`
  - Tap "Change password": calls `POST /api/v1/auth/change-password`
- **Navigation:** Comes from User Profile / Settings tab.

---

### 5.6 Workspace & Site Switcher Sheet (route: `/auth/workspace-picker`)
- **Maps to web:** `WorkspacePickerModal.tsx` (`src/features/auth/components/WorkspacePickerModal.tsx`)
- **Layout:**
  - Header: "Switch Facility / Workspace"
  - List of accessible Sites and Tenant organizations for the current user
  - Active checkmark on the currently selected site
  - "Log in to a different organization" option
- **Actions:** Selecting a site updates `X-Site-Id` in query headers and refreshes active screens.

## 6. Mobile-native opportunities
- **Biometric Authentication:** `expo-local-authentication` for FaceID and TouchID login without password re-entry.
- **Secure Credential Storage:** `expo-secure-store` encrypts JWT access tokens and long-lived refresh tokens in iOS Keychain / Android Keystore.
- **Deep Linking:** Universal Links (`maintainflow://auth/reset-password?token=...` and `maintainflow://auth/accept-invite?token=...`) auto-open native screens.

## 7. Offline & sync
- **Token Persistence:** Stored credentials survive app kills and restarts.
- **Token Refresh Interceptor:** Axios/Fetch interceptor automatically detects 401 Unauthorized responses, executes `POST /api/v1/auth/refresh` using the secure refresh token, retries failed requests, and redirects to `/auth/login` only if refresh fails.

## 8. Accessibility
- All password inputs have accessible show/hide toggles with explicit `accessibilityLabel="Show password"`.
- Form errors announce immediately via AccessibilityScreenReader announcements.
- Touch target minimum 44×44 pt on all buttons, links, and switches.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Does `POST /api/v1/auth/refresh` support token rotation (returning a new refresh token on each call), or is the refresh token static until expiration?
- `UNKNOWN — needs confirmation`: What is the exact TTL for access tokens (e.g. 15 minutes) and refresh tokens (e.g. 30 days)?
