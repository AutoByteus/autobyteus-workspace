# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/update-notifications-image-host/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/update-notifications-image-host/investigation-notes.md` (E1–E15)
- Upstream Solution Revision Record: `tickets/in-progress/update-notifications-image-host/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/update-notifications-image-host/design-spec.md` (SR-005, records commit `68d0b73352` on the tree integrated with origin/personal `37759a4616`; SR-002 in round 1, SR-003 in round 2)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001); `evidence/SD-15-fix.diff` (authoritative; supersedes SD-10), `SD-16-api22-tick-race.txt`, `SD-10-fix.diff`, `SD-11-network-hosts.txt`, `SD-12-pin-flipped.txt`, `SD-13-typecheck.log`, `SD-14-*`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004, SR-005
- Architecture Review Revision Record: `tickets/in-progress/update-notifications-image-host/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: the Design Impact revision SR-005, for delivery's DR-001. On the integrated tree, autobyteus-779 makes every runtime row read its key from the node's vault, and the runtime suite's in-process server never opens one. Small/Low.
- Prior Review Round Reviewed: 2 (ARCH-REV-002, Pass 10)
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - base `origin/personal` `61c1561f6d`;
  - my own runs in throwaway worktrees (removed afterwards) on this image host (`/opt/autobyteus/system-level` present), one suite at a time: SD-10 in round 1, SD-15 in round 2;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. 4 test files, + 59 against `origin/personal` (SD-15, SR-004 and SD-19).
- Architectural risk: `Low`. Test setup only.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The policy** (`S/src/runtime-management/agent-runtime-installs/agent-runtime-node-policy.ts`):
- `nodeFacts()` reads the marker and the temporary-computer flag once per process.
- Four exports read the facts: `agentRuntimeInstallMode`, `isTemporaryComputer`, `installsAgentRuntimesByDefault` and `checksAgentRuntimes`.
- Its importers in `src` use only these four (`agent-runtimes.ts:10`, `build-studio-server.ts:86`, `prepare-agent-runtime-node-installs.ts:3`, `update-automation-settings-service.ts:5`).
- The helper replaces exactly these four and keeps `...policy` (the `*Of` rules and the constants), so the pin is complete.
- `isDesktopEmbeddedNode()` is cached per process and read lazily, so `agent-runtime-update-notifications` (flag set in `vi.hoisted`) keeps its desktop answer.

**My runs**, each suite alone with the fix, using the design's fetch recorder:

| Suite | Result | Hosts reached |
| --- | --- | --- |
| `update-notifications-live` | 12 / 12 passed | 127.0.0.1 only |
| `package-personal-settings` | 7 / 7 passed | 127.0.0.1 only |
| `agent-runtime-update-notifications` | 3 / 3 passed | 127.0.0.1 only |

With the helper's facts flipped to `{ mode: "node", temporary: false }`: 12 failed; 3 failed / 4 passed; 3 failed. These are the base counts, and the helper was restored afterwards.

**Round 3 (SR-005, the suite's own vault), on `68d0b73352` (integrated with `37759a4616`):**

- **The cause, in the code.** `ProviderRelayAccess.authOf` (`provider-relay-access.ts:201–205`) calls `this.deps.management().describeKey(...).catch(() => null)`. `management()` is `requireService()` (`secret-vault-runtime.ts:41–46`), which throws synchronously on an unopened vault, before the `.catch` applies. A real server opens the vault at startup or stops (`server-runtime.ts:172–179`). So the in-process server's missing vault is a test-setup gap, and FU-004 records the production robustness point.
- **Control, without SD-19:** the runtime suite fails 2 of 3, with 2 `SECRET_VAULT_UNAVAILABLE` errors. This reproduces DR-001.
- **The fix** (SD-19, 12 lines in one suite) follows the nine e2e suites' pattern exactly. Compared with `available-agent-runtimes-graphql.e2e.test.ts:199–215` and `github-private-repository-graphql.e2e.test.ts:104–164`: `isInitialized` / `initialize`, `useMigratedTestDatabase(location)`, `resetSecretVaultRuntimeForTests()`, `initialize({ kind: "application", location })`, then teardown reset and restore. The vault opens before the fake timers start.
- **Not in the shared starter: Pass, the deviation is recorded and its reason holds.** `startStudioE2eRuntimeServer` serves 126 suites, and opening the vault there changes every suite's database binding. FU-005 records one helper or a starter option for the ten copies.

| Run (round 3) | Result | Hosts reached |
| --- | --- | --- |
| Runtime suite with SD-19, 5 runs in a row, load average 2.6–4.1 | 3 / 3 passed each time | 127.0.0.1 only |
| `update-notifications-live` | 12 / 12 passed | 127.0.0.1 only |
| `package-personal-settings` | 7 / 7 passed | 127.0.0.1 only |
| Flip to an image node: `update-notifications-live` / runtime suite | 12 failed / 3 failed, with no vault error | — |
| Flip: `package-personal-settings`, twice | 7 passed, then 2 failed / 5 passed. With the recorder: `registry.npmjs.org` (7), `nodejs.org` (2), the Antigravity updater (2), plus 127.0.0.1 | Outside hosts reached (AR-003) |
| `pnpm typecheck` (the gate) | PASS, 840 in 272; `--noUnusedLocals` clean in the 4 files | — |

**Round 2 (SD-15, helper in `tests/helpers/`, plus the tick wait):**

| Run | Result | Hosts reached |
| --- | --- | --- |
| `agent-runtime-update-notifications`, 5 runs in a row (AC-005), load average 6.4–10.6 | 3 / 3 passed each time | 127.0.0.1 only |
| `update-notifications-live` | 12 / 12 passed | 127.0.0.1 only |
| `package-personal-settings` | 7 / 7 passed | 127.0.0.1 only |
| Facts flipped to an image node | 12 failed; 3 failed / 4 passed; 3 failed (base counts), helper restored | — |
| `pnpm typecheck` (the gate) | PASS, 840 in 272 (baseline); `--noUnusedLocals --noUnusedParameters` clean in the 4 files | — |

**The tick wait (REQ-005), checked against the code:**
- `runChange` (`agent-runtime-status-service.ts:431–450`) records the failed operation, then calls `check(row)` synchronously.
- `check` sets `updateState = "checking"` before its first `await` (`:323–330`) and leaves it until `finishCheck`, after the installed-version and newest-version reads.
- So once the suite sees `FAILED`, the row already reads `CHECKING`, and the wait covers the whole check with no gap.
- `list()` only reads ("Reads only"), so polling starts nothing.
- The wait uses the suite's own `until` (real 50 ms polling under `shouldAdvanceTime`, 20 s limit), so a check that never ends fails with a named label.
- No assertion, case or time limit changes. A tick is 60 s (`update-check-scheduler.ts:5`); the cut-off comes from the test jumping its fake clock while a real child process reads a version.

**Existing pins of the same policy in the tests** (round 1; SR-003 records them as E16):
- **`S/tests/unit/api/graphql/updates/update-notifications-schema.test.ts:17–24`.** It has its own `vi.mock` of the policy for "an ordinary node", returning `installsAgentRuntimesByDefault: () => false` and `checksAgentRuntimes: () => false`. Its assertions at `:136–144` expect the same defaults as `update-notifications-live` `:261–262`: `checksAgentRuntimes: false` and automatic runtime updates off.
  - Before `6d66a29b1c` it pinned all four answers: `"user"`, not temporary, not the desktop's node. That is exactly this helper's node.
  - It is the same need, "a node with user installs, whatever the host", stated in a second place and a second form.
- **`S/tests/unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts:18–22`** switches the install mode per case. That is a different need, and a separate owner is right.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 `update-notifications-live` | Changed | Pass | Pass (E5, E9; my run) | Pass | Confirmed | None |
| UC-002 `package-personal-settings` | Changed | Pass | Pass (E6, E8, E9; my run) | Pass | Confirmed | None |
| UC-003 `agent-runtime-update-notifications` | Changed | Pass | Pass (E7, E17–E19; my 5 runs) | Pass | Confirmed | None |
| UC-004 desktop host | Preserved | Pass. The pin equals the real desktop facts | Pass (E1) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-15-fix.diff` | Pass | Pass | Pass | Pass. It applies cleanly: 4 files, + 47 | Pass | None |
| `evidence/SD-16-api22-tick-race.txt` | Pass | Pass (E17–E19) | Pass | Pass. My 5 runs agree | Pass | None |
| `evidence/SD-11`, `SD-12`, `SD-14` | Pass | Pass | Pass | Pass. My runs agree | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass (FU-001; FU-002, the unit pin's adoption) | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The host's image facts reach the suites (Cause, E1–E8) | None |
| Decision explicit | Pass | A module mock keeping the real rules; why not an environment variable | None |
| Decision supported | Pass (round 2) | E16 records both policy mocks; FU-002 | None |

## Data Contract Verdict

`N/A`.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A suite's `vi.mock` → `withUserInstallNodeFacts(real policy)` → the 4 fact-reading exports pinned, the rules real → server modules import the pinned exports → an update pass with no runtime checks (or desktop checks with automatic updates off) → only 127.0.0.1 | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. The helper wraps the policy's public exports and keeps its rules. No production seam is added; the design gives the reason.

## Existing Capability / Subsystem Reuse Verdict

`Pass` (round 2). E16 records the existing pin, and FU-002 is its adoption of the shared helper. In round 1 this failed (AR-001).

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "This test's node has user installs and is not temporary, whatever the host" | New `S/tests/e2e/helpers/user-install-node-facts.ts`; existing `S/tests/unit/api/graphql/updates/update-notifications-schema.test.ts:17–24` | One owner in `tests/helpers/` (round 2); the unit pin adopts it under FU-002 | Pass (round 2). The helper is where every test can reach it, and the remaining second form is recorded with its adoption path. Today the two give the same answers | None. In round 1 it was AR-001 |
| Per-case install-mode switch | `agent-runtimes-resolver.test.ts:18–22` | — | Pass. A different need | None |

## Dependency Graph Verdict

`Pass`.
- The helper imports `src/config/desktop-embedded-node.js` and a type from the policy. The suites import the helper dynamically inside `vi.mock`.
- Test-to-source edges only. No source import changes, and no cycle is possible.

## Interface Boundary Verdict

`Pass`. `withUserInstallNodeFacts(policy) → policy`: one function with an exact type.

## Subsystem / Capability-Area Allocation Verdict

`Pass` (round 2). The helper is in `S/tests/helpers/`, the shared folder, beside `os-latency-under-load.ts` and `whole-tree-scan-timeout.ts`.

## Reusable Owned Structures Verdict

`Pass`. One function, used by three suites.

## Shared Structure Tightness Verdict

`Pass`.

## File Responsibility Mapping Verdict

`Pass`. One helper file with a single responsibility. Its folder is the subject of AR-001.

## Subsystem / Folder / File Placement Verdict

See Allocation (AR-001).

## Removal / Decommission Completeness Verdict

`Pass`. Nothing is replaced in the three suites. The second pin is the subject of AR-001.

## Legacy / Backward-Compatibility Verdict

`Pass`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Apply → each suite alone with the recorder → flip and restore → typecheck gate | Pass | Pass | Pass. The flip is restored and checked with `git diff` | Pass |

## Example Adequacy Verdict

`Pass`. Exact text and diff.

## Design Walk Verdict

`Pass`. My runs reproduce E9 and E10 (the table above). I did not rerun the typecheck gate; E11 records it.

## Material Premise Validation

No assumed scenario is involved. This host is an image host.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 3), with two Low recording findings.

## Findings

Round 3: delivery's DR-001 is resolved by SR-005 and verified. AR-001 stays resolved (round 2). Two new Low findings:

### AR-002 · Low · recording · Design Walk

- **Problem.** The design says the vault lifecycle is "+11" and the change is "4 files, +58". Its own code block and SD-19 are 12 lines (2 imports, 1 variable, 7 in `beforeAll`, 2 in `afterAll`), so the change is 4 files, + 59 against `origin/personal`. Guidance for Implementation checks against + 58.
- **Required action.** Correct the counts to + 12 and + 59.

### AR-003 · Low · recording · Design Walk (AC-004)

- **Problem.** AC-004 expects exact base counts with the flip, including "3 failed / 4 passed" for `package-personal-settings`. That suite's failures with the image facts are time-outs while the update pass waits on the real npm registry, so they depend on the network: my two flipped runs gave 7 passed, then 2 failed / 5 passed. The other two suites' flip counts are deterministic: 12 failed and 3 failed.
- **What holds.** The image facts do take effect for that suite: the flipped run reached `registry.npmjs.org`, `nodejs.org` and the Antigravity updater, and the pinned run reached only 127.0.0.1.
- **Required action.** For `package-personal-settings`, AC-004 checks the hosts reached with the flip (outside hosts appear) rather than a failure count.

The round-1 text follows for the record.

### AR-001 · Medium · Design Impact · Ownership Overlap And Reuse

- **Problem.** The design makes `withUserInstallNodeFacts` "the only place that states the facts" (REQ-001, AC-001). But `update-notifications-schema.test.ts:17–24` already pins the same node, a node with user installs whatever the host, in its own form, with two hard-coded answers. Its assertions expect the same defaults as `update-notifications-live`. The overlap check does not record it.
- **Effect.** The helper is placed in `tests/e2e/helpers/`, so the existing pin cannot use it without the helper moving. This leaves two owners of one test fact, and only one of them follows the real rule.
- **Protects:** REQ-001 (one shared helper, the real rules) and UC-001 to UC-004.
- **Required action:**
  - Place the helper in `S/tests/helpers/user-install-node-facts.ts`, with the suites' `vi.mock` path `../../helpers/user-install-node-facts.js`.
  - Record the existing pin in the overlap and reuse checks.
  - Because the Task keeps other tests out of 149, add a follow-up for `update-notifications-schema.test.ts` to use the helper. With no desktop flag, the helper gives the two `false` answers that test expects.
  - Alternatively, record a reason why the two are separate owners, if one holds. The commit that narrowed the unit pin (`6d66a29b1c`) only shrank it to the two answers that test reads; it is not a different need.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 9.5 | AR-002, AR-003 (Low, recording) |

Overall: **9.95 / 10** (10 applicable categories); lowest 9.5. Round 1 was 9.8 (lowest 8); round 2 was 10.

## Classification

N/A (Pass). Round 1 was `Design Impact`.

## Recommended Recipient

`/implementation_engineer`, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **A suggestion, not a finding.** In production, a version read that hits its 10 s limit makes the runtime read as not installed, and its notification is removed (E18). This ticket meets it only through the fake clock. Whether a real node's version read can take 10 s is not established, so it is not a premise here. The Solution Designer may record it as a follow-up for triage.

- The fetch recorder sees only `fetch`. A request made another way (the `http` module, a child process) would not show. E3 shows the runtime check uses `fetch`, and FU-001's guard would cover the rest.

## Latest Authoritative Result

- Review Decision: `Pass` (round 3)
- Material-Premise Gate: `Pass`
- Score: 9.95 / 10 (10 applicable categories); lowest 9.5 (AR-002, AR-003, Low)
- Notes:
  - Round 3: SR-005 resolves DR-001. On the integrated tree, the control fails with `SECRET_VAULT_UNAVAILABLE`; with SD-19 the runtime suite passes 5 of 5, and the others pass, all reaching only 127.0.0.1. The gate passes.
  - AR-002: the counts are + 12 and + 59, not + 11 and + 58.
  - AR-003: the flipped `package-personal-settings` count depends on the network; its proof is the outside hosts reached.
  - Round 2: AR-001 is resolved: the helper is in `tests/helpers/`, E16 and FU-002 cover the unit pin.
  - The tick wait is sound against the code.
  - On SD-15: the runtime suite passes 5 of 5 at load 6.4–10.6; the other suites pass 12/12 and 7/7; only 127.0.0.1 is reached; the flip gives the base counts; the gate passes at the baseline.
  - The fix works, reproduced on this image host: 12/12, 7/7 and 3/3 pass, reaching only 127.0.0.1; the flip gives the base counts; the pin covers all four fact-reading exports.
  - The fail is ownership: an existing unit pin states the same node in a second form. The one helper should live in `tests/helpers/`, with the unit test's adoption as a follow-up.
