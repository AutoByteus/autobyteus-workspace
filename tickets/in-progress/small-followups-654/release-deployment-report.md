# Delivery / Release / Deployment Report — small-followups-654 (autobyteus-654)

Status of this document: **delivery is on hold** (round 1) for the founder's decision DEC-002. It records the check made and the routing; the base refresh, docs sync, verification, finalization and cleanup are done when the package returns.

## Release / Publication / Deployment Scope

- Ticket `small-followups-654` (Project Task `autobyteus-654`), `task_size: Large`, `architectural_risk: High`, reviewed route (source review CRR-002 Pass 9.5/10, API/E2E API-REV-002 Pass 93%, test-code review CRR-004 Pass).
- Scope: base refresh, docs sync, verification from evidence, finalization onto `personal`, archive, cleanup. No release has been asked for.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` @ `445f5f2c9f`.
- Deviations from the guide and why: `None` so far.

## Why Delivery Is On Hold

- Classification: `Requirement Gap` (an open founder decision the requirements name: DEC-002, "Needs user"); recommended recipient `/solution_designer`.
- What is open: item P, the Nodes page row layout (`REQ-P`, `DEC-002`). The branch holds **two runnable layouts** of a node row (`components/settings/nodes/NodeRow.vue`: `nr-columns`, `nr-compact` from 48rem of the card) and a **localStorage decision switch** (`autobyteus-web/components/settings/nodes/nodeRowLayout.ts`: `localStorage['autobyteus.nodes.rowLayout'] = 'compact'` shows the compact grid, anything else the three columns), built only so the founder can look at both. The design says "the chosen one is kept and the other removed" (`design-spec.md`), and the implementation handoff says `nodeRowLayout.ts` and the layout not chosen are removed after DEC-002.
- Why it blocks delivery: the code review recorded it as a delivery condition, not a finding: C-08 in `code-review-report.md`: "By design. The chosen layout is kept and the switch and the other layout removed before delivery". Finalizing now would put a decision switch and an unchosen layout on `personal` (dead code, `DESIGN.md`/Core Principle 7), and the node rows would show the default layout nobody chose. The code review passed without that removal, so the removal is also code no reviewer has seen.
- Needed, in order: (1) the Solution Designer shows the founder the screenshots (`evidence/IMP-22-p-node-row-layouts.log` and its 24 screenshots, the implementation's IMP-22) and records his choice; (2) the implementation engineer keeps the chosen layout and removes `nodeRowLayout.ts`, the other layout and their probe cases (`remote-nodes-page-probe.mjs` NP-P); (3) the reviewers re-check that change as they decide; (4) the package returns to delivery.
- What delivery did meanwhile: nothing is merged or pushed. I checked the base without touching the worktree (`git merge-tree`): `origin/personal` is 40 commits ahead (445f5f2c9f) and merges cleanly into the branch today (one file changed by both sides, `autobyteus-web/tests/e2e/mobile-shell-probe.mjs`, merges automatically). The base will move again before the package returns, so delivery refreshes it then.
- The architecture reviewer's two files (`design-review-report.md`, `architecture-review-revision-record.md`) stay uncommitted until delivery's checkpoint commit, as the code reviewer asked.

## Notes For The Base Refresh (from the Solution Designer, 2026-11-30)

- autobyteus-546 Round B (on `origin/personal` since `0c7f18de9d`) removed the test-only GraphQL fields `restoreAgentRun` and `agentRunCollaborationMemberProjection`; new calls use `autobyteus-server-ts/tests/e2e/helpers/restore-agent-run.ts` (`AgentRunService.restoreAgentRun` stays). It also renamed the phone probe case IDs to `MSP-<ticket>-<n>` and fixed the stale delegated-copies probes.
- Checked without touching the worktree (`git merge-tree` of `c881cfdcde` with `0c7f18de9d`): the merge has no textual conflict. None of this ticket's own added lines call a removed field. In the merged result `mobile-shell-probe.mjs` has no use of `agentRunCollaborationMemberProjection`, and `claude-agent-run-backend-factory.integration.test.ts` only uses its own local `restoreAgentRun` helper (not the GraphQL field); no test in the merged tree still calls a removed field.
- To check after the real merge: (1) both typechecks and a rerun of the probe cases this ticket changed, since a renamed case ID can collide with or hide one of this ticket's cases (L4, L9, L10, H4 `MSP-124`, J1 `MSP-39`, and RSW-02); a case that still uses the old ID scheme, or a failing call to a removed field, is a merge correction for implementation; (2) that the scan in `test-maintenance-546-roundB-20261130/.../other-worktrees-using-removed-fields.txt` (654: 43 files, mostly base files the merge updates) has no file left that 654 owns.

## Final Status

- Verification complete: `No` (not started; held)
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: `Yes` (none requested)
- Applicable safe cleanup complete or not required: `No`
- Unresolved blocker: DEC-002 and the removal it requires
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No`
