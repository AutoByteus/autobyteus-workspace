# Merge and release request: autobyteus-961 (Task autobyteus-971)

- Classification: the user's decision on finalization and release, for the delivery engineer of this ticket
- Requested by: the user, 2026-12-26, relayed by `/project_task_manager` in Task autobyteus-971: "I think on the Mac we can merge or release. We can release and then ask the Linux version to do its separate work ... we need to do merge and release. ... Send the release ticket to the same agent team which worked on the computer engine work, and then ask it to release."
- It covers: merging, and one **beta**. It does not cover a stable release

## What goes out

1. **Merge**, after a refresh from the current bases: this repository into `personal`; autobyteus-extensions into `main`; autobyteus-agents into `main`. Branch `codex/autobyteus-961-computer-engine-agent-kit` in all three.
2. **Release**, in this order (`design-spec.md`, Release order):
   1. the extensions' release checks pass on the release job's own Node version;
   2. the next beta after `v1.5.21-beta.15`, as `RELEASE.md` says;
   3. Computer Engine 2.0.0, only when that beta is published with its assets;
   4. its catalog entry. The user knows and accepts what this means (DEC-007): an AutoByteus without contract version 10 can't newly install the engine until a stable release has it; an installed engine keeps working;
   5. the agent package (Agent Package Creator's tick), by the merge into `main` or as that repository's guide says.
3. **Beta notes with a user action** (REQ-008, AC-013), in this order: update the Computer Engine under Settings → Extensions; then tick it on the agents that use computers.

The beta also carries autobyteus-959, and autobyteus-97 if it is in `personal` before the tag.

## Seen in a trial merge on 2026-12-26 (`git merge-tree`, nothing changed)

- autobyteus-extensions and autobyteus-agents: no conflict. The extensions' `main` now has Desktop Control 2.0.1 (autobyteus-94), which our branch does not have.
- `personal`, three conflicts, all small: imports in `process-run-supervisor.ts`; a comment in `extensions-composition.ts`; two cases numbered 80 in `docs/design-cases.md` (ours takes the next free number).
- `build-studio-server.ts` merges to 502 lines and `process-run-supervisor.ts` to a little over 500. The limit is 500.
- Contract version 10 is still free on `personal`: autobyteus-94 added `requires.desktop` without a new version.
- autobyteus-94 and this ticket both change the extension description, manager, composition and server part host. That is where the two sides meet for the rerun.

## Linux

The user decided that the Linux check comes after the release, as separate work of the Linux side (DEC-010). Do not wait for it. `linux-check-request.md` says what the Linux side checks on the released beta: send it to the Task Manager with the version and the tag.

## Report back

For Task autobyteus-971: the version, the merge commits in three repositories, what was published and how it was checked, the follow-ups, and the Linux request. iOS release jobs are sometimes cancelled for lack of a Mac (autobyteus-969) and some iOS tests are flaky (autobyteus-784): rerun and say what happened.

Constraints: the repositories are public, so no real address, computer name or account. Nothing is tested on the user's own nodes or data. autobyteus-843 is not resumed.
