# Delivery report · Round 13 · autobyteus-98 (autobyteus-108) / agent-runtime-node-installs-tests

## DR-001 · 2026-12-15 UTC · Verified locally; finalization under DEC-005 in progress

## Release / Publication / Deployment Scope

No release, publication, tag, version change, deployment or rollout is requested or planned. DEC-001 (and Task 108's constraint) say: no publish, version or tag this round. `autobyteus-server-ts` stays at 0.1.1. Scope of this delivery: confirm the latest base, check the integrated state, verify from the evidence, and finalize the repository under DEC-005 and Task 108's two constraints (re-fetch before the merge; tell the Project Task Manager the merge commit, so that autobyteus-16 can be updated).

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, blob `5c1795228add` on `origin/personal` `e6a31694c9` (unchanged since the last four rounds). Testing guide `TESTING.md`: blob `298591eb8d7f` ("Rerun by impact" followed as written).
- Guide steps that were checked and do **not** apply: "Application SDK packages (npm) > Dry run" (the ticket changes one test helper of `autobyteus-server-ts`, not one of the four SDK packages; the SDK workflow's path filter matches none of the ticket's paths: 0 of the 117 own paths, checked in the integration log), and the build-only release runs (no build step, gate, workflow or Dockerfile changes).
- Deviations from the guide and why: `None`. The guide's rule that delivery audits before the merge and does not redo it is followed: API/E2E's validation stands; nothing came in, so nothing reran beyond the cheap gates.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: [handoff-summary.md](handoff-summary.md), status `Updated`
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md), current revision `DR-001`
- Notes: [docs-sync-report.md](docs-sync-report.md), [delivery-coverage-investigation.md](delivery-coverage-investigation.md) (the plan, written before any check ran), [integration evidence](evidence/DR-001-integration.log)

## Initial Delivery Integration Refresh

- Bootstrap base reference: `e6a31694c938ad2eb11b6416fc85313342c0f71c`.
- Latest tracked remote base reference checked: `origin/personal` `e6a31694c938ad2eb11b6416fc85313342c0f71c`, fetched at the start of this delivery (02:04 UTC) and again after the checks (02:08 UTC); unchanged.
- Base advanced since bootstrap or previous refresh: `No`.
- New base commits integrated into the ticket branch: `No` (nothing to integrate)
- Local checkpoint commit result: `Not needed`. The tracked tree was clean at `2afa0a9935`; two generated `dist/` folders (backend SDK and SDK contracts) are untracked build output, not mine, and stay out of Git.
- Integration method: `Not applicable`.
- Integration result: `Completed` (already current).
- Rerun plan: [delivery-coverage-investigation.md](delivery-coverage-investigation.md). Own set 117 paths (1 product, 116 ticket folder), incoming none, overlap none.

| Group | What ran | Result |
| --- | --- | --- |
| 1 · Whole-tree gates | Strict `pnpm check:module-cycles` on `2afa0a9935` (target = base `e6a31694c9`), run first | Pass: server `src` 83/672/76, 306/1943/113 and 397/2484/133 at depths 1, 2 and 3; totals 90 / 225 / 259; 0 new, none removed; review: no finding. The untracked `dist/` folders did not stop the check |
| 1 | `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog` | Pass; licensing 9,926 files; hygiene 123,248 files; catalog 3,614 test files in 65 groups, 718 folder lines |
| 1 | `scripts/check_secrets.sh origin/personal..HEAD` | Pass: 10 commits, no secrets |
| 1 | `git diff --check`; scope oracle | Clean; the product diff against the base is one path (`M` the fixtures helper `node-installs-fixtures.ts`, +4 −1) |
| 1, typechecks | Not rerun | Nothing came in, so both typechecks stand on the product tree they passed on: server `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` (API-05a) and web `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` (API-05b), both on the validated product commit `a59fca8395` |
| 2, 3, 4, 5, 6 | Files in both sets; ticket tests on an incoming file; incoming tests on a ticket file; environment; lists | None applicable: no incoming change |

The gates ran as `env -i` with a disposable HOME and TMPDIR; the file-reading gates need no network, and no test ran in delivery. No node on port 8000 or 8001, no provider, no vault key and no real data were touched. The first runs needed no retry.

## Verification Judgement

Evidence: `Sufficient`. Judged by opening the cited lines of API/E2E's logs, not only its summary:

- **AC-001 (the 14 failing cases pass; REQ-001, UC-001).** API-06: in this image (`codex`, `claude` and `grok` in `/usr/bin`) the three files of the folder give `14 failed | 37 passed (51)` at the base and `51 passed (51)` at the head; per file `agent-runtime-node-installs.test.ts` 26 cases with 14 failing at the base and 0 at the head, `node-installs-files.test.ts` 12 of 12, `agent-runtime-node-policy.test.ts` 13 of 13; the case names are identical; 0 regressions. API-06b: each of the 14 failing at the base passes at the head; 0 pass-to-fail. API-07: putting the base PATH, `/usr/bin` only, `/bin` only or the process PATH back into the harness makes the same 14 fail again (the mutation the criterion asks for).
- **AC-002 (the harness no longer reads the machine; REQ-001, UC-001, UC-002).** API-07: edits of the harness PATH back to the base value, to `/usr/bin` only, to `/bin` only and to the process PATH each fail the same 14 cases (by describe group 1, 4, 8 and 1); `[imageBin]` alone and the stand-in folder first pass 51 of 51 (equivalent by design); an empty PATH fails 15; a fake runtime put into the stand-in folder is found (11 fail), so the folder is searched and empty. API-08a: 35 stores over 28 temp roots, every start PATH holds only test-owned folders and `system-bin` is empty; the control with the base value shows 70 outside folders each holding `claude`, `codex` and `grok`. API-08b: at the base 62 child processes start the machine's `claude`, `codex` and `grok` with `--version`; at the head 0 start a program outside the temp root (85 inside). API-09: in a private mount namespace in which the three runtimes are really absent from `/usr/bin` (1171 entries against the machine's 1174; the machine's own folder untouched) the head's file passes 26 of 26, the base's fixtures also pass 26 of 26, and the folder passes 51 of 51.
- **AC-003 (the real lookup keeps its own proof; REQ-002, UC-003).** API-06: `node-installs-files.test.ts` 12 of 12 and `agent-runtime-node-policy.test.ts` 13 of 13 at the base and at the head, files unchanged (API-03). API-07 edits of the real `findCommandOnPath` (S1 first folder only, S2 the store's own bin not excluded, S4 the executable check removed) each fail exactly one case, "finds an image copy on the start PATH, never the store's own bin", in `node-installs-files.test.ts`. S3 (the relative-folder guard removed) survives: recorded as FU-003, not a gap of this ticket. API-03: the real lookup is unchanged (0 paths under `src`).
- **AC-004 (nothing else changes; REQ-002).** API-03: `paths under autobyteus-server-ts/src changed: 0`, no manifest, lockfile, workflow, script or markdown path outside the ticket, one test path with +4 −1. API-10: the runtime-management server-unit layer passes 48 files and the folder `tests/unit/runtime-management` 42 files. API-11a: the whole `pnpm test:unit` at the head `Test Files  4 failed | 1250 passed | 5 skipped (1259)`, `Tests  5 failed | 10855 passed | 10 skipped (10870)`, none of the four failing files under `runtime-management`. API-11b: the base's run of those files `6 failed`; the failing sets differ only in `user-file-routes` ETag cases. API-11c: three runs each at the base and at the head fail different ETag cases every time (known flake, autobyteus-55 FU-009). API-11d: the case that timed out once at the base (FU-001) passed in 769 ms in the suite. API-12: the gated container E2E has no Docker CLI or socket in the sandbox (6 cases report skipped without the gate), does not import the fixtures, and no criterion depends on it. API-14a: strict `no new reciprocal folder pair`, counts equal to the base's. API-05a and API-05b: typechecks at baseline.
- **Others.** API-13b, API-13c and API-13e pass (rest, web-nuxt, `web-generated-graphql-current` direct with the cached pnpm); API-13d `native-input-history` is red at load (module deleted by `c17a11f2ef`, API-13f; Task autobyteus-827), as on the base. API-15: gitleaks `no leaks found` and `secret gate: PASS` over 9 commits (delivery's own run over 10 above).
- **Confidence.** Pass 95.3% (97, 97, 93, 95, 96, N/A, 94; post-repository 93.7%); no category below 90%. Every critical acceptance criterion is directly proven. What was mocked: the machine's system folders, by design (the empty stand-in is the ticket's subject); no live provider; the real runtimes are not started by the changed harness. What was not tested and why is listed in the handoff summary.
- No accepted unverified risk (`DEC-*` rows) applies; no user check, waiver or user-only part exists.

## Repository Finalization

In progress under DEC-005; DR-002 supersedes this section when it is done. Steps and the finalization evidence are recorded in DR-002.

## Rollback

Revert the merge commit against its first parent in a reviewed change. No data, schema or deployed state is involved, and nothing was published: the change is four lines in one unit-test helper (no source, setting, API or storage), the package version is untouched, and nothing at runtime changes.
