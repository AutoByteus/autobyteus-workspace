# Implementation Handoff — autobyteus-684 An Org started from its own view keeps a usable composer

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Small / Low, direct route (no architecture review); handoff [handoff-implementation.md](handoff-implementation.md).
- Requirements doc: [requirements-doc.md](requirements-doc.md) (SR-001, Approved)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md)
- Design spec: [design-spec.md](design-spec.md)
- Supplemental task artifacts: [follow-ups.md](follow-ups.md) (FU-684-01, FU-684-02; none added here)
- Design review report: `N/A — not applicable`
- Architecture review revision record: `N/A — not applicable`
- Triggering rework report, revision record, or evidence: N/A

## Current Implementation Summary

`autobyteus-web/stores/agentOrgContextsStore.ts`: the pending-send registry is `shallowReactive(new Map())`, so `accessFor` (the access of an Org member's composer) re-evaluates when a send starts and ends. Nothing else changed in production code. A spec drives the real composer, store and stream service through a send, an in-band snapshot during it and its ack.

- Implementation cycle: `Initial`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: one line in one store plus one spec; no contract, persistence, server or stream change; the escalation trigger (anything beyond the store's registry) was not reached.
- Selected route: `Direct API/E2E`
- Lightweight implementation self-review completed for the direct route: `Yes` (below)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-001 / AC-001 | The member's access re-evaluates when its pending send ends, also after a snapshot during the send | `stores/agentOrgContextsStore.ts:50-51` `submissions = shallowReactive(new Map<string, LocalUserSubmissionHandle>())`; every use (`has`, `get`, `set`, `delete`, `keys`) unchanged | The spec fails on the base (the target stays `live` during the send: the start was invisible too) and passes with the fix (IMP-01) |
| REQ-002 / AC-002 | MSP-82, MSP-87 pass; the whole phone probe green or reds named | — | MSP-82, MSP-87 Pass alone (IMP-02) and in the whole run; whole run 117/120, the three reds pass alone and are named (IMP-03) |
| REQ-003 / AC-003 | The same on the desktop | the same store (the desktop composer reads `activeContextStore.activeWorkspaceTarget`) | Desktop journey Pass with the fix; on the base store Stop stays disabled (IMP-04) |
| REQ-004 | A test that fails on the base | `services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` (autobyteus-684 describe) | See IMP-01 |
| Preserved | Read-only while a send is really pending; 540/533 send, refusal and lost-message behavior | unchanged code paths | The spec asserts `read_only` during the send; the Org specs (222 files) and MSP-82/87 pass |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-web/stores/agentOrgContextsStore.ts` (the registry line and a one-line comment; 483 lines).
- `autobyteus-web/services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` (new describe, 36 lines).

## Important Assumptions

- **The spec's place.** The design names `stores/__tests__/agentOrgContextsStore*.spec.ts`. The spec sits in `agentOrgComposerSubmission.spec.ts` instead: that file already runs the real store, the real `AgentOrgStreamingService` over a fake socket and the mounted composer (`AgentUserInputTextArea` through `activeContextStore`). So the test covers the whole chain from the store to the button (Stop enabled while Running, Send when idle), which the design's step 4 asks for, without a second copy of that harness.

## Known Risks

- None new. `services` and `deferredReleases` stay plain, as the design decided.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a local fix in the existing owner.
- Reviewed root-cause classification: a missing invariant (a derived access re-computes when any of its inputs changes).
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `shallowReactive` was already imported by the store.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (none found)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (482 → 483 lines)
- Notes: —

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (design-spec.md § Data Contract)
- Implementation follows the approved decision: `Yes`

## Environment Or Dependency Notes

- The server dist and the phone bundle were rebuilt after the fix (the investigation's builds held temporary logging): `pnpm -C autobyteus-server-ts prepare:shared && build`, `pnpm -C autobyteus-web build:mobile-web`.
- Every probe ran under `env -i HOME=<mktemp> PATH TMPDIR USER`, on the probe's own nodes; never the founder's app, nodes or data.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | the new spec on the base store and with the fix; `vitest run services/agentOrgExecution stores components/workspace/org components/agentInput composables`; web typecheck; web-boundary, localization-boundary, localization-literals guards; `build:mobile-web` | `49f35eda9a` (base: the store from `6573827af2`) | macOS, node 22, jsdom | store, stream service, composer | AC-001, REQ-004 | Pass (base: Fail as intended) | IMP-01-spec-and-web-checks.log | base `expected 'live' to be 'read_only'`; fix `Tests 1 passed`; `222 passed`, `2014 passed`; typecheck `85 in 35 files (baseline 85 in 35 files)` PASS |
| IMP-02 | phone probe `--cases=MSP-82,MSP-87` | `49f35eda9a` | Chrome headless, built server and phone bundle, probe nodes, `env -i` | the phone's Org member composer | AC-002 | Pass | IMP-02-msp-82-87.log (+ JSON, 10 screenshots) | `MSP-82 Pass`, `MSP-87 Pass` |
| IMP-03 | the whole phone probe; then `--cases=MSP-08,MSP-70,MSP-103` | `49f35eda9a` | as IMP-02 | the phone app | AC-002 | 117/120; the 3 reds Pass alone | IMP-03-whole-phone-probe.log (+ both JSONs) | `120 cases, 117 Pass, 3 Fail`; MSP-82, MSP-87 Pass; the reds named |
| IMP-04 | a temporary desktop case TMP-684-D through the probe's stack (source kept in the evidence), with the fix and on the base store | `49f35eda9a` | Chrome headless 1440×1000, nuxt dev against the probe's node | the desktop Org member composer | AC-003 | Pass (base: Fail as intended) | IMP-04-desktop-org-journey.log (+ screenshots, JSONs, case source) | fix `[5393,"Stop generation",true]` then `[5646,"Send message",true]`; base `[4898,"Stop generation",false]` to the end |

- The three whole-run reds, named: MSP-08 (a plain agent run's 55 stored messages, 120 s wait), MSP-70 (a run's runtime selector still disabled at 30 s) and MSP-103 (a Team run's conversation on the read-back phone, 30 s). They timed out in the 79-minute whole run on a shared machine and pass alone on the same build; none touches an Org member's composer.
- Not run, and why: the live-gated phone cases (no provider keys used); the server suites (no server code changed).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the Org member composer's primary button (Send / Stop) on the phone and the desktop.
- Approved references: requirements-doc.md AC-001…AC-003.
- Existing components reviewed: `AgentUserInputTextArea.vue` (`isActionDisabled` reads `target.access`), `MessagePrimaryActionButton.vue`, the phone's run composer.
- Rendered surface used: the phone bundle through the phone probe; the desktop through nuxt dev (TESTING.md § Browser probes).
- States inspected: idle with a draft (Send enabled), sending, running (Stop enabled), after Stop (Send enabled with a new draft), a lost send (MSP-87, Send back with the draft), Stop refused or not sent (MSP-82).
- Visual or interaction issues found and corrected: none beyond the defect; no styling changed.
- Evidence: IMP-02, IMP-03, IMP-04 screenshots.

## Downstream Coverage Hints / Suggested Scenarios

- The desktop journey (IMP-04) exists only as a temporary case. A durable desktop case of "a fresh Org's first message from its own view, then Stop and Send" would guard REQ-003; the source in `evidence/IMP-04-desktop-org-journey/tmp-684-desktop-org-cases.mjs.txt` works as a starting point (under `--cases`, the probe's TESTING.md ID would be `MSP-684-1`).
- The same pending-send window on an Org's own Team member (MSP-82's second journey covers the phone).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- API/E2E owns the final AC-002/AC-003 evidence and whether to add the durable desktop case above.
