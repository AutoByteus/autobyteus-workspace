# API/E2E Test Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: test-code review round 3 (`CRR-010`), after API/E2E round 6 (API-REV-006). Earlier rounds:
- round 1 (`CRR-005`, Not Applicable): `33a8e1e647`;
- round 2 (`CRR-007`, Pass): `65269309ca`.

## Review Meta

- Review Round: 3 (test-code review)
- Trigger: API/E2E `API-REV-006` Pass (CR-008 fix `c88d328edc` holds under the real npm); test-code review requested for the workflow check
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-009, AC-009, AC-011, SCN-007, QR-001)
- Investigation Notes Reviewed As Context: unchanged
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-006)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006 (publishing workflow)
- Supplemental Task Artifacts Reviewed As Context: `TESTING.md` rule 14 and the SDK row (`fb5b0c623d`), `RELEASE.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-004)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-004)
- Original Code Review Report: `code-review-report.md` (CRR-009, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-010`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md` (API-REV-006)
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md`
- Delivery Revision Record Reviewed As Context (delivery re-entry only): `release-deployment-report.md` (DR-003 waits on this result)
- API/E2E Result: Pass
- Final Validation Confidence: 90%
- Prior unresolved test-review findings rechecked: none open (CR-007 resolved in CRR-007)
- Project testing guideline(s) applied: `TESTING.md` rule 14, "Run a release step with the tool it calls". See CR-009, which applies this rule to the check's own CI run.
- Supported Product Scenario Basis Confirmed: `Yes` (SCN-007 publish; SCN-007r rerun)

## Changed Durable Test Scope

| Durable Test Path | Change | Related Scenario / Requirement | Coherent Test Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `scripts/tests/test_application_sdk_release_workflow.py` | Replaced (`70ba0ec139`) | SCN-007, SCN-007r / AC-009, QR-001, CR-008 | The SDK release workflow: structure (triggers, credential scope, job gating, artifact hand-off) plus the publish step run verbatim with the real npm against a stand-in registry | 414 lines, three cohesive classes. Byte-identical through IR-004 and API-REV-006 |
| `.github/workflows/release-application-sdk.yml`, `verify` job step "Test the publish step with the real npm" | Added (`70ba0ec139`), 5 lines | the same | Runs the check in CI before the install | — |

- No durable test file changed: `No`

## Proportional Test-Code Checks

| Check | Result | Evidence / Notes |
| --- | --- | --- |
| Scenario grouping and names make intent clear | Pass | Three classes: structure, publish step, manifests. Each name states the behavior. The `assert_npm_never_needed_git` message explains the npm shorthand rule and the fix |
| Assertions prove approved requirements instead of incidental implementation details | Pass | They assert npm's own `+ name@version` report in dependency order, the token on every request and never in the output, the skip of a published version, the stop on failure, `--access public --provenance`, and `repository.url`. These are the release's observable contract. See the observation on the npm-wording dependence |
| Fixtures, setup, helpers, and data builders reuse meaningful repetition | Pass | `run_publish_step` is the single harness, with `published`/`versions` knobs. `packed_manifest` reuses the real manifests |
| Test isolation and determinism are appropriate for the exercised boundary | Pass | Per case: its own temp root, registry on an ephemeral 127.0.0.1 port, scrubbed environment (no `GITHUB_*`, `CI`, `NPM_*` leak; own HOME, cache, user and global config), `FETCH_RETRIES=0`, 180 s timeout. It is offline. Runs on the runner and locally give the same result (API-41, API-44) |
| Large files remain coherent and navigable rather than mixing unrelated scenarios | Pass | One surface: the release workflow |
| No stale, duplicated, disabled-without-reason, or compatibility-only tests remain | Pass | The fake-`npm` assertions that encoded the defect are gone, not kept beside the new ones |
| Added, updated, and removed coverage agrees with the coverage investigation and execution evidence | Pass | API-42: two correct spellings pass. D1..D4 and M1..M12 each fail 1–4 cases on npm 10.9.9 and 11.21.3 |
| Test callers and fixtures exercise an independently established supported scenario rather than proving one by themselves | Pass | SCN-007 is established by the tag run (47093203881), not by the test |
| Each test enters through its scenario's real trigger and follows the real actor's or event's steps, without a setup real use does not produce | **Fail (CR-009)** | The step is run verbatim, with real npm and an `.npmrc` shaped like `setup-node`'s. But in CI it runs only with the `verify` job's npm (Node 22's npm 10), never with the tool the publish step calls: npm `^11.5.1`, installed by the `publish` job. npm 11 coverage exists only in hand runs (API-41, IMP-32) |

**The three points API/E2E asked about:**
- **`artifact_directory()`.** It handles the expressions that matter: `${{ runner.temp }}` (the committed fix) and `${{ github.workspace }}` (API-42's alternative). A relative path resolves against the work folder, which is the job's default, and any other `${{ … }}` fails with a message that names the function to extend. Its `path:` regex reads only the download step's block. It is sound, and M2/D3/D4 prove the coupling.
- **"A failed publish stops the rest".** It is sound for what it claims. An invalid version makes the first `npm publish` fail locally on both npm 10 and 11 (the `npm view` for `name@not-semver` fails first, so there is no skip). `set -e` then ends the loop. The case asserts a `publish` call happened and that no later name or base appears in *any* npm call, not only publish calls, so the loop's own `npm view` of the next package would also be caught. The limit is stated honestly: a registry-side rejection is not exercised, because npm 10's dry run never sends the PUT. M5 (`|| true`) fails it.
- **Machine dependence.**
  - It needs `npm`, `node`, `python3` and `bash` on `PATH`, and it asserts that npm is there.
  - It needs no network, no credentials and nothing of the developer's npm config.
  - The output assertions (`^\+ name@version$`, `with tag latest and public access (dry-run)`) and the exact set of requested names depend on npm's wording and request pattern. A future npm that changes them fails loudly, so it never passes falsely. That is acceptable, and it is one more reason the CI run must use the publish job's npm (CR-009).
  - The 5-token split of each publish call assumes a temp path without spaces. On the runner and on standard temp folders this holds, so I reject it as contrived.

## Findings

| Finding ID | Test Path / Scenario | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-009 | The `verify` job's step "Test the publish step with the real npm" (workflow l.59-60), SCN-007 | The `verify` job sets up Node 22 and runs the check with its npm 10. The `publish` job runs `npm install --global npm@^11.5.1` (l.133-137) and publishes with that npm. No workflow runs the check with npm 11 (`grep` over `.github/workflows`). API-41 shows npm 11.21.3 only by hand. The spec floats: a new 11.x minor that reads the step differently would first be met by a real tag run, which is how 0.1.0 failed. TESTING.md rule 14 (yours) requires the tool the step calls | In the wiring step, also run the check with the publish job's npm: install the same spec (`npm@^11.5.1`) into a folder under `${RUNNER_TEMP}`, put its `.bin` first on `PATH` for a second `python3 -m unittest …` run, and print both `npm --version`s. Keep the first run on the runner's npm, which the dry run uses. Add a structure assertion that the wiring step's npm spec equals the publish job's (`npm@^11.5.1`), so the two cannot drift. Show it on a branch `verify` run | `Local Fix`, API/E2E |
| CR-010 | The workflow's `push.paths` filter (l.17-24); the structure test's path list (test l.95-104) | `paths` lists `scripts/application-sdk/**` and the workflow, but not `scripts/tests/test_application_sdk_release_workflow.py`. A branch that changes only the check (which `artifact_directory()` invites: "teach … the expression") does not run it. A broken or weakened check then surfaces only on the next SDK change or at a tag run. Tags ignore `paths`, so a publish never skips the check, but the failure would land at release time | Add `scripts/tests/test_application_sdk_release_workflow.py` to `push.paths` and to the structure test's expected list | `Local Fix`, API/E2E |

Both are in this ticket: the wiring is code this ticket added, and it is the local check for a problem a later stage caught (`ticket-scope.md`). Neither weakens what the check proves today: the fixed workflow, on npm 10 in CI and on npm 11 by hand. Together they are a few lines of workflow and test, owned by API/E2E.

## Follow-ups

- Follow-ups this review added: None.

## Latest Authoritative Result

- Result: `Fail`
- Changed durable test paths reviewed: `scripts/tests/test_application_sdk_release_workflow.py`; the `verify` job's wiring step
- Unresolved finding IDs: CR-009, CR-010
- Recommended Recipient: `/api_e2e_engineer` (API/E2E-owned test-code and wiring corrections)
- Notes:
  - The check itself is well built: real npm, a verbatim step, a stand-in registry with auth, an offline git/ssh tripwire, and strong mutation evidence.
  - The findings concern only *where* CI runs it (CR-010) and *with which npm* (CR-009).
  - After the fix: API/E2E reruns the check under both npms and reads a branch `verify` run. Then comes this review again, and then Delivery cuts 0.1.1.
  - The product (`c88d328edc`) needs no change.
