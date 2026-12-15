# Delivery / Release / Deployment Report: autobyteus-801 Computer Engine publication

Delivery Engineer, 2026-12-15. Request: `handoff-release-request.md` (Release Requested by the Solution Designer, relaying the founder's word through the PM).

## Release / Publication / Deployment Scope

Published, in `AutoByteus/autobyteus-extensions`:

1. the extension package **`computer-engine-v1.0.0`** (`computer-engine` 1.0.0, contract v4, `provides: computer-engine`, `offeredOn: every-node`, platforms `darwin-arm64` and `linux-x64`), and
2. its **signed catalog entry** (the catalog went from 3 to 4 entries).

Then a live post-release check of the published extension on the Apple silicon Mac (Phase B, the merged autobyteus-805): `phase-b-test-report.md`.

Not in scope and not done (the founder authorized nothing else): no desktop or app release, no other extension, no update of anyone's nodes, no change to the catalog key. The desktop beta of team 843 was not touched. The founder's live app, Docker Desktop and his VM were not touched.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal` at `95ab764bdb` (section "AutoByteus Extensions", with "Extensions catalog check", "Secret Gate", "Triage every pipeline failure first" and "Finalization Target"); the extensions repository's `README.md` ("Releasing", "Computer Engine") at `7912672`.
- Deviations from the guide and why: `None`. The order was package, assets verified, catalog entry, *Release the catalog*, verification. The catalog private key was never read or handled; only the repository's workflow used it.
- Proposed guide fixes, and whether the user agreed: **one additive rule written into `RELEASE.md`** under "AutoByteus Extensions" (verify each extensions release from its public URLs, and expect up to about two minutes of GitHub edge delay for the catalog; evidence `evidence/phase-a/public-url-propagation.txt`). No existing rule was changed. It is open to the founder's review like any `RELEASE.md` change. Two proposals for the extensions repository went to follow-ups instead (FU-801-03, FU-801-04).

## Handoff Summary

- Handoff summary artifact: not applicable to a release request (no ticket branch, no product change). This report and `phase-b-test-report.md` are the hand-off.
- Handoff summary status: `Updated` (this report)
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002`
- Notes: `follow-ups.md` records FU-801-01 through FU-801-07 sent by the Solution Designer to `/project_task_manager` on 2026-12-15.

## DR-002 — Live Mac verification, 2026-12-15

**The published engine worked on the tested Apple silicon account.** [API/E2E](api-e2e/api-e2e-execution-coverage-report.md) assessed confidence at 95% for this scope. The suites used the verified 1.0.0 files with local test-signed catalogs on a v1.5.17 build; DR-001 remains the public catalog and released app check. This supplements the original Phase B report without changing the release.

- **Real Claude agent:** cold `create_computer` returned after 138.747 s without a 60 s timeout. The agent ran `hostname` (exit 0), reported the matching guest hostname and removed that computer. Both temporary Vitest probes failed, the second on reply extraction. The independent [journal](api-e2e/evidence/agent-answer.txt) and [transcript check](api-e2e/evidence/check-agent.txt) establish the result, not a passing harness.
- **Suites:** Delivery’s CEL-01…13 + QR-001 passed 14/14 before transfer; API/E2E reused the logs and recorded 20 additional passes across PLC, MIG, RDC, DSK and RLY. Stock SKL was **not green**: SKL-01 omitted `missing: false` from its expected response after 792 (`b760e354e7`), so dependent setup failed. With [only that expectation corrected](api-e2e/evidence/probes/expectation.diff), the diagnostic copy [passed 12/12](api-e2e/evidence/SKLcheck/run.txt). No test or product fix here (FU-801-07).
- **Limits and cleanup:** guest control via RFB worked; native-window computer-use and a clean-account install remain unproven. [API/E2E cleanup](api-e2e/evidence/cleanup.txt) and [CEL cleanup](api-e2e/evidence/delivery-cel/CEL-cleanup.json) show no test VM process or disk left. Delivery matched all 18 copied CEL files to the originals, then removed `/private/tmp/w801` and `/private/tmp/ab801s`.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `4e0cf3e49e` (records worktree); extensions `origin/main` `79126723dc07a0b046d60f6c78016b5c2664f30b`.
- Latest tracked remote base reference checked: records `origin/personal` `95ab764bdb` (fetched 2026-12-15 at the end of the run); extensions `origin/main` `79126723dc07` before my catalog merge, `0b81a634335f` after it (checked again after the merge: no one else moved it).
- Base advanced since bootstrap or previous refresh: `Yes` for records (12 commits of other tickets); `No` for extensions before the release.
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`docs(801): Phase A and B evidence, test report and follow-ups …`)
- Integration method: `Rebase` (the four commits were local and unpushed)
- Integration result: `Completed`
- Rerun plan for the integrated base commits: `Not needed`. The 12 base commits are other tickets' records and code on `personal`; none touches `RELEASE.md` or this ticket, and none touches the extensions repository or the released v1.5.17 app that Phase A and B used. Nothing in my change is built or tested from the records branch.
- Post-integration verification result: `Passed` (the rebase had no conflicts; `RELEASE.md` is the same on both sides apart from my added bullet)
- Delivery edits started only after integrated state was current: `Yes` (the `RELEASE.md` edit was made after the rebase)
- Handoff state current with latest tracked remote base: `Yes`
- Blocker (if applicable): `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: the Phase A files in `evidence/phase-a/` (re-run against the live public URLs after the release) and the Phase B files in `evidence/phase-b/`; the Task's "done when" (publication and listing verified, test results and cleanup reported, bugs handed off).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| A.1 package released | tag `computer-engine-v1.0.0` (annotated, tag object `1f5ad56234cb…`) on `79126723dc07`; *Release an extension* run **49585611780**; `evidence/phase-a/01-package-release.txt` | `npm test` 123 of 123 before tagging; the run succeeded in 21 s (Test, Pack, Publish all green) | `Proven` |
| A.2 package assets | `computer-engine-1.0.0.tar.gz` 16,326 bytes SHA-256 `8e2708aa27016ce9d91f8ebd70d36b21330729352049d1c591c4828b249800d9`; `.sha256` 95 bytes; same file | SHA-256 equals the `.sha256`; packed `extension.json`, `server/index.mjs`, `ui/index.html` equal `origin/main` and the tag. The local pack differed by one byte (the gzip OS header byte, 0x13 on this Mac, 0x03 on the runner); the decompressed tar is identical (`632b8613…21b9`) | `Proven` |
| A.3 catalog entry | commit `68b9516`, merged `--no-ff` as **`0b81a634335fd532a1d28be531ffb9a090782a64`** (parents `7912672` and `68b9516`); `evidence/phase-a/02-catalog-entry.txt` | `catalog.json` +21 lines, 0 deletions; `check-catalog` passed for 4 entries; gitleaks 8.30.1 with the workspace config found no leak; the three old entries deep-equal the pre-release live catalog | `Proven` |
| A.4 catalog released | *Release the catalog* run **49586173619** (workflow_dispatch on `0b81a63`); `03-catalog-release-and-verification.txt` | succeeded in 35 s; every listed package checked, signed, published | `Proven` |
| A.5 signature and entries | public `extensions-catalog.json` 5,208 bytes SHA-256 `308888855e49eee139c136e52ec79a3ceccc558f6370fe1c9e9f4a3272939cce`; `.sig` 88 bytes | Ed25519 verifies with the repository's `catalog-public-key.pem` and with the key built into v1.5.17 (byte-identical, fingerprint `SHA256:75d4d2f80ed35374e7956d736aed66111e3eac76b911eb2367428a27dc64ad4c`); one appended byte makes it fail; 4 entries | `Proven` |
| A.6 visibility on v1.5.17 | `phase-b/02-card-before-install.json` and `.png` | the released app, with its built-in key and no catalog override, shows "Computer Engine 1.0.0 · Not installed", Install enabled, text as in the test report | `Proven` |
| B install to On | `03-install.json`, `22-reinstall.json`, `24-install-phase-durations.txt` | 154.3 s and 155.0 s; the node verified the package against the signed list; no prompt | `Proven` (this account only) |
| B startup of the real VM, computer creation and use | `08-*`, `10-*` | Lima 2.3.1 with vz, Docker 29.10.2, Ubuntu guest; Chromium 156 answers; a file written in the computer is on the Mac | `Proven` |
| B time to ready | `08-*`, `11-*`, `16-*`, `23-*` | first computer 134.1 s and 132.8 s (image pull 118 and 127 s); second 2.27 s; warm start 10.7 s | `Proven` (card path, see below) |
| B folder sharing | `13-folder-sharing.txt` | AutoByteus-Shared shared read only: readable, write refused, nothing on the Mac | `Proven` for the shared root; the native "Add folder" picker `Not Proven` (not used) |
| B stop and restart, Off and On, Remove, reinstall | `14-*` to `23-*`, `25-*` | all as documented; Remove 1.42 s; quit with a computer running left no process | `Proven` |
| B cleanup | `27-final-cleanup-check.txt` | no `limactl`, no instance, no data root, no `~/.lima`, no `~/AutoByteus-Shared` | `Proven` |
| B the live E2E suites named in the Task | `api-e2e/api-e2e-execution-coverage-report.md` | Mac suites and exceptions above | Sufficient for the requested scope; stock SKL failure FU-801-07 |
| B the agent tool `create_computer` path | `api-e2e/evidence/agent.jsonl`, `agent-answer.txt` | cold create, command and removal on the same ID | `Proven` for this Claude client (FU-801-06) |
| Clean-account install | none | the existing account is not proof of a clean-account install | `Not Proven`: stated, not tested |
| Windows and Linux installs of the published package | none | Windows installs it automatically inside WSL on first start (FU-801-01) | `Not Proven` |

- More evidence requested: Solution Designer requested live suites; API/E2E supplied the evidence in DR-002.
- User check needed: `No`.
- User check reference, when needed: `None`
- Re-verification after later re-integration: `Not needed`

## Release Decision

- Decision: `Other` (an extension package and catalog publication in the extensions repository; no desktop release)
- Decided by: the founder's words, in the Task comments of 2026-12-15 quoted in `handoff-release-request.md` §1 ("Release first.", "Now delegate the task for releasing the computer engine", "Extension package and signed catalog only, then live verification; separate bug tickets"), relayed by the PM and the Solution Designer. No `DEC-*` accepted risk was applied.

## Docs Sync Result

- Docs sync artifact: not required for a release request (no product code or product documentation changed).
- Docs sync result: `Updated` (`RELEASE.md` only)
- Docs updated: `RELEASE.md`, "AutoByteus Extensions": the verify-from-public-URLs rule.
- No-impact rationale (if applicable): the other docs the 801 Task touches (`computers.md`, `settings.md`, `isolated-app-instances.md`) are product docs; the one gap found in `docs/isolated-app-instances.md` is a follow-up (FU-801-05), not an edit here.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`
- Archived ticket path: `tickets/done/autobyteus-801-computer-engine-publication/`

## Version / Tag / Release Commit

- Package tag: `computer-engine-v1.0.0` → `79126723dc07a0b046d60f6c78016b5c2664f30b`. Version `1.0.0` was never released before.
- Catalog commit: `68b9516`; merge `0b81a634335fd532a1d28be531ffb9a090782a64` on extensions `main`.
- Release asset names: `computer-engine-1.0.0.tar.gz` and `.sha256` (release `computer-engine-v1.0.0`); `extensions-catalog.json` and `.sig` (the fixed release `catalog`).
- No app version, no desktop tag, no records version bump. The records commit's SHA is in the terminal message, as a report cannot hold the hash of its own commit.

## Repository Finalization

- Bootstrap context source: `handoff-release-request.md` §2 (records worktree and branch, extensions base).
- Ticket branch: none for a release request; records branch `finalize/autobyteus-801-computer-engine-publication`, from `origin/personal` `4e0cf3e49e`, rebased onto `95ab764bdb`.
- Ticket branch commit result: `Completed`
- Ticket branch push result: `Not needed` (the branch itself is not pushed; its commits go to `personal`)
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `Yes` (12 commits, integrated by rebase; checked again before the push)
- Delivery-owned edits protected before re-integration: `Completed` (checkpoint commit before the rebase)
- Re-integration before final merge result: `Completed`
- Target branch update result: `Completed` (fast-forward of `origin/personal` to the rebased branch; the Secret Gate passed before the push; the pushed SHA is in the terminal message)
- Merge into target result: records only, linear history; no ticket merge on a release request
- Push target branch result: see the terminal message (the push is the last action before it)
- User's checkout of the target branch (path): the main checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, see the terminal message. The extensions checkout `/Users/normy/autobyteus_org/autobyteus-extensions` was fast-forwarded to **`0b81a63`** (it was on `main`, clean, 0 local commits, 8 behind).
- Repository finalization status: `Completed` (extensions `main` at `0b81a63`; records as the terminal message says)
- Blocker (if applicable): `None`

## Release / Publication / Deployment

- Applicable: `Yes`
- Method: `Project Release Guide` (RELEASE.md "AutoByteus Extensions" and the extensions README "Releasing")
- Method reference / command: annotated tag `computer-engine-v1.0.0` pushed to `AutoByteus/autobyteus-extensions` (starts *Release an extension*); catalog commit merged to `main` with `--no-ff` and pushed; *Release the catalog* started with `gh workflow run` (workflow_dispatch); `gh` for the checks. The signing key was only ever the workflow's secret.
- Pipelines triggered and their results:
  - *Release an extension*, run 49585611780: success (21 s).
  - *Release the catalog*, run 49586173619: success (35 s).
  - GitHub annotated both with a Node 20 deprecation warning for the checkout and setup-node actions. It is a platform notice and did not fail anything; it will matter when GitHub forces Node 24.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| none | | | | |

- Published artifacts checked against what the release should produce: yes, from the public URLs without `gh` authentication (`evidence/phase-a/03-catalog-release-and-verification.txt`).
  - Package: SHA-256 equal; packed files equal the tag.
  - Catalog: signature valid, four entries, the first three equal to the previous catalog.
  - Two things to know: the public catalog URL served the **old** catalog for about 90 s after the run (FU-801-04); the new package release is marked **Latest** on GitHub in spite of `--latest=false` (FU-801-03). Neither affects users.
- Release/publication/deployment result: `Completed`
- Release notes handoff result: `Not required` (an extension release has no release notes; FU-801-02 asks the founder about the v1.5.17 notes)
- Blocker (if applicable): `None`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-801-computer-engine-publication` (records) and `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-801-extensions-release` (extensions)
- Worktree cleanup result: extensions worktree `Completed` (removed, branches `catalog/computer-engine-1.0.0` and `finalize/autobyteus-801-catalog` deleted after the merge); records worktree: see the terminal message (removed after the push and the checkout update)
- Worktree prune result: `Completed` (extensions)
- Local ticket branch cleanup result: `Completed` (extensions branches); records branch as above
- Remote branch cleanup result: `Not required` (no remote branch was created; the catalog change merged from a local branch)
- Blocker (if applicable): `None`
- Test cleanup: `evidence/phase-b/27-final-cleanup-check.txt`.

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: none
- Archived release notes artifact used for release/publication: none
- Release notes status: `Not required`

## Deployment Steps

1. Checked extensions `origin/main` still at `79126723dc07` and `npm test` (123 of 123).
2. Tagged and pushed `computer-engine-v1.0.0`; waited for *Release an extension*; verified both assets.
3. Added the catalog entry (three old entries unchanged), `check-catalog`, gitleaks, merged to `main`.
4. Ran *Release the catalog*; verified the public catalog and signature, and its propagation.
5. Sent the interim publication report, then ran Phase B on v1.5.17 in an isolated instance.
6. Cleaned up; recorded; finalized the records.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: none required (a new extension; nothing migrates).
- Delivery action required: `None`
- Result and evidence: apps that support contract v4 (v1.5.16 and later, per the handoff's check; v1.5.17 seen here) now see the Computer Engine card; a node installs nothing unless its user (or, on a new Windows install, the first-start flow, FU-801-01) installs it.
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: not applicable.

## DR-002 archive checks

- Release request, records only. Fast-forwarded `finalize/autobyteus-801-suite-results` from DR-001 (`a7ebaa88b0`) to `origin/personal` at `ce9c8dbcb1` (121 incoming commits). No local commits to merge, no overlap with this archive or `RELEASE.md` (guide revision `a7ebaa88b0`), no conflicts or shared lists. Nothing changed in the tested release tag or package. No affected cases in either direction; no live rerun or second publication.
- Passed on Node 22.23.1: `pnpm -C autobyteus-web typecheck` and `pnpm -C autobyteus-server-ts typecheck` (zero production errors, unchanged test baselines), `pnpm -C autobyteus-web codegen:check`, `pnpm check:contract-dist`, web `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` and `pnpm check:test-catalog`.
- All 103 API/E2E files matched the supplied bytes, including raw log whitespace. Directory scan with repository gitleaks rules and inspection of `agent.jsonl` found no secret. From `api-e2e/evidence/`, `node probes/check-agent.mjs` reproduced `check-agent.txt` offline. The DR-002 receipt records the strict module-cycle comparison, Secret Gate, exact pushed commit and checkout update.

## Verification Checks

The checks of the tables above, plus: no `com.apple.quarantine` on the downloaded programs; `~/.lima` never created; `~/.docker` unchanged; `limactl` count 0 at the end.

## Rollback Criteria

- A defective package version is not edited in place. Publish a fixed `computer-engine` version (1.0.1) and a new catalog entry through the same two workflows; or remove its entry from `catalog.json` and run *Release the catalog*, after which no node is offered it. What an already-installed node does when its extension leaves the catalog was not tested.
- The signed catalog stays valid after the entry's removal; the key is not changed (a key change makes every app refuse the catalog; RELEASE.md forbids it as a fix).
- Trigger: a failure in a clean-account install, a data-loss report, or a Windows first-start failure (FU-801-01).

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`, with the `Not Proven` lines above stated
- Repository finalization complete: `Yes` (extensions `main`); records as the terminal message states
- Applicable release/deployment/rollout complete or not required: `Yes`
- Applicable safe cleanup complete or not required: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: `Yes` (at the end of this round)
- Terminal message/reference: the `Delivery Completed` message to `/solution_designer` from this run; it names the pushed commit.
