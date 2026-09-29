# ⚙️ MaintainX Clone — Settings Spec (Companion Doc)

> **Companion to** `MaintainX-Clone-Build-Spec.md`. This covers the entire **Settings** area (opened from the sidebar footer user block).
> Feed both docs together to your AI coding tool. New entities discovered here are flagged **🆕 NEW** — add them to the main data model.

---

## 📑 Table of Contents

1. [Settings Menu Structure](#1-settings-menu-structure)
2. [🔑 Big Architectural Discoveries](#2-big-architectural-discoveries)
3. [Organization Settings](#3-organization-settings)
   - General · Features · Subscription · Manage Teammates · Customizations · Integrations
4. [My Account](#4-my-account)
   - Profile Preferences · Notification Settings · Download Center
5. [🆕 New Entities & Data Model Additions](#5-new-entities--data-model-additions)
6. [What's Still Not Captured](#6-whats-still-not-captured)

---

## 1. Settings Menu Structure

Opened from sidebar footer (`dp` avatar → ⚙️ Settings). Two groups + quick links:

```
ORGANIZATION SETTINGS  (tabbed top-nav across these)
├─ General
├─ Features
├─ Subscription
├─ Manage Teammates   (tabs: Users / Teams / Roles and Permissions)
├─ Customizations
└─ Integrations

MY ACCOUNT
├─ Profile Preferences
├─ Notification Settings
└─ Open Download Center

(quick links)
├─ Get the Mobile App   (blue link)
└─ Invite Users         (blue link)
```

**Layout:** Organization Settings render as a **top tab bar** (General · Features · Subscription · Manage Teammates · Customizations · Integrations) with the sidebar still present.

---

## 2. 🔑 Big Architectural Discoveries

These change the app architecture — pay attention:

### 🧱 A. Feature Modules (toggleable)
Whole features can be **switched on/off per organization** via toggles:
```
Request Portals ✅ · Purchase Orders ❌ · Parts Inventory ✅ · Meters ✅
Vendors ✅ · Workstation Mode ❌ 🔒 · Work Order Template ✅ · Automations ✅
```
→ **Build:** a `FeatureFlags` config per org that gates nav items + routes + actions.

### 🏷️ B. Feature Label Customization
Every core entity can be **renamed org-wide** (singular + plural):
```
Work Order · Asset · Location · Request · Part · Meter · Team · Vendor
```
→ **Build:** a `FeatureLabels` map. UI reads labels from config, not hardcoded strings. "Customizing labels impacts the entire app."

### 💰 C. Time & Cost Tracking
Work Orders track **labor time + costs** (not seen in the WO modal, but core):
```
cost tracking (+require) · custom cost types · time tracking (+require)
custom time types · unit-cost overrides per WO · require parts
```

### 🆕 D. Purchase Orders (entity — feature module, currently OFF)
A whole PO subsystem exists (approval flow, CC emails, prefixes).

### 🆕 E. Request Portals (entity — feature module, ON)
Public/shareable request intake portals.

### 🎭 F. Real Role Model (finally confirmed)
```
Administrator · Full User · Requester Only  (+ Custom Roles)
```

### 🔐 G. Enterprise-gated features (🔒 = upgrade)
Smart Time Estimates · Anomaly Detection · Workload View · SSO · Workstation Mode

---

## 3. Organization Settings

### 3.1 General

**Org profile card:**
- Logo · name (`dd`) · type (`Other`) · `N Member` · Organization ID (`558508`) · `Premium Plan` badge · `Edit Profile`

**Preferences:**
| Field | Example |
|---|---|
| Organization Language | English (Default) |
| Currency | CAD (Canadian Dollar) |
| Date Format | MM/DD/YYYY – 11:59 PM |
| Time Zone | America/New_York : -05:00 |

**📤 Export Data** (grid of clickable cards → each exports that dataset):
Work Orders · Assets · Asset Status · Locations · Parts List · Parts Transactions · Meters · Readings · Vendors · Requests · Time & Cost Tracking

**📥 Import Data** (grid of cards → bulk import):
Users · Locations · Parts · Assets · Work Orders · *(“Other items soon”)*

**Footer:** build number (`Build: 26.9.1592-310422`)

---

### 3.2 Features

Scrollable list of **feature module cards**. Each has: icon · name · description · `Set Preferences ›` and (for modular ones) a **Feature Module: On/Off** toggle.

| Feature | Toggle | Notes |
|---|---|---|
| Work Orders | — | `Set Preferences` (deep settings, see below) |
| Requests | — | routing + required fields |
| Assets | — | barcode gen, creation form |
| Locations | — | manage locations |
| Reporting | — | reporting prefs |
| **Request Portals** 🆕 | 🟢 On | `Go to Request Portals ›` |
| **Purchase Orders** 🆕 | ⚪ Off | titles/prefixes, default CC emails |
| Parts Inventory | 🟢 On | form, escalation teams, barcode gen |
| Meters | 🟢 On | set/create meters + readings |
| Vendors | 🟢 On | manage vendors |
| **Workstation Mode** 🔒 | ⚪ Off | multi-session on one device |
| Work Order Template | 🟢 On | standardize WOs |
| Automations | 🟢 On | condition-triggered tasks |
| Maintenance Plans | — | configure defaults |

**🏷️ Customize Feature Labels modal** (rename entities):
- "Customizing labels will have an impact across the entire App…"
- Accordion per entity (Work Order, Asset, Location, Request, Part, Meter, Team, Vendor)
- Each: **singular** + **plural** custom-label inputs
- `Cancel` · `Save Changes`

---

#### 3.2.1 Work Orders → Set Preferences (deep config)

Full-page, multi-section. **This is where WO behavior is governed.**

**External Work Orders**
- 🟢 Share Work Order Externally (link for vendor contacts) · `Customize External Work Order access and permissions ›`

**Comment requirements** (radio grid: None / Optional / Mandatory)
| Action | Default |
|---|---|
| Status changed to on hold | None |
| Work Order skipped | Optional |
| Work Order canceled | Optional |

**Preferences** (toggles)
- Filter by Fail or Flag
- Assign Users and Teams on Mention
- Show Work Orders in To Do by start date only
- 🔒 Use Smart Time Estimates *(Enterprise)* · `Upgrade your plan`
- `Next Work Order ID ›` (modify starting ID)

**Time & Cost Tracking** (toggles)
- Enable cost tracking · Require cost tracking · `Manage custom cost types ›`
- Enable time tracking · Require time tracking · `Manage custom time types ›`
- Enable unit cost overrides for parts (WO-only, doesn't affect global unit cost)
- Require parts

**Procedures**
- Corrective Actions on Failures → dropdown (`Automatic with Prompt`)
- Corrective Actions on Flags → dropdown (`None`)
- 🔒 Anomaly Detection *(Enterprise)*

**Customize Work Order Form**
- `Work Order fields ›` — set required/optional + manage **custom fields**

**Resource Planning**
- 🔒 Enable Workload View *(Enterprise)*
- `Set Organization Capacity ›`
- Multiple Assignees work-time distribution: ⦿ Split evenly / ○ Totally assigned to each

**⚡ Build logic:**
```
Corrective Action = when a procedure field FAILS or is FLAGGED
  → auto-create a follow-up WorkOrder (Automatic / Automatic-with-Prompt / None)
Custom fields on WO form = org-defined extra fields
Comment requirements gate status transitions (None/Optional/Mandatory)
```

---

### 3.3 Subscription

- Headline: "Want to keep using MaintainX Premium?"
- `Add Billing Info` (primary)
- **Current Plan** card: `Premium` `Free Trial` badge · "Trial started on Sept 1st (N days left)" · `See Plans`
- `Cancel Free Trial ›` (red)

**Model:**
```
Subscription → plan(Premium|...) · status(FreeTrial|Active|...) · trialStart · trialEnd · billingInfo?
```

---

### 3.4 Manage Teammates

Three tabs: **Users** · **Teams** · **Roles and Permissions**. Shares header `+ Invite Users ▼` + `Search`.

#### Users tab
**Organization Defaults:**
- *Rates and Visibility* ("Administrators always see everything"):
  - Work Orders Visibility* (`Full Visibility ⌄`)
  - Hourly Rate (`$ Set default rate`)
  - Hourly Rate Visibility (`View and Edit ⌄`)
- *Scheduling Capacity* (reflected in Workload view):
  - Working Days (`Mon–Fri ⌄`) · Hours per Working Day (`8h 0m`) · Schedulable Users (`Full User ⌄`)

**User Settings table** (per-user overrides):
Name · Role · Full User Visibility · Hourly Rate · Hourly Rate Visibility · Schedulable Users (toggle, `Unscheduled`) · Working Days · `⋮`

#### Roles and Permissions tab
**Default Roles table:** Name · Users Assigned · Description
| Role | Description |
|---|---|
| Administrator | manage & administer the org (sees everything) |
| Full User | maintenance teams — do & manage work |
| Requester Only | let the org know about work that needs doing |

**Custom Roles:** "No custom roles available" · `🔒 New role` (build a custom permission set)

#### Teams tab
*(Not captured — see gaps.)*

#### Invite Users flow *(same as main spec)*
Full Name · Mobile/Email · Account Type (`Full User ⌄`) · `+ Add another` · `Notify invitees` toggle · `Send Invite` · `Get an invite link to share`

**Model additions:**
```
User adds: hourlyRate · hourlyRateVisibility(View|ViewAndEdit) · workOrdersVisibility(Full|...)
           schedulable(bool) · workingDays[] · hoursPerDay
Role → { name, description, isCustom, permissions{...} }
```

---

### 3.5 Customizations

Cards, each with `Set Preferences ›` or a `›` drill-in:
| Card | Purpose |
|---|---|
| 📧 Email | company logo + branding color on WO/PO/Request emails · `Customize Emails ›` |
| 🔒 Single Sign-On (SSO) Self-Serve | SSO setup *(gated)* |
| 💬 Conversations | visibility of "All Team" conversation |
| ⏲️ Session Timeout | auto-logout after inactivity (not for Workstation Mode) |

---

### 3.6 Integrations

*(Tab named but not captured — see gaps.)* Likely third-party connectors (ERP, SSO providers, Slack, etc).

---

## 4. My Account

### 4.1 Profile Preferences

- Avatar · name (`dp`) · role (`Administrator`)
- **Personal Info** (`✏️`): Email · Phone Number · `Sign Out ›`
- **Preferences → Localization:** Language (`English (Default)`) · Date Format · Beginning of Week (`Monday`)
- **Sessions → Linked Devices:** list with `›` (Windows Chrome · Apple Macintosh · iPhone) — revocable sessions
- **Quit Organization** (red): "you'll lose access to all Work Orders, need re-invite" · `Quit Organization` button

### 4.2 Notification Settings

Per-event matrix with **Email** + **In App** toggles. Grouped by:

**Work Orders** — rows under contexts *(Created by me · Assigned to me · Assigned to my team)*:
- All new comments · Only mentions in comments ℹ️ · Becomes overdue · Status has changed · Part status changed to kitted · Part status changed to staged · All assigned work orders

**Requests** — Requiring Approval → Assigned to my teams · Unassigned

**Purchase Orders** 🆕 — Created by me (approved / rejected) · Requires Approval (created & needs approval)

**Procedure Notifications** — Procedure published or updated (Email)

**Messages** — dropdown: `Every new message` / …

**Model:**
```
NotificationPreference → user · event · context(createdByMe|assignedToMe|assignedToTeam)
                         · channelEmail(bool) · channelInApp(bool)
```

### 4.3 Download Center
*(Opens download center — not captured; likely export/report download queue.)*

---

## 5. 🆕 New Entities & Data Model Additions

Add these to the main data model:

### 🆕 PurchaseOrder
```
id · title · prefix · status(draft|pendingApproval|approved|rejected)
vendor→Vendor · parts[]→Part · ccEmails[] · createdBy→User
approvedBy→User? · createdOn
```

### 🆕 RequestPortal
```
id · name · isPublic · fields[] · routingRules · organization
```

### 🆕 Meter (confirmed detail)
```
id · name · asset→Asset · unit · readings[]→MeterReading
```
### 🆕 MeterReading
```
id · meter→Meter · value · readAt · readBy→User
```

### 🆕 CustomCostType / CustomTimeType
```
id · name · organization
```

### 🆕 WorkOrderTimeEntry / WorkOrderCostEntry
```
TimeEntry → workOrder · user · minutes · timeType→CustomTimeType · date
CostEntry → workOrder · amount · costType→CustomCostType · unitCostOverride?
```

### 🆕 CustomField (WO form)
```
id · entity(WorkOrder|...) · label · type · required · options[]
```

### 🆕 OrganizationSettings
```
id · language · currency · dateFormat · timeZone
featureFlags{ requestPortals, purchaseOrders, partsInventory, meters,
              vendors, workstationMode, workOrderTemplate, automations, ... }
featureLabels{ workOrder{singular,plural}, asset{...}, location{...},
               request{...}, part{...}, meter{...}, team{...}, vendor{...} }
workOrderPrefs{ commentRequirements{}, timeCostTracking{}, correctiveActions{},
                multipleAssigneeDistribution, nextWorkOrderId, ... }
scheduling{ workingDays[], hoursPerDay, schedulableUsers }
rates{ defaultHourlyRate, hourlyRateVisibility, workOrdersVisibility }
emailBranding{ logo, color } · sessionTimeout · ssoConfig?
```

### 🆕 UserSession
```
id · user→User · device · lastActive · revocable
```

### Role (fully defined now)
```
id · name(Administrator|FullUser|RequesterOnly|<custom>)
description · isCustom · usersAssigned(count) · permissions{ per-feature flags }
```

---

## 6. What's Still Not Captured

**You asked "anything left?" — yes, here's the checklist** to finish a 100% clone:

### 🟥 High priority (core gaps)
- ⭐ **Work Order detail page** (row-click) — the single most important missing screen
- **Messages** page (WORK) — in-app chat/conversations
- **Meters** page (OPTIMIZE) — list + readings + create
- **Reporting** — all 6 sub-pages (Work Orders, Asset Health, Reporting Details, Recent Activity, Export Data, Dashboards)

### 🟧 Medium (settings deep-dives)
- **Integrations** tab (named, never shown)
- **Purchase Orders** UI (feature is off — turn on to capture)
- **Request Portals** UI (`Go to Request Portals`)
- **New Role** builder → the full permission matrix
- **Teams** tab + New Team form
- WO `Work Order fields ›` custom-field editor
- `Set Organization Capacity ›`, `Customize Emails ›`, `Manage custom cost/time types ›`
- **Download Center**

### 🟨 Lower (flows/menus)
- To Do / Calendar / Workload **views** for Work Orders
- `New Work Order ▼` split-caret menu
- Part **Insights** & **History** tabs
- Procedure **field types** (only Text seen) + manual builder + Procedure Hub
- `⋮` overflow menu contents (all entities)
- Sub-location / sub-asset drill-in views
- Edit Profile (org) flow

### ✅ Now fully covered (was open, now closed)
- ~~Role model~~ → Administrator / Full User / Requester Only (+ custom)
- ~~Account Type~~ → same three tiers
- ~~Settings pages~~ → all 6 org tabs + profile + notifications
- ~~Permission gating source~~ → roles + feature modules + visibility settings

---

*Companion settings spec. Feed alongside the main build spec. New entities in §5 should be merged into the main data model.* ⚙️
