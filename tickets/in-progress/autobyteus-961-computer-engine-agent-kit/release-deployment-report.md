# Delivery / Release / Deployment Report: autobyteus-961

## Release / Publication / Deployment Scope

Merge into `personal`, autobyteus-extensions `main` and autobyteus-agents `main`; then one beta after
`v1.5.21-beta.15`, Computer Engine 2.0.0, its catalog entry and the agent package (`release-request.md`).
No stable release. `task_size` Large, `architectural_risk` High, reviewed route.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at `origin/personal` `611f31392b`; autobyteus-extensions `RELEASE.md` at `5395d69`
- Deviations from the guide and why: none so far
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: not written yet (the server branch is not integrated)
- Handoff summary status: `Blocked`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `a7fef927d4` (`origin/personal`)
- Latest tracked remote base reference checked: `611f31392b`, fetched 2026-12-26
- Base advanced: `Yes`, 74 commits
- Server branch: **not merged**. `git merge-tree` shows conflicts in six files; the worktree was not changed.
- Extensions branch: `origin/main` `5395d69` merged, no conflict, head `27a54b9`
- Agents branch: `origin/main` `c083f6b` merged, no conflict, head `211cbe3`
- Integration result: `Blocked` (server)
- Post-integration verification result: `Blocked` (server). Extensions `27a54b9`, fresh clone, Node 22.24.0 (the
  release job's, run `51954406837`): `npm test` 267 pass, 0 fail, 1 skipped; `node scripts/pack.mjs computer-engine
  --expect-version 2.0.0` packs. `computer-engine/` is unchanged from the tree API/E2E validated.
- Delivery edits started only after integrated state was current: no delivery edit yet, only this round's records

### Conflicts and what to keep (from `api-e2e-test-review-report.md`, "Notes For Delivery")

| File | Keep |
| --- | --- |
| `claude-session-bootstrapper.ts`, `codex-thread-bootstrapper.ts` | Both: the ticket's second argument `profileKindOf(runContext.config)` and `personal`'s `await` before `resolveRuntimeAgentToolExposure` (without the argument AC-006 is lost) |
| `agent-execution/runtime/process-run-supervisor.ts` | `personal`'s imports, without `AgentRunExecutionProfileKind` |
| `compositions/extensions-composition.ts` | Both sentences of the comment |
| `tests/unit/.../application-agent-tool.test.ts` | The ticket's case and assertions, with `await` before each `composed(...)` |
| `docs/design-cases.md` | Both cases; the ticket's Case 80 takes the next free number |

`application-runtime-definition-validator.ts` merges by itself (autobyteus-965 warned of it). The Solution Designer
checked the merged text; confirm it by the type check and the validator's unit tests. No file needs a split.

### Rerun plan for the server merge

| Group | What |
| --- | --- |
| 1. Whole-tree checks | As `TESTING.md` says: type checks, server build, test catalog check, module cycles |
| 2. Files resolved by hand | Unit tests of the Claude and Codex bootstrappers, the process run supervisor, the extensions composition, `application-agent-tool.test.ts` |
| 3. Ticket's tests the base reached | Unit tests of the runtime backends, MCP catalog, `skills`, `extensions` and the application runtime definition validator; `extension-agent-kit-application-runs` and `extension-agent-kit-built-server` on the merged build |
| 4. Incoming tests that reach ticket code | autobyteus-965's own E2E; others as the files changed on both sides require (autobyteus-959, autobyteus-94) |

Stands: extensions `npm test` and pack (above). For API/E2E's own plan, where the merge meets the extension
description, manager, composition or server part host: `EXT-01`, `DC-01`, `ENG-01`, `REU-04`, `REU-05`, `APP-01`,
`UPG-02/03` (its execution report).

## Verification

- Evidence judged: `Sufficient` for the validated trees (server source `a59c485884`, extensions `1d26e8f`, agents
  `650d4a4`); to be judged again on the merged state
- Opened by delivery: the execution report; the text evidence for UPG-01, UPG-03, UPG-04, APP-01, DESK-01, LIVE-03,
  IMP-03, IMP-04, IMP-05; all 27 screenshots (no real account, computer name or address in them)

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | APP-01 notices and pictures, LIVE-01 | 5 tools and 1 skill in editor and agent page; untick removes, re-tick restores | Proven |
| AC-002 | APP-01 picker picture | No computer tool in the pickers | Proven |
| AC-003 | LIVE-03 answers and declarations | Same fields and codes; one worded difference, allowed by REQ-002 | Proven |
| AC-004 | REU-02, LIVE-03 (report) | JSON-as-text accepted | Proven |
| AC-005 | DESK-01 | Temporary computer in the page; named and user computers refused `COMPUTER_NOT_YOURS` | Proven |
| AC-006 | IMP-05 log 4/4; the test's cases EAA-01..04 | Own agent, team member, started user agent, user's own run | Proven |
| AC-007 | UPG-01, UPG-04 and pictures | Record fields `same`, `kept-961`/`shared-961`, login kept | Proven on Mac; Linux `Accepted Risk (DEC-010)` |
| AC-008 | UPG-03 and pictures | No computer tools at engine 1.0.0, Update offered, screen and tab work | Proven |
| AC-009 | UPG-02 pictures | `2.0.0 needs a newer AutoByteus`; 1.0.0 still runs | Proven |
| AC-010 | LIVE-01, LIVE-02 (report) | Named computer stopped, temporary destroyed | Proven |
| AC-011 | UPG-05 pictures | `Open computer` and the tab on old and new conversations | Proven |
| AC-012 | UPG-01, UPG-04 | Agent Package Creator has the tools on both versions | Proven |
| AC-013 | - | `release-notes.md` not written yet | Delivery's, open |

- More evidence requested: none
- User check needed: `No`

## Release Decision

- Decision: `Beta`, plus Computer Engine 2.0.0, its catalog entry and the agent package
- Decided by: the user, 2026-12-26 (`release-request.md`; DEC-007, DEC-010)

## Repository Finalization / Release / Cleanup

Not started. Nothing is pushed, tagged or published.

## Checks Already Run For The Push

- Secret Gate and privacy check on the three ticket branches: no secret; no computer name, address or personal mail.
  The privacy check failed only on commit identities: six server commits and one extensions commit, rewritten
  (`evidence/DEL-commit-id-map.txt`). Both run again before the first push.

## Escalation / Reroute

- Classification: `Local Fix` (merge resolution in source and test files)
- Recommended recipient: `/implementation_engineer`
- Why final handoff could not complete: the server branch cannot be brought to the current `personal` without
  resolving source conflicts, which is not a delivery edit

## Final Status

- Verification complete: `No` (the merged state is open)
- Repository finalization complete: `No`
- Release complete: `No`
- Cleanup complete: `No`
- Unresolved blocker: the six merge conflicts
- Successful terminal package eligible for return: `No`
