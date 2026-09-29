# design.md — MaintainFlow Web design system

## ★ Brand identity: "Industrial Precision" (slate + emerald)
Distinctive, premium, made for all-day industrial use. NOT generic-blue SaaS, NOT MaintainX.
Premium through restraint + a clear identity: industrial slate, an emerald action accent, and
monospaced codes. Serves differentiation.md (be better AND different) + priority #2 (speed/polish).

## ★ Color tokens (single source of truth — in globals.css + Tailwind; NO raw hex in components)
Change these token VALUES in one place and the whole app updates (that's the point of semantic tokens).
| Token | Light | Use |
|---|---|---|
| primary | #334155 (slate-700) | primary buttons, active nav, headers, focus ring |
| primary-fg | #FFFFFF | text on primary |
| secondary | #475569 (slate-600) | secondary actions |
| accent / cta | #059669 (emerald-600) | create actions, key CTAs, "+ New", primary emphasis |
| accent-fg | #FFFFFF | text on accent |
| background | #F8FAFC | page bg |
| surface / card | #FFFFFF | cards, panels |
| foreground | #0F172A (slate-900) | primary text |
| muted | #F1F5F9 | subtle fills |
| muted-fg | #64748B | secondary text |
| border | #E6E8EA | hairline borders |
| ring | #334155 | focus rings |
| success | #059669 (emerald) | complete, toggles-on, positive |
| warning | #D97706 (amber) | on_hold, warnings |
| danger | #DC2626 (red) | high priority, overdue, destructive |
| info | #0891B2 (cyan-700) | open, informational (NOT blue) |
Radius: 8px cards/inputs; pill badges. Dark mode: slate-950/900 surfaces, emerald accent pops,
re-tuned (not inverted) — test contrast separately (WCAG AA).

## ★ Typography
- **UI / body / headings:** Plus Jakarta Sans (weights 400/500/600/700/800). Hierarchy via weight+size, not color.
- **Signature — codes & data:** JetBrains Mono for ALL codes, IDs, and figures: WO numbers (WO-0001),
  asset tags (AST-AC-001), costs, quantities, timers, dates in tables. This technical, precise feel is
  a MaintainFlow signature. Use `tabular-nums`.
- Scale 12/14/16/18/24/32. Body line-height 1.5.

## ★ Design direction: "Calm Precision" (Linear/Vercel-premium)
Used all day, so premium = RESTRAINT + identity, not decoration. Fast, quiet, confident.
- Depth: hairline 1px borders + soft shadows ONLY on floating elements (dropdowns, modals). Never
  drop-shadow every card (generic-AI tell). Cards separate by border + subtle bg shift.
- Slate sidebar with emerald active accent. Generous whitespace, high density but never cluttered.

## ★ Motion system (tasteful + FAST)
- 150–250ms ease-out. Library: `motion`. Respect `prefers-reduced-motion` (disable).
- Core app: micro-interactions only (hover/press, sidebar collapse, skeleton→content). NO parallax,
  bounce, confetti, scroll-jacking, animated gradients in data views.
- Delight moments (login, empty states): ONE tasteful accent each. Loading = skeletons (no spinners).
  Optimistic updates so mutations feel instant.

## ★ Form controls (upgrade from browser defaults)
Never native <select> or native date input. Use shadcn: Select (styled dropdown), Combobox/Command
(SEARCHABLE picker for asset/location/assignee — big UX win over MaintainX), Popover+Calendar (date picker).
Visible labels always (never placeholder-only). Validate on blur. Errors below the field.

## ★ Status & badge colors (color + icon + label — never color alone)
WO status: open=info(cyan) · in_progress=primary(slate) · on_hold=warning(amber) · complete=success(emerald) · cancelled=muted.
WO priority: none/low=muted · medium=warning · high=danger. (No "critical" for WOs.)
Asset status: online=success · offline=muted · do_not_track=warning. Asset criticality: low=muted · medium=warning · high=danger.

## ★ Library policy
shadcn/ui = backbone for ALL core components. `motion` for animation. ONE fancy accent (MagicUI/
Aceternity) allowed on login/marketing/empty ONLY. Never animate core data views with heavy libs.

## ★ Anti "generic AI" rules
Avoid: ALL-CAPS eyebrow labels, one-word-accent headings, rows of identical soft-shadow cards,
`A · B · C` meta strings, `→` appended to buttons, emoji as UI icons (use lucide). One bold focal
point per screen. Real content, not lorem. Copy: active voice, sentence case, plain language;
errors say what happened + how to fix; empty states invite action. i18n keys for everything.

## ★ Every screen: 4 states
loading (skeleton) · empty (icon + message + CTA, no CTA if not permitted) · error (retry) · success.

## ★ Layout patterns
Master-detail 2-pane · sortable configurable DataTable · scoped search · FilterBar (chips + saved
filters) · ViewSwitcher · split-caret create buttons · inline-editable rows · copy-link headers ·
`⋮` overflow menus · progress rings.
