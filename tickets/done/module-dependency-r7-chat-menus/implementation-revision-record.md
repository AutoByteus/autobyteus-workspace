# Implementation Revision Record · autobyteus-100 (Task 98 Round 7)

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline for review.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-001 Pass (round 1, 10.0/10, no findings) | N/A | `Initial Baseline` | SR-001 (requirements), SR-002 (design); ARCH-REV-001; CRR / API-REV / DR: N/A | Pure rename plus nine specifier lines and seven parity cases; graph, specs and typechecks as predicted; one base-failing probe case recorded as FU-001 |

## Revision Entries

### IR-001 — Chat composer menu helpers move from components/chat to utils/chat

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/module-dependency-r7-chat-menus/design-review-report.md`, round 1 (ARCH-REV-001 Pass), reviewed under the standing user rule DEC-004. Design `design-spec.md` SR-002 (commit `8894d313ab`).
- Triggering finding IDs: N/A (initial baseline).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: product commits `16c2a022ad` (parity test) and `f1c24425b7` (the move); implementation handoff `implementation-handoff.md`.
- Related solution revision IDs: SR-001, SR-002.
- Related architecture-review revision IDs: ARCH-REV-001.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: Task autobyteus-100 (Task 98 Round 7, rank 4 first cut). Two composables imported four pure helpers from a file under `components/chat/`, while components use those composables, so `components/chat` and the composables folders depended on each other at depths 2 and 3. The helpers have no imports and no Vue, so they move to the existing leaf `utils/chat`.
- Approved behavior or requirement IDs affected: UC-001 to UC-004; REQ-001 to REQ-003; AC-001 to AC-004 (DEC-001 to DEC-005 applied).
- Implementation delta:
  - `16c2a022ad` (test only): `describe('initialsFor')` with seven cases in `components/chat/__tests__/composer/chatComposerMenus.spec.ts`, importing `initialsFor` from the module still at `components/chat`; run and green against the base module.
  - `f1c24425b7`: `git mv autobyteus-web/components/chat/chatComposerMenus.ts autobyteus-web/utils/chat/chatComposerMenus.ts` (R100, content identical, 23 lines, no imports); nine specifier lines in eight files now read `~/utils/chat/chatComposerMenus`: composables `agentInput/useComposerMentionMenu.ts:5`, `chat/useChatComposerOptions.ts:5`; components `chat/ChatTargetMenu.vue:56`, `chat/ChatWorkspaceMenu.vue:215`, `run-settings/RunMemberRow.vue:190`, `RunSubjectHeader.vue:36`, `RunTargetSwitcher.vue:98`; the spec's static import (:2) and dynamic `import()` (:37). No shim at the old path.
- Changed files or areas: the nine paths above; ticket documents and `evidence/`.
- Local validation and result: see `implementation-handoff.md` "Checks Run" (IMP-01 to IMP-13). Highlights: module cycles web depth 2 72 to 70, depth 3 81 to 79, totals 94/231/265 to 94/229/263, exactly `components/chat <-> composables/agentInput` and `<-> composables/chat` removed at both depths, 0 new (equal to `evidence/SD-01`); the 98 picked web specs pass (753 before, 760 after: the seven new cases); the parity cases pass against the base module and after the move; four mutations of `initialsFor` are each killed by their named case; web typecheck 0 production errors, 85 test-file errors in 35 files (baseline); server typecheck 0 production errors, 848 in 275 (baseline).
- Next recipient or routing: `/api_e2e_engineer` (Small/Low direct rule) and, by the standing user rule DEC-004, `/code_reviewer` for the independent code review before merge.
- Remaining limitations or risks: the composer probe `composer-mention-discoverability` fails at its case B03 on the base commit as well (follow-up FU-001, already known as autobyteus-774 FU-005, Task autobyteus-784); only its cases B01 and B02 ran, and they pass on the moved module. The open-upward probe needs a real backend and a logged-in `claude` CLI and was not run. The base moved during the round (`origin/personal` `76002e753d`, one docs-only commit of another ticket): delivery refreshes at finalization.
