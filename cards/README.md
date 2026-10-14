# Build Cards

Cards: one file per build card. Name: `<CODE>_<topic>.md` (e.g. `TODAY-1_home-today.md`). New cards live in `cards/active/`. When a card is finished and its report is accepted, the agent moves it to `cards/done/` in its last commit.

Prompt line to run a card:
`Read cards/active/<file> and execute it exactly. Reply format: every result in its own RAW block, never write PASS without the raw block above it.`
