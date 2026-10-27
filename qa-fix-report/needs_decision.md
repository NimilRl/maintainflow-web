# Items Needing Product / Business Decision

The following minor product design and operational considerations were identified during the fix cycle. None of these blocked implementation, but product owner confirmation is recommended for future milestones:

1. **Delete vs. Soft Archive Dual-Action Controls (Task 6.5):**
   - **Current Implementation:** All 6 modules (Locations, Categories, Assets, Work Orders, Templates, and People) now provide safe, explicit deletion with design system `ConfirmDialog` modals. Destructive deletion calls the respective backend `DELETE /api/v1/{resource}/{id}` endpoints.
   - **Decision Point:** Should MaintainFlow introduce a separate "Archive" button alongside "Delete" for Work Orders and Assets (to preserve historical record logs without deleting associated time entries)? The backend currently allows status changes to `decommissioned` (Assets) and `cancelled` (Work Orders).

2. **Roadmap Placeholder Target Quarters (Task 6.8):**
   - **Current Implementation:** Directly accessing `/automations`, `/messages`, and `/settings` renders branded Calm Precision placeholder cards with Roadmap badges:
     - `/automations` &rarr; Planned for Q1 2027
     - `/messages` &rarr; Planned for Q2 2027
     - `/settings` &rarr; Planned for Q3 2027
   - **Decision Point:** Confirm if product marketing desires different quarterly release dates or beta-signup call-to-action buttons for these roadmap features.

3. **Workspace Picker Default Behavior for Single vs Multi-Tenant Users (Task 6.3):**
   - **Current Implementation:** When a multi-tenant user logs in without specifying a company slug and receives `HTTP 409 Conflict`, the newly built Workspace Selection Modal automatically parses available workspaces and lets the user choose their destination facility with one click.
   - **Decision Point:** If a user only belongs to a single workspace, the backend currently logs them directly in; should the app store the last-used workspace in `localStorage` indefinitely to bypass selection on repeated logins?
