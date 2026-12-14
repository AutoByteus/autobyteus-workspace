# Solution Designer Handoff: Architecture Review (Round 2)

- Ticket: Project Task `autobyteus-344` (project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`
- Outcome: Architecture Design Complete, `SR-003`, the revision after ARCH-REV-001. Task size `Large`, architectural risk `High` (confirmed by the review)
- Route: independent architecture review, round 2
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-344-harnesses-on-every-node`, branch `codex/autobyteus-344-harnesses-on-every-node`; base `origin/personal` at `76002e753d`; finalization target `origin/personal`. Not pushed
- Ticket folder: `tickets/in-progress/autobyteus-344-harnesses-on-every-node/`

## Approvals

- Requirements: approved by the founder, 2026-12-14 (SR-001). SR-003 changes no requirement.
- Design direction: approved by the founder at SR-002 ("That's great … sent for architecture review kick off it"). SR-003 corrects how it is built and keeps every behavior he was shown.

## What changed for each finding (details in `solution-revision-record.md` SR-003 and `design-spec.md`)

| Finding | Where in the design |
| --- | --- |
| AR-001 | C-11 (skipped-version rule), DS-005 walk after a rollback and after "Use previous version" |
| AR-002 | C-10 (port, `RuntimeInstallOperation`, `RuntimeInstallOutcome`); DS-003; Ownership pass 3; `revertFailedSwitch` removed |
| AR-003 | DS-008 (copies-changed event: payload, owner, before-listener behavior); DS-009 (the one row-visible install path); DS-002 installs nothing |
| AR-004 | C-2 (no schema version; tolerant reader, exact writer) |
| AR-005 | C-1, C-3 removed, C-5 (entry and runner), C-6 (private Node lifecycle); walk "UC-009 in-place update with a new Node pin" |
| AR-006 | DS-002 steps 2–3; walk "UC-006 after UC-009" |
| AR-007 | Identities, invariants and lifecycle: what holds about running agents |
| AR-008 | "agent runtime" throughout; Terminology entries go into `GLOSSARY.md` (file mapping); naming check |
| AR-009 | `persistence/file/atomic-text-sync.ts` (`writeAtomicTextSync`); `writeAtomicJsonSync` uses it |
| AR-010 | `:328-359`, `:273-305` in the design and F-16 |

The new evidence row is F-21 in the investigation notes. FU-003 (your follow-up) is kept and not extended. The residual suggestion about the lighter `antigravityManifestUrl` import is recorded in the reuse check as a residual note.

## Open items left to implementation and validation

- U-02: a full dsh 0.3.0-rc.1 agent run needs a test key, isolated, and only after asking the founder.
- U-05: confirm agy's `AGY_CLI_DISABLE_AUTO_UPDATE` by running it.
- Follow-ups FU-001…FU-003 in `follow-ups.md`; I send them when the ticket leaves the team.

## Constraints that carry forward

- Tests only on isolated nodes with test data, never the founder's Docker nodes, containers or volumes.
- No keys in files, chat or logs.
- No release, tag or image publication without his word.
