# Handoff Summary — autobyteus-204: retire the old data migrations

## What Changed

- The 72 data migrations v1.5.14 shipped are gone, with the code, tests and fixtures only they used. Ten migrations stay, in their released order.
- Node identity, Memory Sync, custom providers and Projects no longer have a "waiting for its data migration" state.
- **v1.5.14 is now the oldest version that updates directly.** Older data is opened once with v1.5.21, then updated. `RELEASE.md`, the data migration guideline and `release-notes.md` say so.
- Also in scope: the two red Team cases of the context-file end-to-end test (REQ-007) and the short-folders upgrade test against v1.5.15-beta.11 (AC-004).
- Size outside `tickets/`: 628 files, +1,170 / -76,394.

## State

- Task size `Large`, architectural risk `High`, reviewed route: architecture review Pass (ARCH-REV-002), source review Pass (CRR-002, 10/10), API/E2E Pass (API-REV-001, 96%), test-code review Pass (CRR-003).
- Integrated with `origin/personal` `9b4e5689df` (documents only, no new migration); cheap gates pass on the merged commit.
- Verification: from the evidence. All nine acceptance criteria are proven; no user check is needed (table in `release-deployment-report.md`).
- Release: none. The requirements put a release out of scope; `release-notes.md` is ready for the next one.

## Delivery Report Items Asked For

### Does this ticket make autobyteus-708 Round 2 unnecessary?

**Only partly** (`investigation-notes.md`, "FU-004 and autobyteus-708 Round 2"):

- The known cause of the interrupted upgrade goes: neither migration involved exists any more.
- The runner rule Round 2 changes stays; it could only matter for the ten kept migrations or new ones, and no such pair is known.
- **Damage already on disk stays.** An install at v1.5.14 or later can hold old attachment links (Team members, moved task runs, delegated runs of Org members) that do not open in the history; the files are still on disk. This ticket neither causes nor repairs that.
- Round 2 as built cannot be merged after this ticket: its predecessors, tests and prerequisites name removed migrations, and its ID `20261222` sits before the released `20261223`.
- Whether to repair the broken links is a product decision; it would need Round 2 reworked to only that repair.

The worktrees `context-file-cases-708` and `context-file-cases-708-delivery` were not touched and are not to be deleted.

### autobyteus-978

It waits for this merge. Its plan for the merge order is in `investigation-notes.md`, "Short-folders upgrade test and autobyteus-978": the deletions here stand where it changed a deleted file, both changes to the short-folders test are kept, and `AppDataCapability` ends with three values.

## Remaining Risk And Limits

- The packaged desktop app was not installed over an older one, and no data from long real use was tried.
- A removed migration that had failed on a node at v1.5.14 or later is not retried any more; v1.5.21 still offers the retry. For a failed `20260819_token_usage_run_records_v1`, token usage history shows as ready while its old usage stays uncounted.
- A newer app or peer that connects to an older node which still holds its identity back no longer gets the specific cause.
- A peer paired on v1.5.14 needs "Pair again" after the update. That comes from a kept migration already released in v1.5.21.
- The new upgrade test needs a built v1.5.14, so no default run includes it. The v1.5.21 path (AC-007) and the standalone host (AC-002) were proven by one-time probes.
- Not run: the live computer-desktop test (needs its gate and computer Docker images); two remote-delegation cases that need a live Codex; live-provider suites; Linux, Windows, Android and Docker builds, signing and notarization.

## Follow-Ups For The Solution Designer To Send

`follow-ups.md`: FU-001, FU-002, FU-003, FU-005, FU-006, FU-007. FU-004 became REQ-007 of this ticket. None is urgent.
