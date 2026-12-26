# Handoff Summary — autobyteus-965: tools set on a Team are given to every member

## Delivered

- An Agent Team has `toolNames`. Every member of a run of that Team gets them on top of its own, on every runtime and
  wherever the Team runs; running members follow a change and are told.
- The Team's create and edit form has a Tools section with the agent's picker; the Team page has a Tools card.
- For a Team from a package, the choice is a personal setting: kept across package updates and resettable.
- Also fixed: Enter in a text field of the agent form no longer adds a whole group of tools.

## Classification And Route

- `task_size=Medium`, `architectural_risk=High`; reviewed route: architecture review (ARCH-REV-002), source review
  (CRR-001), API/E2E (API-REV-001), test-code review (CRR-002).

## Integration

- Base merged by delivery: `origin/personal` `88bad7cab8` (autobyteus-959 and autobyteus-94 records), merge
  `80e63cff87`, no conflict.
- Post-merge checks: all pass (typechecks, `codegen:check`, repository gates, 12 unit and integration files, 8 server
  end-to-end files); plan and counts in `release-deployment-report.md`, "Rerun plan".

## Verification

- From the evidence: AC-001 to AC-009 proven, API/E2E final confidence 96%. No user check needed; no accepted
  unverified risk.
- Not tested: a real model choosing a tool (models were scripted), signed-in accounts, Windows and Linux, a
  delegated Team on another node.

## Final State

- Merged into `personal` as `2a29af3585`; your checkout is updated. Ticket worktree and branches removed.

## Release

- **No release.** The user's rule for this Task: no release without his word. `release-notes.md` is ready for the
  next one.
- For whoever releases it: nodes on another computer or in Docker have to be updated with the desktop app, because a
  newer app's Team list query asks for a field an older node does not have (from the query; not run against an older
  node).

## Known Limits And Follow-Ups

- A run an application starts takes a tool change at its next run (FU-004). Claude Code may still list a removed tool
  until its session ends, but the call is refused (FU-005).
- Open rows: `follow-ups.md` (FU-001, FU-002, FU-004 to FU-007; FU-003 already sent). None is urgent.
- autobyteus-961 is likely to conflict in `application-runtime-definition-validator.ts` when it is merged after this.

## Commit Identities

- Delivery rewrote the ticket commits' author and committer to `<role>@localhost` before the first push (four carried
  this computer's name). Trees, dates and messages are unchanged; old-to-new ids in `evidence/DEL-commit-id-map.txt`.
