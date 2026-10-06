# differentiation.md — Build it BETTER than MaintainX (the charter)

MaintainFlow is NOT a pixel-clone. `MAINTAINX_FLOW.md` is a REFERENCE, not a cage.
Build in the smartest order, and actively FIX MaintainX's weaknesses. Every feature is built
asking: "how do we make this better than theirs?"

## The two freedoms
1. **Reorder freely.** Follow `task.md` for dependencies, but sequence for value + momentum — you
   do NOT have to match MaintainX's page order. Ship the highest-value, best-feeling paths first.
2. **Improve, don't copy.** Where MaintainX is clunky, slow, paywalled, or ugly — we do better.

## Owner's ranked priorities (THE tiebreaker)
When two implementations are possible, pick the one that serves the HIGHEST-ranked goal:
1. 💰 **Cheaper / more generous free tier** — core features (work orders, assets, PM, basic
   reporting) stay usable on FREE. Don't paywall the essentials. Gate only advanced/scale features.
2. ⚡ **Faster & cleaner UI** — instant feel: virtualized long lists, optimistic updates, skeletons,
   minimal layout shift, no clutter. Speed is a feature.
3. 📴 **Better offline & mobile↔web consistency** — same backend, same design language; graceful
   offline (queue writes, show pending state) so field techs aren't blocked by bad signal.
4. 🧭 **Simpler workflows** — fewer clicks, smart defaults, template pre-fill, inline edits.
   A new work order should take seconds, not a long form.
5. 📊 **Better reporting/insights** — clearer dashboards, useful defaults, export that just works.

## MaintainX weaknesses → our wins (build with these in mind)
| Their weakness | Our approach |
|---|---|
| Core features paywalled behind pricey tiers | Generous FREE tier; gate only advanced/scale |
| Heavy/cluttered web on big accounts | Virtualized lists, lean DOM, fast filters |
| Mobile & web feel like different products | One backend, one design system, consistent UX |
| Clunky search/filter | Fast scoped search, better saved filters, smart defaults |
| Long work-order creation form | Streamlined create, templates, smart pre-fill, inline edits |
| Weak offline / poor connectivity | Offline-first: queue + optimistic + pending indicators |
| Generic, dated UI | Modern, polished, accessible (design.md), one bold focal point/screen |

## How this shows up in every Build Card
- Decision tie? → serve the highest-ranked priority above.
- Building a MaintainX page? → note ONE concrete improvement over theirs in the card.
- Never add friction "because MaintainX does it that way." Question their choices.
- Keep the FREE tier genuinely useful — check new gates against priority #1.

## Guardrails (don't over-rotate)
- Better ≠ more features. Simpler-and-faster usually beats feature-parity.
- Don't over-animate the core app (see design.md) — speed and clarity win over flash.
- Stay within the real backend's capabilities (../architecture/API_CONTRACT.md); propose backend changes to the
  owner rather than faking them.
