# Delivery / Release / Deployment Report — autobyteus-1065

## Release / Publication / Deployment Scope

Two repositories, merged independently (DEC-004): `autobyteus-workspace` into `personal` and `autobyteus-agents` into `main` (pull request 252). One AutoByteus beta from `personal` after the merge (DEC-009). No release of `autobyteus-agents`.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal` at `1f657c4ee7`
- Deviations from the guide and why: the beta notes carry this ticket's Improvements and Fixes besides the user-action section, as earlier betas did
- Proposed guide fixes: none

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` at `f3b0b19827`
- Latest tracked remote base reference checked: `1f657c4ee7`
- Base advanced since bootstrap or previous refresh: `Yes`, twice during delivery (`b774519e19`, then `1f657c4ee7`)
- New base commits integrated into the ticket branch: `Yes`
- Local checkpoint commit result: `Completed` (`e1075150f8`, delivery documents, before the second merge)
- Integration method: `Merge` (`f2f72ccc28`, then `a2c688e27c`)
- Integration result: `Completed`, no conflict, no file changed on both sides
- Rerun plan for the integrated base commits: below
- Post-integration verification result: `Passed`
- Delivery edits started only after integrated state was current: `Yes`

### First refresh (`f2f72ccc28`, clean detached checkout)

| Group | What ran | Result |
| --- | --- | --- |
| Cheap gates | Server typecheck; test catalog; module cycles; licensing; hygiene; `check:contract-dist` (contracts changed on the base); server `build:full`; secret gate | All exit 0. Typecheck: 0 production errors, test-file baseline unchanged (711 in 242). Catalog 3,837 files. |
| Files changed on both sides | None | — |
| Ticket tests (the base moved the server tests' Vite from 7.3.7 to 8.4.6) | The ticket's six unit files; `evaluation-instance-lifecycle` e2e; `github-private-repository-built-server` e2e | 122 of 122 unit and architecture tests; lifecycle 7 of 7; built server 1 passed, 1 skipped (live, needs the test vault) |
| Incoming tests that name the ticket's code | `application-framework-boundaries` (names `evaluation-instances`) | Passed (counted in the 122) |
| Stands | Web and `autobyteus-ts` suites: the ticket changes neither. The Docker-node GitHub test (needs the vault) and the live update-notification test (the ticket changed a comment) were not run. | |

Module cycles reports three review lines and exits 0, the same as implementation's IMP-21: two new value imports inside cyclic groups that already existed, with unchanged membership. Disposition: accepted. `evaluation-instances -> agent-packages` is the one package rule of the design (DEC-003); `compositions -> node-update` is the composition reading the app's release for `appVersion`.

### Second refresh (`a2c688e27c`)

The base added only the Application SDK 0.12.0 versions, the devkit's minimum AutoByteus version and documents (10 files, none of the ticket's). No test exercises both changes. On the new merge, server typecheck, test catalog, module cycles, licensing, hygiene, secret gate and `check:contract-dist` all exit 0. Logs of both rounds: `evidence/delivery/DEL-01-merge-checks.txt`.

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-002 and 003, confidence 94%) and the files below.

| Acceptance-Criteria ID | Cases And Files Checked | What I Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | E2E-02 P3; EVI-7 (rerun here) | Answer file owner-only, its JSON equals the answer, no key in it; the stop removes it | `Proven` |
| AC-002 | E2E-02 P3 | `appVersion` 1.5.24-beta.3 and the package folder on the packaged app | `Proven` (Docker node not run) |
| AC-003 | E2E-02 P2, P4, `E2E-02-org-answer.png`; EVI-7 | Orgs-only package starts and lists `orgs`; the Org run answers in the window; a folder with no package folder is refused | `Proven` |
| AC-004 | `E2E-02-settings-import.png` | "Agent package imported." with the Orgs-only package listed, counts all zero | `Proven` (from a folder; GitHub not run) |
| AC-005 | IMP-14 C9 (47 checks), E2E-03 | Two instances at work at once; one failing leaves the other answering, exit 1 | `Proven` |
| AC-006 | `API-01-model-names.txt`, E2E-01 | Short and full names mapped; an unknown name exits 1 before a run, listing the names | `Proven` |
| AC-007 | RT-01, RT-02, E2E-03 measures | Command returned 0.0 to 0.8 s after the turn's last answer | `Proven` |
| AC-008 | RT-01 (Codex), RT-02 command (Antigravity), RT-04 (Claude) | `wait` names the running command and since when | `Proven` |
| AC-009 | IMP-14 C13, E2E-01, E2E-03 | Two tests scanned clean; a cross-read is a finding | `Proven` (Grok's bundled skill file is one finding, `FU-003` withdrawn) |
| AC-010 | E2E-03 on Opus 5.6 high: report, measures, safeguard log, transcript | One run command, no hand-written answer file, helper or marker list; both scans 0 findings; verdict `Better` in 91 s | `Proven` |
| AC-011 | IMP-03 to IMP-08 and the reruns above | Existing tests pass | `Proven` |
| AC-012 | E2E-03 transcript, IMP-14 | Journal path per agent and the workspace are printed; none is said so | `Proven` |
| AC-013 | GK-02 to GK-06, RT-03 round 2 | On real Grok each call is recorded 0.00 to 0.01 s after its announcement, about 25 s before the result; one call and one result; nothing marked started before an approval | `Proven` |

RT-04 holds one FAIL: its records show the asked answer at 37.0 s and two later messages written by the agent's own monitor, so the command printed the newest message, never an earlier one. The first GK live run holds one FAIL from a wrong string in the probe; the rerun passes. IMP-09 is an earlier attempt that IMP-14 replaces.

- More evidence requested: `None`
- User check needed: `No`

## Release Decision

- Decision: `Beta`
- Decided by: the user, 2027-01-01: "we need to do a new release for this one" (requirements "Release", DEC-009, SR-009; the kind was the Solution Designer's choice, user informed). The API/E2E round 2 note "No release" predates his decision.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/agent_packages.md` (delivery); `evaluation_instances.md`, `grok_build_runtime.md` (implementation)

## Release Notes Summary

- Release notes artifact: `release-notes.md`
- Release notes status: `Updated`

## Environment Or Persisted-Data Transition Notes

- No stored data changes. Delivery action required: `None`.

## Rollback Criteria

Revert the merge on `personal` and cut the next beta; revert the merge of pull request 252 for the skill. No data migration is involved.

## Finalization Record

### Ticket state and version

- Ticket moved to `tickets/done/autobyteus-1065-smooth-evaluations/`: `Yes`
- Release: `v1.5.24-beta.5`, release commit `fcd5c4de42` (version line only), annotated tag on it

### Repository finalization

- `autobyteus-workspace`: ticket branch pushed at `fa4154b2d4`; merged `--no-ff` as `0e8e59b027` (tree equal to the ticket tip) and pushed to `personal`; release commit `fcd5c4de42` pushed, then the tag.
- `autobyteus-agents`: branch at `cb108ce`; pull request 252 merged as `78ec395` with the administrator bypass (the user's standing word to merge skill changes); `main` tree equals the checked head. No GitHub review, and no independent team review of the skill text (direct route).
- User's checkouts: `autobyteus-agents` fast-forwarded to `78ec395`; `autobyteus-workspace-superrepo` fast-forwarded to `fcd5c4de42`, its 2,644 uncommitted files byte-identical before and after.
- Repository finalization status: `Completed`

### Checks before tagging (clean checkout of `0e8e59b027`; the tag adds only the version line)

Licensing, hygiene, secret gate (`v1.5.24-beta.4..HEAD`), extensions catalog and applications listing keys, server build and `api-post-release-check` (2 entries, verified): all passed. Grok plan headroom OK before and after, on-demand use unchanged. Signed-in Grok 2.0.31 turn: 1 passed, marker present, one `list_available_agents`, totals equal. Desktop signing readiness was checked by the release helper.

```
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.31)  PASS
grok        brand-new team member (2.0.31)                PASS
grok        different same-named skill (2.0.31)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.122)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.31)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    0e8e59b027487ff44a4bb4f74e8740ef4695187c
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 104s, antigravity 17s, autobyteus 6s, grok-versions 423s
result    PASS
```

### Release pipelines (tag `v1.5.24-beta.5`, tagged 12:42 UTC, last one green 13:22 UTC)

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 53140011896 | success, attempt 1 |
| Android APK Release | 53140011866 | success, attempt 1 |
| iOS App Store Connect Release | 53140011902 | success, attempt 1 |
| Server Docker Release | 53140011816 | success, attempt 1 |

No job failed. The ticket-branch push also started `Application SDK Release` (run 53138579289, because the merged base carries SDK files): verify passed, publish skipped.

### Published artifacts

Pre-release with 30 assets; `publication-check-beta.py` result PASS (updater files newer than all server files, server signatures and level 3, APK digest, updater manifests, Windows Linux archive parts, `:beta` is the new image for amd64 and arm64, `:latest` unchanged at 1.5.23). The Windows installer's SHA-512 equals `latest.yml`. GitHub Latest stays `v1.5.23`.

Release notes: the oldest-version line and, following earlier betas, this ticket's Improvements and Fixes above the generated changelog. The only other merge in the range, Application SDK 0.12.0, changes no app behavior.

- Release result: `Completed`

### Post-finalization cleanup

- Removed: the app ticket worktree, the agents ticket worktree, delivery's temporary checkout; local branches `codex/autobyteus-1065-smooth-evaluations`, `finalize/autobyteus-1065-smooth-evaluations` and `autobyteus-1065-smooth-evaluations`.
- Remote ticket branches deleted in both repositories; `git ls-remote --heads` lists none.
- Left in the user's `autobyteus-agents` checkout: the ignored file `tickets/in-progress/autobyteus-1065-smooth-evaluations/agent-package-analysis.md`.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Release complete: `Yes`
- Cleanup complete: `Yes`
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`; sent to the Solution Designer after this records commit.
