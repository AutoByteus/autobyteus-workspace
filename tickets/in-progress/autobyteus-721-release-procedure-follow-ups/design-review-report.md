# Design Review Report — autobyteus-721: release-procedure follow-ups of beta.8

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-721-release-procedure-follow-ups/tickets/in-progress/autobyteus-721-release-procedure-follow-ups/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `…/investigation-notes.md`
- Upstream Solution Revision Record: `…/solution-revision-record.md` (SR-001)
- Reviewed Design Spec: `…/design-spec.md`
- Supplemental Task Artifacts Reviewed: `probes/verify-published-linux-signatures.mjs`, `probes/published-linux-signatures.txt`; `docs/design-cases.md` Case 38 (uncommitted)
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer handoff 2026-12-03, Architecture Design Complete (Medium / High)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - Worktree at base `251999bb7f`. `origin/personal` is 29 commits ahead. None of them touches `scripts/desktop-package`, `scripts/desktop-release.sh` or `.github/workflows/{release-desktop,docker-launcher-windows,private-network-windows}.yml`; the diff in those paths is empty.
  - Files read in the worktree. Nothing was run against GitHub or Docker by this review.

## Routing Classification Review

- `Medium` / `High`: a release security gate's acceptance and refusal rules change. Review required: `Yes`. Correction: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Statements about existing code, opened at their lines:
  - **The gate, `check-release-trust.mjs`:**
    - `codePins` (`:10-19`) is compared only inside `verifyWitness` with the witness commit (`:42`);
    - `check()` walks candidates and skips runs older than the secret (`:86-100`);
    - the CLI main checks the origin URLs, then prints `check()` (`:101-112`).
  - **What the pins cover:**
    - the pinned scripts import only each other and Node built-ins (`sign-release.mjs:3-7` → `release-record.mjs`; `verify-release.mjs:2-4` → `release-record.mjs`);
    - the signer job (`release-desktop.yml:~645-700`, `environment: desktop-release-signing` `:659`) runs only `sign-release.mjs` and `validate_linux_updater_metadata.py`, plus the standard checkout, node and artifact actions.
  - **The release helper:**
    - `desktop-release.sh` calls the gate at `:184` and `:234`, before the bump;
    - `commit_tag_and_push` (`:284-296`) commits only the files its callers pass and tags that commit. ASM-001 holds: the release commit changes no pinned file, so `git show HEAD:<file>` before the bump equals the tagged commit's bytes, given `ensure_clean_worktree`.
  - **Rotation:** `generate-desktop-signing-key.mjs` uses `check()` as its existing-key proof, so keeping the head check outside `check()` leaves rotation unchanged.
  - **The two Windows workflows:** each keeps `permissions: contents: read` and reads no secrets. The `codex/autobyteus-661-**` pattern appears only in the two workflows and in TESTING.md `:44` (`git grep`, tickets excluded). All three are in the change scope.

| Behavior | Design Alignment | Trigger / Evidence | Target Path / Spine | Status | Required Action |
| --- | --- | --- | --- | --- | --- |
| BEH-001 refuse unreviewed code at tag | Pass | Pass | Pass | Confirmed | — |
| BEH-002 current witness after a reviewed change | Pass | Pass (reproduced: version-2 pin → witness beta.8) | Pass | Confirmed | — |
| BEH-003 drift test | Pass | Pass | Pass | Confirmed | — |
| BEH-004 asset count | Pass | Pass (measured 27) | Pass | Confirmed | — |
| BEH-005 manual start | Pass | Pass | Pass | Confirmed (AC-008 alternate stated) | — |
| BEH-006 no check-only PR in notes | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| probe + result (28/28 verified) | Pass | Pass | Pass | Pass | Pass (evidence, read-only) | — |
| Case 38 (`docs/design-cases.md`) | Pass | Pass | Pass | Pass | Pass (uncommitted; implementation commits it) | — |

## Task Design Health Assessment Verdict

`Pass`: bug fix; `Missing Invariant` (a gate on one of two paths, Principle 1); no refactor, because the owner is right.

## Data Contract Verdict

| Record / Message | Fields | Identities / Lifecycle | Walked + Examples | Real Data / Deps | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `reviewedSigningCode` (ordered versions: `reviewedAt`, five `digests`) | Pass | Pass (append-only; the last entry is the code to tag) | Pass (four walks) | Pass (measured digests; the reproduction) | Pass | Pass |
| CLI witness output `+ signingCode` | Pass | Pass | Pass | N/A | Pass | Pass |

## Spine Inventory Verdict

| Spine | Readable | One Owner, Call Order | Verdict |
| --- | --- | --- | --- |
| SP-1: `desktop-release.sh` → CLI → origin check → `checkSigningCodeToTag()` → `check()` → `verifyWitness()` → witness, or exit 1 | Pass | Pass | Pass |
| SP-2: `node --test` → drift test → `checkSigningCodeToTag({digest: file on disk})` | Pass | Pass | Pass |

## Boundary Encapsulation / Dependency Direction / Interface Boundary

`Pass`:

- `check-release-trust.mjs` owns the versions, both checks and the CLI.
- `checkSigningCodeToTag` has two callers, the CLI and the test, and owns one invariant, so it is not an empty layer.
- `committedDigest` fails loudly when `git` fails.
- No new dependency.

## Reuse / Allocation / Shared Structure / Vocabulary / Files / Placement

`Pass`:

- every version lists the same five files, checked by test (g);
- design words only, and no glossary entry is needed;
- the change scope is complete.

## Removal / Legacy

`Pass`: `codePins` is replaced with no alias (its only importer is the test), and the 661 triggers are removed with their evidence. In `private-network-windows.yml` the `push:` block goes entirely; it fired only on 661 branches, so no `personal` coverage is lost.

## Persisted-Data Transition

N/A (`Not Affected`).

## Change / Refactor Safety, Example Adequacy

`Pass`: the sequence runs from script and tests, to workflows, to API/E2E proofs, to delivery with the PM's approval of the RELEASE.md wording. Example code and the workflow shape are given.

## Material Premise Validation

None needed. The design's scenarios are the approved ones.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

None.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Behavior Basis And Product Reality | 10 | — |
| 2 | Data Contract And Persisted-Data Transition | 10 | — |
| 3 | Data-Flow Spine Inventory and Clarity | 10 | — |
| 4 | Ownership Clarity and Boundary Encapsulation | 10 | — |
| 5 | API / Interface / Query / Command Clarity | 10 | — |
| 6 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 10 | — |
| 7 | Separation of Concerns and File Placement | 10 | — |
| 8 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 9 | Cleanup Completeness | 10 | — |
| 10 | Design Actionability | 10 | — |

- Overall: 10 / 10.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary). `/solution_designer` gets the informational notice.

## Residual Risks

- **DEC-721-01** reads the Task's "differs from what was witnessed" as "both reviewed". Its reasoning holds: exact equality would block the first release after any reviewed change, since no published witness could have run it. The requirements say it is reported to the user and the PM as a reading of the Task. If the PM rejects it, the requirement changes.
- **A review appended without a real review:** this is mitigated by the version's comment naming what was checked, and by code review of that diff (design Risks).
- **Unpinned parts of the signing path:** the floating action tags the signer job uses (`actions/checkout@v4`, `setup-node@v4`, `download-artifact@v4`, `upload-artifact@v4`) are outside the five pins, as before this change. Out of scope (DEC-721-02); a possible follow-up if wanted.
- **AC-008** may only be provable after the merge: dispatch needs the trigger on the default branch.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10.
- Notes: Medium / High confirmed.
