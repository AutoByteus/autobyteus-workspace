# Requirements Document — autobyteus-721

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002`
- Package identifier: `autobyteus-721-release-procedure-follow-ups`
- Request / ticket: Task autobyteus-721 (FU-719-01…04 of the beta.8 release), to be done before the stable v1.5.15 is cut.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-03
- Approved by and reference: Solution Designer within the direction (user informed in the conversation, 2026-12-03). RELEASE.md wording needs the **founder's own yes** (PM correction, 2026-12-03: a project rule file changes only with his yes; the PM puts the three changes to him). The RELEASE.md commit is not merged until the PM passes on his answer (SR-002).
- Exact approved requirements baseline / solution revision: SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- **Problem:**
  - The desktop signing-readiness gate compares its reviewed code pins only with the old release it uses as a witness, never with the commit about to be tagged.
    - Since `7ad305aeb0` (2026-11-21) the release workflow has differed from its pin.
    - The 13 releases since then were each checked against the v1.5.14-beta.6 witness, and none of them said that the signing code had changed.
  - RELEASE.md counts 23 release assets where there are 27.
  - The two Windows check workflows cannot be started by hand. That led to a workaround branch in 719 and a check-only PR (#3) that showed up in the generated beta notes.
- **Desired outcome:**
  - The gate refuses a tag whose signing code is not the reviewed signing code.
  - It finds a current witness after a reviewed change.
  - The release guide's count is right.
  - The Windows checks can be started by hand, so no check needs a PR.
- **Observable definition of success:** AC-001…AC-010.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Scenarios | Current (evidence) | Desired | Preserved |
| --- | --- | --- | --- | --- | --- |
| BEH-001 | Operational | SCN-001 | The pre-tag gate passes whatever the release commit's signing files contain. Pins are compared only with the witness commit (investigation notes, FU-719-01) | The gate refuses when a signing file at the commit to tag differs from the reviewed signing code, and names the file | Every witness check of `verifyWitness` (run, job, step, key times, tag commit, both signatures) |
| BEH-002 | Operational | SCN-002 | A reviewed change to the signing files leaves no newer witness. The gate falls back to v1.5.14-beta.6 (Reproduced) | After a reviewed change is recorded, the newest release whose code was reviewed is the witness (today: v1.5.15-beta.8) | A witness still needs code that was reviewed; an unreviewed witness is refused |
| BEH-003 | Operational | SCN-003 | Nothing before the release tells a ticket that changes a signing file to record a review | A repository test fails until the change's review is recorded, so the ticket that changes the file records it | — |
| BEH-004 | Operational | SCN-004 | RELEASE.md says 23 assets | It says 27, matching the table it refers to | The rest of "Watching the rollout" |
| BEH-005 | Operational | SCN-005 | The Windows launcher and Private Network checks start only on pushes (to 661 branches / personal) or PRs | Both can also be started by hand for any branch | The push and PR triggers that still serve |
| BEH-006 | Operational | SCN-006 | A check-only PR whose commits reach personal is marked merged and listed in generated beta notes | Checks are started by hand, never through a PR. Delivery closes any PR still open from the ticket branch before the finalize push | Generated notes for betas |

## Scope Guardrail

### In-Scope Use Cases

| Use-Case ID | Use Case | Scenarios |
| --- | --- | --- |
| UC-001 | Delivery runs the pre-tag signing-readiness gate before a beta or stable tag | SCN-001, SCN-002 |
| UC-002 | A ticket changes a pinned signing file and records its review | SCN-003 |
| UC-003 | Delivery checks a published release's assets | SCN-004 |
| UC-004 | A role starts a Windows check on a branch; delivery finalizes a ticket that ran one | SCN-005, SCN-006 |

### Out Of Scope

- The key, the environment, the secret, rotation and first-use setup (`generate-desktop-signing-key.mjs`, `desktop-first-use.mjs`).
- The signer job itself and what it verifies.
- The rest of the release workflows.
- Other release-guide sections; other workflows' triggers.

### Non-Goals

- No re-signing and no change to published releases. The earlier signatures were verified, and they all pass.
- No pinning of a narrower part of the workflow (DEC-721-02).

### Preserved Behavior Boundary

- Every refusal of `verifyWitness` and of `check()`.
- Rotation's use of `check()`.
- The witness search: newest first, up to 60, and `DESKTOP_RELEASE_WITNESS_RUN_ID`.
- The gate stays read-only.
- The release helpers call the gate at the same points.

### Prerequisites

None.

### Review Authority

As the template: blocking findings cite an ID here; anything new is a `Requirement Gap`.

## Requirements

| ID | Requirement | Behaviors | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The pre-tag gate refuses, before any version change or tag, when any pinned signing file at the commit to tag differs from the latest reviewed signing code. The refusal names each differing file and says to review the change and record it | BEH-001 | Critical | A release gate must check what is released | Reproduced: the digests of the 5 files at HEAD are cheap to compute | Task item 1 |
| REQ-002 | The reviewed signing code is a list of reviewed versions: the digests of the five files, each with the commit it was reviewed at and what the review covered. A witness is accepted when its code equals any listed version. The commit to tag must equal the latest one | BEH-001, BEH-002 | Critical | A reviewed change must not leave the gate without a witness (DEC-721-01) | Reproduced: with the current workflow digest reviewed, the witness becomes v1.5.15-beta.8 | DEC-721-01 |
| REQ-003 | The current signing code (`251999bb7f`: `7ad305aeb0`'s workflow) is recorded as reviewed, after the review of `7ad305aeb0`'s diff | BEH-002 | Critical | "passes on the current one with a current witness" | Read: the diff only adds build-job checks | Task done-when |
| REQ-004 | The ticket's record says what each release since v1.5.14-beta.7 was checked with, and the result of verifying the published Linux signatures of v1.5.14-beta.6…v1.5.15-beta.8 | — | High | Task item 1 asks | Measured (investigation notes) | Task item 1 |
| REQ-005 | A repository test fails when the repository's pinned signing files differ from the latest reviewed version | BEH-003 | High | Catch the change in its own ticket, not at release time (project-documents: the earliest stage) | Read: `node --test scripts/desktop-package/*.test.mjs` runs locally and in the build-only run | DEC-721-04 |
| REQ-006 | RELEASE.md's count of a complete release's assets is 27 | BEH-004 | Medium | Wrong number | Measured: 5 releases × 27 | Task item 2 |
| REQ-007 | Both Windows check workflows can be started by hand for any branch. The release guide or testing guideline names the command. The `codex/autobyteus-661-**` triggers go | BEH-005 | Medium | Task item 3; the 661 patterns are dead (no such branches) | Read | Task item 3, DEC-721-03 |
| REQ-008 | The guides say to start a check on a branch by hand, never by opening a PR. Before the finalize push, delivery closes any PR still open from the ticket branch | BEH-006 | Medium | Task item 4 | Read | Task item 4, DEC-721-05 |
| REQ-009 | RELEASE.md changes are the smallest wording, in their own commit, approved by the founder (passed on by the PM); not merged before his answer | — | High | Task constraint | — | Task constraints |

## Acceptance Criteria

| ID | REQ | Trigger | Expected | Failure / alternate | Verification |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | The real gate is run on a commit that changes one byte of `release-desktop.yml` (scratch branch, never pushed) | Exit non-zero, naming `.github/workflows/release-desktop.yml`; no tag, nothing changed | — | Unit test, plus the real CLI on a local scratch commit (the mutation proof) |
| AC-002 | REQ-001, REQ-003 | The real gate is run on the ticket head | Exit 0; the witness is the newest release with reviewed code (v1.5.15-beta.8, run 47051619179, or a newer one) | — | Real CLI, read-only |
| AC-003 | REQ-002 | A witness whose code is an older reviewed version; the commit to tag is the latest | Accepted | A witness whose code matches no listed version is not a witness; the commit to tag matching an older version but not the latest is refused | Unit tests |
| AC-004 | REQ-002 | Every existing refusal case | Still refused | — | The existing `desktop-signing-witness.test.mjs` cases pass unchanged in substance |
| AC-005 | REQ-004 | — | The ticket's record holds the witness table and the probe's result for the 14 releases | — | Document check |
| AC-006 | REQ-005 | A pinned file changed in the repository without a recorded review | `node --test scripts/desktop-package/*.test.mjs` fails, naming the file | — | Mutation in the worktree, reverted |
| AC-007 | REQ-006 | — | RELEASE.md says 27 | — | Read |
| AC-008 | REQ-007 | `gh workflow run docker-launcher-windows.yml --ref <ref>` and the same for `private-network-windows.yml` | Each starts a run that passes | If dispatch from the ticket branch is refused before the merge, it is proven on `personal` after the merge, by delivery | Real GitHub run |
| AC-009 | REQ-008 | — | The guides carry the hand-start command and the close-before-finalize step | — | Read |
| AC-010 | REQ-001…003 | The release helpers | `desktop-release.sh beta/release` still call the gate before any change, also with `--no-push`; rotation's `existingWitness` still works | — | Existing tests; read |

## Relevant Scenarios And Journeys

| ID | Kind | Initiator | Goal | Trigger | Steps | Expected | Alternate | Validity | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | Operational | Delivery | Cut a beta or stable | `desktop-release.sh beta/release` | The gate checks the commit to tag, then the witness; then the bump and the tag | Refused when the signing code is unreviewed | — | Supported Normal | RELEASE.md L17-44, `desktop-release.sh` L184, L234 |
| SCN-002 | Operational | Delivery | Same, after a reviewed change | Same | The witness may be an older reviewed version until a release with the new one exists | Passes | — | Supported Normal | 7ad305aeb0 case |
| SCN-003 | Operational | Implementation / code review | Change the release workflow or a signer file | A ticket edits a pinned file | The test fails; the ticket records the review | Change carries its review | — | Supported Normal | 4 workflow commits in Oct–Nov |
| SCN-004 | Operational | Delivery | Confirm a release is complete | "Watching the rollout" | Count the assets | 27 | — | Supported Normal | RELEASE.md L432 |
| SCN-005 | Operational | API/E2E, delivery | Run a Windows check on a branch | TESTING.md rule 11; 719 | `gh workflow run … --ref` | A run on that ref | — | Supported Normal | 719 workaround |
| SCN-006 | Operational | Delivery | Finalize a ticket | RELEASE.md Finalization | Close the ticket's open PRs, then push | No check-only PR in generated notes | — | Supported Normal | PR #3 |

## UI, Interaction, And Experience Requirements

- Applicable: `No`. N/A — not applicable for all Product design fields.

## Quality And Non-Functional Requirements

| ID | REQ / AC | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-001…003 | Security | The gate stays read-only: GitHub reads and `git` reads only; no secret value, key or backup is read or printed | Review; the real runs |
| QR-002 | REQ-007 | Security | The two workflows keep `permissions: contents: read` and use no secrets, so a manual start grants nothing new | Review |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`. Published releases are untouched.

## External Contracts And Dependencies

| Dependency | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| GitHub `workflow_dispatch` | The workflow must be on the default branch (`personal`) | GitHub docs; `gh repo view` | Dispatch on the ticket branch may be refused before the merge (AC-008 alternate) |
| GitHub release asset `digest` | Used only by this ticket's probe | Measured | — |

## Supplemental Artifacts

See the investigation notes' inventory (probe and its result). No behavior-defining supplement.

## Assumptions

| ID | Assumption | Validation |
| --- | --- | --- |
| ASM-001 | The release helpers keep tagging HEAD plus a commit that touches no pinned file | Read `desktop-release.sh` `commit_tag_and_push` file lists; code review |

## Decisions

| ID | Question | Why it matters | Options / evidence | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-721-01 | Must the commit to tag equal the witness's signing code exactly? | The Task says "fails when the pipeline that signs differs from what was witnessed" | (a) Exact equality. (b) Both must be reviewed: the commit to tag equals the latest reviewed version, and the witness equals any reviewed version | (a) deadlocks: a witness is a published release, so the first release after any reviewed change could never have one. The gate would block it, and only someone hand-editing the pins could release. The workflow changed 4 times in Oct–Nov. (b) gives the security property the Task wants: nothing unreviewed is tagged, and the witness ran reviewed code. It is stricter than today (adds the release-commit check) and needs no override. **Decided (b).** | Solution Designer | Decided |
| DEC-721-02 | Pin the whole workflow file or only its signing part? | Churn vs. coverage | Whole file: any change needs a review entry. A slice: YAML parsing, and build steps produce what is signed | The build jobs make the images that are signed, and a slice parser is new fragile code. Keep the whole file. The cost is one review entry per workflow change, caught by REQ-005 in the ticket that makes it | Solution Designer | Decided |
| DEC-721-03 | Remove the `codex/autobyteus-661-**` push patterns? | Dead triggers in touched files | No such branch exists; dispatch replaces the only use | Remove (DESIGN principle 7: no dead code in touched files) | Solution Designer | Decided |
| DEC-721-04 | Where is a change to a signing file caught first? | project-documents: the check goes to the earliest stage | A repository test; RELEASE.md already requires the build-only run, which runs these tests, for a release-workflow change | A test next to the existing witness tests, plus the gate as the release-time authority | Solution Designer | Decided |
| DEC-721-05 | Item 4: prevent, or check the notes afterwards? | Generated notes are public | Prevention removes the cause (no PR needed once dispatch exists). Closing open ticket PRs before the push covers a PR opened anyway | Both preventive lines; no after-the-fact check | Solution Designer | Decided |
| DEC-721-06 | Re-verify earlier betas' signatures? | Task item 1 asks | Read-only probe on public assets | Done during investigation: 28/28 verified; nothing further | Solution Designer | Decided |

## Traceability

| REQ | UC | BEH | AC | SCN |
| --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-002, AC-010 | SCN-001 |
| REQ-002 | UC-001 | BEH-001, 002 | AC-003, AC-004 | SCN-001, 002 |
| REQ-003 | UC-001 | BEH-002 | AC-002 | SCN-002 |
| REQ-004 | — | — | AC-005 | — |
| REQ-005 | UC-002 | BEH-003 | AC-006 | SCN-003 |
| REQ-006 | UC-003 | BEH-004 | AC-007 | SCN-004 |
| REQ-007 | UC-004 | BEH-005 | AC-008 | SCN-005 |
| REQ-008 | UC-004 | BEH-006 | AC-009 | SCN-006 |
| REQ-009 | all | — | AC-007, AC-009 | — |

## Architecture Phase Input

- Verify that the release commit never touches a pinned file (ASM-001).
- Decide how the gate reads the commit-to-tag bytes.
- Decide where the head check lives, so that rotation's `check()` is unaffected.

## Readiness Check

- All content checks: `Yes`. Product design: `N/A`.
- Approval recorded: `Yes` (within the direction; DEC-721-01 is reported to the user and the PM as a reading of the Task's wording). Ready for design: `Yes`.
