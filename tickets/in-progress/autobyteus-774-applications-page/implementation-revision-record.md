# Implementation Revision Record — autobyteus-774

The current code and `implementation-handoff.md` remain authoritative. This record only locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md` round 2 (ARCH-REV-002, Pass) | N/A | `Initial Baseline` | SR-006, ARCH-REV-002 | Implemented; to code review |

## Revision Entries

### IR-001 — The Applications page, Applications always on, the Configure panel on the run settings card

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`, round 2 (ARCH-REV-002 Pass on SR-006).
- Triggering finding IDs: N/A (AR-005, a minor note of the Pass, was fixed in passing: the standalone validator resolves the resource with its own resolver, and a resolver failure is `PACKAGE_RESOURCE_UNAVAILABLE` with `resourceName` = the ref's `localId`).
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implementation complete on branch `codex/autobyteus-774-applications-page`; the commits, checks and the rendered self-check are listed in `implementation-handoff.md`.
- Related solution revision IDs: SR-006 (requirements at SR-004)
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: CRR-001 Pass (informational to implementation; Low findings CR-001..CR-004 open, see `code-review-report.md`)
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001..REQ-016 (REQ-012 superseded by REQ-016), UC-001..UC-014, AC-001..AC-018.
- Implementation delta: the design spec's Change / Refactor Sequence in full:
  1. SDK contracts: slot `{ slotKey, defaultExecutionResourceRef }`; override without a resource ref; slot view with `resourceName`, `packageBaseline`, `savedOverride { slotKey, launchOverride }`; issue codes cut to the used set.
  2. Server: capability removed and `ENABLE_APPLICATIONS` retired; tolerant entry reader; launch configuration service, normalizer (`realignSavedMembers`), baseline builder, stored-override reader and REST routes on the new contract; the preview and available-resources routes and their transport contract removed; AR-005 fix.
  3. Apps, devkit, docs: the three in-repo `application.json` files, devkit tests and READMEs.
  4. Web: capability store, middleware and cards removed; the Applications page with its store, cards, menu and dialogs; Settings without the Applications section, `ApplicationRunsCard` in Basics.
  5. Web Configure panel: the slot, agent and team editors on `RunSettingsCard` / `RunMembersSection` with `ApplicationFolderRow`; `applicationRunSettings.ts` (W1–W6); the two run-settings additions in `RunMemberRow.vue`; the chooser, previews and member override item removed.
  6. Specs, probes (capability stubs), localization (unused keys removed), web docs, GLOSSARY, RELEASE wording, design cases 46–47.
  7. From the self-checks: AC-011 texts and comments that still named Settings → Applications; the architecture inventory test (26 → 31 application Vue files); the agent Configure card no longer shows the run settings card's run wording for an unavailable model (found in the rendered check); two probes lose the removed `setApplicationsEnabled` setup call.
- Changed files or areas: see `implementation-handoff.md` › Key Files Or Areas.
- Local validation and result: see `implementation-handoff.md` › Checks Run.
- Next recipient or routing: Code Reviewer (Large / High route).
- Remaining limitations or risks: see `implementation-handoff.md` › Known Risks; two browser probes still drive the old surfaces and are left to API/E2E.
