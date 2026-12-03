# Implementation Handoff — autobyteus-721 (the beta.8 release-procedure follow-ups)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected and passed, ARCH-REV-001 (10/10, no findings); Medium / High → `/code_reviewer`.
- Requirements doc: `tickets/in-progress/autobyteus-721-release-procedure-follow-ups/requirements-doc.md` (REQ-001…009, AC-001…010, DEC-721-01…06; SR-002)
- Investigation notes: `…/investigation-notes.md` (FU-719-01…04, the probe in `probes/`)
- Solution revision record: `…/solution-revision-record.md` (SR-001, SR-002)
- Design spec: `…/design-spec.md`
- Supplemental task artifacts: none
- Design review report: `…/design-review-report.md` (ARCH-REV-001)
- Architecture review revision record: `…/architecture-review-revision-record.md`
- Triggering rework report: N/A (initial)

## Current Implementation Summary

- Branch `codex/autobyteus-721-release-procedure-follow-ups`, base `origin/personal` `251999bb7f` (29 behind, none in the touched paths). Commits, not pushed:
  - `9a68c5a725`: gate and tests, the ticket folder, `docs/design-cases.md` Case 38;
  - `394f4eaf76`: the two workflows and the TESTING.md row;
  - `2280db8890`: RELEASE.md alone, **not to be merged before the founder's yes** (REQ-009, SR-002);
  - this handoff's docs commit.
- Implementation cycle: `Initial`. Revision record: `…/implementation-revision-record.md`. Current revision: `IR-001`.
- Related solution revision IDs: SR-001, SR-002. Architecture review: ARCH-REV-001. Code review, API/E2E, delivery: N/A. Triggering finding IDs: N/A.

## Routing Classification (Mandatory)

- Task size `Medium`, architecture risk `High` (design-spec "Task Size And Architectural Risk"): `Confirmed`. The change stayed inside the gate script, its test, two trigger blocks and the wording.
- Selected route: `Code Review`. Lightweight self-review: `Not Applicable` (Code Review route).
- New design impact or escalation trigger: `None`. Nothing touched the signer job, the key or environment handling, or `desktop-trust-state.mjs`.

## Reviewed Behavior Implementation Trace

| Behavior | Approved change | Implemented path | Result |
| --- | --- | --- | --- |
| BEH-001 / REQ-001 | The pre-tag gate refuses when a pinned file at the commit to tag differs from the latest reviewed version, naming each file | `check-release-trust.mjs`: `committedDigest(file)` hashes `git -C <repo root> show HEAD:<file>` and fails loudly when git fails; `checkSigningCodeToTag({digest=committedDigest})` compares with the last `reviewedSigningCode` entry and refuses with "Signing code at the commit to tag is not the latest reviewed version: <files>. Review the change and append it to reviewedSigningCode; no tag created."; the CLI prints "Desktop signing code to tag: <reviewedAt>" before `check()` | Tests (c), (d), (e); the real CLI on the ticket worktree |
| BEH-002 / REQ-002 | A witness is accepted when its five digests equal any listed version | `verifyWitness`: the witness's five digests must equal one listed version (`proof`), and the witness object gains `signingCode: reviewed.reviewedAt`. `check()` and `verifyWitness` keep their signatures, so rotation's `existingWitness` (`generate-desktop-signing-key.mjs`) is unchanged | Tests (a), (b); the existing 23 refusal cases, `'different signer code'` included, pass unchanged |
| REQ-003 | The current code is recorded as reviewed after reviewing `7ad305aeb0` | `reviewedSigningCode[1]` = `7ad305aeb0`, workflow `8eea9e62…`, the other four as version 1 (shared `signerFiles`) | Review below; HEAD equals version 2 |
| BEH-003 / REQ-005 | A repository test fails until a changed signing file's review is recorded | test (f): the files on disk under the repo root, through `checkSigningCodeToTag({digest})`; (g) every version lists exactly the five files | Mutation self-check (IMP-03) |
| BEH-005 / REQ-007 | Both Windows checks can be started by hand; the 661 patterns go | `workflow_dispatch:` in both; `codex/autobyteus-661-**` removed; `private-network-windows.yml` loses its whole `push:` block; `permissions: contents: read` and the jobs unchanged (QR-002) | actionlint clean; the dispatch itself is AC-008 (API/E2E, possibly after the merge) |
| REQ-006, 008, 009 | RELEASE.md: 27 assets; the reviewed-versions sentence; the hand-start and close-PRs bullet | `2280db8890`, alone, the design's wording (rewrapped to the file's width) | Held for the founder's yes |
| TESTING.md row L44 | The trigger text | "(pushes to `personal` touching the launcher, pull requests, or by hand for any branch: `gh workflow run docker-launcher-windows.yml --ref <branch>`)" | The signing-file rule line is API/E2E's (the document's owner) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`.

### Review of `7ad305aeb0` (REQ-003)

From `a728fbcad3` (version 1) to the base `251999bb7f`, only `7ad305aeb0` changed a pinned file, and only `.github/workflows/release-desktop.yml` (`git log a728fbcad3..HEAD -- <five files>`). The four signer files have the same digests at every commit. The diff adds two steps, "Verify Linux x64 / ARM64 AppImage runs in a clean Ubuntu image":
- They sit in the jobs "Build Linux x64" and "Build Linux ARM64", which use no signing environment and no secrets.
- Each runs `node scripts/desktop-package/verify-clean-image-runtime.mjs "$APPIMAGE"`, which mounts the AppImage read-only (`--mount type=bind,…,readonly`), so the artifact that is signed later cannot change.
- The tag-only push entry, the tagged checkout, the protected signer job, its environment and steps, private/public equality and the verification of both final images are untouched (the diff has no other hunks).

Version 2 is recorded with that note in its comment.

## Key Files Or Areas

- `scripts/desktop-package/check-release-trust.mjs`: `reviewedSigningCode`, `committedDigest`, `checkSigningCodeToTag`, `verifyWitness`'s version match and `signingCode`, the CLI order.
- `scripts/desktop-package/desktop-signing-witness.test.mjs`: the fixture uses the latest version; tests (a)…(g).
- `.github/workflows/docker-launcher-windows.yml`, `.github/workflows/private-network-windows.yml` (triggers only).
- `TESTING.md` (row L44), `RELEASE.md` (its own commit), `docs/design-cases.md` Case 38 (the Solution Designer's, committed as asked).

## Important Assumptions

- ASM-001: the release commit touches no pinned file. Unchanged here, so HEAD before the bump is the commit to tag.

## Known Risks

- On macOS, `node --test scripts/desktop-package/*.test.mjs` needs a resolved `TMPDIR` for the provisioning tests: FU-721-01, a base red. The witness tests are unaffected.
- `committedDigest` reads HEAD, not the working tree. An uncommitted edit to a pinned file is not seen by the gate; the drift test (f) sees it.

## Task Design Health Assessment Implementation Check

- Reviewed posture: bug fix of a gate. Root cause: `Missing Invariant`. Refactor: `No Refactor Needed`. Implementation matched: `Yes`. Design Impact: `N/A`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (`codePins` replaced, no alias; its only importer, the test, changed). Legacy behavior retained: `No`.
- Dead code in touched files removed: `Yes` (the 661 trigger patterns). Dead code elsewhere: none found.
- Shared structures tight: `Yes` (one list of versions; `signerFiles` shared by both entries).
- Design guidance reapplied: `Yes`. Deviations: `None`. Size guardrails: `Yes` (the script is 139 lines).

## Persisted Data Transition Check

`Not Affected`.

## Environment Or Dependency Notes

- The real CLI ran with the design's process-only HTTPS rewrite (`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.https://github.com/.insteadOf GIT_CONFIG_VALUE_0=git@github.com-ryan:`), so the origin check sees the official URL.
- Its reads are GitHub and `git` only. No key, backup or secret value is read or printed; the printed fingerprint is the public key's.
- No tag, no release, no push, no Docker.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `TMPDIR=$(cd "$TMPDIR" && pwd -P)/ node --test scripts/desktop-package/*.test.mjs` | `9a68c5a725` content | macOS, Node 22 | the gate, the witness, provisioning, release pipeline and record tests | REQ-001, 002, 005; AC-003, AC-004, AC-010 | Pass | `evidence/implementation/desktop-package-tests.log` | `# tests 84`, `# pass 84`, `# fail 0`; `ok … (a)` … `ok … (g)`; `ok 17 - different signer code refuses` |
| IMP-02 | The same without the resolved `TMPDIR`, on the branch and on the base | base `251999bb7f`; branch | macOS | (base-red control) | — | 27 fail on both (provisioning) | `desktop-package-tests-base-default-tmpdir-failures.txt` | the same 27 provisioning cases ("Trusted login home required"): FU-721-01 |
| IMP-03 | Mutation self-check (AC-006 is API/E2E's): append a newline to `scripts/validate_linux_updater_metadata.py`, run the witness tests, restore the file | `9a68c5a725` content | macOS | test (f) | REQ-005 | (f) fails as intended | `drift-mutation.log` | `not ok 32 - (f) repository drift…`; "not the latest reviewed version: scripts/validate_linux_updater_metadata.py"; `git status` clean afterwards |
| IMP-04 | The real gate, read-only: `GIT_CONFIG_COUNT=1 … node scripts/desktop-package/check-release-trust.mjs` in the ticket worktree | `9a68c5a725` content | macOS, `gh` read access | the CLI order, `checkSigningCodeToTag` on HEAD, the witness search | REQ-001, 002, 003 (AC-002's shape) | Pass | `cli-ticket-worktree.log` | exit 0; "Desktop signing code to tag: 7ad305aeb0"; witness `tag: 'v1.5.15-beta.8'`, `runId: 47051619179`, `signingCode: '7ad305aeb0'` |
| IMP-05 | `actionlint -shellcheck= .github/workflows/docker-launcher-windows.yml .github/workflows/private-network-windows.yml`, on the branch and on the base | `394f4eaf76` content; base | macOS | the two workflow files | REQ-007 | Pass | `actionlint.log` | exit 0, no output, on both |
| IMP-06 | The pinned files' digests at `a728fbcad3`, `7ad305aeb0^`, `7ad305aeb0` and HEAD (`git show <c>:<file> \| shasum -a 256`), and `git log a728fbcad3..HEAD -- <five files>` | — | macOS | the review basis | REQ-003 | As recorded | this handoff, "Review of `7ad305aeb0`" | only the workflow changes, at `7ad305aeb0`, to `8eea9e62…` |
| IMP-07 | `git diff` of the two workflows and RELEASE.md | the commits | — | triggers only; the three wordings | REQ-006…009 | As designed | the commits | — |

- Base merged this round: `No` (29 behind, none in the touched paths).
- Not run, and why:
  - AC-001: the mutation through the real CLI on a scratch commit (API/E2E).
  - AC-002 as API/E2E's own record.
  - AC-006 as API/E2E's own record.
  - AC-008: `gh workflow run` of both workflows, perhaps only after the merge (API/E2E, delivery).
  - The TESTING.md signing-file rule (API/E2E).
  - No tag, release, Docker or key.

## Frontend Rendered-Result Check

`Not Applicable`: no rendered UI.

## Downstream Coverage Hints / Suggested Scenarios

- AC-001 on a never-pushed scratch branch: the CLI's first line is the refusal naming `.github/workflows/release-desktop.yml`, before any witness read.
- On macOS, run the desktop-package tests with a resolved `TMPDIR` (FU-721-01).

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-001, AC-002, AC-006 and AC-008 as the design's Verification section; the TESTING.md rule line.
