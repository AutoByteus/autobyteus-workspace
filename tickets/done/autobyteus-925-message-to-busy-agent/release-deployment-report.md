# Delivery / Release / Deployment Report

## Release / Publication / Deployment Scope

Delivery of autobyteus-925 (`task_size=Large`, `architectural_risk=High`, reviewed route): finalization into
`personal`, then one beta release (`DEC-015`). No stable release.

Commit IDs below are the ones after the identity rewrite (`evidence/delivery/commit-id-map.txt`).

## Project Release Guide

- Release guide path and revision: `RELEASE.md`, unchanged between `5e77d09f71` and `8fe116875f`
- Deviations from the guide and why: the beta notes' action step was added after desktop, Android and Docker had
  succeeded, while the iOS rerun still ran (the guide says after all four), because the desktop app was already
  downloadable.
- Proposed guide fixes: `None`

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `3060fe3960`
- Latest tracked remote base checked: `8fe116875f`
- Base advanced since bootstrap or previous refresh: `Yes`. `DR-001` found `5e77d09f71` conflicting; implementation
  merged it (`e765959725`, `IR-008`). The base then moved to `8fe116875f`
- New base commits integrated into the ticket branch: `Yes`, `10b412db47`
- Local checkpoint commit result: `Not needed` (branch committed; only the five untracked build `dist/` folders)
- Integration method: `Merge`
- Integration result: `Completed`. One conflict, `docs/design-cases.md`: the base's cases 70 and 71 stay and this
  ticket's six are renumbered 72 to 77
- Rerun plan for the integrated base commits (`5e77d09f71..8fe116875f`): own = 156 files outside `tickets/`,
  incoming = 81, both = 3 (`GLOSSARY.md`, `autobyteus-web/docs/agent_execution_architecture.md`,
  `docs/design-cases.md`), all documents. No lockfile, schema or `autobyteus-ts` change. The real meeting point is the
  web run stores: autobyteus-69 changed `runHistoryLoadActions`, `runHistoryStoreSupport` and `topLevelRunSources`,
  which this ticket's send and projection code imports. Incoming server source is remote-collaboration settings only.
  Plan: cheap gates; the web specs of those stores and of composer, streaming and run submission; the server build; the
  ticket's send-delivery browser probe and the incoming unlisted-open-run probe. Everything else stands.
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`
- Handoff state current with latest tracked remote base: `Yes`

Results (`evidence/delivery/`, one log each with command, commit, date and load):

| Log | Command | Result |
| --- | --- | --- |
| `DLV-01`, `02` | server and web `typecheck` | exit 0, exit 0 |
| `DLV-03` to `07` | web `codegen:check`, `check:contract-dist`, licensing, artifact hygiene, test catalog | all exit 0 |
| `DLV-08`, `08b` | `check:module-cycles` | `08` exit 2: the check reads committed trees and my docs edit was not committed yet. `08b` after the commit: exit 0 integrated and `--ticket`. Its one review line (the server's cyclic group 433 to 436) is the one code review dispositioned in rounds 1 and 9 |
| `DLV-09`, `10` | web boundary and localization guards | exit 0, exit 0 |
| `DLV-11` | web specs: `stores/__tests__` `agent-runs`, `collaboration`, `run-history`, `teams`, `composer`, `streaming`, `conversation-view`; `services/runSubmission`, `services/agentStreaming`, `components/agentInput` | 82 files, 909 tests passed |
| `DLV-12` | server build | exit 0 |
| `DLV-13` | `tests/e2e/composer/send-delivery-probe.mjs` | 20 of 20 cases `Pass` |
| `DLV-14` | `tests/e2e/run-history/unlisted-open-run-probe.mjs` (autobyteus-69's) | 6 of 6 cases `Pass` |

Release checks run before the merge, on the integrated ticket branch (`3bff3d9da4`):

- Install (`--frozen-lockfile`) and server `prebuild`: exit 0.
- `scripts/release_smoke.py`: all 15 runtime rows `PASS` (Claude, Codex, Grok 2.0.25, Grok 1.x and 2.x real CLI on a
  local model, Antigravity, AutoByteus). The script exited 1 on its `worktree left unchanged` row only, because delivery
  wrote `beta-actions.md` into the worktree while it ran. It runs again on the merged state, the one to be tagged, with
  the worktree left alone; that exit code decides.
- Extensions catalog and applications listing: built-in keys equal the published ones, signed assets present,
  `voice-input` listed, listing `status: verified` (2 entries).
- Desktop signing readiness: exit 0, with a process-only HTTPS rewrite of the SSH alias remote.
- Grok plan headroom before the checks: within the limit.

Gates of the history, over `origin/personal..HEAD`:

- Secret Gate first failed on one finding, a line that commit `09c36185ea` adds to
  `evidence/IMP-70-grok-model-calls.log`: the last 24 characters of a record's UUID printed under `key`. Not a secret. One narrow allowlist entry in
  `.gitleaks.toml` (that file and that shape only, `2984a9ca6f`); the rescan passes.
- Identities: the branch's commits carried the machine's login and name. All 91 were rewritten to neutral
  `@localhost` identities before the first push; trees, dates, messages and parent order are equal.
- Content: the added lines hold no address of this computer or its neighbours and no email of the user. Four evidence
  logs hold this computer's generic host name and network domain; the public base already holds the same names in
  many files (2461, 100 and 173 by term), so nothing new is disclosed and the logs stay as written.
- Pictures: all 123 evidence pictures looked at; isolated test instances with test data only.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: execution report `API-REV-006` (`Pass`, 94%), its Acceptance-Criteria Proof and cases, source
  review `CRR-012`, test-code review `CRR-013`, and the rerun above. Round 6 ran `AC-017` and checks on the first
  merged tree (`J6-CL`, `J6-GK-PRICE`, `L6-CL`, `L6-TEAM`, `E6-STOPWAIT`, `SDD6`) and reused the rest. Paths below are
  under `evidence/api-e2e/`.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001, 004, 011 | `R3/R3-J3-CL-A.md` and its picture 3, `R3/R3-J3-AB-A.md` | From the message box: answer 5.2 s (Claude) and 7.4 s (AutoByteus) after Enter, same turn, command still running, last line reported | `Proven` |
| AC-002 | `J-CL/J-CL-03-message-from-agent.md` | Another agent's message answered in 5.0 s, same turn; the command ran on and its end was reported | `Proven` |
| AC-003 | `R3/R3-J3-{CL,CX,GK,AB}-B.md` | Each 7 of 7: the first command's processes gone in 2.6 to 9.7 s, the adjusted one ran, no Stop, one turn | `Proven` |
| AC-005, 007, 008, 009 | `R2-BAM-suite.log`, `R5/R5-BAM.log`, `BCM-suite.log`, `R2-G-04-grok-versions.log` | 11 of 11 native cases; the Grok orders `ends-first`, `while-writing`, `moved` | `Proven` |
| AC-006 | `J-CL/J-CL-05-second-command-not-started.md` | The second call says "Not started"; it ran only after the answer | `Proven` |
| AC-010 | `J-GK/J-GK-06-stop.md` | Interrupted: no answer, no process; after the move: no answer, the command still ran | `Proven` |
| AC-012, 013 | `E-02-scripted-suites.log`, `R2-G-04-grok-versions.log`, `R3/R3-J3-UC010.md` | 16 of 16 scripted files; Grok 1.x holds the message; real Antigravity 6 of 6 | `Proven` |
| AC-014 (not critical) | `D-01-runtimes-documentation.md` | Documentation read by API/E2E | `Proven` |
| AC-015 | `R3/R3-J3-{TEAM,ORG,PHONE}.md`, `R3/R3-J3-CL-A.md` | 13, 13 and 9 checks pass; Enter in an empty box sends nothing; `DLV-13` passes again on the integrated tree | `Proven` |
| AC-016 | `R5/R5-J3-STOPQ-AGY.md` and picture 2, `R5/R5-J4-TERM.md`, `R5/R5-E4-STOP.log`, `R5/R5-SDD.log`, `R5/R5-SDD-CTL.log` | Real Antigravity: 42 then 99 in order after Stop, agent Idle; Terminate leaves no program and no error; the controls fail as they must | `Proven` |
| AC-017 | `R6/J6-GK-PRICE.md` and its Token tab picture, `R6/J6-GK-STOP.md`, the `G6-FAILED` log | Real Grok account, 19 of 19: Grok named 1 call for 249,525 input tokens, the app counts 2, so the standard price ($0.1841, not $0.3681); 8 calls, $0.60 after reload. Stopped turn 9 of 9. A failed call is not counted | `Proven` |

- Accepted unverified risks: none. Accepted behaviour limits: `DEC-007` (an unread message ends with a stopped turn
  on Claude and Grok 2), `DEC-017` (a message that just misses a Grok 2 turn has no usage; two rare one-too-high
  counts).
- Not tested by anyone: WSL, Linux, Windows, a packaged release, an Org member's Stop in the app, live Claude suites
  `L6-CL-TEAMBG` (broken on the base, `FU-007`) and `L6-CL-LIFECYCLE` (provider account over its limit).
- More evidence requested: `None`
- User check needed: `No`
- Re-verification after later re-integration: `Not needed`; the target did not move before the merge

## Release Decision

- Decision: `Beta`
- Decided by: the user, recorded as `DEC-015` in `requirements-doc.md`: "For this ticket we need a new release, beta
  release. Can you write this in the requirement and then send a message to the delivery engineer."
- What it carries besides this ticket: autobyteus-950 (Nodes page by control), merged after `v1.5.21-beta.10`; its
  "What you need to do" step goes into the notes. Not carried: autobyteus-930 (held for the user's look) and the
  tickets still in progress. The SDK packages are published at the repository's 0.7.0; nothing else is owed.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `token_usage.md` by delivery; thirteen others by implementation

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-925-message-to-busy-agent`: `Yes`, in the commit that adds this report
- Archived ticket path: `tickets/done/autobyteus-925-message-to-busy-agent/`

## Version / Tag / Release Commit

- Release checks on the merged state `f6d8854370`, the one tagged (plus the version line):
  - licensing and artifact hygiene passed; Secret Gate over `v1.5.21-beta.10..HEAD` (120 commits) `PASS`
  - `scripts/release_smoke.py`: exit 0, all 15 rows `PASS`; models `haiku`, `gpt-5.6-luna`, `grok-4.7`
  - signed-in Grok 2.x turn check: 1 passed, 6 skipped by name, one `GROK_RELEASE_TURN` line
  - Grok headroom within the limit before and after; on-demand use did not increase
- Version: `1.5.21-beta.11`, the next free number
- Release commit: `1dd12584ed` (changes only `autobyteus-web/package.json`)
- Tag: `v1.5.21-beta.11`, annotated, on `1dd12584ed`
- Cut with `scripts/desktop-release.sh beta --branch finalize/autobyteus-925-message-to-busy-agent --no-push`, with
  neutral identities and a process-only HTTPS rewrite of the SSH alias remote; commit pushed, then the tag

## Repository Finalization

- Bootstrap context source: `investigation-notes.md`, `solution-handoff.md`
- Ticket branch: `codex/autobyteus-925-message-to-busy-agent`
- Ticket branch commit result: `Completed`, `f875f8cc3f`
- Ticket branch push result: `Completed`; its push ran the Application SDK workflow as a dry run, publish skipped
- Finalization target: `origin` / `personal`
- Target advanced after verification: `No` (`8fe116875f`)
- Merge into target result: `f6d8854370` on `finalize/autobyteus-925-message-to-busy-agent`; second parent is the
  ticket tip and the merge tree equals it; Secret Gate over 93 commits `PASS`
- Push target branch result: `8fe116875f..f6d8854370`, then the release commit `1dd12584ed`
- User's checkout of the target branch (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`): updated to
  `1dd12584ed` by fast-forward, its uncommitted work kept; updated again after this record
- Repository finalization status: `Completed`

## Release / Publication / Deployment

- Applicable: `Yes`, beta
- Method: `Project Release Guide`
- Pipelines on the tag:

| Workflow (run) | Result |
| --- | --- |
| Android APK Release (`51853474163`) | success, attempt 1 |
| Server Docker Release (`51853474279`) | success, attempt 1 |
| Desktop Release (`51853474155`) | success, attempt 2 |
| iOS App Store Connect Release (`51853474185`) | success, attempt 4; uploaded to App Store Connect (TestFlight) at 23:40 UTC |

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Desktop `51853474155` attempt 1, "Build macOS ARM64" (`160312176286`) and "Build macOS Intel x64" (`160312176292`) | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; 0 steps | `gh run rerun --failed` | success on attempt 2 |
| iOS `51853474185` attempt 1, "Build And Test iOS App" | `Platform` | `AddedNodeUITests.testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes` failed after 102 s at lines 29 to 31 (the found row did not show after "Switch node"). The same test passed on beta.9 in 28.7 s and beta.8 in 56.8 s; nothing under `autobyteus-ios/` changed since beta.8 | `gh run rerun --failed` (one rerun, as the guide says when the log does not settle the kind) | build and test passed on attempt 2 |
| iOS `51853474185` attempt 2, "Archive And Upload To App Store Connect" (`160335570666`) | `Platform` | "The job was not acquired by Runner of type hosted even after multiple attempts"; 0 steps, nothing uploaded | `gh run rerun --failed` | failed again on attempt 3 |
| iOS `51853474185` attempt 3, the same upload job (`160341467544`) | `Platform` | the same "not acquired by Runner" message; 0 steps | `gh run rerun --failed` | success on attempt 4 |

- Published artifacts checked: the GitHub release is a pre-release with 30 assets, as beta.10 had; the four
  `latest*.yml` feeds name `1.5.21-beta.11`, list only published files with matching sizes and are newer than the six
  server package files; the Android APK matches its `.sha256`; Docker `autobyteus/autobyteus-server:1.5.21-beta.11`
  (amd64, arm64) is published and `beta` moved to it. The app on this computer then updated to `v1.5.21-beta.11` and
  restarted (platform notice, 22:59 UTC).
- Release notes: GitHub generated notes with autobyteus-950's "What you need to do" step above them
  (`beta-actions.md`). No section from this ticket.
- Release/publication/deployment result: `Completed`; all four workflows succeeded
- Release notes handoff result: `Used`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent`
- Worktree cleanup result: `Completed`
- Worktree prune result: `Completed`
- Local ticket branch cleanup result: `Completed` (ticket and `finalize/` branches)
- Remote branch cleanup result: `Completed` (`git ls-remote --heads` shows none for the ticket)
- Delivery's temp files (`/tmp/dlv925*`): removed after this record

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: no stored data changes for this ticket
- Delivery action required: `None`

## Rollback Criteria

A beta that loses or repeats a message, moves a command that no message waits for, or breaks Stop. Fix forward with
the next beta; no published tag is moved or deleted. Stable users are not affected.

## Notes

- `design-spec.md` lines 353 and 733, noted in `DR-001`, were corrected by the Solution Designer.
- `agy-runtime-stop-recovery-live.e2e.test.ts` is red as committed for reasons the base has too (`FU-018`).

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release complete: `Yes`
- Applicable safe cleanup complete: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: sent right after this record is pushed
