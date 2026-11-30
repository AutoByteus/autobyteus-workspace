# Implementation Revision Record — autobyteus-654 Small follow-ups

The current code and [implementation-handoff.md](implementation-handoff.md) remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, [design-review-report.md](design-review-report.md), ARCH-REV-003 Pass; Rounds 1–3 | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV-001, ARCH-REV-002, ARCH-REV-003 | Rounds 1 and 2 implemented; Round 3 (P) built as two runnable layouts and stopped for the founder (DEC-002) |
| IR-002 | Code reviewer, [code-review-report.md](code-review-report.md), CRR-001 Fail (four Local Fixes) | CR-654-01, CR-654-02, CR-654-03, CR-654-04 | `Local Fix` | CRR-001 | All four fixed; FU-001 and FU-004 resolved, FU-006 added |
| IR-003 | Solution Designer, SR-004 (DEC-002 decided: compact row) | N/A | `Design follow-through` (approved round 3) | SR-004 | The compact layout kept; the columns layout and the switch removed |

## Revision Entries

### IR-001 — Rounds 1 and 2 implemented; P's two layouts ready for the founder

- Triggering role, report path, and round: architecture reviewer, `tickets/in-progress/small-followups-654/design-review-report.md`, ARCH-REV-003 (Pass, about 9).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: one commit per item (plus a follow-up commit for L7, I1 and M), named by its letter (`fix|test|docs|refactor|feat(654-<item>)`), on `codex/small-followups-654` from `f0144263f9` to `9ebe092e82`; evidence `evidence/IMP-01…` in this folder. Every item is fixed, verified already fixed or left with its reason (the handoff's Item Status table).
- Related solution revision IDs: SR-001, SR-002 (R-1…R-5), SR-003 (R-6…R-10).
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002, ARCH-REV-003 (N-2, N-3 taken in).
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-A, REQ-B, REQ-C, REQ-D, REQ-E, REQ-H2, REQ-H3, REQ-H4, REQ-I1, REQ-I2, REQ-I3, REQ-J1, REQ-K1, REQ-K2, REQ-K3, REQ-L1…REQ-L11, REQ-M, REQ-P (two variants only), REQ-Q.
- Implementation delta: see the handoff's Reviewed Behavior Implementation Trace (one row per item, with its commit).
- Changed files or areas: `autobyteus-web` (components, stores, services, localization, probes), `autobyteus-server-ts` (file routes, node access close, Project Task copy, run replay projection, preface dispatch, comments), `autobyteus-ts` (read_file, preface metadata, native memory ingest).
- Local validation and result: the handoff's Checks Run table.
- Next recipient or routing: `get_handoff_rules` → code review (Large / High).
- Remaining limitations or risks: the handoff's Known Risks; P waits for the founder's choice (the Solution Designer shows the screenshots).

### IR-002 — CRR-001 Local Fixes CR-654-01…04

- Triggering role, report path, and round: code reviewer, `tickets/in-progress/small-followups-654/code-review-report.md`, CRR-001 (Fail, 9.3/10).
- Triggering finding IDs: CR-654-01, CR-654-02, CR-654-03, CR-654-04.
- Classification: `Local Fix`.
- Prior authoritative result: IR-001 (`f0144263f9..750b0ed876`).
- Current authoritative result: IR-001 plus `a79aee3bf4`, `e78367852e`, `4bbbcc27cd`, `b5083fd639`.
- Related solution revision IDs: N/A.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: CRR-001.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the four Local Fixes of CRR-001.
- Approved behavior or requirement IDs affected: REQ-L7, REQ-L6, REQ-L9, REQ-P (its probe).
- Implementation delta:
  - CR-654-01 (`e78367852e`): the stopped call's note is the key `workspace.components.progress.ToolActivityItem.interrupted_note` (en, zh-CN); `toolActivityDetailSections(activity, t)` takes the surface's `t`, so the desktop card and the phone detail show the same text in the window's language.
  - CR-654-02 (`4bbbcc27cd`): removed `ClaudeSessionManager.getSessionMessages`, `ClaudeSdkClient.getSessionMessages` and its SDK function name, `ClaudeSessionMessageCache` with its writes and dependency field, `normalizeSessionMessages`, `nowTimestampSeconds` and the projector's `getAssistantOutput`. The manager and client unit tests for them went with them; the session tests keep their event checks (the login-reply case now checks the streamed text equals the reply). The gated integration tests read a session through the SDK (`tests/helpers/claude-session-messages.ts`); the client one drops the read its result check already proves.
  - CR-654-03 (`a79aee3bf4`): the stale comment above `storedSnapshot` removed.
  - CR-654-04 (`b5083fd639`): NP-03 names beta's offered Agents and the node's answer; the cause was a stale case (the built-in Daily Assistant is offered to peers since autobyteus-455); the expectation is the exact set of 4.
- Changed files or areas: `autobyteus-web/utils/activity/toolActivityPresentation.ts`, `ToolActivityItem.vue`, `MobileActivityDetail.vue`, workspace catalogs; the Claude backend session files and SDK client; Claude unit and gated integration tests; `agent-org-containers.ts`; `remote-nodes-page-probe.mjs`; `follow-ups.md`.
- Local validation and result: IMP-24 (typecheck at baseline, Claude unit tests 373 passed, removed names absent); IMP-25 (the whole Nodes probe 14/14); IMP-20 run-5 (MSP-102, MSP-103 Pass); web specs, typecheck, localization audit and guard pass.
- Next recipient or routing: `get_handoff_rules` → code review (Large / High).
- Remaining limitations or risks: the five changed gated live Claude tests could not run on the test vault (they never initialized it and relied on the host's own Claude login; the CLI answers "Not logged in"; the backend-factory suite has a stale builder): FU-006. They were not run on the user's login.

### IR-003 — P after DEC-002: the compact node row only

- Triggering role, report path, and round: Solution Designer, SR-004 (`requirements-doc.md` DEC-002, `solution-revision-record.md`, commit `c02b98554c`): keep (b) compact.
- Triggering finding IDs: N/A.
- Classification: Round 3 completion after the founder's choice (no finding).
- Prior authoritative result: IR-002 (two runnable layouts behind a localStorage switch).
- Current authoritative result: `48e92a5677`.
- Related solution revision IDs: SR-004.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: N/A (CRR-002 passed IR-002).
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: DEC-002 decided.
- Approved behavior or requirement IDs affected: REQ-P.
- Implementation delta: `NodeRow.vue` keeps one wide layout (from 48rem of the Nodes card: who | collaboration and actions, then server | offer); the `nr-columns` rules, the `data-layout` attribute, `nodeRowLayout.ts` and its spec are removed. `remote-nodes-page-probe.mjs` NP-P checks the one layout (smallest and very wide window, three Display sizes, English and Chinese, no sideways scroll); no layout comparison. No other change, no behavior change.
- Changed files or areas: `autobyteus-web/components/settings/nodes/NodeRow.vue`, `nodeRowLayout.ts` (removed), `__tests__/nodeRowLayout.spec.ts` (removed), `tests/e2e/remote-nodes-page-probe.mjs`; evidence IMP-26 (the comparison screenshots of IMP-22 replaced).
- Local validation and result: IMP-26: the whole Nodes probe 14/14 (NP-P all 12 combinations as expected); web typecheck PASS; `components/settings/nodes` specs 69 passed.
- Next recipient or routing: `get_handoff_rules` → code review (Large / High), then API/E2E and delivery.
- Remaining limitations or risks: none new. Delivery refreshes the base (40+ commits ahead; 546 removed `restoreAgentRun` and `agentRunCollaborationMemberProjection`).

## Review notices

- CRR-002 (code reviewer, round 2): `Pass`, 9.5/10. CR-654-01…04 resolved; FU-006 accepted; the package went to /api_e2e_engineer. Report: `code-review-report.md` § Round 2 (commit `03e7a15062`). Informational: no implementation change.
- CRR-005 (code reviewer, round 3, IR-003): `Pass`. Only the compact layout remains; no name of the removed switch is left; `NodeRow.vue` 297 lines. The package went to /api_e2e_engineer. Report: `code-review-report.md` § Round 3 (commit `1a08f954ed`). Informational: no implementation change.
