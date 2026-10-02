# REDESIGN_PHASE1B.md: make the rendered app match the design tokens

Read design.md first. Frontend only. NO new pages, NO logic or API changes. Honesty contract (rules.md) applies: never claim a pass you did not run and show.
Short outputs only. Commit when done. Then STOP. Do NOT start Part 2 of REDESIGN_PHASE1.md.

## Why this task exists (measured from the owner's screenshots, real pixels)
Part 1 put the right tokens in globals.css and verify-contrast passed, but the RENDERED app does not use them.
| Element | Token says | App shows |
|---|---|---|
| Sidebar surface, light | #EFE6D8 | #FFFCF8 (card color) |
| Page canvas, light | #F5EFE6 | #F2EBE0 |
| Table header, light | #F0E8DB | #F8F2E9 |
| Primary button, light | #0D6D66 | #115C53 |
| Canvas, dark | #17140F | #12100D |
| Card / table container, dark | #1F1B16 | #171511 |
| Sidebar surface, dark | #110F0C | #171511 |
Also: tables still show bordered pills; they must use the compact variant (7px dot + word for status; icon + colored word for priority).

## Surface rules (design.md section 2 is the source of truth)
- Page canvas = `--background` exactly. No opacity, gradient, overlay or color-mix on it.
- Cards, panels and table containers = `--card` exactly.
- Sidebar surface = `--sidebar`, 1px right border `--sidebar-border`, text `--sidebar-foreground`. It must NOT use the card color or `bg-card`.
- Top bar = `--background` with a 1px bottom border `--border` (so only the sidebar is the darker anchor).
- Table header row = `--muted` with `--muted-foreground` text.
- Primary button default state = `--primary` exactly (hover may be slightly darker; the default must not be).
- Check `html` and `body` background, `color-scheme`, and any second `.dark` or `:root` block that overrides tokens.

## Tasks
1. Create `scripts/verify-computed.mjs` (Playwright, light and dark, page /work-orders, mouse parked away from buttons).
   For each of: html/body, main, top bar, sidebar container, table container (card), table header row, primary button, one status dot, resolve the EFFECTIVE background
   (walk up ancestors until a non-transparent color, and include any opacity). Resolve the EXPECTED color by reading the token through a probe element (`background: var(--x)`) so it matches
   the browser's own conversion. Print a table: element | token | EXPECTED | ACTUAL | PASS/FAIL (allow +-1 per channel). Exit non-zero on any FAIL.
2. Run it. For EVERY failing row, find the root cause (hardcoded class, opacity modifier, old alias such as `cta`, base-layer rule, second token block) and report it in one line.
   If a token in globals.css differs from design.md section 2, fix the token.
3. Fix the causes. Remove any old alias that is still referenced (grep the whole src tree, then migrate the usage to the semantic token).
4. Use the compact status and priority variants in ALL tables (work orders, assets, parts, requests, users, vendors). Keep pills only in detail headers and drawers.
5. Re-run verify-computed until every row passes in BOTH themes. Run tsc, lint, build, verify-contrast and the smoke suite. Save screenshots to
   tests/screenshots/theme-light-work-orders.png and theme-dark-work-orders.png (and the same for /assets).

## Definition of Done (paste evidence)
- the final verify-computed table, all PASS, both themes
- the root cause per fixed row (one line each)
- tsc, lint, build, verify-contrast and smoke results; commit hash
- Visual = NEEDS HUMAN CONFIRMATION. STOP.
