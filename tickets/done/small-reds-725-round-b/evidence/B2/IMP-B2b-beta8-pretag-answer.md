# IMP-B2b: did beta.8's pre-tag checks run the two release-script tests, and with which TMPDIR?

Author: implementation engineer, autobyteus-725 Round B, 2026-12-03. Read only. Sources: `RELEASE.md` and
`.github/workflows/*.yml` at base `bade199959`, `scripts/desktop-release.sh`, `scripts/release_smoke.py`, and the beta.8
record `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.8-autobyteus-719-20261203/`.

## Answer

| Test | Beta.8 local pre-tag checks | Beta.8 release workflow (after the tag push) | Affected by the macOS TMPDIR red? |
| --- | --- | --- | --- |
| `scripts/desktop-package/desktop-trust-provision.test.mjs` (with the other `scripts/desktop-package/*.test.mjs`) | **Not run.** `RELEASE.md` "Checks Before Tagging" (L164-180) lists only licensing, hygiene, the Secret Gate and `release_smoke.py`, plus the signing-readiness check inside the release helper. The record's "Checks Before Tagging" table (`release-deployment-report.md` L19-35) and `evidence/delivery/pretag-gates.txt` show exactly those, plus typechecks, contract dist, the fresh-start build, iOS gates and the Windows launcher run. Neither test file appears. | **Run, and passed.** `release-desktop.yml` step "Check native and signed-record units" runs `node --test scripts/desktop-package/*.test.mjs` in `build-linux-x64` (`ubuntu-22.04`, L418-420) and `build-linux-arm64` (`ubuntu-24.04-arm`, L537-539). Beta.8's Desktop Release run 47051619179 reports Build Linux x64 = success and Build Linux ARM64 = success (`rollout-workflow-runs.txt`). The workflow sets no `TMPDIR`, so Node uses the runner's default `/tmp`, which is not a symlink. | No. The red needs a temp root whose real path differs from its path. macOS's default `TMPDIR` (`/var/folders/...` → `/private/var/...`) has that; the Linux runners' `/tmp` doesn't. The macOS jobs don't run these tests. |
| `scripts/tests/test_desktop_release_clean_image_step.py` | **Not run.** It isn't in the pre-tag list, the release helper (`scripts/desktop-release.sh`) or `release_smoke.py`. | **Not run.** No workflow under `.github/workflows/` runs it. `RELEASE.md` names it only in the Workflow Reference (L707) as the test of the workflow's clean-image steps. It runs only when a ticket runs it. | n/a for beta.8. Locally on macOS it failed 2 subtests (L141) with the default `TMPDIR` until this round's fix. |

So beta.8's checks never ran either file on macOS. The one place a release ran the Node file was on Linux, where the red
can't occur. The macOS red only affected ticket-level local runs. This round fixes it in the tests
(`IMP-B2a-02`, `IMP-B2a-04`).

The `TMPDIR` wording for the founder's question is a proposal only: `../proposals/tmpdir-command-wording.md`. No rule
file was changed (DEC-B1).
