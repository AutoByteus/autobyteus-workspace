# Delivery / Release / Deployment Report

Ticket `anthropic-thinking-prefix-binding` (Project Task autobyteus-102). `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed` (source review `CRR-001` Pass, API/E2E `API-REV-002` Pass at 95.2%, test-code review `CRR-003` Pass). Delivery round `DR-001`.

This report is written in steps: the part up to "Docs Sync Result" before the archive commit, and the rest (finalization state, beta release, cleanup) in the records commits that follow the merge. The sections say which.

## Release / Publication / Deployment Scope

- Repository finalization into `origin/personal` (merge `--no-ff`).
- A **beta** release (REQ-009, AC-010, DEC-006): the user's decision (see Release Decision).
- Not in scope: stable release, SDK packages, Docker/launcher changes.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, blob `5c1795228add2a33c77ff0c9c75fe8beb9fd3c11` on `origin/personal` `5b7bc71aea` (unchanged since the bootstrap base `2a697882e3`). Also read: `TESTING.md` (blob `298591eb8d7f`) and `DESIGN.md` (blob `d142f0abb7b7`) at the same revision.
- Deviations from the guide and why:
  1. RELEASE.md's main checkout path is a Mac path (`/Users/normy/...`); on this node the user's checkout is `/home/autobyteus/workspace/autobyteus-workspace` (first entry of `git worktree list`). Same use.
  2. The Secret Gate was run with the gitleaks binary at `/root/.local/bin/gitleaks` (not on `PATH`).
  3. The ticket branch is not pushed: no application SDK package changed, so there is no dry-run (see below), and the Secret Gate ran on the range `origin/personal..HEAD` locally before the merge push. RELEASE.md's "before the first push of a ticket branch" therefore applies to the merged state only.
- Proposed guide fixes, and whether the user agreed: None for RELEASE.md. For TESTING.md see `FU-005` (not changed here; the ticket is not about it).

## Handoff Summary

- Handoff summary artifact: `tickets/done/anthropic-thinking-prefix-binding/handoff-summary.md` (written in `tickets/in-progress/` before the archive commit)
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: the one-file receipt for the Solution Designer is the terminal message; the archived folder holds everything.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `2a697882e3493be3b0a62ad779542493ad2f7c52`
- Latest tracked remote base reference checked: `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2` (`git fetch origin personal`, 2026-12-14 20:41 UTC)
- Base advanced since bootstrap or previous refresh: `Yes` (89 commits; 78 without merges)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Not needed` (the worktree held only untracked `dist/` folders; no reviewer document was left uncommitted; `git stash create` exit 0)
- Integration method: `Merge` (`git merge --no-ff -F <message> origin/personal`; the project's default; no rebase policy)
- Integration result: `Completed`, no conflict. Merge commit `98c9fdcead6dec7dd348ec3c71ecd3517e77297a`; `HEAD^1` = `874df6e41fa267789fee4c6501b19e47e5b21eaf` (the validated candidate), `HEAD^2` = `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2`; md5 of the sorted incoming-file list equals the one of `git diff --name-only 2a697882e3 5b7bc71aea`
- Rerun plan for the integrated base commits (the plan was written before any check ran: `delivery-coverage-investigation.md`). Sets: own 46 non-ticket files (21 product, 20 test, 5 documents), incoming 710 files (596 archived tickets, 113 non-ticket: 51 product source, 29 test), both = `GLOSSARY.md` (merged without conflict). Machine: Linux root container, Node v22.23.5, pnpm 10.28.2 through corepack, `iso` = disposable `HOME`, loopback-only network namespace (`evidence/DEL-scripts/iso`), except the live Anthropic run (network). Results (every log header names the commit it ran on: the merge `98c9fdcead`; the working tree also held the CR-001 comment edit from step 3 on):

| Step | What | Command | Result | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Strict module cycles against the fetched `origin/personal` | `pnpm check:module-cycles` | Pass: `no new reciprocal folder pair (exit 0)`; target `origin/personal = 5b7bc71aea`, candidate `98c9fdcead`; `autobyteus-ts/src` 468 -> 470 files, depth-2 edges 298 -> 300, pairs 41 -> 41 | `DEL-01-G1a-module-cycles-strict.log` |
| 1 | Server typecheck | `pnpm -C autobyteus-server-ts typecheck` | Pass: `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` | `DEL-01-G1b-server-typecheck.log` |
| 1 | Web typecheck | `pnpm -C autobyteus-web typecheck` | Pass: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | `DEL-01-G1c-web-typecheck.log` |
| 1 | GraphQL codegen check (GraphQL operations and `generated/graphql.ts` changed on the incoming side) | `pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch` | First run **failed for the sandbox** (`getaddrinfo EAI_AGAIN registry.npmjs.org`: the test spawns pnpm with a scratch `HOME`, corepack looked for the web package's pinned pnpm 10.28.1 there and tried to download it, no network); **passed** (`1 passed`) with a `pnpm` shim that exports `COREPACK_HOME=/root/.cache/node/corepack COREPACK_ENABLE_NETWORK=0`. Recorded as `FU-005`. Not a code failure | `DEL-01-G1d-codegen-check-offline-FAIL.log`, `DEL-01-G1d2-codegen-check-shim.log` |
| 1 | Licensing; artifact hygiene; test catalog | `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm check:test-catalog` | Pass, Pass, Pass | `DEL-01-G1e-licensing.log`, `DEL-01-G1f-hygiene.log`, `DEL-01-G1g-test-catalog.log` |
| 1 not run | `pnpm check:contract-dist` | no contract package changed on either side (own set and incoming set each have 0 files under `autobyteus-*-contracts`) | Not applicable | `delivery-coverage-investigation.md` |
| 2 | `GLOSSARY.md`, the one file both sides edited | read the merged text and `git diff` against both parents | the ticket's "Pinned media" entry and its clause in "Memory" are intact; no duplicate term; no conflict was resolved by hand | docs sync report |
| 3 | The ticket's own tests that exercise an incoming file: the durable built-server file (PM102-E2E-001..003), on a server rebuilt from the integrated tree | `pnpm -C autobyteus-server-ts build` (exit 0), then `env -i ... AUTOBYTEUS_TEST_VAULT=<vault> RUN_NATIVE_PINNED_MEDIA_LIVE_E2E=1 vitest run tests/e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts --no-watch --reporter=verbose` | Pass: `Tests 3 passed (3)`, no skip. Receipts: 001 `panelsSeenPerRequest [[],[],[0],[0],[0,1],[0,1],[0,1,2]]`, `mediaListed: false`, `panelsSeenAfterRestore [0,1,2]`, run and media folders gone after delete; 002 (live Haiku) 9 requests all `200`, 4 pinned; 003 (live Haiku) 8 requests, **two** refusals (calls 1 and 5, both `400` "bound to a different conversation"), each followed by a `200` with 0 thinking blocks, 2 traces, 2 pinned files, old string unchanged | `DEL-03-G3a-server-build.log`, `DEL-03-G3b-pinned-media-built-server-live.log`, `DEL-03-G3b-receipts.json` |
| 3 stands | The other 19 own test files (18 `autobyteus-ts`, 1 server unit) | `closure.py` over own tests x incoming product files named only the file above | stand with the commit they passed on (`4f386fb71d`) | `evidence/DEL-scripts/closure.py` |
| 4 | Incoming tests that exercise a file the ticket changed: `gemini-llm-helper-transport.test.ts` (reaches `media-payload-formatter.ts`), `llm-endpoint-requests.test.ts` (reaches the four renderers and the formatter) | `pnpm -C autobyteus-ts exec vitest run <the two files> --no-watch` | Pass: `Test Files 2 passed (2)`, `Tests 15 passed (15)` | `DEL-02-G4-incoming-autobyteus-ts-tests.log` |
| 4 stands | 13 incoming server files (update notifications, runtime installs, computers) that reach ticket files only through the whole-library barrel or the GraphQL schema import | read what each drives: none calls a changed function | stand with their own tickets' results; the integrated build above starts the same server code | `closure.py` output in the plan |
| 5, 6 | Environment changes; lists both sides extend | none in the incoming set (no lockfile, config, setup, helper, Prisma, `released-migration-order.json`, phone-probe IDs) | stand | the plan |
| comment | CR-001's comment-only edit (`memory-manager.ts`) | `emit-compare.cjs` (TypeScript 5.9.3 transpile, comments removed); `tsc -p autobyteus-ts/tsconfig.build.json --noEmit` | emitted JavaScript identical (sha256 `90f16b0bb60d...`, 20006 bytes both); `tsc` exit 0; 497 non-empty lines | `DEL-04-emit-compare.log`, `DEL-04-ts-noemit.log` |

- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes` (the merge came first; the first delivery edit is the plan file written after it and before any check)
- Handoff state current with latest tracked remote base: `Yes` at 20:41 UTC (`5b7bc71aea`). Re-fetched again before the push; see Repository Finalization.
- Blocker (if applicable): None.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (`API-REV-002`, `Pass`, final confidence 95.2%, every final category at least 94%; target 95% met), its Acceptance-Criteria Proof and the cases' evidence files opened by delivery (listed below), the implementation handoff's Checks Run (`IMP-01`..`IMP-12`, code unchanged since `4f386fb71d`), the test-code review `CRR-003` (TR-001 resolved), the source review `CRR-001` (9.95/10), and the integrated-state rerun plan above, including a fresh live run of the whole durable file on a server built from the merged tree.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-01 `API-01-receipts-final-full-file-run4.json` key `PM102_E2E_001`; API-02 receipts (Haiku, Opus); control `API-01-control-M1-pin-off.log`, `API-02-control-M1-pin-off-live.log`; delivery rerun `DEL-03-G3b-receipts.json` | After each overwrite of `screen.png` the earlier request message still carries its first panel: `panelsSeenPerRequest [[],[],[0],[0],[0,1],[0,1],[0,1,2]]`; live: every request `status 200`, images `[0]`, `[0,1]`, `[0,1,2]`, `[0,1,2,3]` with the same 12-hex digests as first seen; with the pin switched off the same case fails with `expected [[],[],[0],[1]...] to deeply equal [[],[],[0],[0]...]` (and live, a real `400 ... Invalid signature in thinking block`). Same on the merged tree | Proven |
| AC-002 | API-01 `panelsSeenAfterRestore [0, 1, 2]` after a real server restart; same in `DEL-03-G3b-receipts.json` | Restored run sends the first bytes | Proven |
| AC-003 | API-03 receipts (`status [200, 400, 200, 200]`, the `400` carries 1 kept thinking block, the resend `thinkingBlocks 0`, `refusedCalls [1]`, `refusalTraces 1`, frames `TURN_STARTED` then `TURN_COMPLETED`, no `ERROR`); control M3 (`API-03-control-M3-classifier-off.log`, `API-10-control-M3-hardened.log`: `AssertionError: ... a request after the refusal: expected undefined to be defined`); `DEL-03-G3b-receipts.json` (two refusals, calls 1 and 5, both recovered) | The real Anthropic refusal is stripped once, persisted, resent in the same turn; without the classifier the founder's failure reproduces. The second-refusal-in-one-call outcome (turn fails with the provider's message) is covered by the unit/integration tests, not live (stated in the report) | Proven |
| AC-004 | API-04 `API-04-scratch-journey-result.json`, `API-04-journey-run5.log` | Copy of the founder's operator run (326 messages, 20 path strings, stored failed turn `turn_0025`): `CONTINUE_TURN` `accepted`, four provider calls all `200`, `TURN_COMPLETED`, tools requested (`run_bash` x3) were all denied (DEC-005), `errorFrames []`, the founder's source files identical before and after (same 3 file hashes) | Proven |
| AC-005 | `R-IMP-01`, `R-IMP-02` (unit tests: over 25 MB / unreadable image keeps today's diagnostics and is not copied) | `IMP-02` log: 160 tests, 160 passed | Proven (the criterion's stated verification is a unit test) |
| AC-006 | API-01 `afterDelete {runFolderExists: false, mediaFolderExists: false}`; unit test on compaction and kept messages; `LT90-E2E-001` | Run deletion removes the media folder; pruning with a kept message is a unit test | Proven; compaction pruning with media is in-process only (bounded residual risk the report states) |
| AC-007 | API-01 `syncExport {files: 7, snapshotListed: true, mediaListed: false}`; control M2 (`API-01-control-M2-sync-exclusion-off.log`: `no pinned media is exported: expected [ ...(3) ] to deeply equal []`) | The real scanner over the real run folder lists the snapshot and none of the media | Proven |
| AC-008 | API-03 (a snapshot in the shape the base code writes, restored by a real restart: old string unchanged, `pinnedAfter` only for new media); API-04 (the founder's real stored history, 20 path strings untouched) | Direct use, no migration | Proven |
| AC-009 | `R-IMP-03`, `R-IMP-04`, `R-IMP-12`, API-05a, API-06, API-07, API-08; base comparison API-05b/05c | The suites named pass, or fail identically on the base (`FU-002`, `FU-003`, `FU-004`); the part "one live non-Anthropic image request" is not run | Proven for the suites; the live non-Anthropic part is `Accepted Risk (DEC-007)` |
| AC-010 | delivery | the beta release after the merge | delivery-owned; see "Release / Publication / Deployment" |

- More evidence requested (from whom, what, result): `None`. Delivery added one run of its own (the integrated-state rerun above); it did not ask API/E2E for more.
- User check needed: `No`. Nothing here needs the user's accounts or nodes; the user's earlier decision (the beta) is recorded below.
- User check reference, when needed: N/A
- Re-verification after later re-integration: `Not needed` so far; see Repository Finalization for the fetch right before the push.
- Accepted unverified risks (Solution Designer's evidence decision): `DEC-007` (AC-009: no real non-Anthropic provider request; an OpenAI-compatible emulation on the built server proves the bytes on the wire; the provider-facing request shape is untouched and the only renderer change is dropping one `await`). Residual risks the reports list, none a gap in a critical criterion: compaction pruning with media proven in-process only; the Sonnet 5.5 overwrite was not reproduced live on the synthetic workload (Sonnet 5.5 kept no thinking there); pre-existing failures `FU-002`, `FU-003`, `FU-004` fail the same way on the base commit.

## Release Decision

- Decision: `Beta` (`vX.Y.Z-beta.N`, the next unused number; see below)
- Decided by: the user, 2026-12-14, in the Solution Designer's conversation ("There should be a beta release for this ticket write in the requirement please"), recorded as `SR-004`, `REQ-009`, `AC-010`, `DEC-006` in `requirements-doc.md` and `solution-revision-record.md`. Delivery does not ask again. The Task's earlier "No release in this Task" is replaced by it.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated` (CR-001: `agent_memory_design.md` § 8.3 and two doc comments in `memory-manager.ts`; the five documents the ticket updated were checked and stand)
- Docs updated: `autobyteus-ts/docs/agent_memory_design.md`, `autobyteus-ts/src/memory/memory-manager.ts` (comments only)

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `Yes`, commit `1fe17c7a7297f4fdf99a7a270dccf359b6da4eec` (119 renames, no content change), before the final merge
- Archived ticket path: `tickets/done/anthropic-thinking-prefix-binding/`

## Version / Tag / Release Commit

- Next beta: `v1.5.17-beta.6`. The local tag list lacked `v1.5.17-beta.5` (`python3 scripts/release_versions.py next-beta` printed `1.5.17-beta.5` before the tags were fetched); after `git fetch origin 'refs/tags/*:refs/tags/*'` the highest tag is `v1.5.17-beta.5` and the helper prints `1.5.17-beta.6`.
- Tag and release commit: not created yet; see "Release / Publication / Deployment" (state: waiting for the user's decision on the Codex smoke).

## Repository Finalization

- Bootstrap context source: the worktree's recorded bootstrap (base `origin/personal` `2a697882e3`, branch `codex/anthropic-thinking-prefix-binding`), and RELEASE.md "Finalization Target" (`origin`, `personal`).
- Ticket branch: `codex/anthropic-thinking-prefix-binding`, tip `1fe17c7a7297f4fdf99a7a270dccf359b6da4eec` (17 commits ahead of `origin/personal` `5b7bc71aea`: 14 ticket commits, the base merge `98c9fdcead`, delivery `2b9d0708d4`, the archive commit).
- Ticket branch commit result: `Completed` (delivery documents `2b9d0708d4`, archive `1fe17c7a72`).
- Ticket branch push result: `Not pushed` on purpose: no application SDK package changed (own set has 0 files under `autobyteus-application-*`), so RELEASE.md's SDK dry run does not apply; the Secret Gate ran locally over `origin/personal..HEAD` and passed before and after the merge. There is no remote ticket branch to delete.
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No`: `git fetch origin personal` at 20:41 (before the merge), 20:56 (before the final merge) and 20:57:19 (right before the push) all printed `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2`
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `finalize/anthropic-thinking-prefix-binding` created from `origin/personal` `5b7bc71aea`
- Merge into target result: `Completed`: `git merge --no-ff -F <message> codex/anthropic-thinking-prefix-binding`, merge commit `3cf1b29c90ea0deed4da08154f29e3be33fe211f` (`HEAD^1` = `5b7bc71aea`, `HEAD^2` = `1fe17c7a72`; the tree equals the ticket tip's tree, because the ticket branch already contained the base). Gates on the merge: strict `check:module-cycles` (`no new reciprocal folder pair`, candidate `3cf1b29c90`), Secret Gate (18 commits, pass), licensing, artifact hygiene, `check:test-catalog` (`OK`, 3614 files in 65 groups), `git diff --check` (evidence folder excluded: other roles' logs keep the network-namespace header's trailing space). `evidence/DEL-05-*.log`
- Push target branch result: `Completed`: `5b7bc71aea..3cf1b29c90  HEAD -> personal` at 2026-12-14 20:57 UTC; `git ls-remote origin refs/heads/personal` = `3cf1b29c90ea0deed4da08154f29e3be33fe211f`. A push touching only these paths starts no workflow (the release workflows run on `v*` tags; the SDK workflow's path filter excludes this change)
- User's checkout of the target branch (`/home/autobyteus/workspace/autobyteus-workspace`): `Updated to 3cf1b29c90ea0deed4da08154f29e3be33fe211f` (`git merge --ff-only --no-stat origin/personal`, 5b7bc71aea to 3cf1b29c90, 18 commits; it was on `personal` with no local commits and no `index.lock`; its untracked folders `.claude/`, `autobyteus-application-sdk-contracts/dist/`, `task-plans/`, `web-ui-sites/` were not touched). `evidence/DEL-05-FF-users-checkout.log`
- Repository finalization status: `Completed`
- Blocker (if applicable): None

## Release / Publication / Deployment

- Applicable: `Yes` (beta, REQ-009 / AC-010)
- Method: `Release Script` (`scripts/desktop-release.sh beta --branch finalize/anthropic-thinking-prefix-binding --no-push`, then pushes), following RELEASE.md "Cutting The Release" and "Watching The Rollout"
- State when this section was written: **not tagged; waiting for the user's decision on the Codex smoke rows.**

Checks before tagging, on the merged commit `3cf1b29c90` (the finalize branch equals `origin/personal` at that commit):

| Check | Result | Evidence |
| --- | --- | --- |
| Desktop signing readiness | Pass. Witness `v1.5.17-beta.5` (sha `f9183fc90b`, run 49349052510, attempt 2, signing code `2be8978256`); `gh` login `ryan-zheng-teki` has admin (`gh api repos/AutoByteus/autobyteus-workspace --jq .permissions` = admin true). The release script runs it again before it tags | `DEL-06-P7-signing-readiness.log` |
| `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | Pass (on the merge) | `DEL-05-merge-gates-and-push.log` |
| Secret Gate `v1.5.17-beta.5..HEAD` | Pass (36 commits) | `DEL-06-P1-secret-gate-v1.5.17-beta.5-to-HEAD.log` |
| Release smoke (`python3 scripts/release_smoke.py`, after `pnpm install --frozen-lockfile --offline` and `pnpm -C autobyteus-server-ts prebuild`, both exit 0) | **Exit 1.** claude 3/3 PASS, grok 3/3 PASS, antigravity 2/2 PASS, autobyteus 2/2 PASS, **codex 0/3 FAIL**: every case "You've hit your usage limit ... try again at Dec 19th, 2026 10:26 AM". Models `{"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}`; duration live 82 s | `DEL-06-P4-release-smoke.log` and the three per-suite logs |
| Extensions catalog | Pass: built-in key equals `catalog-public-key.pem`; release `catalog` holds `extensions-catalog.json` and `.sig`; the catalog lists `voice-input` | `DEL-06-P6-extensions-catalog-check.log` |
| Applications listing | Pass: key equals `listing-public-key.pem`; release `listing` holds the json and `.sig`; a built node (server build of the merged tree) verifies the released listing with no override: `status: verified entries: 2` | `DEL-06-P5-applications-listing-check.log` |

- Triage of the one failed check (RELEASE.md "Triage every pipeline failure first"): the Codex smoke rows fail on the account's usage limit. Classification **Platform** (a quota refusal, not our code; the same refusal ended beta.5's smoke). This ticket changes only the native runtime; Codex code is untouched. Action: RELEASE.md allows the tag only after the reset or the user's explicit waiver of the named runtime for this release; the earlier waiver (for `v1.5.17-beta.5` only) does not carry over. The decision was requested from the Solution Designer at about 21:05 UTC (a message to the Solution Designer with the smoke log attached). No tag has been pushed.
- Pipelines triggered and their results: none yet.

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| Release smoke, live suite, `codex` x3 (a local check, not a pipeline) | Platform | `You've hit your usage limit. Visit https://chatgpt.com/settings/usage to purchase more credits or try again at Dec 19th, 2026 10:26 AM.` | Waiver or wait, the user's decision through the Solution Designer | Pending |

- Published artifacts checked against what the release should produce: not yet.
- Release/publication/deployment result: `Blocked` (waiting for the user's decision; no code or evidence problem)
- Release notes handoff result: `Not required` for a beta (generated notes). The user-action sections of tickets in the release: none (`git diff --name-only v1.5.17-beta.5 HEAD -- 'tickets/done/*/release-notes.md'` lists no file with a "What you need to do" heading). If the Codex row is waived, the published notes get a short "known gap" paragraph for it, as the guide requires.
- Blocker (if applicable): the user's decision on the Codex smoke rows.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration` (REQ-007)
- Delivery action required: `None`
- Result and evidence: histories written before the upgrade load and run unchanged (API-03, API-04); only newly accepted media is pinned. No app-data migration is in this ticket; `released-migration-order.json` is untouched, so the release script's recorder has nothing new to record. Rollback to an older build: an older build reads a pinned copy's path as an ordinary absolute media path, so rolling back stays possible (the release notes need no "cannot roll back" text).

## Rollback Criteria

Revert the merge on `personal` and cut a new release (RELEASE.md "Rollback"); `:beta` on Docker Hub only moves forward. Roll back if native runs fail to start a turn after the upgrade, or a pinned copy fills a disk (the folder is bounded by what the history names and goes with the run).
