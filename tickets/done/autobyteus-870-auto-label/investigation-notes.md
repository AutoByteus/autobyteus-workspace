# Investigation Notes — autobyteus-870

## Investigation Meta

- Package identifier: `autobyteus-870-auto-label`
- Ticket documents: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label`, branch `codex/autobyteus-870-auto-label`, base `origin/personal` f504b20997
- Code: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-870-auto-label-extensions` (AutoByteus/autobyteus-extensions), branch `codex/autobyteus-870-auto-label`, base `origin/main` 3eddab2; finalization target `origin/main` (merge `--no-ff`, RELEASE.md)
- Authorities read: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `design-principles.md` (2026-12-16); extensions `DESIGN.md`, `RELEASE.md`, `TESTING.md`, `README.md` §Releasing
- Status: complete

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-16 | Code | `git grep -i "english or chinese\|英文或中文"` over extensions `origin/main` | only `voice-input/ui/settings.js:38,64` and `ui/index.html:187` |
| 2026-12-16 | Code | same over workspace `origin/personal` (web, server, android, ios; tickets excluded) | no app copy of the label |
| 2026-12-16 | Code | `settings.js:441-458` | `translatePage` sets `[data-i18n]` from `TEXT[LOCALE]`; unknown locale → en |
| 2026-12-16 | Code | `server/index.mjs:280, 430-432, 483-491` | language values and request unchanged by text; 2.0.0 Update is an early return |
| 2026-12-16 | Code | `index.html:23-26, 80` | select 14 px, padding 12/32 px, 240 px wide |
| 2026-12-16 | Command | `node --test --test-concurrency=1 tests/voice-input.test.mjs tests/pack-and-catalog.test.mjs` at 3eddab2 | 19/19 pass |
| 2026-12-16 | Doc | 867 report (`/Users/normy/autobyteus_org/delivery-records/autobyteus-867-german-dictation/ticket/german-dictation-report.md`) | Auto detects German (measured) |
| 2026-12-16 | Data | `catalog.json` at 3eddab2 | voice-input 2.0.0 published entry |

## Runtime, Probe, Or Reproduction Findings

- Base suite run above (Measured). Temporary diagnostics: none.
