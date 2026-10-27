# Work Order Templates — Mobile Design Spec

## 1. Purpose
Provides reusable maintenance standard operating procedures (SOPs), repetitive inspection forms, and standardized work order blueprints. Technicians and supervisors can instantiate pre-configured work orders complete with pre-filled checklists, instructions, categories, and priority ratings with a single tap.

## 2. Users & permissions
- **Admin / Maintenance Manager / Lead Tech (`canManageWorkOrders`):** Can create, edit, and delete templates and procedural checklists.
- **Technicians:** Can view template library and spawn new active work orders from templates.
- **Requesters:** View-only access if enabled in tenant permissions.

## 3. Web reference
- Web routes: `/work-orders/templates` (Templates management screen)
- Key web components/files:
  - [TemplatesPage](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/app/(app)/work-orders/templates/page.tsx)
  - [useWoTemplates.ts](file:///e:/antigravity%20demo/frontend/maintainflow-web/src/features/work-order-templates/hooks/useWoTemplates.ts)
  - Generated API: `src/lib/api/generated/work-orders/work-orders.ts`

## 4. Section & theme
- Section color token: work (`--section-work-base`, `--section-work-accent`, `--section-work-subtle`).
- Semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-success`, `text-warning`, `text-danger`, `text-info`. The mobile app supports all themes (Warm Paper, Ocean, Graphite, Forest, Indigo, Slate, Burgundy) in light and dark modes.

## 5. Screens

### 5.1 Templates Library (`/(tabs)/work-orders/templates`)
- **Maps to web:** `src/app/(app)/work-orders/templates/page.tsx`.
- **Layout:** Header with page title and search bar, FlatList of template cards with default priority badge, checklist step count pill, "Use Template" instant action button, swipe to edit/delete, and FAB `+` to create a template.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TemplateSearchBar` | FilterBar | `query: string, onChange: (s: string) => void` | `p-3 bg-card border-b border-border` |
  | `TemplateCard` | Card component | `template: WorkOrderTemplate, onSelect, onUse, onEdit, onDelete` | `p-4 bg-card rounded-xl border border-border mb-3` |
  | `ProcedureCountPill` | Pill badge | `count: number` | `px-2 py-0.5 bg-muted/30 rounded text-xs text-muted-foreground` |
  | `UseTemplateButton` | Button | `onPress: () => void` | `py-2 px-3 bg-primary rounded-lg items-center` |
  | `FloatingActionButton` | FAB | `icon: Plus, onPress: () => void` | `absolute bottom-6 right-6 w-14 h-14 rounded-full bg-primary items-center justify-center shadow-lg` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Template Name | String | Bold title | `name` |
  | Default WO Title | String | Subtitle text | `defaultTitle` |
  | Default Priority | Enum | Priority badge (`LOW`, `MEDIUM`, `HIGH`) | `defaultPriority` |
  | Checklist Items | Number | "X checklist steps" | `procedures[0].items.length` |
  | Description | String | Truncated description | `defaultDescription` |
- **Actions:**
  - Tap "Use Template": Navigates directly to `/(tabs)/work-orders/new?templateId={id}` with pre-filled fields and checklist tasks.
  - Tap card: Navigates to template detail `/(tabs)/work-orders/templates/[id]`.
  - Swipe Right: Quick edit template (managers only).
  - Swipe Left: Quick delete template (managers only).
  - Tap FAB: Navigates to `/(tabs)/work-orders/templates/new`.
  - Pull-to-refresh: Refetches templates list.
- **States:**
  - Loading: 4-row skeleton cards.
  - Empty: "No templates yet" with "Create Template" button.
  - Error: Error state with retry button.
- **Navigation:** Arrives from Work Orders or Settings. Routes to detail `/(tabs)/work-orders/templates/[id]` and creation `/(tabs)/work-orders/templates/new`.
- **Mobile adaptation notes:** "Use Template" button allows instant work order generation without opening detail view.

---

### 5.2 Template Detail & Checklist Preview (`/(tabs)/work-orders/templates/[id]`)
- **Maps to web:** Template detail / preview modal.
- **Layout:** Hero header with template name and default priority pill, default description card, ordered preview list of procedural checklist steps (with required mandatory badges), and fixed "Instantiate Work Order" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `TemplateHero` | Hero header | `template: WorkOrderTemplate` | `p-5 bg-card border-b border-border` |
  | `ChecklistStepItem` | Step preview row | `stepNumber: number, title: string, isRequired: boolean` | `p-3.5 bg-card rounded-xl border border-border mb-2 flex-row items-center justify-between` |
  | `InstantiateActionBar` | Bottom sticky bar | `onInstantiate: () => void` | `p-4 bg-card border-t border-border` |
- **Data shown / fields:**
  | Field | Type | Format | Source API field |
  |---|---|---|---|
  | Template Name | String | Large heading | `name` |
  | Pre-filled Title | String | Text | `defaultTitle` |
  | Pre-filled Description | String | Multi-line text | `defaultDescription` |
  | Default Priority | Enum | Priority badge | `defaultPriority` |
  | Procedure Steps | Array | Ordered checklist items | `procedures[].items` |
  | Step Required Flag | Boolean | Red asterisk / "Required" tag | `item.isRequired` |
- **Actions:**
  - Tap "Instantiate Work Order": Navigates to `/(tabs)/work-orders/new` populated with this template's data.
  - Tap "Edit Template": Opens edit form.
- **Navigation:** Back button returns to template list.
- **Mobile adaptation notes:** Technicians can review full step-by-step requirements before deciding to use the template.

---

### 5.3 Create / Edit Template Form (`/(tabs)/work-orders/templates/new`, `/(tabs)/work-orders/templates/[id]/edit`)
- **Maps to web:** `TemplateForm` in `src/app/(app)/work-orders/templates/page.tsx`.
- **Layout:** Form with template name, default work order title, default description, default priority picker, and an interactive checklist procedure builder allowing technicians to add, reorder, and toggle "Required" on individual inspection steps. Sticky "Save Template" button in bottom bar.
- **Components:**
  | Mobile component | Based on web component | Props | NativeWind classes |
  |---|---|---|---|
  | `FormField` | Input | `label: string, error?: string` | `mb-3` |
  | `PrioritySelector` | Priority pill selector | `value: string, onChange` | `flex-row gap-2 mb-3` |
  | `ProcedureStepBuilder` | Interactive step list | `steps: Step[], onAdd, onRemove, onToggleRequired` | `space-y-2 mb-4` |
  | `SaveActionBar` | Bottom bar | `onSave: () => void, isSubmitting: boolean` | `p-4 bg-card border-t border-border` |
- **Form fields (if any):**
  | Field | Control | Required | Validation | Error message |
  |---|---|---|---|---|
  | Template Name | TextInput | Yes | 1–255 characters | "Template name is required" |
  | Default Title | TextInput | No | Max 255 characters | "Title too long" |
  | Default Description | TextInput (multiline) | No | Optional | None |
  | Default Priority | Pill selector | No | `none`, `low`, `medium`, `high` | "Invalid priority" |
  | Checklist Items | Dynamic list rows | No | Step name max 255 chars | "Step name is required" |
- **Actions:**
  - Tap "+ Add Step": Appends a new checklist row.
  - Tap Delete Step: Removes step row.
  - Tap "Save Template": Submits `POST /api/v1/work-orders/templates` or `PATCH /api/v1/work-orders/templates/{id}`.
- **States:**
  - Submitting: Loading indicator on save button.
- **Navigation:** Dismisses back to templates list upon save.

---

## 6. Mobile-native opportunities
- **Haptics:** Haptic feedback when dragging and reordering checklist steps.
- **Voice-to-Text:** Dictate inspection step descriptions while building templates on site.

## 7. Offline & sync
- **Templates catalog cached:** Cached locally in TanStack Query for 24 hours so technicians can create standardized work orders offline in deep basements.
- **Offline instantiation:** Work orders can be instantiated offline from cached templates and queued for server sync.

## 8. Accessibility
- Minimum 44pt touch targets for all buttons and reorder handles.
- Step numbering and required tags announced by screen readers.

## 9. Open questions
- `UNKNOWN — needs confirmation`: Can templates specify default estimated durations or default assigned teams?
- `UNKNOWN — needs confirmation`: Does updating a template alter work orders that were previously created from that template?
