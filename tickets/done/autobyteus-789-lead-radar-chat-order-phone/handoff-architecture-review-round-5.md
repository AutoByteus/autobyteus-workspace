# Handoff: autobyteus-789 to architecture review, round 5

- From: Solution Designer (run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`), 2026-12-12
- Answers: delivery DR-001 (Blocked, Design Impact). The new mandatory strict `pnpm check:module-cycles` exits 1 on the integrated commit.
- Classification: **Architecture Design Complete (revised)**, SR-013; task_size `Large`, architectural_risk `High`. There are no requirement or behavior changes. Your Pass counts as the founder's design approval (his standing rule).

## Where the package is

- **AutoByteus:** worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e`, branch `codex/autobyteus-789-api-e2e`.
  - `22179edc85` is the reviewed `97f64f0328` merged with `origin/personal` `ef4ec629c4` (autobyteus-98, which added the check).
  - `2722b4718c` is my design revision. It also carries delivery's DR-001 records and logs.
- **Lead Radar:** `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e`, `01b4d07`. Unchanged by this revision.

## Documents

- `design-spec.md` (SR-013): see the section "Delivery Response (DR-001): Folder Cycles", plus the Ownership Map (scope, conversation service, agent-chat panel), Dependency Rules, Folder Boundary Check and File Mapping.
- `solution-revision-record.md` SR-013, and `follow-ups.md` FU-010.
- Delivery's `release-deployment-report.md` and `evidence/delivery/dr-001/check-module-cycles.log`.
- `docs/design-cases.md` Case 45, the same pattern from autobyteus-752.

## The repair

1. **Frontend SDK: four pairs at depths 1, 2 and 3 (`.` ↔ `agent-chat`).**
   - The entry moves from `src/agent-chat.ts` into `src/agent-chat/index.ts`.
   - The `./agent-chat` export points at `dist/agent-chat/index.js` and its `.d.ts`, so the public subpath stays the same.
   - New rule: no root file imports `agent-chat/`.
2. **Server depth 1 (`application-agent-communication` ↔ `application-platform`).**
   - The history port moves to the side that asks for it, per Case 45: `application-agent-communication/domain/application-agent-conversation-history.ts` (`ApplicationAgentConversationHistory`, the same two methods).
   - The execution scope's `history` implements it over `ApplicationRunAccess`, so AFB-004 is unchanged.
   - `application-platform` imports the port type. The communication folder then imports nothing from the platform; I checked its full list of cross-folder imports.
3. **The seven review items each have a disposition in the design.**
   - The SDK groups and the communication → platform edges are removed.
   - The planned history-read edges into `run-history/projection` stay, with no reverse edge.
   - The server file group (397 → 400) is kept, as C-07 recorded. I traced the two closing paths, which run through existing type chains (8 and 11 edges), and recorded them as FU-010.

## Checks asked of the repair

- `pnpm check:module-cycles --ticket` on the clean implementation commit, then strict on the integrated commit: exit 0, and no review items beyond the table.
- Frontend SDK: build, test, type tests and verify-packed. Devkit tests. A page importing the subpath (Lead Radar) builds from the packed tarballs.
- Server: `typecheck`, the boundaries test, and the conversation service and route tests.
- API/E2E reruns only where the change reaches: the panel's entry import and the conversation reads.

## Open items, unchanged

- The DEC-009 Tavily key, which Lead Radar's release needs (DEC-016).
- FU-005, before the 1.2.0 release.
- The SDK goes to 0.4.0 (SR-012).
- Releases only on the founder's word.
