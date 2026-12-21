# Handoff — autobyteus-729, SR-006: AR-007 corrected after ARCH-REV-002 (re-review)

- From: Solution Designer, 2026-12-16
- To: Architecture Reviewer
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop` (not rebased; nothing pushed)
- Classification: `Large` / `High` (unchanged)

## AR-007 (Medium)

I confirmed the finding against the code: `ownerOfRun` (`application-run-owners.ts:23-36`) returns an owner for any lookup, whether the run is live or not.

What changed:
- **Design-spec contract row (`editability`).** A Team is editable live or stopped; it is not editable when it is archived or not found. That is `teamRunModelConfigEditability({ available, archived })`. A live application Team stays locked by the existing `StudioRunModelConfigService.getTeamRunResumeConfig`, through `hasLiveRunOwnership` → `RUN_ACTIVE`. That wrapper is the only reader of the config (`build-studio-server.ts:330`). A stopped application Team stays editable, as it is today.
- **File row for `team-run-history-service.ts`.** There is no application input there now.
- **Design Walk row.** Rewritten, with MP-002 named.
- **Change Sequence step 4.** One new unit: a live ordinary Team is editable, a stopped application Team is editable, and a live application Team is `RUN_ACTIVE`.
- **Investigation notes.** A-54 is corrected.

## Residual notes taken in

- In requirements REQ-015, the spec file name is corrected to `RunSettingsCard.modelMenu.spec.ts`.
- Guidance for Implementation now says to expect a text merge in web `docs/settings.md` at integration with 863, and to recheck AC-023 after it.
- In the probes, watch that a message to a named working member waits during that member's user stop inside the Save. This is intended.

## Records

- `solution-revision-record.md`: SR-006.
- No change to the requirements' behaviour or to approval.
