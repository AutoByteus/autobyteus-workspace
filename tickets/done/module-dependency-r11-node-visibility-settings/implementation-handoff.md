# Implementation Handoff · autobyteus-106 (Task 98 Round 11) · module-dependency-r11-node-visibility-settings

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Architecture review ARCH-REV-001 passed 10.0/10 with no findings (design SR-002, `task_size` Small, `architectural_risk` Low, reviewed under the user's standing rule DEC-004). `get_handoff_rules`: Small/Low is the direct API/E2E route; DEC-004 adds an independent code review before merge, so this handoff goes to `/api_e2e_engineer` and `/code_reviewer`.
- Requirements doc: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/requirements-doc.md
- Investigation notes: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/investigation-notes.md
- Solution revision record: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/solution-revision-record.md
- Design spec (required on every route): /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/design-spec.md
- Supplemental task artifacts: None (the designer's measured experiment `evidence/SD-01-node-visibility-experiment-cycle-check.log` is its evidence E5)
- Design review report: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/design-review-report.md
- Architecture review revision record: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/architecture-review-revision-record.md
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation)
- Implementation coverage investigation (written before any check): /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/implementation-coverage-investigation.md (§8 execution notes added after)
- Follow-ups: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/follow-ups.md (FU-001, urgent, already sent to the Solution Designer by message)

## Current Implementation Summary

`NodeVisibility` (`autobyteus-server-ts/src/private-network/node-visibility.ts`) typed its `settings` input as `Pick<ServerSettingsService, "getBooleanSetting" | "setBooleanSetting">`, which was `private-network/`'s only import from `services/`, while `services/server-settings-service.ts` imports the two visibility keys from `private-network/`. The file no longer imports `services/`: `settings` is now a local, non-exported type, `VisibilitySettings = Readonly<{ getBooleanSetting(key: string): boolean | null; setBooleanSetting(key: string, enabled: boolean): void }>`, listing exactly the two methods it calls. The composition (`private-network-composition.ts:142`) still passes the full server settings service unedited; nothing else in the file or the repository changes. The change is type-only: the emitted JavaScript is byte-identical (zero of 2378 `.js` files differ). `private-network ↔ services` is gone at depths 1, 2 and 3 with no pair added; the counts block equals the designer's measured experiment SD-01. Four direct test cases pin NodeVisibility behavior the existing tests did not.

- Implementation cycle: `Initial`
- Implementation revision record: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings/tickets/in-progress/module-dependency-r11-node-visibility-settings/implementation-revision-record.md
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Worktree: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings; branch `codex/module-dependency-r11-node-visibility-settings`; base `origin/personal` `5b7bc71aea` (re-fetched at the end: the tip is still the base; `git merge-base HEAD origin/personal` = `5b7bc71aea`). Commits since the base: `1b822b57a8`, `00f52dfe62` (designer, reviewer), `2089eccfb0` (coverage investigation), `3ea53532c4` (tests first, against the unchanged module), `e846f0ec03` (the type change; the only commit that changes `src`), `5152f96fcc` (evidence logs, scripts, FU-001, coverage notes), then the commit that adds this handoff, the revision record and the secret-gate log (the head commit named in the handoff message).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): Small
- Architecture risk (`Low`/`High`): Low
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk (Mandatory)"; `design-review-report.md` (Pass); `evidence/SD-01-node-visibility-experiment-cycle-check.log`
- Classification confirmed or changed: Confirmed
- Evidence and rationale for confirmation or change: one source file changes by +7 −3 lines (one import removed, one local type added, one line retyped); the emitted JavaScript is unchanged (IMP-05b); the graph result equals the designer's measured experiment exactly (IMP-08 against SD-01); both typechecks stay at baseline with 0 production errors; the composition and the test fakes still fit (IMP-07 shows the type is the real constraint); no GraphQL, data, build, `package.json`, version, publish or tag change.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): Direct API/E2E (`/api_e2e_engineer`), plus an independent code review (`/code_reviewer`) by the user's standing rule DEC-004
- Lightweight implementation self-review completed for the direct route: Yes (`private-network/` imports nothing from `services/`; the new type lists only the two methods called and is not exported; the composition, the settings service and the keys are untouched; no alias of the old type; no dead code)
- New design impact or escalation trigger: None

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed: `private-network/` imports nothing from `services/`; the pair is gone at D1–D3, none added | `private-network/node-visibility.ts` (import removed; local `VisibilitySettings`); the reverse edge `services/server-settings-service.ts:12` stays | Done. IMP-08 inventory (`git grep` finds nothing, exit 1); IMP-08 cycles: `83/673/77 -> 83/672/76`, `306/1944/114 -> 306/1943/113`, `397/2485/134 -> 397/2484/133`; totals `91/226/260 -> 90/225/259`; `gone … private-network <-> services` at depths 1, 2, 3; 0 new; counts block equal to SD-01 |
| UC-002 | Refactored: the owner reads both switches; absent or `null` reads as off | GraphQL `nodeVisibility` and `NodeInfoResponder` → `NodeVisibility.state()` → `settings.getBooleanSetting` ×2 (unchanged code) | Unchanged behavior. Existing "both switches are off by default" and the new "stored null reads as off … state is frozen" case (IMP-05a); mutants M3–M5 die (IMP-06) |
| UC-003 | Refactored: the owner changes a switch: local-on needs the local-network check first; booleans only are written; `changed` after each accepted change | GraphQL `setNodeVisibility`, provider switch, composition → `NodeVisibility.set()` (unchanged code) | Unchanged behavior. Existing refusal and `changed` cases; new null/omitted-writes-nothing, refused-writes-nothing-and-announces-nothing and check-asked-only-for-local-on cases (IMP-05a); mutants M1, M2, M6–M11 die |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes` (IMP-11: the product diff is exactly `node-visibility.ts` and `node-info.test.ts`; the composition, the settings service, other private-network files, GraphQL, docs, `package.json` and rule files are untouched)

## Key Files Or Areas

- `autobyteus-server-ts/src/private-network/node-visibility.ts` (+7 −3): line 1 import removed (with its blank line); a doc comment and the non-exported `VisibilitySettings`; `settings: VisibilitySettings`. Nothing else in the file changes (IMP-11 asserts the exact added and removed lines).
- `autobyteus-server-ts/tests/unit/private-network/node-info.test.ts` (+48 −3): the helper `settingsStore` can hold `null` and logs its writes (`writes`); four cases added to the existing `NodeVisibility` describe: (a) stored `null` reads as off per switch and the state is frozen; (b) `set({ privateNetwork: null, localNetwork: undefined })` and the mirror call write nothing and are still announced with the unchanged state; (c) a refused local switch writes nothing (not even the private switch given with it) and announces nothing; (d) the local-network check is asked only when the local switch is turned on (asked 0 times for private-on, local-off and a `null` local; once for local-on).

Review focus: the src diff is the import, the type and one line (IMP-11); the emitted `.js` is identical and only `node-visibility.d.ts` differs (IMP-05b); the server typecheck passes with the non-exported type used by an exported class (IMP-09a); the 11 mutants and 3 drift probes (IMP-06, IMP-07).

## Important Assumptions

- The type is named `VisibilitySettings` and not exported (the design suggested the name and said exporting is unnecessary: no caller names it).
- The new cases use the extended store of the same file; the other file that builds NodeVisibility (`local-network.test.ts`) keeps its own two-method object and is unchanged.

## Known Risks

1. **Two base failures stay red in the picked folder (FU-001, urgent by the rule, already known).** `private-network-resolver.test.ts` "NAS-08 the private network's overview is the owner's…" and "NAS-08 REQ-017 joined…" fail in this container on the base and identically after (the machine's container detection makes `vpn.state` read `container`). Recorded as `follow-ups.md` FU-001, a recurrence of `tool-array-argument-json-text` FU-004 and `native-long-turn-compaction-and-intake-90` FU-002 (Task autobyteus-16), and sent to the Solution Designer. Nothing in this ticket touches that code.
2. **Part of case (a) is redundant with an existing case:** the existing "off by default" case already reads `null` as off (its store answers `null` for an absent key), so M3 and M4 also die there; the new case adds the frozen state, an explicitly stored `null` and per-switch independence (M5 dies only in it).
3. The narrow type stays assignable from `ServerSettingsService` only structurally. A later change to either method's signature in the service fails the server typecheck at `private-network-composition.ts:142`, which is the intended coupling (IMP-07 D1, D2).
4. Not run here (API/E2E's): the two-server e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts` (needs a built `dist/app.js`) and the gated mDNS integration test. The change is type-only and the emitted JavaScript is identical, so I did not rebuild the server.
5. Untracked build output (`autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/`, and `autobyteus-ts/dist/`) appears after the server typecheck; never stage it (`git add` by path).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: state the dependency at its true size (design: Cause T, a type import of a wider type than needed, against the established services → feature direction)
- Reviewed root-cause classification: T
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): Refactor Needed Now (this narrowing)
- Implementation matched the reviewed assessment (`Yes`/`No`): Yes
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): N/A
- Evidence / notes: the code path matched the design (E1–E4 re-checked by IMP-01: one `private-network → services` import; two methods called; one production construction with the full service; the reverse edge is the two keys). Nothing in the implementation contradicted the design.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no alias of `ServerSettingsService`, no re-export, no `Pick<>` of it)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (the old import is gone; the new type is used once; nothing unused was found in the two touched files)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (the type lists only the two methods called)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes` (IMP-11: `node-visibility.ts` 43 → 47 non-empty lines; the source delta is 10 changed lines)
- Notes: the design's rejections (moving the keys into `services/`; `Pick<ServerSettingsService, …>`) were not revisited.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (stored keys and values unchanged)
- Design-spec decision reference: `design-spec.md` "Persisted Data / State Transition Decision" (None)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: Not Applicable
- Migration implementation and focused checks, only when `Migration Required`: Not Applicable
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux aarch64, Node v22.23.5, pnpm 10.28.2. Every check ran under `env -i` with a scratch HOME and TMPDIR in a private loopback-only network namespace (`unshare --user --map-root-user --net`; the Prisma engines were copied into the scratch HOME so `prepare:source` and the typechecks run offline). Synthetic data only; no user node, no real data, no port 8000 or 8001, no real provider call; the test vault was not needed.
- The worktree was already installed; no install was run. The server unit tests need the Prisma client that `pnpm -C autobyteus-server-ts prepare:source` (run by the typecheck) generates; the first baseline run happened before it and is kept as an `-attempt1-` log. The scripts behind the logs are in `evidence/IMP-scripts/`.

## Checks Run

Environment string for the rows (E): Linux aarch64, Node v22.23.5, pnpm 10.28.2, `env -i` with a scratch HOME and TMPDIR in a private loopback-only network namespace (`unshare --user --map-root-user --net`); synthetic data only; no user node, no real data, no port 8000 or 8001, no real provider.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `git grep` inventory of the `services` import in `private-network/`, the settings type's uses, the two methods' signatures, NodeVisibility's users and the reverse edge (`evidence/IMP-scripts/imp-before.sh`, step 1) | `2089eccfb0` (documents only; the code is the base `5b7bc71aea`) | E | `autobyteus-server-ts/src/private-network`, `src/services/server-settings-service.ts`, `src/compositions/private-network-composition.ts` | AC-001 (before), E1–E4 | Pass | `IMP-01-inventory-before.log` | `autobyteus-server-ts/src/private-network/node-visibility.ts:1:import type { ServerSettingsService } from "../services/server-settings-service.js";`; `autobyteus-server-ts/src/services/server-settings-service.ts:505:  getBooleanSetting(key: string): boolean \| null {`; `autobyteus-server-ts/src/compositions/private-network-composition.ts:142:  const visibility = new NodeVisibility({ settings: getServerSettingsService()` |
| IMP-02 | `pnpm check:module-cycles --ticket` | `2089eccfb0` (code = base) | E | the repository import graph (17 scopes) | AC-002 (baseline) | Pass | `IMP-02-cycles-before.log` | `autobyteus-server-ts/src: files 2378; depth 1 83/673/77; depth 2 306/1944/114; depth 3 397/2485/134`; `total pairs: depth 1 91; depth 2 226; depth 3 260`; `result: no new reciprocal folder pair (exit 0)` |
| IMP-03a | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network tests/unit/services/settings/server-settings-service.test.ts tests/unit/api/graphql/types/settings/server-settings.test.ts --no-watch --reporter=verbose` at the base code | `2089eccfb0` (code = base) | E | `src/private-network/*`, `src/services/server-settings-service.ts` | AC-003 (baseline: 2 known base failures, FU-001) | Pass (2 known base failures) | `IMP-03-unit-tests-before.log` (first run, before the Prisma client existed: `IMP-03-unit-tests-before-attempt1-no-prisma-client.log`) | `Test Files  1 failed \| 10 passed (11)`; `Tests  2 failed \| 108 passed (110)`; `"state": "notRouted"` |
| IMP-03b | `pnpm -C autobyteus-server-ts typecheck` (runs `prepare:source` first; TESTING.md:206) | `2089eccfb0` (code = base) | E | `autobyteus-server-ts` src and tests, the shared packages | AC-001, AC-004 (baseline) | Pass | `IMP-03-server-typecheck-before.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-03c | `bash evidence/IMP-scripts/imp-emit.sh before`: `tsc -p tsconfig.build.json --outDir <scratch>`, sha256 of every `.js` and `.d.ts` | `2089eccfb0` (code = base) | E | `autobyteus-server-ts/src` as emitted | the emit baseline (type-only proof) | Pass | `IMP-03-emit-before.log` (first run, `iso` not defined inside `bash -c`: `IMP-03-emit-before-attempt1-iso-not-defined.log`) | `files: js 2378, d.ts 2378`; `cd4f527a59ea7252f0b5fe77cabe5179b606aabfabcc6dd1d3988e5cca641f0b  ./private-network/node-visibility.d.ts`; `d7c9d3d76950cfb1dc616e5f0b9c1b36976b59752505d563aac58071ad26bacd  ./private-network/node-visibility.js` |
| IMP-04 | the same eleven files with the four new cases, against the **unchanged module** (tests-only commit) | `3ea53532c4` (code = base) | E | `src/private-network/node-visibility.ts` (old type) | AC-003 base parity (the new cases pass before the type changes) | Pass (same 2 known failures) | `IMP-04-new-tests-on-base-module.log` | `Tests  2 failed \| 112 passed (114)`; `NodeVisibility > REQ-018 a refused local switch writes nothing, not even a private switch given with it, and announces nothing`; `NodeVisibility > REQ-005 a switch given as null or left out is not written, and the change is still announced with the unchanged state` |
| IMP-05a | the same eleven files after the change | `e846f0ec03` | E | `src/private-network/node-visibility.ts`, the composition's callers | AC-003, UC-002, UC-003 | Pass (same 2 known failures) | `IMP-05-unit-tests-after.log` | `Tests  2 failed \| 112 passed (114)`; `NodeVisibility > REQ-005 a switch whose stored value is null reads as off on its own, and the state is frozen`; `NodeVisibility > REQ-018 the local network check is asked only when the local switch is being turned on`; `NAS-08 REQ-017 joined: the overview names the peers that last looked blocked, read against the current peers` |
| IMP-05b | `imp-emit.sh after`, then the before/after hash lists compared | `e846f0ec03` | E | `autobyteus-server-ts/src` as emitted | AC-001, type-only (emitted JavaScript identical) | Pass | `IMP-05-emit-after.log`, `IMP-05-emit-compare.log` | `files: js 2378, d.ts 2378`; `JavaScript files that differ: 0`; `<  ./private-network/node-visibility.d.ts` and `>  ./private-network/node-visibility.d.ts` (the only declaration file that differs; the `.js` hash `d7c9d3d76950cfb1dc616e5f0b9c1b36976b59752505d563aac58071ad26bacd` is the same before and after) |
| IMP-06 | `python3 evidence/IMP-scripts/imp-mutations.py`: 11 one-edit mutants of `node-visibility.ts` (M1 null private switch written, M2 null local switch written, M3 and M4 a `null` read as on, M5 state not frozen, M6 private switch written before the check, M7 `changed` before the refusal throws, M8 no announcement for a no-op, M9 check asked first for every change, M10 check asked for anything but an explicit off, M11 refusal dropped), each run against `node-info.test.ts` and `local-network.test.ts`, file restored by `git checkout --` | `e846f0ec03` | E | `src/private-network/node-visibility.ts` as mutated | AC-003 (the new cases can fail) | Pass | `IMP-06-mutations.log` | `## control (unmutated): exit 0; Test Files  2 passed (2) / Tests  18 passed (18)`; `## M5 state() is no longer frozen`; `## M6 the private switch is written before the local network check`; `## survivors: none (of 11 mutants)` |
| IMP-07 | `python3 evidence/IMP-scripts/imp-drift.py`: three edits of the narrow type (`setBooleanSetting` returning `Promise<void>`, `getBooleanSetting` returning `boolean`, a third method `flushSetting`), `tsc` on the server src project (and, for the third, the tests project), each reverted | `e846f0ec03` | E | `src/compositions/private-network-composition.ts:142`, the test fakes | AC-001 (the composition and tests still fit the narrow type; a drift is caught) | Pass | `IMP-07-type-drift.log` | `## control (the shipped type): src project exit 0, 0 errors`; `src/compositions/private-network-composition.ts(142,43): error TS2322: Type 'ServerSettingsService' is not assignable to type`; `tests project: exit 2, 857 errors (baseline 848); in tests/unit/private-network: 8`; `## probes not caught: none (of 3)` |
| IMP-08a | `git grep` inventory after the change (the `services` import, the type's uses, the reverse edge, the product and src diff stat against the base) | `e846f0ec03` | E | `autobyteus-server-ts/src/private-network`, `src/services` | AC-001 | Pass | `IMP-08-inventory-after.log` | `git grep exit 1 (1 = no match)`; `autobyteus-server-ts/src/private-network/node-visibility.ts:28:    settings: VisibilitySettings;`; `autobyteus-server-ts/src/services/server-settings-service.ts:12:import { LOCAL_NETWORK_VISIBLE_SETTING, PRIVATE_NETWORK_VISIBLE_SETTING } from "../private-network/node-visibility.js";`; ` 2 files changed, 55 insertions(+), 6 deletions(-)` |
| IMP-08b | `pnpm check:module-cycles --ticket`, its counts block equal to SD-01's | `e846f0ec03` | E | the repository import graph (17 scopes) | AC-002, UC-001 | Pass | `IMP-08-cycles-after.log`, `IMP-08-counts-vs-sd01.log` (the designer's `SD-01-node-visibility-experiment-cycle-check.log` is the other side of the comparison) | `counts, totals, new pairs, gone pairs and result identical to SD-01: yes`; `autobyteus-server-ts/src: files 2378; depth 1 83/673/77 -> 83/672/76; depth 2 306/1944/114 -> 306/1943/113; depth 3 397/2485/134 -> 397/2484/133`; `total pairs: depth 1 91 -> 90; depth 2 226 -> 225; depth 3 260 -> 259`; `gone autobyteus-server-ts/src depth 1: private-network <-> services`; `new reciprocal folder pairs: 0`; `review: no finding` |
| IMP-09a | `pnpm -C autobyteus-server-ts typecheck` (TESTING.md:206; it also builds the shared packages) | `e846f0ec03` | E | `autobyteus-server-ts` src and tests | AC-001 (production 0 errors, tests at baseline) | Pass | `IMP-09-server-typecheck.log` | `[typecheck] server src (tsconfig.build.json): 0 errors, exit 0`; `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-09b | `pnpm -C autobyteus-web typecheck` (TESTING.md:206: it compiles the server's source through its cross-package tests) | `e846f0ec03` | E | `autobyteus-web` and the cross-package tests | AC-001, AC-004 | Pass | `IMP-09-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-10a | `pnpm check:test-catalog` | `e846f0ec03` | E | `TEST-CATALOG.md` and the test folders | gates (no test file added or moved) | Pass | `IMP-10-test-catalog.log` | `check:test-catalog: 3606 test files in 65 groups, 718 folder lines; OK` |
| IMP-10b | `python3 scripts/check_licensing.py` | `e846f0ec03` | E | tracked files | gates | Pass | `IMP-10-licensing.log` | `Licensing is consistent.` |
| IMP-10c | `python3 scripts/check_repository_artifact_hygiene.py` | `e846f0ec03` | E | tracked files and paths | gates | Pass | `IMP-10-artifact-hygiene.log` | `Repository artifact hygiene check passed.` |
| IMP-11 | `bash evidence/IMP-scripts/imp-scope-oracle.sh` (the product diff against the base is exactly `node-visibility.ts` and `node-info.test.ts`; the src diff has exactly the expected added and removed lines; no `services` import in `private-network/`; `VisibilitySettings` not exported; the composition and the settings service untouched; no manifest, docs or rule-file change) | `e846f0ec03` | E | the whole diff against `5b7bc71aea` | AC-001, AC-004, Scope Guardrail | Pass | `IMP-11-scope-oracle.log` | `PASS  the diff under autobyteus-server-ts/src is exactly private-network/node-visibility.ts`; `PASS  the src diff is only the removed import (and its blank line), the added local type and the changed settings line`; `PASS  VisibilitySettings: two occurrences (the type and its one use), not exported`; `RESULT all checks pass` |
| IMP-12 | `bash scripts/check_secrets.sh 5b7bc71aea..HEAD`, run after the evidence commit `5152f96fcc` (it scanned the six commits up to there; the later commit adds only this handoff, the revision record and this log) | `5152f96fcc` | E | the branch commits | gates | Pass | `IMP-12-secret-gate.log` | `secret gate: scanning 6 commit(s) in 5b7bc71aea..HEAD`; `secret gate: PASS (no secrets found)` |

- Base merged this round: `No` (`origin/personal` is still `5b7bc71aea`, the base; nothing was merged into the branch). Delivery re-fetches before the merge (DEC-005, Task 106) and decides what to rerun.
- Reuse: IMP-05 to IMP-11 ran at `e846f0ec03`, the last commit that changes product files; the later commits add only ticket documents and evidence. IMP-11's first run reported one failure of my own oracle (an expected-lines list with one blank line too many); the corrected oracle was rerun at the same commit and its log replaces the first.
- Not run, and why (left to API/E2E, gated, needs a live system): the two-server e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts` (built server) and the gated `tests/integration/private-network/local-network-mdns.integration.test.ts` (real network); the whole server unit suite (the picked folder and the two settings tests ran; the known container baseline failures sit outside them); `check:module-cycles --strict` on the integrated merge (delivery's, AC-002); release, publish, version or tag (not part of this ticket).

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no rendered frontend or user interaction changes (server-side TypeScript types and unit tests).

## Downstream Coverage Hints / Suggested Scenarios

- Over the real server (API/E2E's two-server e2e, PN-03): `setNodeVisibility(localNetwork: true)` while the node does not accept its local network is refused with `LOCAL_NETWORK_NOT_ALLOWED` and the switch stays off; `setNodeVisibility(privateNetwork: true)` is found by the other node; both unchanged by this ticket.
- Edge worth a look: a mutation that sends `{ privateNetwork: null }` (the GraphQL arguments are nullable) writes nothing and still triggers the announcer sync (`changed`), as before.
- The type is structural: a future change to `ServerSettingsService.getBooleanSetting` or `setBooleanSetting` must keep `boolean | null` and `void`, or the composition no longer compiles.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes (the direct route): `/api_e2e_engineer` owns the independent coverage investigation, any durable test it adds, and the executable validation (the two-server e2e needs a built server); an independent code review (`/code_reviewer`) follows the user's standing rule DEC-004. Delivery re-fetches `origin/personal` before the merge, runs `pnpm check:module-cycles` strictly on the integrated result, and tells the Project Task Manager the merge commit (Task 106); no release, publish, version or tag.
