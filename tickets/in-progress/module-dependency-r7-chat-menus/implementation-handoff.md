# Implementation Handoff · autobyteus-100 (Task 98 Round 7) · module-dependency-r7-chat-menus

Implementation Engineer, 2026-12-14 UTC. Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus`, branch `codex/module-dependency-r7-chat-menus`, base `4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b` (the designer's). Product commits: **`16c2a022ad`** (parity test) and **`f1c24425b7`** (the move). Coverage investigation `662e58801a`; follow-up record `ee5a16e65d` and the designer's `f0cf734c9e`; evidence `1c95bda692`; this handoff and the revision record are the last commit. Nothing is pushed or merged. W = `autobyteus-web`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was run by the standing user rule DEC-004 (Small/Low does not require it): ARCH-REV-001 Pass, 10.0/10, no findings. The Small/Low direct rule sends this handoff to `/api_e2e_engineer`; DEC-004 also requires an independent code review before merge, so it goes to `/code_reviewer` too.
- Requirements doc: `tickets/in-progress/module-dependency-r7-chat-menus/requirements-doc.md` (SR-001, Approved)
- Investigation notes: `.../investigation-notes.md` (E1–E7)
- Solution revision record: `.../solution-revision-record.md`
- Design spec: `.../design-spec.md` (SR-002)
- Supplemental task artifacts: None (the designer's measured experiment `evidence/SD-01-move-experiment-cycle-check.log` is its evidence E4)
- Design review report: `.../design-review-report.md` (ARCH-REV-001 Pass)
- Architecture review revision record: `.../architecture-review-revision-record.md`
- Coverage investigation (written before any check): `.../implementation-coverage-investigation.md`
- Follow-ups: `.../follow-ups.md` (FU-001)
- Triggering rework report: N/A (initial implementation)

## Current Implementation Summary

The chat composer menu helpers moved from `components/chat` to the existing import-free leaf `utils/chat`, with a parity test for the one helper no test called. The module is a pure rename (100% similarity); the importers change by one line each.

- Implementation cycle: `Initial`
- Implementation revision record: `.../implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

What changed (nine paths, all under `autobyteus-web`; 23 insertions, 9 deletions; scope oracle IMP-13a):

| File | Change |
| --- | --- |
| `utils/chat/chatComposerMenus.ts` | Renamed from `components/chat/chatComposerMenus.ts` (R100; identical content, sha256 `8166d0465056a4edd3e8d2754e5418c5a371b953e54c367abdefc140fa9e95ea`; 23 lines, no imports; exports `ChatTargetOption`, `initialsFor`, `filterTargets`, `filterWorkspaceOptions`) |
| `composables/agentInput/useComposerMentionMenu.ts` :5, `composables/chat/useChatComposerOptions.ts` :5 | Specifier → `~/utils/chat/chatComposerMenus` |
| `components/chat/ChatTargetMenu.vue` :56 (type only), `ChatWorkspaceMenu.vue` :215 | Specifier |
| `components/run-settings/RunMemberRow.vue` :190, `RunSubjectHeader.vue` :36, `RunTargetSwitcher.vue` :98 | Specifier |
| `components/chat/__tests__/composer/chatComposerMenus.spec.ts` | Static import (:2, now also `initialsFor`) and dynamic `import()` (:37) → the new path; new `describe('initialsFor')` with seven cases (two words → `PR`, more than two → the first two, extra whitespace ignored, one word → `C`, lower case upper-cased, empty → `AI`, blank → `AI`). The spec stays in its catalog folder (DEC-003) |

The design says "eight importers" (files); that is nine specifier lines (the spec has two). No shim or re-export at the old path; no docs changed (`docs/chat.md:196` and `:635` name the file and the spec by name only and stay true; delivery's doc sync may add the folder).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): **Small**
- Architecture risk (`Low`/`High`): **Low**
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk"; `design-review-report.md` Routing Classification Review (ARCH-REV-001)
- Classification confirmed or changed: **Confirmed**
- Evidence and rationale for confirmation or change: a pure rename and nine one-line specifier edits; the graph effect equals the designer's measured experiment exactly (IMP-08 against `evidence/SD-01`); the 98 picked web specs and both typechecks pass; no data, contract, build or gate change.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Direct API/E2E` (Small/Low), plus an independent `Code Review` by the standing user rule DEC-004.
- Lightweight implementation self-review completed for the direct route: **Yes**. Read the whole diff against the design's Change Scope: the nine paths, no code change inside the helpers, no new export, no leftover old path (`git grep`), the leaf imports nothing, and every consumer repointed (the web typecheck and 98 specs would fail otherwise).
- New design impact or escalation trigger: **None**.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Helpers in `utils/chat`; the two composable → components pairs removed; none added | composables `useComposerMentionMenu.ts:5`, `useChatComposerOptions.ts:5` → `utils/chat/chatComposerMenus.ts` | `git grep` shows no old path; cycles web D2 72 → 70, D3 81 → 79, totals 94/231/265 → 94/229/263, 0 new, the four removed entries are exactly `components/chat <-> composables/agentInput` and `<-> composables/chat` at depths 2 and 3 (IMP-05a, IMP-05b, IMP-08) |
| UC-002 | `@` menu content, order, keyboard and mentions unchanged | `AgentUserInputTextArea` / `ChatMessageInput` → `useComposerMentionMenu` → `filterTargets`, `initialsFor` | `AgentUserInputTextArea.runMentions.spec.ts` and the other composer specs pass unchanged (IMP-07); the real-renderer probe cases B01 and B02 pass on the moved module (IMP-12) |
| UC-003 | Workspace menu filtering unchanged | `ChatWorkspaceMenu` → `filterWorkspaceOptions` | `ChatWorkspaceMenu*.spec.ts` (four files) and the helper's spec pass (IMP-06, IMP-07) |
| UC-004 | Run-settings initials unchanged | `RunMemberRow`, `RunSubjectHeader`, `RunTargetSwitcher` → `initialsFor` | run-settings specs pass (IMP-07); the new parity cases pin `initialsFor` (IMP-04, IMP-06); mutations kill each rule (IMP-09) |

- Changes stayed within the requirements doc's Scope Guardrail: **Yes** (IMP-13a: exactly the nine designed paths, each importer a one-line path change; the helpers' code, other composables → components imports, the depth-1 pair, the spec's location, TEST-CATALOG and rule files are untouched).

## Key Files Or Areas

The nine paths above. Review focus: the rename is R100 and byte-identical (IMP-05b); one-line specifier edits (IMP-13a); the spec diff (two specifiers + the seven-case `initialsFor` block, which ran green at the base module in commit `16c2a022ad` before the move); the graph result against `evidence/SD-01`.

## Important Assumptions

- `~/utils/...` resolves in Nuxt, vitest and the typechecks as every other utils import does (proven: 98 specs, both typechecks, the real Nuxt dev bundle in IMP-12).

## Known Risks

- **FU-001 (urgent, already known).** The composer probe `composer-mention-discoverability` fails its case B03 "Accepted send clearing/history failed" in this environment on the base source and on HEAD alike (3 of 3 runs, same line). The Solution Designer found it is the same probe and message as autobyteus-774 FU-005, already sent as Task autobyteus-784, and recorded the recurrence in `follow-ups.md` (`f0cf734c9e`). Not caused by this ticket. Consequence for this round: the probe stops at the first failing case, so only B01 and B02 (mention menu gating, selection, caret, deletion, undo, whole-token, paste) ran on the moved module; the later cases did not run.
- The run-settings specs mount the three changed components but do not assert initials, so the new parity block is the only guard of `initialsFor`'s output (a mistyped specifier would fail the typecheck and every mounting spec first).
- The base moved while I worked (`origin/personal` `76002e753d`, one docs-only commit of autobyteus-840: three files under its ticket folder). No overlap; not merged by me. Delivery refreshes at finalization.
- Architect's naming remark (not a finding): `initialsFor` also serves run-settings avatars, which are not composer menus; the file name is kept for this cut (DEC-002).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a shared pure helper on the wrong side of two folders; move it below both (cause L in the analysis' terms).
- Reviewed root-cause classification: helper placed in a component folder although composables need it.
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the move).
- Implementation matched the reviewed assessment (`Yes`/`No`): **Yes**
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): **N/A**
- Evidence / notes: IMP-08 shows the predicted effect exactly.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: **None** (no re-export or shim at the old path; the old file is gone)
- Legacy old-behavior retained in scope: **No**
- Dead code in the touched files and modules removed (Core Principle 17): **Yes** (nothing became dead; the old path is removed)
- Dead code found elsewhere, added to `follow-ups.md`: **None**
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): **Yes**
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: **Yes**
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: **None**
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): **Yes** (the whole diff is 23 insertions, 9 deletions; the moved file is 23 lines)
- Notes: the design's rejected options held: no re-export, no new `shared/` folder, the spec did not move.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (web code only; no stored data or wire change)
- Design-spec decision reference: "Persisted Data / State Transition Decision: None"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: **Yes**
- Direct-use evidence, migration implementation, deviation: N/A / None

## Environment Or Dependency Notes

- Linux aarch64 (container), node v22.23.5, pnpm 10.28.2, Chromium 156 for the probe. Every check ran in a private loopback-only network namespace (`unshare --user --map-root-user --net`) with an empty scratch HOME and `env -i`; no user node, real data or port 8001 (the probe starts its own Nuxt dev server and HTTP doubles on free loopback ports and removes its fixture page).
- The worktree's dependencies were installed with `--ignore-scripts`; I ran `pnpm -C autobyteus-web prepare:shared-types` (builds the server prepare chain) and `nuxt prepare` myself. Untracked build outputs `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` exist in the worktree and are not committed.
- DESIGN.md rule 12 is not triggered (no tsconfig, script, codegen or cross-package import change), so no fresh-clone start was run; the web and server typechecks ran in the prepared worktree. IMP-12b ran with the worktree detached at `662e58801a` (the base source) and I switched back to the branch afterwards (HEAD, `git status` clean).
- Scripts that ran the checks are in `evidence/IMP-scripts/` (they need the scratch `lib` helper `iso`/`run`, described at the top of each script). The picked spec list is `evidence/IMP-scripts/web-specs-picked.txt` (98 files).

## Checks Run

Evidence files are in `tickets/in-progress/module-dependency-r7-chat-menus/evidence/`. "Before" rows ran at `662e58801a` (base source plus the coverage document).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `bash evidence/IMP-scripts/imp-inventory.sh` (git grep of the module name and both path forms) | 662e58801a | Linux aarch64, node v22.23.5, git grep | W source, docs, tests | AC-001 (before) | Pass | `IMP-01-inventory-before.log` | Seven old-path specifiers, e.g. `autobyteus-web/composables/chat/useChatComposerOptions.ts:5:import { initialsFor, type ChatTargetOption } from '~/components/chat/chatComposerMenus'`; two relative ones in the spec (`:2`, `:37`); `autobyteus-web/components/chat/chatComposerMenus.ts: 23 lines, 0 import statements` |
| IMP-02 | `iso pnpm check:module-cycles --ticket` at the base source | 662e58801a | same, private loopback-only namespace | module graph, all scopes | AC-002 baseline | Pass | `IMP-02-cycles-before.log` | `autobyteus-web: files 1649; depth 1 21/72/11; depth 2 169/978/72; depth 3 212/1228/81`; `total pairs: depth 1 94; depth 2 231; depth 3 265` |
| IMP-03a | `iso pnpm -C autobyteus-web prepare:shared-types` | 662e58801a | same | server prepare chain (core, contracts, SDK, Prisma) | baseline | Pass | `IMP-03a-prepare-shared-types.log` | `# exit 0` |
| IMP-03b | `iso pnpm -C autobyteus-web exec nuxt prepare` | 662e58801a | same | Nuxt types and aliases | baseline | Pass | `IMP-03b-nuxt-prepare.log` | `# exit 0` |
| IMP-03c | `iso pnpm -C autobyteus-web test:nuxt <98 files of web-specs-picked.txt> --run --maxWorkers=2` | 662e58801a | same | groups `composer`, `run-settings`, `workspaces` (web-nuxt) plus the importers' mounting specs in `web-shell`, `teams`, `orgs`, `app-pages` | AC-003 baseline | Pass | `IMP-03c-web-specs-before.log` (excerpt; full log not committed) | `Test Files  98 passed (98)`; `Tests  753 passed (753)` |
| IMP-04 | The `initialsFor` block (seven cases) in `chatComposerMenus.spec.ts` against the module still at `components/chat`: `iso pnpm -C autobyteus-web test:nuxt components/chat/__tests__/composer/chatComposerMenus.spec.ts --run --maxWorkers=2 --reporter=verbose` | 16c2a022ad | same | `initialsFor` of the base module | AC-003 (cases describe today's behavior) | Pass | `IMP-04-parity-at-base-module.log` | `Tests  11 passed (11)`; `✓ components/chat/__tests__/composer/chatComposerMenus.spec.ts > initialsFor > a blank name gives AI` |
| IMP-05a | `bash evidence/IMP-scripts/imp-inventory.sh` after the move | f1c24425b7 | git grep | W source, docs, tests | AC-001 | Pass | `IMP-05a-inventory-after.log` | Under "old path": `(none)`; under "composables naming the module": both lines read `'~/utils/chat/chatComposerMenus'`; `autobyteus-web/components/chat/chatComposerMenus.ts: absent`; `autobyteus-web/utils/chat/chatComposerMenus.ts: 23 lines, 0 import statements` |
| IMP-05b | `bash evidence/IMP-scripts/imp-rename-evidence.sh` (`git diff -M --stat/--summary/--name-status`, content `cmp`) | f1c24425b7 | git | the move | AC-001 | Pass | `IMP-05b-rename-evidence.log` | `rename autobyteus-web/{components => utils}/chat/chatComposerMenus.ts (100%)`; `R100	autobyteus-web/components/chat/chatComposerMenus.ts	autobyteus-web/utils/chat/chatComposerMenus.ts`; `IDENTICAL: 8166d0465056a4edd3e8d2754e5418c5a371b953e54c367abdefc140fa9e95ea`; `9 files changed, 23 insertions(+), 9 deletions(-)` |
| IMP-06 | same spec command as IMP-04, after the move (specifiers `~/utils/chat/chatComposerMenus`) | f1c24425b7 | same | the moved module through the spec | AC-003 | Pass | `IMP-06-spec-after.log` | `Tests  11 passed (11)`; the same seven `initialsFor` cases pass |
| IMP-07 | same command as IMP-03c, after the move | f1c24425b7 | same | the 98 picked specs through the moved module | AC-003; UC-002 to UC-004 | Pass | `IMP-07-web-specs-after.log` (excerpt) | `Test Files  98 passed (98)`; `Tests  760 passed (760)` (753 before plus the seven new cases) |
| IMP-08 | `iso pnpm check:module-cycles --ticket` after the move | f1c24425b7 | same | module graph | AC-002; REQ-002 | Pass | `IMP-08-cycles-after.log` (compare `SD-01-move-experiment-cycle-check.log`) | `autobyteus-web: files 1649; depth 1 21/72/11; depth 2 169/978/72 -> 169/977/70; depth 3 212/1228/81 -> 212/1227/79`; `total pairs: depth 1 94; depth 2 231 -> 229; depth 3 265 -> 263`; `new reciprocal folder pairs: 0`; `gone autobyteus-web depth 2: components/chat <-> composables/agentInput` (and `composables/chat`, and the same two at depth 3); `review: no finding` |
| IMP-09a | Mutation 1: in the moved module `.slice(0, 2)` → `.slice(0, 3)`; spec run; reverted (`evidence/IMP-scripts/imp-mutations.sh`) | f1c24425b7 (applied then reverted) | same | `initialsFor` | the parity block can fail | Pass (killed) | `IMP-09-m1-three-initials.log`, `IMP-09-mutations-summary.log` | `Tests  1 failed \| 10 passed (11)`; `AssertionError: expected 'PRT' to be 'PR'` in `initialsFor > more than two words give the first two`; `# reverted: tracked tree clean (git diff --quiet)` |
| IMP-09b | Mutation 2: `\|\| 'AI'` → `\|\| 'XX'`; reverted | f1c24425b7 (applied then reverted) | same | `initialsFor` fallback | same | Pass (killed) | `IMP-09-m2-fallback-text.log` | `Tests  2 failed \| 9 passed (11)`; `AssertionError: expected 'XX' to be 'AI'` (the empty and the blank cases) |
| IMP-09c | Mutation 3: `part[0]?.toUpperCase()` → `part[0]`; reverted | f1c24425b7 (applied then reverted) | same | `initialsFor` upper-casing | same | Pass (killed) | `IMP-09-m3-no-upper-case.log` | `Tests  1 failed \| 10 passed (11)`; `AssertionError: expected 'cr' to be 'CR'` |
| IMP-09d | Mutation 4: `.filter(Boolean)` removed; reverted | f1c24425b7 (applied then reverted) | same | `initialsFor` whitespace handling | same | Pass (killed) | `IMP-09-m4-no-blank-filter.log` | `Tests  1 failed \| 10 passed (11)`; `AssertionError: expected 'P' to be 'PR'` in `initialsFor > extra whitespace is ignored` |
| IMP-10a | `iso pnpm -C autobyteus-web typecheck` | f1c24425b7 | same | web app, Electron main, build scripts, cross-package tests (compiles the server's `src`) | AC-004 | Pass | `IMP-10a-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-10b | `iso pnpm -C autobyteus-server-ts typecheck` | f1c24425b7 | same | server `src` and tests project | AC-004 | Pass | `IMP-10b-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-11a | `iso pnpm check:test-catalog` | f1c24425b7 | same | test catalog (the spec stays in group `composer`'s folder) | TESTING.md catalog | Pass | `IMP-11a-test-catalog.log` | `check:test-catalog: 3589 test files in 65 groups, 718 folder lines; OK` |
| IMP-11b | `iso python3 scripts/check_licensing.py` | f1c24425b7 | same | tracked files | repo gate | Pass | `IMP-11b-licensing.log` | `Licensing is consistent.` |
| IMP-11c | `iso python3 scripts/check_repository_artifact_hygiene.py` | f1c24425b7 | same | tracked paths | repo gate | Pass | `IMP-11c-hygiene.log` | `# exit 0`; `Tracked files scanned: 121708` |
| IMP-12 | Render check, real Nuxt dev bundle in headless Chromium: `iso pnpm -C autobyteus-web test:e2e:composer-mention-discoverability --output-dir <fresh> --browser-executable /usr/bin/chromium` | f1c24425b7 | same (Chromium 156; the probe owns its Nuxt server and HTTP doubles) | `useComposerMentionMenu` (`filterTargets`, `initialsFor`) in `AgentUserInputTextArea` through the moved module | UC-002 | **Fail** at case B03 (B01 and B02 Pass); the same failure on the base (IMP-12b): FU-001 | `IMP-12-probe-mention-discoverability.log`, `IMP-12-probe-evidence-head-run1.json`, `IMP-12-probe-screenshot-selected-1512.png`, `IMP-12-probe-screenshot-empty-1512.png` | `B01 Pass: capability gating and native exact copy across supported scope shapes`; `B02 Pass: chosen-only selection, caret, native deletion/undo/whole-token/name-edit and paste`; then `Error: Accepted send clearing/history failed`; the JSON's `cases` shows `B01` and `B02` `Pass`, `B03` `Fail`; the screenshot shows `please ask @Product Team to review.` with the mention chosen |
| IMP-12b | Same probe, tree detached at the base source (`git checkout --detach 662e58801a`), then switched back | 662e58801a | same | the base's module at `components/chat` | failure origin | Fail (same case B03): not caused by this ticket | `IMP-12b-probe-mention-at-base.log`, `IMP-12b-probe-evidence-base.json` | `B01 Pass`, `B02 Pass`, then `Error: Accepted send clearing/history failed` with `messages: []` in its details |
| IMP-12c | Same probe, second run at HEAD | f1c24425b7 | same | as IMP-12 | determinism | Fail (same case B03) | `IMP-12c-probe-mention-head-rerun.log`, `IMP-12c-probe-evidence-head-rerun.json` | same three lines: B01 Pass, B02 Pass, `Error: Accepted send clearing/history failed` (3 of 3 runs fail identically) |
| IMP-13a | `bash evidence/IMP-scripts/imp-scope-oracle.sh` | ee5a16e65d (product code equals f1c24425b7) | git | the whole product diff | Scope Guardrail; AC-001 | Pass | `IMP-13a-scope-oracle.log` | `PASS the non-ticket diff is the rename, seven importers and the spec (nine paths), all under autobyteus-web`; `PASS the move is R100 (identical content)`; `PASS ... one line, only the module path changed` (seven times); `PASS the leaf has no import statements` |
| IMP-13b | `bash scripts/check_secrets.sh 4d7ac9f562..HEAD` | 1c95bda692 | gitleaks via `/root/.local/bin` | all commits of the ticket | RELEASE.md secret gate | Pass | `IMP-13b-secret-gate.log` | `secret gate: scanning 8 commit(s) in 4d7ac9f562..HEAD`; `secret gate: PASS (no secrets found)` (the last commit adds this handoff, the revision record and the gate's log only) |

- Base merged this round: **No**. `origin/personal` moved from `4d7ac9f562` to `76002e753d` (one docs-only commit of another ticket, no overlap) while I worked; delivery refreshes at finalization and reruns only what the merge reaches.
- Not run, and why (left to API/E2E, gated, needs a live system): `chat-composer-menus-open-upward-probe.mjs` (needs a real backend and a logged-in `claude` CLI that sends one real message); the rest of the web suite, Electron main-process tests, the phone bundle and the conversation-order check (no ordering, streaming or shell change); server, core and message-gateway tests (nothing changed there); `pnpm release:test` and a fresh-clone start (DESIGN.md rule 12 not triggered); server E2E.

## Test Impact Plan

Written before the checks in `implementation-coverage-investigation.md` (§4 groups, §5 decisions, §7 plan; §8 maps the planned IDs to the IDs run). Groups picked: `composer`, `run-settings`, `workspaces` (web-nuxt), the mounting specs found by search in `web-shell`, `teams`, `orgs`, `app-pages`, and `others` (catalog check). Decisions: keep every existing spec unchanged except the helper's own spec, whose two specifiers are **updated**; **add** the seven-case `initialsFor` block; remove or replace nothing.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the chat composer's `@` mention menu (target options with initials), the workspace menu, run-settings avatars. No visible change intended.
- Approved UI/UX references: none (no UI requirement; REQ-003 says identical behavior).
- Existing design system, shared components and adjacent surfaces reviewed: unchanged components; only import paths moved.
- Testing guideline or preview instructions and rendered surface used: TESTING.md "Browser probes"; `composer-mention-discoverability` (owned Nuxt dev server and HTTP doubles, headless Chromium, private namespace).
- States, layouts, viewports and interactions inspected: B01 (capability gating across supported scope shapes) and B02 (chosen-only selection, caret, deletion, undo, whole-token, name-edit, paste) pass on the moved module; screenshots at 1512 px (`IMP-12-probe-screenshot-*.png`) show the composer with the chosen `@Product Team` mention.
- Visual or interaction issues found and corrected: none. The probe's case B03 fails in this environment on the base too (FU-001); the later cases did not run.
- Check IDs and limitations: IMP-12, IMP-12b, IMP-12c. Unverified in a real renderer: the target menu list itself with its initials, the workspace menu and the run-settings avatars (covered by specs, typechecks and the parity cases, not by a render); `chat-composer-menus-open-upward-probe.mjs` was not run (real backend and `claude` login). Left to API/E2E.

## Downstream Coverage Hints / Suggested Scenarios

- In a real renderer (desktop or the probes' Nuxt dev server): type `@` in a new chat and in a running chat, filter by name and by id, pick with the keyboard and with the mouse; open the workspace menu and search by name and by path; look at run-settings rows, the subject header and the target switcher (initials of agent and team names, including a one-word name, a name with extra spaces and an empty name's `AI` fallback).
- The two composer probes (`composer-mention-discoverability` after FU-001/Task autobyteus-784 is resolved, and `chat-composer-menus-open-upward`, which needs a real backend) are the existing real-renderer checks of these surfaces.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes: independent API/E2E coverage investigation and execution remain with `api_e2e_engineer`, and the independent code review with `code_reviewer` (DEC-004). Finalization (re-fetch before the merge, tell the Project Task Manager the merge commit, DEC-005) belongs to delivery.
