# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/update-notifications-image-host/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/update-notifications-image-host/investigation-notes.md` (E1–E15)
- Upstream Solution Revision Record: `tickets/in-progress/update-notifications-image-host/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/update-notifications-image-host/design-spec.md` (SR-002, records commit `4e3c9a2c08`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001); `evidence/SD-10-fix.diff`, `SD-11-network-hosts.txt`, `SD-12-pin-flipped.txt`, `SD-13-typecheck.log`, `SD-14-*`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/update-notifications-image-host/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-149 (standalone, urgent), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `61c1561f6d`;
  - my own runs in a throwaway worktree (removed afterwards) on this image host (`/opt/autobyteus/system-level` present), with SD-10 applied with `git apply`, one suite at a time;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`. 4 test files, + 40.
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

**Existing pins of the same policy in the tests**, which the design does not record:
- **`S/tests/unit/api/graphql/updates/update-notifications-schema.test.ts:17–24`.** It has its own `vi.mock` of the policy for "an ordinary node", returning `installsAgentRuntimesByDefault: () => false` and `checksAgentRuntimes: () => false`. Its assertions at `:136–144` expect the same defaults as `update-notifications-live` `:261–262`: `checksAgentRuntimes: false` and automatic runtime updates off.
  - Before `6d66a29b1c` it pinned all four answers: `"user"`, not temporary, not the desktop's node. That is exactly this helper's node.
  - It is the same need, "a node with user installs, whatever the host", stated in a second place and a second form.
- **`S/tests/unit/api/graphql/runtime-management/agent-runtimes-resolver.test.ts:18–22`** switches the install mode per case. That is a different need, and a separate owner is right.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 `update-notifications-live` | Changed | Pass | Pass (E5, E9; my run) | Pass | Confirmed | None |
| UC-002 `package-personal-settings` | Changed | Pass | Pass (E6, E8, E9; my run) | Pass | Confirmed | None |
| UC-003 `agent-runtime-update-notifications` | Changed | Pass | Pass (E7, E9; my run) | Pass | Confirmed | None |
| UC-004 desktop host | Preserved | Pass. The pin equals the real desktop facts | Pass (E1) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-10-fix.diff` | Pass | Pass | Pass | Pass. It applies cleanly: 4 files, + 40 | Pass | Moves with AR-001 |
| `evidence/SD-11`, `SD-12`, `SD-14` | Pass | Pass | Pass | Pass. My runs agree | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass for FU-001 | Pass | Pass | AR-001 adds one |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | The host's image facts reach the suites (Cause, E1–E8) | None |
| Decision explicit | Pass | A module mock keeping the real rules; why not an environment variable | None |
| Decision supported | Fail | The overlap check does not record the existing pin of the same node (AR-001) | AR-001 |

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

`Fail` (AR-001). The existing pin of the same node in `update-notifications-schema.test.ts` was not found. E15 searched for `system-level`, not for mocks of the policy.

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| "This test's node has user installs and is not temporary, whatever the host" | New `S/tests/e2e/helpers/user-install-node-facts.ts`; existing `S/tests/unit/api/graphql/updates/update-notifications-schema.test.ts:17–24` | One owner, "the helper is the only place that states the facts" (AC-001) | **Fail.** A second statement of the same node remains, in another form: it hard-codes the two answers instead of the facts | Two owners. The helper sits under `tests/e2e/helpers/`, where a unit test should not import from, so the unit pin cannot move to it without moving the helper. If the rule changes, the unit pin does not follow it, which is the reason the design gives for keeping the real rules |
| Per-case install-mode switch | `agent-runtimes-resolver.test.ts:18–22` | — | Pass. A different need | None |

## Dependency Graph Verdict

`Pass`.
- The helper imports `src/config/desktop-embedded-node.js` and a type from the policy. The suites import the helper dynamically inside `vi.mock`.
- Test-to-source edges only. No source import changes, and no cycle is possible.

## Interface Boundary Verdict

`Pass`. `withUserInstallNodeFacts(policy) → policy`: one function with an exact type.

## Subsystem / Capability-Area Allocation Verdict

`Fail` (AR-001). The helper's owner, the node facts of a test, is not e2e-specific. It belongs in `S/tests/helpers/`, the shared folder for unit, integration and e2e tests, as `os-latency-under-load.ts` and `whole-tree-scan-timeout.ts` do.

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

`Fail` (round 1). Classification: `Design Impact`.

## Findings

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
| 5 | Ownership Overlap And Reuse | 8 | AR-001 (Medium) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.8 / 10** (10 applicable categories); lowest 8 (Ownership Overlap And Reuse). Below the 9.5 bar in one category, so the review fails.

## Classification

`Design Impact` (AR-001).

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- The fetch recorder sees only `fetch`. A request made another way (the `http` module, a child process) would not show. E3 shows the runtime check uses `fetch`, and FU-001's guard would cover the rest.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: 9.8 / 10 (10 applicable categories); lowest 8 (AR-001)
- Notes:
  - The fix works, reproduced on this image host: 12/12, 7/7 and 3/3 pass, reaching only 127.0.0.1; the flip gives the base counts; the pin covers all four fact-reading exports.
  - The fail is ownership: an existing unit pin states the same node in a second form. The one helper should live in `tests/helpers/`, with the unit test's adoption as a follow-up.
