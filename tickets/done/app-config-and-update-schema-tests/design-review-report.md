# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/app-config-and-update-schema-tests/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/app-config-and-update-schema-tests/investigation-notes.md` (E1–E6)
- Upstream Solution Revision Record: `tickets/in-progress/app-config-and-update-schema-tests/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/app-config-and-update-schema-tests/design-spec.md` (SR-002, commit `71d00eff04`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `evidence/SD-01-feasibility.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/app-config-and-update-schema-tests/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-110 (Task 98 Round 15, urgent), Small/Low, reviewed under the standing user rule DEC-004.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `243af4955b`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests`, HEAD `71d00eff04` (ticket documents only);
  - S = `autobyteus-server-ts`; this container runs as uid 0 and is an AutoByteus image (`/opt/autobyteus/system-level` exists).

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: two test files, with no src, build, gate or data change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by DEC-004. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the schema test runs as an ordinary node through a partial mock of the node policy.
  - REQ-002: a probe-gated `EACCES` stand-in for the read-only `.env` case.
  - REQ-003: no src change, no changed assertion, and the real cases keep their tests.

### Schema case: the cause, and whether it is a defect

The Task asked for the cause first.
- `agent-runtime-node-policy.ts:35–36` reads the image marker once per process.
- On an image node that is not temporary:
  - `installsAgentRuntimesByDefault` (`:44`) is true;
  - `checksAgentRuntimes` (`:47`) is true, and is also true for the desktop's own node (`:29–30`).
- `update-automation-settings-service.ts:83` and `:97` read exactly these two through `deps ?? module`.
- The schema test builds the real singleton, so it reads the module.
- This is autobyteus-344's intended rule, so classifying the failure as a test premise and not a code defect is correct (E2).

### Schema case: who else reads the policy (my check)

The src files that import the policy are:
- `build-studio-server.ts`, which is not built by this test;
- `prepare-agent-runtime-node-installs.ts`, which is not reached;
- `update-automation-settings-service.ts`, which reads the two stood-in exports;
- `api/graphql/types/agent-runtimes.ts:180–181`, a field resolver for `agentRuntimeInstallMode`. `buildGraphqlSchema()` includes it, but the test's update-notification documents never query it.

So within this file the mock covers every policy answer that is read. `agentRuntimeInstallMode` and `isTemporaryComputer` stay real, but they are unread here (see AR-001).

### Schema case: the real cases keep their tests

- `update-automation-settings-service.test.ts:35` covers the image-node defaults, with the facts injected through `deps`.
- `agent-runtime-node-policy.test.ts` covers the rule itself.
- CR-001 removed the src setter, so the test is the right place for the stand-in.

### App-config case

- `app-config.ts:527–530` (`discardRetiredSettings`) calls `delete` (`:501–516`), which calls `removeEnvironmentAssignmentFromFile` (`environment-assignment-file.ts:18–24`).
- That function calls `fs.writeFileSync` on the `node:fs` default object (`import fs from "node:fs"`, `:2`), so a `vi.spyOn(fs, "writeFileSync")` on the test's default import reaches it.
- `delete` catches the error and keeps the change in-session only, which is the case's assertion (`:446`).
- The probe tests the behavior: "does this process write a 0o400 file?". It does not test `uid`. That is right for a process with `CAP_DAC_OVERRIDE` (Round 14 FU-001).
- The spy matches the exact `.env` path, and SD-01's root pass shows the path matches: if it did not, the line would be removed and the case would fail.

### Scope

- In scope: the two test files.
- Out of scope: src, other tests and rule files.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none blocking).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (image, any uid) | Changed | Pass | Pass (E1, E2; SD-01 base 1 failed as root and as nobody → 5/5) | Pass | Confirmed | AR-001 (Low, writing) |
| UC-002 (root) | Changed | Pass | Pass (E4, E5; SD-01 → 47/47) | Pass | Confirmed | None |
| UC-003 (ordinary user, ordinary machine) | Preserved | Pass. The probe is off, so the real `chmod` decides; the schema mock gives the same answer the machine would. | Pass (SD-01 nobody run) | Pass | Confirmed | None |
| UC-004 (image-node defaults) | Preserved | Pass | Pass (E3) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-feasibility.log` | Pass | Pass (E1, E4, E6) | Pass. It records the uid, the container marker, the image marker, the trial diff and runs as root and as nobody. | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | Two machine facts entered the tests: "this is an image node" and "mode bits are enforced". The schema cause was traced to an intended rule. | None |
| Decision explicit | Pass | DEC-002, DEC-003 | None |
| Decision supported | Pass | E2–E6 and my reader checks | None |

## Data Contract Verdict

`N/A`. The change is test-only.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Schema: documents → schema → resolver → automation settings service → policy (two answers stood in) | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| App-config: `initialize` → `discardRetiredSettings` → `delete` → `writeFileSync` (refused where the mode is ignored) → in-session only | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The node-policy module (the one reader of the marker) | Pass | Pass | Pass | Pass | The mock replaces the policy's two answers. Standing in only the marker would tie the test to the marker path and leave the desktop-node fact real (rejection log). |
| `node:fs` as the config writer's I/O boundary | Pass | Pass | Pass | Pass | Only the one path is refused, and every other write is real. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| An ordinary-node stand-in | Pass. The service has `deps`, but the schema test builds the singleton without them, and a src setter was removed (CR-001). | Pass | Pass | Pass | |
| A read-only stand-in | Pass. This is the same probe-gated pattern as Round 14. | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The image-node defaults assertion | `update-automation-settings-service.test.ts:35` and the policy test | Stays there, and the schema test states an ordinary node | Pass | None |
| "A read-only .env keeps the retired key in-session" | The real `chmod` (unprivileged) or the stand-in (mode ignored), feeding the same `delete` rule | Gated, so exactly one path is active | Pass | None |

**DEC-002 holds.** Always-on is right here, unlike Round 14's gating:
- the case's premise is an ordinary node;
- on an ordinary machine the real policy gives the same `false`, so always-on loses no real case;
- the image-node defaults are owned by their own tests.

This matches Round 12's always-on stand-in.

**DEC-003 holds.** The gate tests the behavior, the spy refuses the exact path only, and it is lifted right after `initialize` and by `afterEach` (`:75`).

## Dependency Graph Verdict

`N/A`. The change is test-only. The checker's server scope is `src`, and the change adds no src import, so AC-004's 0 new pairs follows.

Rule 12 is not triggered: `Pass`.

## Interface Boundary Verdict

`N/A`.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/api/graphql/updates` and `S/tests/unit/config` | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures Verdict

`N/A`.

## Shared Structure Tightness Verdict

`N/A`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `update-notifications-schema.test.ts` | Pass | Pass | N/A | Pass | The comment wording is covered by AR-001. |
| `app-config.test.ts` | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`N/A`.

## Legacy / Backward-Compatibility Verdict

`N/A`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Stand-ins → root runs, base runs and mutations → nobody run with no capabilities (AC-003) → service and policy tests, unit suite comparison and cycle check | Pass | Pass (none) | Pass. The probe folder is removed, and the spy is lifted. | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Both stand-ins (the SD-01 trial diff) | Yes | Pass | Pass (marker only, a uid check, always refusing, a src setter) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **Image, root (here):**
  - schema: both stood-in answers are `false`, so it reads `false`/`false`, and the later `SET_AUTOMATIC_UPDATES` expectations (`agentRuntimes: false`) hold too;
  - app-config: the probe is true, the spy refuses the `.env`, `delete` keeps the change in-session, the line stays in the file, and the spy is lifted.
- **Image, nobody:** the schema reads the same as above; for app-config the probe is false and the real `chmod` refuses.
- **Laptop:** the same as the nobody run.
- **Image-node defaults:** the service and policy tests are unchanged.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 (Low, writing; fix in passing): the schema comment says "an ordinary node", but only two of the policy's answers are stood in

- **Protects:** UC-001 (REQ-001).
- **Evidence:**
  - The planned comment begins "An ordinary node: …".
  - The partial mock replaces `installsAgentRuntimesByDefault` and `checksAgentRuntimes` only. `agentRuntimeInstallMode` and `isTemporaryComputer` stay real, so on an image they still answer `node`.
  - `buildGraphqlSchema()` includes `agent-runtimes.ts:180–181`, which resolves `agentRuntimeInstallMode` from the real module.
- **Consequence:** nothing today, because no document in this file queries that field. A later case added here that reads `agentRuntimeInstallMode` would see `NODE` on an image while the comment says "ordinary node".
- **Response (implementation, in passing), either of:**
  - word the comment for what it stands in, for example: "The two node-policy answers the automation settings read, as on an ordinary node: …";
  - or also stand in `agentRuntimeInstallMode: () => "user"` and `isTemporaryComputer: () => false`, so the file really is an ordinary node.

  The second is the more complete statement of the premise. No design revision is needed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-001 (Low) |
| 2 | Data Contract And Persisted Data | N/A (test-only) | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 (no graph effect; verified by scope) | — |
| 7 | Interface Boundaries | N/A | — |
| 8 | Shared Structures | N/A | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | N/A | — |
| 11 | Design Walk | 10 | — |

Overall: **9.9 / 10** (7 applicable categories; lowest 9.5).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (fix AR-001 in passing), then an independent code review before merge (DEC-004). An informational note goes to `/solution_designer`.

## Residual Risks

- **The app-config stand-in names `writeFileSync`.** The design's Key Tradeoffs says this: if the removal changes how it writes, the case fails as root, where the probe is on, and stays real elsewhere. The failure is loud, not silent.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9/10; Use Cases 9.5 (AR-001, Low); all others 10 or N/A
- Notes:
  - Classifying the schema case as a test premise and not a code defect is correct (autobyteus-344's intended rule).
  - DEC-002 (always on) and DEC-003 (probe-gated, exact path) are sound.
