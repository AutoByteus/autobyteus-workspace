# Design Spec — autobyteus-721

## Solution And Approval Basis

- Package `autobyteus-721-release-procedure-follow-ups`; SR-002; requirements `Approved` (Solution Designer within the direction, user informed 2026-12-03).
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-721-release-procedure-follow-ups`, branch `codex/autobyteus-721-release-procedure-follow-ups`, base `origin/personal` @ `251999bb7f`; target `origin/personal`.
- Authorities read: `architecture-design.md`, `design-principles.md`, `project-documents.md`; `DESIGN.md` (rules 1–13, the gate anti-pattern, project documents), `docs/design-cases.md`, `RELEASE.md`, `TESTING.md`. Conflicts: none.

## Current-State Read

See investigation notes, "FU-719-01". In brief:
- `check()` → `verifyWitness()` compares `codePins` only with the witness commit (`check-release-trust.mjs` L42).
- The CLI main (L101-110) checks the origin URLs, then prints `check()`.
- `desktop-release.sh` L184 and L234 run the CLI before the bump.
- The release commit adds only package.json, the release notes and the migration order (L291-293 with the callers' file lists), never a pinned file (ASM-001 confirmed).

## Task Size And Architectural Risk

- `task_size`: `Medium`. One gate script and its test, two CI workflow trigger blocks, wording in RELEASE.md and TESTING.md, and one design case, all inside existing owners.
- `architectural_risk`: `High`. The change alters what a release security gate accepts and refuses (the witness may come from an older reviewed version; the commit to tag is newly checked). It changes no contract, persistence or deployment otherwise.
- Escalation trigger: any change to the signer job, the key or environment handling, or `desktop-trust-state.mjs` would be a Requirement Gap.

## Intended Change

1. **Signing gate (REQ-001…003, 005):**
   - Replace the single `codePins` set with `reviewedSigningCode`, an ordered list of reviewed versions.
   - The CLI first checks the commit to tag against the latest version, then finds the witness, which may have run any listed version.
   - Record the current code as the second version, after reviewing `7ad305aeb0`.
   - Add tests, including a repository-drift test.
2. **RELEASE.md:** 23 → 27; the signing paragraph's pin sentence; one Finalization line for starting Windows checks by hand and closing check PRs.
3. **Workflows:** add `workflow_dispatch` to `docker-launcher-windows.yml` and `private-network-windows.yml`, and remove their `codex/autobyteus-661-**` push patterns.
4. **TESTING.md:**
   - The "Docker launcher on Windows" row's trigger text (implementation).
   - A rule line that a change to a pinned signing file runs `node --test scripts/desktop-package/*.test.mjs` and records its review (API/E2E, the document's owner).
5. **`docs/design-cases.md` Case 38:** already written by the Solution Designer.

## Change Scope

| Change | Path |
| --- | --- |
| Modify | `scripts/desktop-package/check-release-trust.mjs` |
| Modify | `scripts/desktop-package/desktop-signing-witness.test.mjs` |
| Modify | `.github/workflows/docker-launcher-windows.yml`, `.github/workflows/private-network-windows.yml` (triggers only) |
| Modify | `RELEASE.md` (its own commit; wording below; PM approval before the merge) |
| Modify | `TESTING.md` (row L44: implementation; rule line: API/E2E) |
| Modify (done) | `docs/design-cases.md` (Case 38) |

**Left alone:**
- `release-desktop.yml` and every other pinned file (their bytes are what gets reviewed);
- `desktop-trust-state.mjs`, `generate-desktop-signing-key.mjs`, `desktop-first-use.mjs`, `desktop-release.sh`;
- the signer job.

**Follow-ups found during design:** none.

## Relevant Behavior And Production-Path Map

| BEH | Trigger | Path | Owner |
| --- | --- | --- | --- |
| BEH-001 | `desktop-release.sh beta/release` | CLI main → origin check → **signing code to tag** (`git show HEAD:<file>` × 5 vs the latest version) → refuse naming files | `check-release-trust.mjs` |
| BEH-002 | same | CLI main → `check()` → candidates → `verifyWitness()` → **the witness code's digests match a listed version** → signatures → witness `{…, signingCode: reviewedAt}` | same |
| BEH-003 | `node --test scripts/desktop-package/*.test.mjs` (locally, and in the build-only run that RELEASE.md requires for release-workflow changes) | drift test → files on disk vs the latest version | `desktop-signing-witness.test.mjs` |
| BEH-005/006 | `gh workflow run <file> --ref <branch>`; the finalize step | GitHub dispatch → the same job | the workflow files; RELEASE.md |

## Task Design Health Assessment

- **Change posture:** bug fix of a gate.
- **Root cause classification:** `Missing Invariant`. The right owner exists, but it enforced "reviewed signing code" on the witness path only, not on the commit to tag (Principle 1, a gate on one of two paths). The single pin set also made every reviewed change unwitnessable.
- **Refactor needed now:** no. The gate's owner and structure are right; the invariant and the list are added inside it.

## Terminology

- **Reviewed version (of the signing code):** the digests of the five pinned files at one commit, reviewed for tag-only push entry, tagged checkout, protected job, private/public equality and verification of both final images.
- **Signing code to tag:** those files at the commit `desktop-release.sh` tags (HEAD before the bump; the bump changes none of them).
- **Witness:** as today.
- `GLOSSARY.md` holds product words; these are release-tooling words used only in this script and RELEASE.md, so no glossary entry is needed.

## Legacy Removal Policy

- `codePins` is replaced by `reviewedSigningCode`; no alias. Its only importer is the test (grep).
- The `codex/autobyteus-661-**` triggers are removed.

## Data Contract

The change stores no data and changes no boundary shape, apart from the CLI's printed witness object. That object gains one field read by people and the release reports:

```js
// check-release-trust.mjs
// Each reviewed version of the signing code: the five files' sha256 at the commit it was reviewed at.
// A review checks the tag-only push entry, tagged checkout, protected job, private/public equality and
// verification of both final images. A change to any of these files appends its reviewed version here,
// in the same change; the last entry is the code a tag must carry.
export const reviewedSigningCode=Object.freeze([
  // a728fbcad3: the protected signing job as introduced.
  Object.freeze({reviewedAt:'a728fbcad3',digests:Object.freeze({
    [workflow]:'70da78493e048bfba5549709a4b185172cf78d2a49a7fc1e77d82de8ac3c3736',
    'scripts/desktop-package/sign-release.mjs':'4350754fce07acb6d5ce21f6aa22174fc3222b05f634efab606f62c45160ef1e',
    'scripts/desktop-package/release-record.mjs':'4f46536cb2de9c8d1eda118b164d81a34718326a21e04c801b17c24f2814a722',
    'scripts/desktop-package/verify-release.mjs':'5e4d9bcda89c527e6788a9768754fdf45e44be926110e39156db028562d4c20f',
    'scripts/validate_linux_updater_metadata.py':'edcf60cda28b01cd443f97e8820e72e49092b0af6ff39d4a12bb2d060ddc182a'})}),
  // 7ad305aeb0 (autobyteus-721 review): adds a clean-image run check to the two Linux build jobs;
  // triggers, permissions, the signer job, its environment and steps are unchanged.
  Object.freeze({reviewedAt:'7ad305aeb0',digests:Object.freeze({
    [workflow]:'8eea9e62207fd17b973d7f65f5132b31c9e4a382dee71f7060ace6d14312db5b',
    /* the other four: unchanged values */})}),
]);
```

- `reviewedAt`: written by the reviewer. Read by the CLI output (`signingCode` of the witness, and the version of the code to tag) and by people.
- `digests`: written by the reviewer. Read by `verifyWitness` and by the code-to-tag check. Every version lists the same five files.
- **Walk:**
  - (1) Today's head: its code equals version 2, so it passes; the newest witness with code equal to a listed version is beta.8 (version 2).
  - (2) A head with a changed workflow equals no version, so it is refused, naming the workflow.
  - (3) The first release after version 3 is appended: the head equals version 3, and the witness is beta.8 or later (version 2).
  - (4) An old witness run with unreviewed code equals no version, so it is skipped.

  Validated by the reproduction in the investigation notes: a temporary version-2 pin gave witness beta.8.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory / Primary Spine

- **SP-1 (pre-tag gate):** `desktop-release.sh` → CLI main → origin check → `checkSigningCodeToTag()` → `check()` → `verifyWitness()` → printed witness, or exit 1 and no tag. Owner: `check-release-trust.mjs`.
- **SP-2 (drift test):** `node --test` → `desktop-signing-witness.test.mjs` → `checkSigningCodeToTag({digest: file on disk})` → pass or fail naming files.

## Ownership Map And Interfaces

`check-release-trust.mjs` owns the reviewed versions, both checks and the CLI. It exports:
- `reviewedSigningCode`;
- `checkSigningCodeToTag({digest=committedDigest}={}) → reviewedAt of the latest version`. It throws `Error` (via `requireState`) whose message names the differing files and says: "Signing code at the commit to tag is not the latest reviewed version: <files>. Review the change and append it to reviewedSigningCode; no tag created." `committedDigest(file)` hashes `git -C <repo root> show HEAD:<file>` and fails loudly if git fails;
- `verifyWitness` and `check` (unchanged signatures). `verifyWitness` computes the witness's five digests and requires one listed version equal to all five (`proof`). It returns `signingCode: version.reviewedAt` in the witness object.

**Why the code-to-tag check is not inside `check()`:** `generate-desktop-signing-key.mjs` L36 uses `check()` for rotation's proof of the existing key, which is not about tagging. The CLI is the pre-tag gate, so it calls both. The new function owns one invariant and is called by two owners (CLI, test), so it is not an empty layer.

**Dependency rules:** the test depends on the script's exports only. The script adds `node:child_process` (already imported) for `git show`.

## Removal / Decommission Plan

- `codePins`: replaced; the test's import changes.
- The `codex/autobyteus-661-**` branch patterns: removed from both workflows. In `private-network-windows.yml` the whole `push:` block goes, since it had only that pattern; `pull_request` stays and `workflow_dispatch` is added. Evidence: no such remote branch; 661 is finalized.

## Workflow Shape (REQ-007)

```yaml
on:
  push:            # docker-launcher-windows.yml only
    branches:
      - "personal"
    paths: [unchanged]
  pull_request:
    paths: [unchanged]
  workflow_dispatch:
```

`permissions: contents: read` and the jobs are unchanged (QR-002).

## RELEASE.md Wording (REQ-006, 008, 009; for the founder's yes, which the PM passes on)

1. L432: "a complete release has 23." → "a complete release has 27."
2. L37-38: "Reviewed workflow/signer hash pins are in the checker. Review contract changes before updating them." →
   "The checker lists the reviewed versions of the workflow and signer files (`reviewedSigningCode`). It refuses when the commit to tag differs from the latest one, and a witness must have run a listed one. A change to one of these files appends its reviewed version in the same ticket; `node --test scripts/desktop-package/*.test.mjs` fails until it does."
3. Finalization Target, a new bullet after the Secret Gate block:
   "- Start a Windows check on a branch by hand (`gh workflow run docker-launcher-windows.yml --ref <branch>`; also `private-network-windows.yml`), never by opening a pull request: GitHub marks such a pull request merged when its commits reach `personal`, and the generated beta notes list it. Before the finalize push, close any pull request still open from the ticket branch (`gh pr list --head codex/<ticket-name>`)."

Commit RELEASE.md alone, e.g. `docs(release): asset count, reviewed signing versions, Windows checks by hand (autobyteus-721)`.

## TESTING.md

- Row L44: "(pushes to `personal` and `codex/autobyteus-661-**` touching the launcher)" → "(pushes to `personal` touching the launcher, pull requests, or by hand for any branch: `gh workflow run docker-launcher-windows.yml --ref <branch>`)". This is implementation's edit (it describes the changed trigger).
- API/E2E adds the rule for changes to the signing files.

## Tests (for implementation)

In `desktop-signing-witness.test.mjs`:
- The fixture's `codeDigest` returns the latest version's digests.
- New cases:
  - (a) a witness on the older version is accepted, and `signingCode` names it;
  - (b) a witness whose files mix versions so that they equal no version is refused (e.g. version 1 digests with one file null);
  - (c) `checkSigningCodeToTag` with the latest digests returns its `reviewedAt`;
  - (d) one changed file is refused, and the message names that file;
  - (e) a head equal to the older version only is refused;
  - (f) **repository drift:** the real files on disk under the repo root equal the latest version.
  - (g) Every listed version has exactly the five files.
- Existing cases stay, `'different signer code'` included.

## Verification (for API/E2E)

- **AC-001 (the mutation, real CLI, read-only GitHub):**
  - In a scratch worktree of the ticket branch, commit a one-line comment change to `release-desktop.yml` and run `node scripts/desktop-package/check-release-trust.mjs` with the process-only HTTPS rewrite (`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.https://github.com/.insteadOf GIT_CONFIG_VALUE_0=git@github.com-ryan:`). It must exit 1, naming the workflow.
  - Never push that branch. Remove the worktree and branch afterwards.
- **AC-002:** the same command on the ticket head: exit 0, `tag: 'v1.5.15-beta.8'` (or newer), `signingCode: '7ad305aeb0'`.
- **AC-006:** change a byte of a pinned file in the worktree, run `node --test scripts/desktop-package/*.test.mjs`, see (f) fail naming it, then revert.
- **AC-008:** `gh workflow run <file> --ref codex/autobyteus-721-release-procedure-follow-ups` for both workflows. If GitHub refuses because `personal` lacks the trigger, record it, and delivery proves it after the merge with `--ref personal`. Both runs are read-only (`contents: read`, a fake Docker, no daemon).
- No tag, no release, no Docker, no key.

## Backward-Compatibility Rejection Log

- No alias for `codePins`.
- No acceptance of an older version at the commit to tag.

## Change Sequence

1. The script and the tests.
2. The workflows and the TESTING.md row.
3. API/E2E: proofs and the TESTING.md rule.
4. Delivery: the merge, and the AC-008 proof on personal if needed. The RELEASE.md commit merges only after the PM passes on the founder's yes (SR-002).

**Can the code merge without the RELEASE.md commit?** Yes, in the Solution Designer's assessment. The gate, tests, workflows and TESTING.md row are correct on their own. Without the RELEASE.md commit, the guide keeps three things:
- the old count of 23, wrong already today;
- the old pin sentence, which is less complete but not contradicted: the checker still holds reviewed pins and still says to review before updating;
- no hand-start line. TESTING.md's row names the command.

Delivery confirms this on the final state and says so at delivery.

## Key Tradeoffs And Risks

- **DEC-721-01:** the commit to tag may differ from the witness's code when both are reviewed. A reviewed change is trusted for the first release after it on the strength of the review plus the signer job's own runtime equality check, as for every release today.
- **DEC-721-02:** each `release-desktop.yml` change needs a review entry (about 4 a month at the Oct–Nov rate), caught by the drift test in its own ticket.
- **Risk:** a reviewer appending a version without real review. It is mitigated by the version's comment naming what was checked, and by code review of that diff.
