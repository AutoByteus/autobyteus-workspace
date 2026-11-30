# Handoff Summary — small-followups-654 (autobyteus-654)

## Summary Meta

- Ticket: `small-followups-654` (Project Task `autobyteus-654`): the small follow-ups of the base's earlier tickets, merged into one change by the founder's rule.
- Date: `2026-11-30`
- Classification: `task_size: Large`, `architectural_risk: High` (I1 persisted traces read back, K1 a core tool's refusals, H2–H4 the Team stream recovery state machine).
- Route: architecture review (ARCH-REV-001 Fail, 002 Fail, 003 Pass at score 9) → implementation (IR-001 … IR-004) → source review (CRR-001 Fail with four Local Fixes, CRR-002 Pass 9.5/10, CRR-005 Pass for P) → API/E2E (API-REV-001 … 004, 93%) → test-code review (CRR-003 Fail, then CRR-004, CRR-006, CRR-007, CRR-008 Pass) → delivery (DR-001, after two held or rerouted attempts).
- Current Status: `Verified from evidence / finalized on personal; no release` (the commits are in `release-deployment-report.md`).
- Branch: `codex/small-followups-654`, base `origin/personal` @ `0fdf69b620`; merged with `origin/personal` @ `393eb49593` (74 commits) as `e751b8b6bc`, reviewed as an exact union (CRR-007). The last code commit is `3621336e81`.

## Delivery Summary

- **What was done**, one commit per item (the implementation handoff's Item Status table names each):
  - **Tools and files:** K1 `read_file` checks size first, 2 MiB per call, a streamed range with a continuation, `\r\n` kept; J1 a user file's ETag changes on a same-size rewrite within one second; K3 a full disk is named.
  - **Team stream and runs:** H2 a member link during a recovery commit focuses the member; H3 an invalid in-band snapshot enters `reopen_required`; H4 `TEAM_STREAM_RECOVERY_WAIT` is waited for, not counted as a failure; I1 a switch to native AutoByteus shows one "Agent runtime changed" row on reload; L2 an Offline run's tasks end; L9 a stopped Org opens on the phone (`AgentOrgContainers.storedSnapshot` returns no statuses, as the protocol doc says).
  - **Web:** L1 one status-icon owner; L7 an interrupted call is a neutral note; L8 the markdown typographer is off; A blank Font Awesome icons replaced and a guard added; B and K2 Memory page labels and Server Settings descriptions localized; L3 and L10 phone link and viewer; M small text scales with the Display size; P the Nodes page keeps the compact row (DEC-002 (b)); C the voice store split; E, Q, L11 names and comments.
  - **Tests and probes:** I2, I3, L4, L5, L6 (the dead Claude provider and the session reads it left, removed), D (instrumented).
  - **Not done:** F and G (the Task: do not start); J2 and N (dropped, none over 500 lines, DEC-003); H1 (done in 670) and O (already fine).
- **Founder decisions:** DEC-001 (typographer off), DEC-002 (the Nodes row: compact, 2026-11-30), DEC-003 (no split without a crossed limit), DEC-004 (`read_file` refuses whole-file text over 2 MiB).
- **Round history of delivery:** round 1 held the package until DEC-002 was decided and the unchosen layout and its localStorage switch were removed; round 2 found a duplicate phone case ID after the base refresh (this ticket's H4 `MSP-124` against autobyteus-674's) and routed its rename to `MSP-654-1`.
- Docs: from the ticket `run_history.md` (L6); at delivery `remote_access.md` (server), `tool_schema_and_configuration.md`, web `agent_execution_architecture.md`, `settings.md`, `content_rendering.md`, `remote_access.md`, and `run_events.md` (`docs-sync-report.md`).

## Verification Summary

- Verified from evidence by delivery. No user check is needed. Every item with a stated verification method has it met, with two named exceptions that are not accepted-risk decisions (below): REQ-D and REQ-L9.
- Key evidence (under `evidence/` unless named):
  - K1: `API/API-01-read-file-rf-01.log`, `API-01-RF-01.json` and my rerun `DEL-post-integration/DEL-04-RF-01-receipt.json`: a real agent turn on the built server reads a 5.2 MiB log; the whole read is refused ("is 5.2 MiB (5460000 bytes), too large to read whole. Read it in parts with start_line and end_line …"); parts of 2097147, 2097179 and 1674722 bytes; lines 1 … 60000 once each, in order; a CRLF file keeps `\r\n`.
  - I1: `API/API-02-runtime-switch.log` and its JSON: RSW-02 Pass, `prefaceSent: true`; `liveMarkerCount 1, livePrefaceRows 0, markerCount 1, prefaceRows 0` after the reload.
  - H4: `API/API-15-h4-on-merge.log` (on the merged branch): MSP-119, MSP-120 and MSP-654-1 Pass; `IMP-10-h2-h4-team-recovery.log`: the H2, H3 and H4 specs, each with a control that fails when its fix is disabled; 60 H4 specs pass on the merge.
  - J1: `API/API-07-node-files.log` (`Tests 6 passed`; the control with the base's version form fails with `expected 304 to be 200`) and `API/API-03-04-msp-39-124/`: a same-size rewrite within one second shows in the desktop viewer and the phone in 558 and 557 ms.
  - P: `API/API-13-nodes-probe/` (the compact row at 12 sizes, fonts and languages, `sideways: false` each), the Nodes probe 14/14; I read `P-compact-very-wide-default-en.png`: the switch and the delete icon sit at the right end, in line with the switches above.
  - Whole suites by API/E2E (before the final merge): server unit 9299, web 6386, whole server E2E 576 passed with the J1 test rewritten, the whole phone probe 116 of 119, a fresh-clone desktop build (`build exit 0`, `node-pty` spawn probe ok).
- Integrated state (`evidence/DEL-post-integration/`, HEAD `87052bc3b1`, the base unchanged since the merge): install, `codegen:check`, both typechecks at baseline (server 971/298, web 85/35); the case-ID guard spec 4/4 (the round-2 duplicate is fixed); server rebuilt, then RF-01 and the node-files E2E pass; the three web guards pass; targeted unit runs pass (autobyteus-ts file tools 109; server run-history, api, node-files, Claude backend, agent-memory, runtime-management and architecture 1544; web recovery, status, background tasks, nodes, progress, markdown 525). `MSP-654-1` and `MSP-119/120` were rerun on the merged branch by API/E2E (API-REV-004), not by me.
- Final confidence 93%, no category below 92%. The 95% team default is missed, for the reasons API/E2E gives: H2 and H3 cannot be driven end to end without a product hook, and the whole phone probe keeps two known red cases.
- Secret Gate PASS; artifact hygiene and licensing PASS.

## Residual Risks For The User

- **REQ-D is not met, and no decision covers it.** PT-E2E-017's cause was not found: it did not reproduce in 6 runs (5 under a load average of 340–450). Only instrumentation was added, and the 10 s wait stays; the probe records the cause if it recurs. I recorded it as FU-009 so it is not lost.
- **REQ-L9 is partly met, as the design allows** ("a product defect too large for this Task becomes a follow-up, named"). The stopped Org (MSP-17, -58, -65) is fixed and proven on both surfaces. MSP-82 and MSP-87 stay red because of FU-003 (urgent: an Organization started by a message from its own open view shows nothing live until reopened), and MSP-105 failed once from a base race (FU-007; it passes alone).
- **H2's real commit window is not driven end to end** (it lasts milliseconds; a click cannot be placed in it without a product hook). The specs, with failing controls, prove it; this is the requirement's stated method ("spec").
- **The live Claude integration suites cannot run on the test vault** (FU-006), so CR-654-02's reworked session reads are type-checked only.
- **Environment, not this change:** `languageDetector.spec.ts` times out on Monaco's import under load (FU-008); the terminal PTY test failed only when `HOME` sat under macOS's `/tmp` symlink.
- **Visible changes to know:** the conversation's failed tool card now shows the Activity panel's x-circle (was exclamation-circle) and a denied card its no-symbol (L1).

## Follow-ups

`follow-ups.md`: FU-002 (PT-E2E-008's Refresh error clears under heavy load), FU-003 (urgent), FU-005 (the add-node form squeezes at Extra Large Chinese), FU-006, FU-007 (a member tap can do nothing while the history sync mounts the same Team; predates this ticket), FU-008, and FU-009 (mine: REQ-D). FU-001 and FU-004 were resolved in this ticket. The Solution Designer sends them.

## Release

- No release. Not asked for, and RELEASE.md's default is no release. `release-notes.md` holds the user-facing notes for whichever release includes this change.
