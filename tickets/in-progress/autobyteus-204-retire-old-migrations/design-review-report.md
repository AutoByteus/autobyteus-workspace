# Design Review Report — autobyteus-204: retire the old data migrations

## Review Round Meta

- Upstream Requirements Doc: [requirements-doc.md](requirements-doc.md) (Approved, SR-002)
- Upstream Investigation Notes: [investigation-notes.md](investigation-notes.md)
- Upstream Solution Revision Record: [solution-revision-record.md](solution-revision-record.md)
- Reviewed Design Spec: [design-spec.md](design-spec.md) (SR-004, `Ready`)
- Supplemental Task Artifacts Reviewed: `evidence/retired-ids-v1.5.14.json`, `evidence/held-back-connect-probe.log.txt`, `follow-ups.md`. The other probe scripts and logs under `evidence/` were not opened: they show what data older than v1.5.14 meets, which the user's decision puts out of scope.
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004
- Architecture Review Revision Record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-004, the Solution Designer's answer to ARCH-REV-001, 2026-12-27
- Prior Review Round Reviewed: round 1 (ARCH-REV-001, `Fail`)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: round 2 at `71303c6224`, which holds the v1.5.21 tag `d6fab8c979`. Outside `tickets/`, the tag changes only the release notes and a version number, so the code checks of round 1 are carried. Round 1: worktree at `e6c9ec805e` (base `0101ce414a`); the v1.5.14 tag; the planned removal of the migration area applied in a throwaway clone and checked there with the server `src` type check, the prune script and the module-cycle check. No server was started and no test was run.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`.
- Classification rationale reviewed: about 46,000 lines and about 30 current files; it sets which stored data the product reads and removes answers from the peer, REST and GraphQL contracts. Holds.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none. User approval of the design is `Not required`; the user approved the requirements.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a hard cut at v1.5.14; the 72 migrations, what only they use, and the four waiting states go; v1.5.14 and later updates as before.
- Relevant existing behavior and evidence confirmed: registry, runner, readiness owner, both startup hosts, the manual retry resolver, the standalone configuration command, every gate and its consumers.
- Scope guardrail confirmed: yes. No finding below asks for support of data older than v1.5.14.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved ID: `Yes`
- Remaining material ambiguity: none
- Use cases missing from the design: none
- Statements about existing code opened at their lines: all hold.

| UC ID | UC Status | Design Alignment | Trigger And Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-002 | Passing through | Pass | Pass | Pass | Confirmed | None |
| UC-003 | Changed | Pass | Pass | Pass | Confirmed | None |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | None |

### The three points the Solution Designer asked about

1. **The removal list is right.** The order file at the `v1.5.14` tag holds 72 IDs, equal to `retired-ids-v1.5.14.json` in the same order, and they are the first 72 of today's 82. The v1.5.21 tag records the same 82. Data from v1.5.14 or later has them recorded as done, and the runner skips a recorded success today, so removing them changes nothing there. On an empty folder the one `mkdir` I followed to a folder current code reads (`memory/agent_orgs`) runs only for a run being converted, and the folder scans I opened accept a missing folder. AC-002 is still needed to prove a new install.
2. **No startup window opens.** `server-runtime.ts` and `start-standalone-application-host.ts` build the server only after readiness is applied, and the callers of `getNodeId()` are in what is built after it. The stronger reason is that the three flags only guard against a pending retired migration, and none exists afterwards. Two more callers apply readiness: the manual retry (`api/graphql/types/app-data-migrations.ts:120`) and the standalone configuration command (`standalone-application-configuration.ts:119`). Neither depends on the removed capabilities.
3. **The two migrations without prerequisites are safe.** `message-sender-marks` needed its four to run first only because they read a run's first `user` trace; no reader is left. `token-usage-earlier-usage-rows` only adds a row for a run record that has none. If `20260819_token_usage_run_records_v1` had failed, the usage left in the old ledger stays uncounted while history shows as ready. The design states this under Risks, and REQ-003 leads to it.

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `retired-ids-v1.5.14.json` | Pass | Pass | Pass | Pass | Pass | None |
| `follow-ups.md` (FU-001) | Pass | Pass | Pass | Pass | Pass | None |
| `held-back-connect-probe.log.txt` | Pass | Pass | Pass | Pass | Pass | None |
| Other probe scripts, logs, `registry-switch.diff.txt` | Pass | Pass | Not opened | Not opened | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | Cleanup, `Legacy Or Compatibility Pressure` | None |
| Root cause explicit and evidence-backed | Pass | Capability holders checked: three lose every holder | None |
| Refactor decision explicit | Pass | Yes, limited to the dead gates | None |
| Decision supported | Pass | File mapping and removal plan | None |

## Data Contract Verdict

| Record / Message | Fields | Identities And Lifecycle | Walked | Checked Against Dependencies | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Refusal codes, status 503, store errors (values removed) | Pass | Pass | Pass | Pass | Pass | Pass |
| `AppDataCapability` (two values) | Pass | Pass | Pass | Pass | Pass | Pass |
| Server package description `dataMigrations` (frozen contract C3) | Pass | Pass | Not in the design; checked here | Pass | Pass | Pass |

`dataMigrations` lists the package's migration folders, so it gets 39 entries fewer. Its one reader, `docker/starter/data-copy.mjs:32`, asks only whether the new package has a migration the running one lacks. A shorter list cannot trigger a wrong copy or refusal.

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence Sufficient | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Data from v1.5.14 or later | `Not Affected` | Pass | Pass | N/A | Pass | |
| Older data | Unsupported by the user's decision | Pass | Pass | N/A | Pass | No code deletes it (REQ-006) |
| Ledger rows of retired IDs | Left as they are | Pass | Pass | N/A | Pass | The runner looks up registered IDs only |

## Spine Inventory Verdict

| Spine ID | Scope | Readable | Narrative | Facade Vs Owner | Naming | One Owner Per Node | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Bounded local | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Sealed migration area | Pass | Pass | Pass | Pass | Kept and guarded by the boundary test |
| Capability readiness owner | Pass | Pass | Pass | Pass | Two features left |
| Node identity, Memory Sync, custom provider and Project stores | Pass | Pass | Pass | Pass | One state less each |

## Existing Capability / Subsystem Reuse Verdict

`N/A`: the design adds no owner, helper or fact.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds | Problem |
| --- | --- | --- | --- | --- |
| Supported old shapes | Registry; `released-migration-order.json` | Separate | Pass | None: the file records what shipped, the registry runs |
| Whether Projects data is old | `project-store.ts:281`; the retired migration | Check removed | Pass | None |
| Minimum version | RELEASE.md | One owner | Pass | None |

## Dependency Graph Verdict

Module graph: import parser over 2,531 `src` files, type-only imports included. `scripts/module-cycles/check.mjs --base e6c9ec805e` on the simulated migration-area removal: 0 new reciprocal pairs, 3 removed. The planned graph is explicit: `Pass`. The change adds no edge.

| Common Dependency Break | Adds Or Extends | Evidence | Verdict |
| --- | --- | --- | --- |
| Cycle between modules | No | Check above | Pass |
| Edge against a spine | No | Only removals | Pass |
| Lower module depending on a feature | No | Registry loses four live lookups | Pass |
| Boundary bypass | No | Current code imports only the runner contract | Pass |
| Hidden dependency | No | Three process-wide flags go | Pass |
| Unused or missing edge | No | Server `src` type check of the simulated removal: 0 errors | Pass |

Claims about imports: `Pass`. The ten migrations reach exactly 16 frozen files, and the three `domain/` files lose every user. The prune script then deletes 7 of the 16, which is what the design's order of steps allows.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `AppDataCapability`, `NodeIdentityService`, `PeerRelayOutcome`, `NodeProbeCause` | Pass | Pass | Pass | Low | Pass |

New interfaces, ports or wrappers: `N/A`, none.

## Subsystem / Capability-Area Allocation, Files And Placement Verdict

| Area | Allocation | Decision | Placement | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Migration area | Pass | Pass | Pass | Pass | |
| Feature gates | Pass | Pass | Pass | Pass | Every `src` file that uses a removed gate name is in the mapping |
| Web connection message | Pass | Pass | Pass | Pass | |

## Reusable Owned Structures And Tightness Verdict

`Pass`. Three values leave one shared type. Consumers are listed. No word gets a second meaning.

## Removal / Decommission Completeness Verdict

| Item / Area | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| 72 migrations, frozen files, ports | Pass | N/A | Pass | Pass | |
| Three capabilities and the Projects check | Pass | N/A | Pass | Pass | |
| History index script | Pass | N/A | Pass | Pass | |
| Test evidence of the kept token usage hold | Pass | Pass | Pass | Pass | AR-001 resolved |
| Three run history cache resets | Pass | N/A | Pass | Pass | AR-002 resolved |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Whole change | No | Pass | Pass | Rejection log is sound |

## Change / Refactor Safety Verdict

| Area | Sequence | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Five steps; the v1.5.21 tag is out and merged | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The two examples cover the points that could be misread.

## Design Walk Verdict

`Pass` for UC-001 to UC-004, repeated against the code. The gaps in the change inventory are closed (AR-003 resolved).

## Material Premise Validation

None.

Rejected as a finding: a v1.5.14 install whose `20260819_token_usage_run_records_v1` failed. Neither of the user's two ledgers has it failed, the design records the consequence, and REQ-003 asks for no waiting state.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**`Pass`**. The behavior basis is confirmed, every category is at least 9.5, and no finding is open. The design is ready for implementation.

## Findings

None open. AR-001, AR-002 and AR-003 of round 1 are resolved; the evidence is in [architecture-review-revision-record.md](architecture-review-revision-record.md), ARCH-REV-002.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | |
| 2 | `Data Contract And Persisted Data` | 10 | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

Overall: 10 / 10. Categories 1, 10 and 11 were scored again; 2 to 9 are carried from ARCH-REV-001.

## Classification

`N/A`: no open finding.

## Recommended Recipient

Implementation Engineer

## Residual Risks

- This review started no server and ran no test. AC-002 (new install) and AC-003 (update from v1.5.14) carry the proof that nothing current needs a removed migration.
- A migration released after v1.5.21 and before the merge needs the same cleaning of its prerequisites and predecessor lists.
- The header of `investigation-notes.md` still says SR-003. It has no effect on the work.
- FU-001 stays as recorded.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10; no category below 10
- Notes: task size `Large`, architectural risk `High`, unchanged.
