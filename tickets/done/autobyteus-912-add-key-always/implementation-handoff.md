# Implementation Handoff — autobyteus-912: "Add key" is always there

## Upstream Artifact Package

Paths are under `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-912-add-key-always/tickets/in-progress/autobyteus-912-add-key-always/`.

- Upstream review applicability and handoff-rule result: independent architecture review not selected (Small, Low). Handoff rules return `/api_e2e_engineer` (direct route).
- Requirements doc: `requirements-doc.md` (SR-004)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `founder-minimax-no-button.png`, `solution-handoff.md`
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report: none (initial)

## Current Implementation Summary

`VaultKeyList.vue` now keeps a list of open new-key rows, each with its own ID, in the same list as the saved keys. Where keys may be added and there is none, a "Default" row is opened. "Add key" is rendered whenever the node is not connected, and each click appends one row. Save and Cancel take out only their own row. Remove leaves open rows alone. The separate "no key" branch and the `adding` flag are gone.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001` to `SR-004`
- Related architecture-review, code-review, API/E2E, delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

Branch `codex/autobyteus-912-add-key-always`, base `origin/personal` `29e970cd9c` (not moved), target `personal`.

- `d59a3a0e22`: the "Add key" change.
- `bbd277e2f3`, `b85e2fe436`, `c2de7cfad4`, `2efffd74c4`, `16c03c146c`: fixes for tests that fail on the base, written under SR-002. **Not part of this ticket any more** (SR-004).
- `e10562a646`: reverts those five. They are saved as `evidence/baseline-fixes-not-in-912.patch` (`git apply --check` passes).
- Outside `tickets/`, the branch differs from the base in four files only (Key Files below), and `e10562a646` has the same content there as `d59a3a0e22`, so results at either commit count for both.

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one component, one comment and their tests; view state only; no store, API, stored data or owner change.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes`
- New design impact or escalation trigger: `None` (the store and the way a key is saved are unchanged)

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Provider without a key: "Add key" and one "Default" row without Cancel | `VaultKeyList.vue`: `watchEffect` opens the row; the button depends only on `!connected` (and the "unknown" branch before the list) | Done |
| UC-002 | Each click adds one row with Cancel, cursor in its name, button stays, earlier text stays | `startAdding` -> `openRow()`; rows keyed by ID; focus by `VaultKeyNewRow`'s existing `onMounted` | Done |
| UC-003 | Saving one row leaves the others | `@saved` -> `added(id)` removes only that ID; same `v-for` before and after the first saved key | Done; see the risk on the moment of the first save |
| UC-004 | Cancel removes only its row; the last row of a provider without a key has none | `closeRow(id)`; `cancellable = keys.length > 0 \|\| openRows.length > 1` | Done |
| UC-005 | Remove keeps open rows; "Default" appears if the last key goes and none is open | `startRemoving` no longer closes rows; `watchEffect` | Done |
| UC-006 | No button for a connected node, Ollama, Vertex project, custom provider | Teleport `v-if="!connected"`; the others do not use this list | Preserved |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Under `autobyteus-web/`:

- `components/settings/vault/VaultKeyList.vue`
- `components/settings/vault/VaultKeyNewRow.vue` (comment only)
- `components/settings/__tests__/settings/KeyVault.spec.ts` (8 new cases; three existing ones also assert no button)
- `tests/e2e/llm-providers/provider-api-key-save-probe.mjs` (several rows; new evidence case `API-CASE-003`)

No project document describes the button (searched `*.md`), so none changes.

## Important Assumptions

- An empty key list in this component means the provider has no key, not that keys are still loading: `VaultManager.vue` mounts the tab only after the node's key page was read (`node.readable`).

## Known Risks

- **The moment after the first key of a Gemini mode or a web-search service is saved:** the new saved key and the row just saved (its Save and Cancel disabled) show together until the node's choice has been read again (`evidence/IMP-10-render-during-refresh-gemini.png`, forced with a 2.5 s delay). A second key already behaved so before; for a first key the old branch switch hid it. Removing it needs a change in how a key is saved, which is the design's escalation trigger, so it is not done.
- Open rows are view state: leaving the provider or connecting drops them (preserved behavior).
- A row added by "Add key" that is still open when the last saved key is removed keeps its empty name (not "Default") and loses Cancel. This follows UC-004 and UC-005.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: behavior change; the owner is right.
- Reviewed root-cause classification: N/A (intended behavior changes).
- Reviewed refactor decision: `No Refactor Needed` beyond merging the two branches.
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the rows stay in one `v-for` keyed by ID, which `design-spec.md` "Details That Matter" requires.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (`VaultKeyList.vue` has 110 non-empty lines; small delta)
- Notes: none

## Persisted Data Transition Check

- Approved decision: `Not Affected` (`design-spec.md`, "Data"). Followed: `Yes`. No migration.

## Environment Or Dependency Notes

- The worktree is set up: dependencies installed offline with `--ignore-scripts`; `autobyteus-ts`, the SDK packages and the server built (no server source differs from the base). The untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are build outputs from that; do not commit them.
- Checks ran under `env -i` with a scratch `HOME`. Machine load was 20-40 on 10 cores.
- **Rule conflict:** `TESTING.md` rule 9 says to fix every failure hit; the founder's direction of 2026-12-22 (SR-004, `ticket-scope.md`) makes tests that fail on the base follow-ups. I followed SR-004.
- **Tests that fail on the base** (not this ticket, none holds it up): `follow-ups.md` FU-912-01 (setting description catalog), FU-912-03 (font-size audit, 2 cases), FU-912-04 (NAS-83 to NAS-89 unnamed), FU-912-05 (stream-wait check), FU-912-06 (`test:native-input-history` fails to load). Expect the same failures when you run the picked groups.

## Test Impact Plan

Written before any code change, on `3f8b7eb89c` (the base plus the design document). Baseline: `KeyVault.spec.ts` 12 of 12 pass.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `settings` | The Key Vault is a Settings page; `KeyVault.spec.ts` is in this group | — |
| `llm-providers` | The provider-key browser probe drives these rows, and the keys are providers' API keys | Behavior removed or replaced (button hidden, one open row) |
| `others` | Runs on every ticket | — |

Unaffected areas: the groups not picked.

- No file, name, test ID or route of theirs changes; only `VaultKeyList.vue` renders differently, and no test outside the two groups drives its rows (search below): all other groups.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `vault-add`, `vault-form-add`, `vault-label-input`, `vault-no-key-in-use`, `vault-keys-*`, `id('add' / 'form-add' / 'label-input')`, `VaultKeyList`, `VaultKeyNewRow`, `settings.vault.add`, "Add key", "添加密钥" | ripgrep over the repository without `node_modules`, `dist`, `.nuxt`, `tickets` | `components/settings/__tests__/settings/KeyVault.spec.ts`, `tests/e2e/llm-providers/provider-api-key-save-probe.mjs` (no other test) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `KeyVault.spec.ts`: the 12 existing cases | `settings` | Still Valid; three get a "no `vault-add`" line | AC-006 | None asserts the old behavior; the connected and Ollama cases are where "no button" is shown |
| `KeyVault.spec.ts`: new cases for the open rows | `settings` | Add | AC-001 to AC-006, UC-005 | New behavior |
| `provider-api-key-save-probe.mjs` | `llm-providers` | Needs Update | AC-001 to AC-005 | It drove one row, and the button only after a saved key |
| Other web tests of `settings` and `llm-providers` | both | Still Valid (run) | — | Same Settings pages |
| Server tests of `settings` and `llm-providers`; the four other `llm-providers` probes | both | Still Valid (not run) | — | No server code, API or store changes; none of the four probes reaches the Key Vault rows |
| `others`: 16 architecture files, 19 other server files, 6 web files | `others` | Still Valid (run) | — | Every ticket |
| `tests/e2e/others/native-video-node.mjs` | `others` | Still Valid (not run) | — | A node that a person starts for the phone apps' video tests; it asserts nothing by itself |

- Selected to run: IMP-01 to IMP-07 and IMP-09.

## Checks Run

Environment for all: macOS (Darwin 25.5.0), Node v22.23.1, pnpm 10.28.2. Evidence names are under `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-web test:nuxt components/settings/__tests__/settings/KeyVault.spec.ts --run` | `3f8b7eb89c` | as above | Old `VaultKeyList.vue` | baseline | Pass | `IMP-01-keyvault-spec-before.log` | `Tests  12 passed (12)` |
| IMP-02 | Same command, new spec against the old component | `3f8b7eb89c` + new spec | as above | Old `VaultKeyList.vue` | AC-001 to AC-005 | Fail (intended: red before the change) | `IMP-02-keyvault-spec-red.log` | `Tests  6 failed \| 14 passed (20)` |
| IMP-03 | Same command | content of `d59a3a0e22` | as above | `VaultKeyList.vue`, `VaultKeyNewRow.vue`, `KeyVault.spec.ts` | AC-001 to AC-006, UC-005 | Pass | `IMP-03-keyvault-spec-green.log` | `Tests  20 passed (20)` |
| IMP-04 | Web test files of `settings`, `llm-providers`, `others` (45), `--maxWorkers=2` | `d59a3a0e22` | as above | Web app | preserved | Fail: 3 of 309, all on the base (IMP-05) | `IMP-04-web-groups.log` | `Tests  3 failed \| 306 passed (309)` |
| IMP-05 | The two failing files with this ticket's four files restored to the base | `3f8b7eb89c` | as above | The base | — | Fail (same 3) | `IMP-05-base-failures.log` | `Tests  3 failed \| 1 passed (4)` |
| IMP-06 | Server test files of `others` (35) | `d59a3a0e22` | as above | Server tree (same as base) | — | Fail: 2 of 162, both on the base | `IMP-06-server-others.log` | `Tests  2 failed \| 160 passed (162)` |
| IMP-07 | `scripts` node tests; `autobyteus-ts` `tests/unit/others`; `pnpm test:conversation-order`; `pnpm test:native-input-history` | `d59a3a0e22` | as above | Scripts, core, cross-package tests (inputs same as base) | — | Pass, except native-input-history (fails to load, on the base) | `IMP-07-other-groups.log` | `# pass 116`, `Tests  4 passed (4)`, `Tests  85 passed (85)`, `Failed to resolve import` |
| IMP-08 | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | `d59a3a0e22` | as above | Web, server | — | Pass | `IMP-08-typecheck.log` | `test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-09 | `node autobyteus-web/tests/e2e/llm-providers/provider-api-key-save-probe.mjs --skip-server-build --browser-executable=<Chrome> --output-dir=<fresh>` | content of `d59a3a0e22` | built server, Nuxt dev, Chrome, made-up keys | Settings -> Key Vault end to end | AC-001 to AC-005 | Pass | `IMP-09-probe-result.json`, `IMP-09-probe-before-save.png`, `IMP-09-probe-second-row-saved.png`, `IMP-09-probe-after-save.png` | `"result": "Pass"`; in `API-CASE-003`: `"secondRowSavedFirst": true`, `"typedDefaultRowKeptAndSaved": true` |
| IMP-10 | A one-off browser script: 3 layouts (1512x859, 900x800, 390x844) in English and Chinese, keyboard, and a delayed re-read | content of `d59a3a0e22` | as IMP-09 | The rendered page | AC-001, AC-002, AC-004, AC-006 | Pass | `IMP-10-render.json`, `IMP-10-render-*.png` | `"browserErrors": []`; `addBox` the same in `wide-en-openai-with-key` and `wide-en-minimax-no-key`; `addCount` 0 for Ollama and Vertex project |
| IMP-11 | Server Settings -> Advanced in Chinese, seen while a taken-out fix was in | `16c03c146c` | as IMP-09 | `ServerSettingsManager.vue` | FU-912-02 only | Observation | `IMP-11-description-zh-CN.png` | Table headings in English |
| IMP-12 | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `pnpm check:test-catalog`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | `e10562a646` | as above | Whole tree | — | Pass | `IMP-12-gates.log` | six `rc=0` |
| IMP-13 | The checks of the five taken-out fixes (for the follow-ups, not this ticket) | `16c03c146c` | as above | The patch | FU-912-01, -03, -05, -06 | Pass, except NAS (not in the patch) | `IMP-13-patch-results.log` | `309 passed (309)`, `162 passed (163)`, native `2 passed (2)` |
| IMP-14 | `pnpm check:module-cycles --ticket` | `e10562a646` | as above | Module graph, base `29e970cd9c` | — | Pass | `IMP-14-module-cycles.log` | `new reciprocal folder pairs: 0`, `result: no new reciprocal folder pair (exit 0)` |

- Base merged this round: `No` (`origin/personal` is still `29e970cd9c`)
- Not run, and why: server tests of `settings` and `llm-providers` and the other four `llm-providers` probes (no server, API or store change); `native-video-node.mjs` (manual phone-app node); Electron tests and the groups not picked (nothing of theirs changes); `codegen:check` and `check:contract-dist` (no GraphQL or contract change); the packaged app.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Settings -> Key Vault -> API keys: built-in providers, Gemini's key modes, web-search services (the list is shared).
- Approved references: `requirements-doc.md` UC-001 to UC-006, `founder-minimax-no-button.png`.
- Existing components reviewed: `VaultKeyNewRow`, `VaultKeyField`, the `VaultKeysTab` header slot, `vaultStyles.ts`. No new style or string.
- Rendered surface used: the provider-key probe's setup (built server with test data, Nuxt dev server, Chrome).
- Inspected: wide, stacked and phone layouts in English and Chinese; no key, with key, three rows, a row's own message, Ollama, Vertex project; keyboard Enter on the button and saving the second row by keyboard.
- Issues found and corrected: none that needed a correction. Wide: the button is at the same place for a provider with a key and one without. Stacked: in the header, unmoved from one row to three. Phone: full width below the rows, above Models. Focus lands in the new row's name; no horizontal overflow; no browser error. One transient is under Known Risks. A provider with a key was captured only wide and in English.
- Evidence and limits: IMP-09, IMP-10. Not seen in the packaged desktop app or on a physical phone; the connected-node state is covered by the component test only.

## Downstream Coverage Hints / Suggested Scenarios

- AC-003 is the one to watch: with a typed "Default" row, add a second row, save the second first, then save "Default".
- AC-005: Remove a saved key with rows open, also the last one.
- AC-001 also for a Gemini mode and a web-search service, narrow and Chinese.
- AC-006: I did not exercise a connected node's vault in a browser.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick, then validation of AC-001 to AC-006. My checks are implementation-scoped, not API/E2E sign-off.
