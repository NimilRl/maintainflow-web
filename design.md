# design.md: MaintainFlow design system (CORE, source of truth)

Name: **Warm Paper + Section Colors**. Supersedes "Industrial Precision" (slate + emerald). Approved by the owner.
Every screen, component, chart and email follows this file. Changing a color means editing the tokens in `globals.css` AND this file. Nothing else.

## 1. Principles
- Warm, calm, alive. Not cold gray, not generic blue SaaS, not a MaintainX copy.
- **Color = meaning.** Each product area owns one section color. Everything else stays neutral.
- Premium through restraint: fast, quiet, one primary action per view.
- Accessible by default: text >= 4.5:1, form-field borders >= 3:1, visible focus.
- Every screen has 4 states (loading, empty, error, success). Tokens only; no raw hex outside `globals.css`.

## 2. Tokens (copy exactly; names follow shadcn so components keep working)
```css
:root {
  --background:#F5EFE6; --foreground:#231F1A;
  --card:#FFFDF9; --card-foreground:#231F1A; --popover:#FFFDF9; --popover-foreground:#231F1A;
  --primary:#0D6D66; --primary-foreground:#FFFFFF;
  --secondary:#FFFDF9; --secondary-foreground:#231F1A;
  --muted:#F0E8DB; --muted-foreground:#6B6054;
  --accent:#EFE6D8; --accent-foreground:#231F1A;
  --border:#D8CCBB; --border-subtle:#E9DFD0; --input:#8F7F6B; --ring:#0D6D66;
  --destructive:#B42318; --destructive-foreground:#FFFFFF;
  --success:#0F766E; --warning:#B45309; --danger:#B42318; --info:#0369A1; --progress:#4338CA; --neutral-status:#7C6F61;
  --sidebar:#EFE6D8; --sidebar-foreground:#4A4036; --sidebar-border:#D8CCBB; --sidebar-hover:#E6DBC9;
  --section-work-fg:#0D6D66;      --section-work-tint:#D3ECE7;      --section-work-solid:#0D6D66;      --section-work-on:#FFFFFF;
  --section-equipment-fg:#1E4F9A; --section-equipment-tint:#DBE7F7; --section-equipment-solid:#1E4F9A; --section-equipment-on:#FFFFFF;
  --section-supply-fg:#92520A;    --section-supply-tint:#F6E3BD;    --section-supply-solid:#B45309;    --section-supply-on:#FFFFFF;
  --section-insights-fg:#7A3E8E;  --section-insights-tint:#EBDDF2;  --section-insights-solid:#7A3E8E;  --section-insights-on:#FFFFFF;
  --section-admin-fg:#5E5347;     --section-admin-tint:#E4DACB;     --section-admin-solid:#5E5347;     --section-admin-on:#FFFFFF;
  --chart-1:#0D6D66; --chart-2:#1E4F9A; --chart-3:#B45309; --chart-4:#7A3E8E; --chart-5:#7C6F61;
  --radius:0.5rem; --shadow-floating:0 8px 24px rgba(35,31,26,.14),0 2px 6px rgba(35,31,26,.08);
}
.dark {
  --background:#17140F; --foreground:#EDE6DA;
  --card:#1F1B16; --card-foreground:#EDE6DA; --popover:#1F1B16; --popover-foreground:#EDE6DA;
  --primary:#2DD4BF; --primary-foreground:#042F2E;
  --secondary:#1F1B16; --secondary-foreground:#EDE6DA;
  --muted:#26211B; --muted-foreground:#A99D8C;
  --accent:#2C261F; --accent-foreground:#EDE6DA;
  --border:#3F372D; --border-subtle:#2C261F; --input:#766B5B; --ring:#2DD4BF;
  --destructive:#F87171; --destructive-foreground:#2A0A08;
  --success:#4ADE80; --warning:#FBBF24; --danger:#F87171; --info:#38BDF8; --progress:#A5B4FC; --neutral-status:#8F8472;
  --sidebar:#110F0C; --sidebar-foreground:#C9BFAE; --sidebar-border:#2C261F; --sidebar-hover:#1C1914;
  --section-work-fg:#5EEAD4;      --section-work-tint:rgba(45,212,191,.16);  --section-work-solid:#2DD4BF;      --section-work-on:#042F2E;
  --section-equipment-fg:#93C5FD; --section-equipment-tint:rgba(96,165,250,.16); --section-equipment-solid:#60A5FA; --section-equipment-on:#0B1F3F;
  --section-supply-fg:#FBBF24;    --section-supply-tint:rgba(251,191,36,.16);  --section-supply-solid:#FBBF24;    --section-supply-on:#2B1A00;
  --section-insights-fg:#D8B4FE;  --section-insights-tint:rgba(192,132,252,.16); --section-insights-solid:#C084FC;  --section-insights-on:#2A0F45;
  --section-admin-fg:#BFB3A0;     --section-admin-tint:rgba(191,179,160,.14);  --section-admin-solid:#A99D8C;     --section-admin-on:#1C1812;
  --chart-1:#2DD4BF; --chart-2:#60A5FA; --chart-3:#FBBF24; --chart-4:#C084FC; --chart-5:#A99D8C;
  --shadow-floating:0 8px 24px rgba(0,0,0,.45),0 2px 6px rgba(0,0,0,.3);
}
```
Dark mode is "warm graphite" (brown-black), never blue-black. No pure white text. Tints for banners and chips use `color-mix(in srgb, var(--x) 12%, transparent)`.

## 3. Section system (color = where you are)
| Section | Pages (current and planned) | Token prefix |
|---|---|---|
| Work | Work orders, Requests, Planned maintenance | `--section-work-*` |
| Equipment | Assets, Locations, Meters | `--section-equipment-*` |
| Supply | Parts, Vendors | `--section-supply-*` |
| Insights | Reporting | `--section-insights-*` |
| Admin | People, Categories, Settings | `--section-admin-*` |

How it is wired (so future pages inherit it automatically):
- `navConfig.ts` is the ONLY place that declares pages: `id, labelKey, icon, href, section, roles, built`.
- The app shell reads the current route's section from `navConfig` and sets `data-section` on `<main>`.
  CSS maps it: `main[data-section=work]{--section:var(--section-work-solid)}` and so on. Page top line = `border-top:3px solid var(--section)`.
- **A new page = one entry in navConfig.** Never pick section colors inside a page.
- Section color appears ONLY in: sidebar tile + group label, active item tint, the 3px page-top line, count badges, and charts. Tables, cards and forms stay neutral.
- Primary buttons are ALWAYS `--primary` (teal), whatever the section.

## 4. Navigation (information architecture)
- Order: Work, Equipment, Supply, Insights, then Admin (open by default, pinned to the bottom, state remembered).
- Labels: sentence case. "Work orders", "Requests", "Planned maintenance", "Automations", "Messages", "Assets", "Locations", "Meters", "Parts", "Vendors", "Reporting", "People", "Categories", "Settings".
- Pages not yet built render as "Soon" items (muted, non-clickable, aria-disabled="true", tooltip "Coming soon"), never as dead links. Label in `--muted-foreground`, tile in section tint without solid fill, and a small "Soon" chip (`--muted` bg, `--muted-foreground` text, 11px). Flipping status to 'live' in navConfig makes it a normal active item.
- Role-aware (cosmetic; the server enforces): requester sees only Requests (so no "Soon" items for requester); technician sees Work orders, Assets, Parts plus Planned maintenance and Meters (soon); viewer sees read-only lists + Reporting. Settings and Automations: admin and manager only. Admin and manager see everything.
- Sidebar: `--sidebar` surface, 1px `--sidebar-border`; item = 20px icon tile (inactive: section tint; active: solid section color) + label. Active row gets the section tint.
- Later (not Phase 1): a "Today" home, a Cmd+K quick-jump, and live count badges (section tint, 11px).

## 5. Components
- **Buttons:** primary = `--primary` (one per view). Secondary = card surface + `--input` border. Ghost for toolbars. Destructive = `--destructive`. Never disabled-grey when a reason can be shown.
- **Inputs and selects:** 1px `--input` border, 8px radius, visible label, error text below, `--ring` focus. Use shadcn Select, Combobox and DatePicker.
- **Cards and panels:** `--card`, 1px `--border`, radius 8-10px, no shadow. Shadows only on floating layers (`--shadow-floating`: menus, dialogs, drawers, toasts).
- **Tables:** header `--muted` with `--muted-foreground` text; row separators `--border-subtle`; row hover `--accent`; codes and dates in mono with tabular-nums; overdue date = `--danger` + medium weight.
- **Status (tables):** 7px dot + the word. **Status (detail headers):** pill. **Priority:** icon + colored word.
- **Dialogs and drawers:** `--popover`, 1px `--border`, `--shadow-floating`, focus trap, Esc closes.
- **Charts (Recharts):** `--chart-1..5` via CSS variables, tooltips on `--popover`, no hardcoded hex.
- **Empty states:** icon + one invitation sentence + a primary action (no action if the user lacks permission).
- **Scrollbars:** thin token-colored scrollbars via `.scroll-thin` (8px, `--border` thumb, `--input` hover, transparent track, `scrollbar-gutter: stable`). Never use heavy native scrollbars in dialogs, drawers, sidebars or table containers.

## 6. Status mapping (all semantic; the label text is always shown)
| Domain | Mapping |
|---|---|
| Work order | open=`--info`, in_progress=`--progress`, on_hold=`--warning`, complete=`--success`, cancelled=`--neutral-status` |
| Priority | high=`--danger`, medium=`--warning`, low=`--muted-foreground`, none=`--neutral-status` |
| Request | pending=`--warning`, approved=`--success`, declined=`--danger`, cancelled=`--neutral-status` |
| Asset status | online=`--success`, offline_planned=`--warning`, offline_unplanned=`--danger`, decommissioned=`--neutral-status` |
| Criticality | high=`--danger`, medium=`--warning`, low=`--muted-foreground` |
| Part stock | low stock=`--danger` badge |
| Permission source | from role=`--muted-foreground` + shield, allowed=`--success` + check, blocked=`--danger` + ban; always include translated label |

## 7. Typography
- UI: Plus Jakarta Sans (400, 500, 600). Codes, IDs, dates, money and quantities: JetBrains Mono with tabular-nums.
- Scale 12 / 14 / 16 / 18 / 24 / 32. Table text 12-13px. Sentence case everywhere, no ALL CAPS labels. Line length under 80 characters.
- Display scale: 56px desktop / 44px mobile (<=390px), line-height 1, font-mono tabular-nums font-semibold. Token: `.text-display` / `--text-display`. Used strictly for the single bold hero overdue count.

## 8. Contrast gates (enforced by `scripts/verify-contrast.mjs`, light AND dark)
- foreground and muted-foreground on background, card, muted: >= 4.5
- primary-foreground on primary: >= 4.5; destructive-foreground on destructive: >= 4.5
- section fg on sidebar and on its tint; section-on on solid: >= 4.5
- status colors on card: >= 4.5
- `--input` on card: >= 3.0; `--ring` on background: >= 3.0
- card border on card: >= 1.4 (decorative); sidebar-foreground on sidebar: >= 4.5

## 9. Motion
150-250ms ease-out, `motion` library for real animation, respect `prefers-reduced-motion`. Core data views get micro-interactions only (hover, press, skeleton to content, drawer slide). One tasteful delight moment each on login and empty states. Skeletons, not spinners. Optimistic updates where safe.

## 10. Library policy
shadcn/ui is the backbone for every core component. `motion` for animation. One accent from MagicUI or Aceternity is allowed on login or marketing pages only. Never animate dense data views with heavy libraries.

## 11. Anti "generic AI" rules
No ALL-CAPS eyebrows, no one-word-accent headings, no rows of identical shadowed cards, no `A · B · C` meta strings, no arrows on buttons, no emoji as UI icons (use lucide). One focal point per screen. Real content, never lorem.

## 12. Copy
Active voice, verb-first buttons, sentence case, no "please" or "successfully". Errors say what happened and how to fix it. Empty states invite action. Every user-facing string is an i18n key (en, fr, es).

## 13. Why these choices (so they are not undone by accident)
- Warm cream canvas + white cards + visible borders fix the "flat white sheet" problem (old light mode: border 1.23:1, card vs page 1.05:1).
- Teal primary is #0D6D66 (white text 6.2:1). The old emerald #059669 failed AA with white text (3.77:1).
- Section colors give wayfinding without coloring the work surface.
