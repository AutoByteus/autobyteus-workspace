# Architecture Review Revision Record — autobyteus-741

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Solution Designer handoff (Architecture Design Complete, Medium / High) | SR-001 | N/A | Fail (Design Impact) | AR-001, AR-002, AR-003 |
| ARCH-REV-002 | Round 2 / SR-002 re-review | SR-002 | Fail (Design Impact) | Pass | AR-001, AR-002, AR-003 resolved |
| ARCH-REV-003 | Round 3 / the user's recheck of ownership, spines, dependencies | SR-002 | Pass | Pass (two Low) | AR-004, AR-005 new (Low) |

## Revision Entries

### ARCH-REV-001 — Initial review: per-run confirmation and the startup-load owner

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's handoff of 2026-12-06 (`solution-handoff.md`)
- Triggering role, report path, and finding IDs: Solution Designer; N/A
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail` (Design Impact). Score 9.3/10; below the bar: category 3 (AR-001, High) and category 4 (AR-002, Medium).
- What changed in the review result or what baseline was established:
  - Baseline. Confirmed: the behavior basis, the classification, the signal's ownership and shape, the `replaceForRun` no-op (application routes are plain and carry a `fingerprint`), the removal of the five early returns, and persisted data `Not Affected`.
  - Found:
    - AR-001: a registry that is settled is treated as a removal confirmed for every run. Inputs during the settle pass and runs in preparation at settling (Codex, ACP, AGY, native) are not covered, and a busy run's confirmed removal is not delivered now.
    - AR-002: the startup load is declared by the composition but run by `server-runtime`, so the in-process E2E host never settles.
    - AR-003: the wrap's extent in `loadAllAndRegister`.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium), AR-003 (Low)
- Material classification changes: none (Medium / High agreed)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: RSK-001 (accepted), FU-003 (out of scope)

### ARCH-REV-002 — Re-review of SR-002: all findings resolved

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/design-review-report.md` ("Round 2 Scope")
- Review round and trigger: round 2, the Solution Designer's SR-002 re-review request (branch at `96746d3ad2`)
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-001 AR-001, AR-002, AR-003
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Fail` (Design Impact), 9.3/10
- Current authoritative decision: `Pass`, 10.0/10
- What changed in the review result:
  - Every resolution was verified against the code: the signal's synchronous listeners, restore building tools from the current definition by ID, the `server-runtime.ts` order, and the E2E host path.
  - Two implementation notes: keep the `tracking` entry until the first re-resolution ends; and a busy run at publication may get its notice on its own.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-002: DS-005, DS-006, design-spec "Intended Change" and Guidance tests (a)–(c) | Count raised synchronously (`agent-definition-change-signal.ts:15-23` pattern); `resolvedAtChange` read on the run's chain; first re-resolution inside `trackRun` covers runs resolved in preparation (`agent-run-manager.ts:140-188`); `deliverIfBusy` after every apply, still skipping runs waiting for a turn start (`tool-list-update-service.ts:213`) |
| AR-002 | Open (Medium) | Resolved | SR-002: signal starts settled; `McpConfigService.declareStartupLoad()` from `server-runtime.ts` | Declared after `buildStudioServer` (`server-runtime.ts:200-206`), before stages, listen and restore (`:255`); the E2E host (`studio-runtime-test-server.ts:61`) stays settled; source-order test named |
| AR-003 | Open (Low) | Resolved | SR-002: "Concrete Examples" (startup load) | The whole body, including `provider.getAll()` (`mcp-config-service.ts:152`), is inside the replacement; a failing-read test is named |

- New or remaining finding IDs: none
- Material classification changes: none (Medium / High)
- Recommended recipient: Implementation Engineer; informational notice to the Solution Designer
- Remaining risks or uncertainty: RSK-001 (accepted), FU-003 (out of scope), a run whose apply keeps failing stays unconfirmed (design Risks)

### ARCH-REV-003 — The user's recheck of ownership, spines and dependencies

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/design-review-report.md` ("Round 3 Scope")
- Review round and trigger: round 3, the user's request (2026-12-06): "make sure we have a good design, the ownership is clear … data flow spines, make the dependencies clear". No design change since round 2.
- Relevant solution revision IDs: `SR-002`
- Prior authoritative decision: `Pass`, 10.0/10
- Current authoritative decision: `Pass`, 9.8/10
- What changed in the review result:
  - Single ownership verified in the code for each fact and sequence: `McpConfigService` is the only registry writer (server and `autobyteus-ts`), and `ToolListUpdateService` is the only caller of `applyDefinitionTools`.
  - One-way dependencies drawn and verified.
  - Two document corrections found: AR-004 and AR-005.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001, AR-002, AR-003 | Resolved (ARCH-REV-002) | Resolved | — | Unchanged |

- New or remaining finding IDs: AR-004 (Low, category 3), AR-005 (Low, category 4)
- Material classification changes: none (Medium / High)
- Recommended recipient: Implementation Engineer (named in its handoff); Solution Designer (document corrections)
- Remaining risks or uncertainty: as ARCH-REV-002
