# Delivery report · Round 14 · autobyteus-98 (autobyteus-109) / package-root-and-computer-folder-tests

## DR-002 · 2026-12-15 UTC · Finalization

**Authority.** DEC-005 (standing user rule): a round that passes its reviews and validation is archived, merged `--no-ff` and pushed to `personal` without a separate question. No release, publish, version change or tag (DEC-001). Task 109 adds: re-fetch before the merge (done), and tell the Project Task Manager the merge commit (given to the Solution Designer in the terminal message, see below). Scope, release and any `Needs user` decision still go to the user; none was open.

**Review and verification.** Requirements and design unchanged since SR-003. Small / Low direct route plus the standing review rule: [ARCH-REV-001 and ARCH-REV-002](design-review-report.md) Pass 10.0 each, [CRR-001](code-review-report.md) Pass 10/10, [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.2%. AC-001, AC-002, AC-004, REQ-001, REQ-003, UC-001 and UC-003 Proven; REQ-002 met by the base; AC-003 dropped by SR-003. Evidence `Sufficient` (DR-001).

**Refresh and impact.** `origin/personal` was `86a04b4aecc19e5b2ef62b9f755c0ef87fb35788` at every fetch after the DR-001 integration (05:18, 05:22, 05:23 and 05:23 UTC, the last one immediately before the push). Nothing further was incoming, so the DR-001 results stand and no rerun was needed beyond the gates on the real commits.

**Guide steps that do not apply.** RELEASE.md's "Application SDK packages (npm) > Dry run" is for a change to one of the four SDK packages; the SDK workflow's path filter matches none of this ticket's paths, the ticket branch was never pushed and the push to `personal` started no workflow run. No build step, gate, workflow or Dockerfile changed, so no build-only release run is due.

**Repository finalization: completed.** [Finalization evidence](evidence/DR-002-finalization.log).

- Archived the ticket folder under `tickets/done/package-root-and-computer-folder-tests` (157 renames, 6 additions: the five delivery records and the DR-001 integration log). Only ticket paths were staged; the untracked `dist/` folders were not.
- Ticket commit **`0722b20a6191cbdf91b8489d014b38d39507132b`**; `--no-ff` merge **`2d1a4a90d3554986808b6cb83371cc6ce7ec2338`** (first parent `86a04b4aec`, second `0722b20a61`) from `finalize/package-root-and-computer-folder-tests`. Identical ticket and merge trees (`e7acae20973a`). The merge's parents and tree were checked before any gate ran; no error was printed and no tracked modification was listed at checkout.
- On the merge: strict `pnpm check:module-cycles` against the freshly fetched base: server `src` 83/672/76, 306/1944/113 and 397/2485/133, 90 / 225 / 259 reciprocal pairs, no pair gone, 0 new, no finding. Licensing consistent (9,938 files), artifact hygiene passed (124,083 files), test catalog OK (3,618 files, 65 groups), Secret Gate PASS over 17 commits. The typechecks stand on the validated product tree (0 paths differ outside `tickets/`).
- Normal `git push origin HEAD:personal` (`86a04b4aec..2d1a4a90d3`); `ls-remote` confirmed the exact merge at 05:23 UTC.
- The user's checkout was on `personal` (at `fbc8f0c305`, one commit behind), 0 local-only commits, no tracked modification, and was fast-forwarded with `git merge --ff-only` to `2d1a4a90d3`. Its untracked `.claude/`, `autobyteus-application-sdk-contracts/dist/`, `task-plans/` and `web-ui-sites/` were left alone; its status was identical before and after; no stash exists.
- The local ticket branch (never pushed; its tip is an ancestor of `personal`), the dedicated worktree, the `finalize/` branch and scratch are removed after the records-only commit that carries these updated records.
- **Merge commit for the Project Task Manager (Task 109, so that autobyteus-16 can be updated): `2d1a4a90d3554986808b6cb83371cc6ce7ec2338`.** Delivery's handoff rules name only the Solution Designer, so the commit goes to it in the terminal message with the request to relay it.
- No release, publish, version change or tag. If necessary, revert the merge against parent 1 in a reviewed change; no data rollback is required.

---

Everything below is the DR-001 assessment made before the merge. Where it says "pending" or "in progress", DR-002 above supersedes it.

---

## DR-001 · 2026-12-15 UTC · Verified locally; finalization under DEC-005 in progress

## Release / Publication / Deployment Scope

No release, publication, tag, version change, deployment or rollout is requested or planned. DEC-001 (and Task 109's constraint) say: no publish, version or tag this round. `autobyteus-server-ts` stays at 0.1.1. Scope of this delivery: bring in the latest base, check the integrated state, verify from the evidence, and finalize the repository under DEC-005 and Task 109's two constraints (re-fetch before the merge; tell the Project Task Manager the merge commit, so that autobyteus-16 can be updated).

## Project Release Guide

- Release guide: `RELEASE.md` at the repository root, blob `5c1795228add` on `origin/personal` `86a04b4aec` (unchanged since the last five rounds). Testing guide `TESTING.md`: blob `298591eb8d7f` ("Rerun by impact" followed as written).
- Guide steps that were checked and do **not** apply: "Application SDK packages (npm) > Dry run" (the ticket changes one test file of `autobyteus-server-ts`, not one of the four SDK packages; the SDK workflow's path filter matches none of the ticket's paths: 0 of the 158 own paths, checked in the integration log), and the build-only release runs (no build step, gate, workflow or Dockerfile changes). The two beta releases recorded in the incoming commits (`anthropic-thinking-prefix-binding`, `autobyteus-344-harnesses-on-every-node`) are those tickets' releases, not this one's: nothing of them is rerun or repeated here.
- Deviations from the guide and why: `None`. The guide's rule that delivery audits before the merge and does not redo it is followed: API/E2E's validation stands; the base moved by documents only, so nothing reran beyond the cheap gates.
- Proposed guide fixes: `None`.

## Handoff Summary

- Handoff summary artifact: [handoff-summary.md](handoff-summary.md), status `Updated`
- Delivery revision record: [delivery-revision-record.md](delivery-revision-record.md), current revision `DR-001`
- Notes: [docs-sync-report.md](docs-sync-report.md), [delivery-coverage-investigation.md](delivery-coverage-investigation.md) (the plan, written before any check ran), [integration evidence](evidence/DR-001-integration.log)

## Initial Delivery Integration Refresh

- Bootstrap base reference: `21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019`.
- Latest tracked remote base reference checked: `origin/personal` `86a04b4aecc19e5b2ef62b9f755c0ef87fb35788`, fetched at the start of this delivery (05:16 UTC) and again before the gates (05:18 UTC); unchanged between the two.
- Base advanced since bootstrap or previous refresh: `Yes`, by two commits (`fbc8f0c305`, `86a04b4aec`), archived ticket documents only: 17 paths under `tickets/done/`, 0 elsewhere. API/E2E had seen the same two commits at the end of its round and a trial merge clean.
- New base commits integrated into the ticket branch: `Yes`.
- Local checkpoint commit result: `Not needed`. The tracked tree was clean at `95fbb5cbf6`; two generated `dist/` folders (backend SDK and SDK contracts) are untracked build output, not mine, and stay out of Git.
- Integration method: `Merge` (`git merge --no-ff -F <message file> origin/personal`, no `-q`), done before any delivery edit; `git stash create` exited 0 first.
- Integration result: `Completed`: merge `a7c83a60cdfedf98c95754554f1870a4ba7f965a`, parents `95fbb5cbf6` and `86a04b4aec`, no conflict. The paths it added are the 17 incoming ones (sorted-list md5 `b2638ca9aaee` equal to the base's old-to-new diff); it changed none of the ticket's own 158 paths.
- Rerun plan: [delivery-coverage-investigation.md](delivery-coverage-investigation.md). Own set 158 paths (1 product, 157 ticket folder), incoming 17 documents, overlap none.

| Group | What ran | Result |
| --- | --- | --- |
| 1 · Whole-tree gates | Strict `pnpm check:module-cycles` on `a7c83a60cd` (target = base `86a04b4aec`), run first | Pass: server `src` 83/672/76, 306/1944/113 and 397/2485/133 at depths 1, 2 and 3; totals 90 / 225 / 259; 0 new, none removed; review: no finding. The untracked `dist/` folders did not stop the check |
| 1 | `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`, `pnpm check:test-catalog` | Pass; licensing 9,938 files; hygiene 124,077 files; catalog 3,618 test files in 65 groups, 718 folder lines |
| 1 | `scripts/check_secrets.sh origin/personal..HEAD` | Pass: 15 commits, no secrets |
| 1 | `git diff --check`; scope oracle | Clean; the product diff against the base is one path (`M` `unreadable-package-root.test.ts`, +46 −2) |
| 1, typechecks | Not rerun | Only documents came in, so both typechecks stand on the product tree they passed on: server `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` (API-05a) and web `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` (API-05b), both on the validated commit `cfc8651b40` |
| 2, 3, 4, 5, 6 | Files in both sets; ticket tests on an incoming file; incoming tests on a ticket file; environment; lists | None applicable: the incoming change is 17 documents, no source, test, manifest, lockfile, workflow, script, Dockerfile or guide |

The gates ran as `env -i` with a disposable HOME and TMPDIR; no test ran in delivery. The first pnpm call in the fresh HOME made corepack download the repository's pinned pnpm 10.28.2 from the npm registry into that disposable HOME (recorded in the integration log); the other gates need no network. No node on port 8000 or 8001, no provider, no vault key and no real data were touched. The first runs needed no retry.

## Verification Judgement

Evidence: `Sufficient`. Judged by opening the cited lines of API/E2E's logs, not only its summary:

- **AC-001 (as root: 2/2; removing the stand-in makes both fail again; REQ-001, UC-001).** API-06a: at real root (`uid=0`, `CapEff: 00000000a82425fb`, `CAP_DAC_OVERRIDE in effective set: 1`) the file at the tip (81 lines, no `ignoresPermissions`) gives `Tests  2 failed (2)` with `expected [ 'alpha', 'ext' ] to deeply equal [ 'alpha' ]` and `expected null to match object { …(3) }`, and at the head (125 lines, `ignoresPermissions` twice) `Tests  2 passed (2)`; `status per case: base failing 2, HEAD failing 0`. API-06b: a non-root uid with `CAP_DAC_OVERRIDE` (`CapEff: 000001ffffffffff`): the same `2 failed` then `2 passed`. API-07a: M1 (no stand-in) and M10 (probe forced false) each `Tests  2 failed (2)`; M9 (probe inverted) `2 failed`. API-11a: both cases `✓` inside the whole suite as root with loopback.
- **AC-002 (as an ordinary user: 2/2 with the stand-in inactive; REQ-001, UC-003).** API-06c: `uid 65534, CapEff: 0000000000000000`, `readdirSync of a 0o000 folder failed: EACCES -13 scandir => permissions are enforced here`; the tip `2 passed (2)` and the head `2 passed (2)`; `status per case: base failing 0, HEAD failing 0`. API-08 (ordinary user): `ignoresPermissions=false`, every `chmod … done (stand-in inactive)`, no `denyReads` and no `refused` line. API-07b: M1, M9, M10 and M11 each still `2 passed (2)`: the real `chmod` decides. API-11c: both cases `✓` inside the whole suite as an ordinary user.
- **REQ-001 (the stand-in installs only where the probe says so, refuses as POSIX does, and is lifted).** API-08 at real root: `ignoresPermissions=true`; `denyReads` then `refused readdir <base>/external/agents` once in the first case and twice in the second; `chmod 755 done` followed by `lift (restoreAllMocks)`; nothing mocked at the end of the file. API-07a: M2, M4b and M12 (not lifted, or put up for `0o755`) and M3, M6 (the folder's own `readdir` let through) and M8 (wrong error) each fail exactly the second case (`1 failed | 1 passed (2)`); the seven survivors (M4, M5, M6b, M7, M11, M13, M14) are explained by API/E2E as three equivalent and four fidelity. API-08c: `identical to the kernel's answer: 19 of 29; different: 10`; the ten are synchronous `fs` readers, streams, writes and `access(R_OK)` of the folder itself, none reached by the cases.
- **AC-004 and REQ-003 (scope, both folders, whole suite, graph).** API-03: `src paths in the diff: 0`, `any other path outside tickets/: 0`, one path `46 2`; `expect( lines: base 9, HEAD 9; identical multiset: yes`; `case titles at base: e410789315b7; at HEAD: e410789315b7; number of it( : 2`. API-09a and API-09b: the folders `tests/unit/agent-package-definitions` and `tests/unit/computers` pass 22 files, root `302 passed | 1 skipped (303)`, ordinary user `303 passed (303)`. API-10a and API-10b: the catalog groups `agent-packages` (server-unit 20 files, one of them the changed file) and `computers` pass. API-11a (root, loopback): `Test Files  4 failed | 1250 passed | 5 skipped (1259)`, `Tests  5 failed | 10880 passed | 15 skipped (10900)`; API-11c (ordinary user): `3 failed | 1251 passed`, `5 failed | 10885 passed | 10 skipped`. API-11b: the failing files rerun at the tip in the same runner, `failing at base: 5; failing at HEAD: 5`, `failing at HEAD and not at base` empty. API-11f (ordinary user): `failing at base: 3; failing at HEAD: 5`, the two extra are ETag cases F11 and F14, and API-11g shows the family flaking at both commits (seven runs each, a different set every time, even `24 passed (24)` at either). API-11d: the causes of the other reds (offline corepack, the image marker, root writes a read-only file) each reproduced with its control. API-14a and API-04b: strict `no new reciprocal folder pair (exit 0)`, counts equal to the tip's. API-05a and API-05b: typechecks at baseline.
- **UC-003, REQ-002, AC-003.** UC-003 is covered by API-06c, API-07b, API-08, API-09b and API-10b on Linux as an ordinary user; macOS is `Not Tested` and no criterion needs it (the probe reads behavior). REQ-002 is met by the base: API-01 `the refusals file is the base's: 0 difference(s)`, and its 10 cases pass in both environments (API-09). AC-003 was dropped by SR-003.
- **Others.** API-12a and API-12b: the e2e layers pass (the agent-packages e2e as root `22 passed | 2 skipped`; the computers' live E2E is gated: 10 files and 72 cases skipped). API-13b, API-13c and API-13e pass; API-13d `native-input-history` is red at load (module deleted by `c17a11f2ef`), as on the base. API-15: gitleaks `no leaks found` and `secret gate: PASS` over 13 commits (delivery's own run over 15 above).
- **Confidence.** Pass 95.2% (97, 97, 93, 94, 96, N/A, 94; post-repository 93.0%); no category below 90%. Every critical acceptance criterion is directly proven. What was mocked: `fs.promises` reads of one folder, by design (the ticket's subject); no live provider. What was not tested and why is listed in the handoff summary.
- No accepted unverified risk (`DEC-*` rows) applies; no user check, waiver or user-only part exists.

## Repository Finalization

In progress under DEC-005; DR-002 supersedes this section when it is done. Steps and the finalization evidence are recorded in DR-002.

## Rollback

Revert the merge commit against its first parent in a reviewed change. No data, schema or deployed state is involved, and nothing was published: the change is one unit-test file (no source, setting, API or storage), the package version is untouched, and nothing at runtime changes.
