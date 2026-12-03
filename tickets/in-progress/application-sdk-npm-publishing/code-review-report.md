# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: round 8 (`CRR-008`), the **API/E2E failure-origin review** of API-REV-005, the first real publish (DR-003). The last implementation-review result is `CRR-004` (Pass, full scorecard), the report at commit `accb11f6c3`. Its structural checks and scorecard stand, except where this round says otherwise. As this entry point requires, this round repeats neither the source audit nor the scorecard. Earlier failure-origin reports are `CRR-003` (`f10291d2b6`) and `CRR-006` (`77633f0dd5`).

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E `API-REV-005` Fail. Delivery's tag run 47093203881 (`application-sdk-v0.1.0`) failed at its first `npm publish`. Nothing is on npm.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-009, AC-009, AC-011, SCN-007, QR-001, DEC-004)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006 (publishing workflow: `verify` on every run; `publish` on the tag only, publishing "exactly the tarballs `verify` made")
- Supplemental Task Artifacts Reviewed As Context: `RELEASE.md`; `TESTING.md` (rule 14, `fb5b0c623d`); `release-deployment-report.md` (DR-003)
- Relevant Solution / Architecture / Implementation / API/E2E / Delivery Revision IDs: `SR-006` / `ARCH-REV-004` / `IR-001` (the publish step's origin, `70ff73b05e`) / `API-REV-005` / `DR-003`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-008`
- Current Review Round: `8`
- Review Scope: `N/A` (failure-origin round)
- Task size: `Large`; Architectural risk: `High`. Unchanged.

## Failure Context

- Failing scenario: SCN-007 (the release owner publishes a version), through AC-009's publish path and AC-011.
- Failing step: `.github/workflows/release-application-sdk.yml`, job `publish`, step "Publish the four packages in dependency order":
  - l.152 `tarball="$(ls tarballs/${base}-*.tgz)"`;
  - l.161 `npm publish "${tarball}" --access public --provenance`.
- Observed (runner, and API-35 from a fresh start with npm 11.21.3): `npm error command git --no-replace-objects ls-remote ssh://git@github.com/tarballs/autobyteus-application-sdk-contracts-0.1.0.tgz.git`, `Permission denied (publickey)`, exit 128. Because of `set -euo pipefail`, the loop stopped at the first package, so nothing was published.
- Expected: npm reads the argument as a local tarball and publishes the four packages in order.
- Product source involved: only the workflow's `publish` step, unchanged since `70ff73b05e` (`git log` on the workflow lists only that commit and API/E2E's test-wiring commit `70ba0ec139`). The base merge `a339d871b1` brought only unrelated server and docs changes.

## Origin Analysis

**The mechanism, confirmed in source and evidence.**
- npm reads a package argument of the form `<word>/<word>` with no leading `./`, `../`, `/` or `~/` as GitHub shorthand (`user/repo`), even when it ends in `.tgz`.
- `ls tarballs/<base>-*.tgz` prints exactly that form, `tarballs/<file>.tgz`, so npm tried `git ls-remote` on `github.com/tarballs/<file>.tgz.git`. The runner's lines and API-35 match.
- API-37 shows that a path npm treats as a file passes on npm 10.9.9 and 11.21.3: `./tarballs/…`, `${GITHUB_WORKSPACE}/tarballs/…`, `cd tarballs` with `./<file>`, or `${{ runner.temp }}/…`.

**Why the dry run passed.** The `verify` job's dry run (l.97-102) and the `publish` step are different commands:
- the dry run gets `"${RUNNER_TEMP}"/application-sdk-tarballs/*.tgz`, an absolute path that npm reads as a file;
- the publish gets a relative path, from a different folder, with `--provenance`.

The design says `publish` publishes "exactly the tarballs `verify` made". The tarballs are the same, but the commands differ in exactly what failed: how npm reads the path. So the dry run, which AC-009 relies on, never exercised the publish command's argument.

**Why the existing test passed.** `scripts/tests/test_application_sdk_release_workflow.py`, before `70ba0ec139`, ran the step with a fake `npm` that recorded `$*`. Its assertions *expected* `tarballs/…`, so they encoded the defect as the intended call (API-36: `Ran 7 tests OK` on the defective workflow). No gate ran it, either: it was in neither `TESTING.md` nor a workflow.

**Classification of origin:**
- **Implementation defect** (IR-001), in a release step that runs only on a real tag.
- **Earlier review gap (mine, CRR-001).** I reviewed this step, checked `npm view`'s exit code (C-06) and the token's scope, and accepted the fake-`npm` test as proof. It was reasonably detectable from source: the design's own claim ("publish exactly what `verify` made") invited comparing the dry-run and publish commands. They differ in path form and flags, and only the dry-run form was ever executed. A fake tool that records arguments cannot prove how the real tool reads them.

The score this lowers is CRR-004's "API/E2E Readiness 9.4", whose rationale counted the release-workflow tests as proof of the publish path. The implementation categories are otherwise unaffected.

**Not the origin:**
- the token (the step got as far as npm's spec parsing; `NODE_AUTH_TOKEN: ***` is present);
- the environment or tag gate, the artifact download, and the `ls`/`tar`/`node -p` lines (all passed before npm, per the run log);
- provenance and OIDC (never reached).

API-38 separates what a local run reaches from what only the first real publish can show: the ID token, Sigstore signing, and npmjs.org accepting the token for the `@autobyteus` scope. I accept that split.

## Findings

| Finding ID | Where | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-008 | `.github/workflows/release-application-sdk.yml`, job `publish`, l.152/l.161 | Runner run 47093203881; API-35 (fresh start, npm 11.21.3); API-36 (the new check fails 3/10 on the defect); API-39 (run 47100493757 red at the new step) | (1) Give `npm publish` a path npm reads as a file, e.g. `tarball="./$(ls tarballs/${base}-*.tgz)"` or `${GITHUB_WORKSPACE}/tarballs/…`; API-37 shows each passes. (2) Make the `verify` job's dry run use the same path form as the `publish` step, so the dry run exercises how npm reads the publish argument, as the design's "exactly" intends. Keep `set -euo pipefail` and the dependency order. (3) Run API/E2E's new check (`python3 -m unittest scripts/tests/test_application_sdk_release_workflow.py -v`) and show it goes 10/10 OK. Do not change the test to fit the workflow | `Local Fix`, implementation |

**Optional, owner's choice (not required for this finding):**
- *`--provenance` in the dry run.* Adding `--provenance` to the dry run makes it the publish command exactly. API-38 cases 4 and 5 show it passes under `GITHUB_ACTIONS=true` on npm 10 and 11. But the `verify` job also runs on pushes and pull requests, where the job has no `id-token: write` permission. Adopt it only with a runner run that shows it passes there; otherwise keep the flag on the publish step alone.
- *`npm whoami` before the loop.* It would turn an expired or wrong token into a one-line failure before any publish. It cannot prove the token may create packages in the scope.

**API/E2E's workflow edit:**
- What it is: a 5-line step at the start of the `verify` job that runs the new check.
- What I checked here: it is test wiring and leaves the `publish` job untouched. It is the reason the branch is red by design until CR-008 is fixed.
- What comes later: I review it, together with the replaced test file, in the proportional test-code review of the passing round.

## Classification

- **Failure origin:** implementation defect (IR-001), plus an earlier review gap (CRR-001).
- **Classification:** `Local Fix`, owner **implementation engineer**. API/E2E's preliminary reading is confirmed.
- **After the fix:**
  1. Targeted source review of the workflow delta (round 9).
  2. API/E2E reruns API-36 and API-37 on the fixed workflow and reads the branch's `verify` run on the fixed head.
  3. Proportional test-code review of `scripts/tests/test_application_sdk_release_workflow.py` and the wiring step.
  4. Delivery cuts the next version. `application-sdk-v0.1.0` is tagged, but nothing is published; the version and tag handling follows `RELEASE.md` and is Delivery's.
- **Affected criteria:** AC-009's publish path and AC-011. AC-001..AC-008 and AC-010 are unaffected, because the packages and the devkit are unchanged.

## Follow-ups

- Follow-ups this review added: None. FU-001..FU-008 are unchanged.

## Recommended Recipient

- `/implementation_engineer` (failure-origin confirms an implementation defect).

## Residual Risks

- Only the first real publish can show:
  - GitHub issuing the OIDC ID token;
  - Sigstore signing;
  - npmjs.org accepting the token (validity, scope permission, the organization's 2FA policy, the scope existing).
- `application-sdk-v0.1.0` exists as a tag with nothing published. Delivery handles it per `RELEASE.md`.
- Carried forward: DEC-006; API-23 Not Tested; FU-003..FU-008.

## Latest Authoritative Result

- Review Decision: `Fail` (failure origin confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (SCN-007 is a Supported Normal Scenario; the real tag run is its trigger)
- Material-Premise Gate: `Pass`, with one premise reclassified. The design premise "publish publishes exactly what verify made" held for the tarballs but not for the command. Now CR-008.
- Score Summary: N/A (failure-origin round). CRR-004's API/E2E Readiness rationale is reopened until CR-008 is fixed.
- Failure Origin: implementation defect (IR-001); earlier review gap (CRR-001)
- Classification: `Local Fix`, owner implementation
- Recommended Recipient: `/implementation_engineer`
