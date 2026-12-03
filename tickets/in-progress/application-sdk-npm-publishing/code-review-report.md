# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: round 9 (`CRR-009`), a targeted delta review of IR-004, which fixes CR-008 from the round-8 failure-origin review.

Earlier reports:
- `CRR-004` (Pass, last full scorecard): `accb11f6c3`
- `CRR-006` (failure origin): `77633f0dd5`
- `CRR-008` (failure origin, CR-008): `b61c4533a8`

Every section this delta does not touch carries CRR-004's evidence forward.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-009, AC-009, AC-011, SCN-007, QR-001)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006: the publishing workflow; `publish` publishes exactly what `verify` made.
- Supplemental Task Artifacts Reviewed As Context: `RELEASE.md`; `TESTING.md` rule 14
- Relevant Solution / Architecture / Implementation / API/E2E / Delivery Revision IDs: `SR-006` / `ARCH-REV-004` / `IR-004` / `API-REV-005` / `DR-003`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-004, Checks Run IMP-32..IMP-35)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-009`
- Current Review Round: `9`
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence:
  - The code delta is `git show c88d328edc`: one file, `.github/workflows/release-application-sdk.yml`, +8/-2.
    - The `publish` job's `download-artifact` path changed.
    - The publish step's tarball path changed.
    - Comments were added in both jobs.
  - `1d270874cb` holds only ticket documents and evidence.
  - The change stays within CR-008. No package, devkit, release-script, test or other workflow file changed. `scripts/tests/test_application_sdk_release_workflow.py` is byte-identical to API/E2E's `70ba0ec139`.
- Trigger: implementation rework IR-004 for CRR-008
- Prior Review Round Reviewed: round 8, `CRR-008`
- Latest Authoritative Round: 9

## Routing Classification Review

- Task size `Large`, risk `High`, route `Implementation Review`. Unchanged by the delta.

## Review Scope

- Reviewed:
  - the `publish` job (download, publish step);
  - the `verify` job's dry run and pack/upload steps (the folder and the path form they share);
  - how API/E2E's check resolves `${{ runner.temp }}` (`artifact_directory`, l.198-203).
- Checks reused: IMP-32..IMP-35 ran on `c88d328edc`, and no code changed after them. I reran nothing.
- Explicit exclusions:
  - The replaced workflow test and its 5-line wiring step. Those are API/E2E's durable test code, reviewed in the proportional test-code review after API/E2E's passing round.
  - Everything outside the workflow (CRR-004 stands).

## Upstream Behavior And Production-Path Basis Confirmation

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| BEH-009 / SCN-007 (publish a version) | Confirmed | The tag push runs `verify`, which packs into `${RUNNER_TEMP}/application-sdk-tarballs` (`--keep`), dry-runs `npm publish "${tarball}"` with the absolute path from that folder (l.103-105) and uploads `*.tgz` from it. Then `publish` downloads the artifact to `${{ runner.temp }}/application-sdk-tarballs` and, for each base in dependency order, runs `ls "${directory}/${base}"-*.tgz` → an absolute path → `npm view` skip → `npm publish <absolute> --access public --provenance` | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-007 | REQ-009, AC-009, AC-011 | Operational | Release owner / Delivery | Publish a version | `application-sdk-v*` tag push | Normal | as in the behavior row above | the four packages are published in order with provenance | IMP-34 (b): both npm versions, `step exit 0`, 0 git/ssh calls, four absolute-path `publish` calls in order; tag run 47093203881 for the defect | Supported Normal Scenario | Use |
| SCN-007r | SCN-007 | Operational | Delivery | Rerun a publish that stopped partway | "Re-run failed jobs" | Edge (explicit) | a fresh runner's `runner.temp`; the artifact is still available from `verify`; the `npm view` skip | already-published packages are skipped | API-38 (rerun skips all four, stand-in registry); download path unchanged on a rerun | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Trigger | Path / Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-30 | `${{ runner.temp }}` in the `download-artifact` `with.path` | SCN-007 | tag run | the `runner` context is available in step `with:`. On the runner it equals `RUNNER_TEMP`, which the step reads | `verify` already uses `${{ runner.temp }}` in `upload-artifact` (l.111); API/E2E's check resolves the path as the job does, and M2 (IMP-33) fails when download and step disagree | Reject | — | Correct |
| C-31 | Artifact layout: are the tarballs at the folder's root after download? | SCN-007 | tag run | the upload is a `*.tgz` glob from one folder, so the files sit at the artifact root. The failed run's `ls`/`tar`/`node -p` lines passed with `path: tarballs`, so the layout holds; only the folder changed | tag run 47093203881 log (via API-35) | Reject | — | Proven by the real run |
| C-32 | The dry run still omits `--provenance` | design "exactly" | — | the only remaining difference between the two commands; provenance and OIDC are shown only by a real publish | `verify` has no `id-token: write`; the durable check asserts its absence; TESTING.md rule 14 records the limit | Reject (residual) | — | The CRR-008 option stays optional; the reason is recorded in the handoff |
| C-33 | The `ls` glob `${base}-*.tgz` could match two files | SCN-007 | — | `--keep` packs into a fresh folder and the four bases have distinct prefixes. A second match would make `tarball` multi-line, and `tar` would fail loudly before `npm publish` | `verify-packed` creates the folder per run | Reject | — | Contrived; it fails safe |
| C-34 | `npm whoami` not adopted | CRR-008 option | — | an expired token fails at the first `npm publish` instead, before anything is published (`set -e`) | handoff | Reject | — | Optional; it would add a publish-time behavior outside CR-008 |

## Structural / Design Checks

Rows the delta does not touch carry CRR-004's `Pass`.

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Implementation matches approved behavior-defining artifacts | Pass | `publish` now reads the tarballs from the folder `verify` made and dry-ran, by the same absolute path form. This makes "exactly what `verify` made" true for the argument as well | — |
| Ownership boundary / credential scope | Pass | `NODE_AUTH_TOKEN` is still only in the publish step's `env`; `id-token: write` only on `publish`; the environment gate is unchanged | — |
| Patch-on-patch complexity control | Pass | The path was fixed at its source (the download folder) rather than prefixing `./` onto a second folder | — |
| Naming / readability | Pass | `directory` is named once. The comments in both jobs give the npm parsing reason and point at each other | — |
| No unjustified duplication | Pass | The folder name appears in the pack step, upload, download and publish step, the places GitHub requires it. The check fails if they disagree (M2) | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass | API/E2E's check runs the step verbatim with the real npm: 10/10 on npm 10.9.9 and 11.21.3 (IMP-32). M1..M3 each fail 3/10 (IMP-33). IMP-34 runs both steps verbatim: `step exit 0`, 0 git/ssh calls | — |
| API/E2E readiness for the next workflow stage | Pass | The branch `verify` run on the fixed head is left to API/E2E (needs the push) | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Before (raw) | After (raw) | `>500` | `>220` Delta Check | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `.github/workflows/release-application-sdk.yml` | 162 | 168 | Pass | Pass | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

`Pass`. The relative `tarballs/` folder is replaced, not kept beside the new one.

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- No docs change is needed: `RELEASE.md` describes the publish flow, not the folder. `TESTING.md` rule 14 (API/E2E) already records the real-tool check.

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| "publish publishes exactly what verify made" (design) | Confirmed for the tarballs and the path form | Same folder and absolute form in both jobs (IMP-34). Only `--provenance` still differs (C-32) |
| npm reads `a/b.tgz` as GitHub shorthand | Confirmed; now handled | Tag run 47093203881; M1/M3 (IMP-33) |

## Review Scorecard (Mandatory)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | The pack → upload → download → publish spine now uses one folder and one path form | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | Token and OIDC scope unchanged | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | The dry-run and publish commands differ only by `--dry-run`/`--provenance` | `exited` never settles on a requested stop (documented, unchanged) | — |
| 4 | Separation of Concerns and File Placement | 9.4 | Unchanged | — | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.5 | Unchanged | — | — |
| 6 | Naming Quality and Local Readability | 9.5 | Comments carry the npm parsing reason in both jobs | — | — |
| 7 | API/E2E Readiness | 9.4 | Reopened in CRR-008 and restored: the publish step now runs with the real npm (10 and 11) against a stand-in registry, and the mutations show the check catches the defect | OIDC, Sigstore and npmjs.org acceptance are shown only by a real publish | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.4 | Publish path correct on both npm versions; rerun skip unchanged | Same residual as above | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Folder replaced, no fallback | — | — |
| 10 | Cleanup Completeness | 9.5 | Mutations restored (0 differing files) | — | — |

## Findings

None open. **CR-008 Resolved.** The `publish` job downloads to `${{ runner.temp }}/application-sdk-tarballs` and passes npm the absolute path. The dry run already used that folder and form. Evidence:
- IMP-32: 10/10 on npm 10.9.9 and 11.21.3.
- IMP-33: M1..M3 each fail 3/10.
- IMP-34: 0 git/ssh calls, and four ordered absolute-path `publish` calls.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule), then an informational note to `/implementation_engineer`.

## Residual Risks

- Shown only by the first real publish:
  - the GitHub OIDC token;
  - Sigstore signing;
  - npmjs.org accepting the token for the `@autobyteus` scope (validity, permission, 2FA policy).
- `application-sdk-v0.1.0` is tagged with nothing published. Delivery handles the version and tag (`RELEASE.md`).
- Carried forward: DEC-006; API-23 Not Tested; FU-003..FU-008.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.48 average; every category ≥ 9.4
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CR-008 is fixed at its source. Both jobs now give npm the same absolute path from the same folder, and the real-npm check passes on both npm versions and fails on each mutation.
