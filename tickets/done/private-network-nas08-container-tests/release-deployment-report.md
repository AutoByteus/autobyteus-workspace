# Delivery report · Round 12 · autobyteus-98 (autobyteus-107) / private-network-nas08-container-tests

## DR-001 · 2026-12-15 UTC · Verified locally; finalization under DEC-005 in progress

## Release / Publication / Deployment Scope

No release, publication, tag, version change, deployment or rollout is requested or planned. DEC-001 (and Task 107's constraint) say: no publish, version or tag this round. `autobyteus-server-ts` stays at 0.1.1. Scope of this delivery: confirm the latest base, check the integrated state, verify from the evidence, and finalize the repository under DEC-005 and Task 107's two constraints (re-fetch before the merge; tell the Project Task Manager the merge commit, so that autobyteus-16 can mark the item done).

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, blob `5c1795228add` on `origin/personal` `81bc988980` (unchanged since the last round). Testing guide `TESTING.md`: blob `298591eb8d7f` ("Rerun by impact" followed as written).
- Guide steps that were checked and do **not** apply: "Application SDK packages (npm) > Dry run" (the ticket changes one test file of `autobyteus-server-ts`, not one of the four SDK packages; the SDK workflow's path filter matches none of the ticket's paths: 0 of the 118 own paths, checked in the integration log), and the build-only release runs (no build step, gate, workflow or Dockerfile changes).
- Deviations from the guide and why: `None`. The guide's rule that delivery audits before the merge and does not redo it is followed: API/E2E's validation on a clean clone stands; nothing came in, so nothing reran beyond the cheap gates.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: [handoff-summary.md](handoff-summary.md), status `Updated`
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md), current revision `DR-001`
- Notes: [docs-sync-report.md](docs-sync-report.md), [delivery-coverage-investigation.md](delivery-coverage-investigation.md) (the plan, written before any check ran), [integration evidence](evidence/DR-001-integration.log)

## Initial Delivery Integration Refresh

- Bootstrap base reference: `81bc988980ce46447d3f459b7851a5b041da470b`.
- Latest tracked remote base reference checked: `origin/personal` `81bc988980ce46447d3f459b7851a5b041da470b`, fetched at the start of this delivery (00:15 UTC) and again after the checks; unchanged.
- Base advanced since bootstrap or previous refresh: `No`.
- New base commits integrated into the ticket branch: `No` (nothing to integrate)
- Local checkpoint commit result: `Not needed`. The tracked tree was clean at `cf74fac6b8`; two generated `dist/` folders (backend SDK and SDK contracts) are untracked build output, not mine, and stay out of Git.
- Integration method: `Not applicable`.
- Integration result: `Completed` (already current).
- Rerun plan: [delivery-coverage-investigation.md](delivery-coverage-investigation.md). Own set 118 paths (1 product), incoming none, overlap none.

| Group | What ran | Result |
| --- | --- | --- |
| 1 · Whole-tree gates | Strict `pnpm check:module-cycles` on `cf74fac6b8` (target = base `81bc988980`), run first | Pass: server `src` 83/672/76, 306/1943/113 and 397/2484/133 at depths 1, 2 and 3; totals 90 / 225 / 259; 0 new, none removed; review: no finding. The untracked `dist/` folders did not stop the check |
| 1 | `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog` | Pass; licensing 9,926 files; hygiene 123,125 files; catalog 3,614 test files in 65 groups, 718 folder lines |
| 1 | `scripts/check_secrets.sh origin/personal..HEAD` | Pass: 9 commits, no secrets |
| 1 | `git diff --check`; scope oracle | Clean; the product diff against the base is one path (`M` the resolver test file, +5 −0) |
| 1, typechecks | Not rerun | Nothing came in, so both typechecks stand on the product tree they passed on: server `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` (API-05a) and web `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` (API-05b), both on `070d4f121e` |
| 2, 3, 4, 5, 6 | Files in both sets; ticket tests on an incoming file; incoming tests on a ticket file; environment; lists | None applicable: no incoming change |

The gates ran as `env -i` with a disposable HOME and TMPDIR; the file-reading gates need no network, and no test ran in delivery. No node on port 8000 or 8001, no provider, no vault key and no real data were touched. The first runs needed no retry.

## Verification Judgement

Evidence: `Sufficient`. Judged by opening the cited lines of API/E2E's logs, not only its summary:

- **AC-001 (and REQ-001, UC-001).** API-06: in a container (`=== the machine fact the failing cases read: /.dockerenv exists? yes`), the file at the base gives `Tests  2 failed | 4 passed (6)` with `-    "state": "notRouted"` / `+    "state": "container"` in both failing cases; at the head `Tests  6 passed (6)`; `names without the status mark, identical at base and HEAD: yes`. API-07: control `Tests  15 passed (15)`; M1 (stand-in removed), M2 (answers `true`), M3 (throws) and M4 (mistyped path) each fail exactly the two NAS-08 cases (counted from the `FAILS:` lines: 2 NAS-08, 0 others each); M5 (`undefined`) and M6 (no `.js`) give `Tests  15 passed (15)` and are equivalent by design; M7 (no export in the factory) fails the file load (the error text is in API-07b). API-09c: the remote-collaboration server-unit layer `Test Files  43 passed (43)`, `Tests  327 passed (327)`.
- **AC-002 (marker absent).** API-08a: `inside the private mount namespace: ls /.dockerenv -> ls: cannot access '/.dockerenv': No such file or directory`, `fs.existsSync('/.dockerenv') = false`; the head's file `Tests  6 passed (6)`, the base's file `Tests  6 passed (6)`; with the stand-in answering `true` and no marker `Tests  2 failed | 4 passed (6)` (the stand-in, not the machine, drives the answer); `restored: tracked changes 0`. API-08b: the second method (a preload that makes the marker answer false) gives 6 of 6 for the head and 6 of 6 for the base.
- **AC-003 (REQ-002, UC-003).** API-09a: `private-network-role.test.ts` `Tests  9 passed (9)`, including the case "the card's VPN state, in the rule order container → not routed …"; API-07 S1 (the role never answers the container state) and S2 (the state is named `notRouted`) each fail exactly that one case (`FAILS:` one line, not a NAS-08 case); API-03 shows the file unchanged.
- **AC-004.** API-03: `paths under autobyteus-server-ts/src changed: 0`, `package.json / lockfile / tsconfig / workflow / scripts / docs / md paths changed (non-ticket): 0`, one test path with `+5 −0`. API-09b: `tests/unit/private-network` `Tests  58 passed (58)`. API-10: `the consumers' and the probe's cases are identical with and without the changed file in the run: yes`, and the probe of the real module answers `runsInContainer() = true` (the machine) in both runs. API-11a: the whole `pnpm test:unit` at the head `Test Files  5 failed | 1249 passed | 5 skipped (1259)`, `Tests  21 failed | 10839 passed | 10 skipped (10870)`, the five failing files are not under `private-network`, and the changed file's six cases are `✓`. API-11b: the same five files at the base in the same sandbox: `Tests  19 failed | 44 passed (63)`; `failing at HEAD and not at base` lists only user-file ETag cases (F9, F11, F15) and `failing at base and not at HEAD` lists F10: the flake. API-11c: three runs each at the base and at the head fail different ETag cases every time (for example `run 1 at base … F9 F11 F13 F14`, `run 1 at HEAD … F3 F11 F14 F15`). API-15a and API-04: strict `no new reciprocal folder pair (exit 0)`, counts equal to the base's. API-05a and API-05b: typechecks at baseline. API-12b: the built server's two-server E2E `Tests  10 passed (10)`.
- **Others.** API-14: the `others` group passes except `native-input-history` (known: the module was deleted by `c17a11f2ef`, API-14e; Task autobyteus-827) and the sandbox-only offline corepack case with a passing direct control (API-14d). API-16: gitleaks `no leaks found` and `secret gate: PASS` over 8 commits (delivery's own run over 9 above). API-13: the mDNS gated test cannot run in a loopback-only namespace (a control shows no multicast) and imports neither the changed file nor the composition (API-13c).
- **Confidence.** Pass 95.5% (97, 97, 93, 95, 96, N/A, 95; post-repository 93.7%); no category below 90%. Every critical acceptance criterion is directly proven. What was mocked: the container check, by design (the ticket's subject); no live provider; the two-server E2E uses a stand-in extension and relay. What was not tested and why is listed in the handoff summary.
- No accepted unverified risk (`DEC-*` rows) applies; no user check, waiver or user-only part exists.

## Repository Finalization

In progress under DEC-005; the result is recorded here by DR-002 after the merge and push.

## Rollback

Revert the merge commit against its first parent in a reviewed change. No data, schema or deployed state is involved, and nothing was published: the change is five lines in one unit test file (no source, setting, API or storage), the package version is untouched, and nothing at runtime changes.
