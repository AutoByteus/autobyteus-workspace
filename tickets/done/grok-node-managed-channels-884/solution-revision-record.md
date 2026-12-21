# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Initial baseline and design | N/A | N/A | Requirements Approved, design Ready | All | Architecture review: Fail |
| SR-002 | Mixed | The user's correction; ARCH-REV-001 | AR-001, AR-002, AR-003 | Requirements Approved, design Ready | Requirements Approved, design Ready | UC-002, UC-004, UC-008, UC-009; REQ-002 to REQ-004, REQ-006, REQ-010; AC-002, AC-003, AC-005 to AC-008, AC-012, AC-013; DEC-001, DEC-002, DEC-007, DEC-008 | Architecture review: Fail |
| SR-003 | Design, with one data field | ARCH-REV-002 | AR-004, AR-005, AR-006 | Requirements Approved, design Ready | Requirements Approved, design Ready | UC-004; REQ-003; AC-002, AC-005; DEC-009 | Architecture review: Pass (ARCH-REV-003) |
| SR-004 | Requirements | The user asks for a beta | N/A | Approved, design reviewed | Approved, design unchanged | UC-010; REQ-011; AC-014, AC-015; DEC-010 | Implementation continues |
| SR-005 | Evidence decision | API-REV-002 | N/A | Approved | Approved, unchanged | AC-008; DEC-011 | Validation continues when the load allows |
| SR-006 | Mixed | The user, first through `/code_reviewer` | N/A | Approved, implemented (CRR-003 Pass) | Approved, design Ready | UC-003, UC-004, UC-009; REQ-006, REQ-011; AC-005, AC-006, AC-015; DEC-002, DEC-012 | Architecture review: Pass (ARCH-REV-004), then held for SR-007 |
| SR-007 | Mixed | The user | AR-008 | Approved, SR-006 reviewed | Approved, design Ready | UC-003, UC-004, UC-009; REQ-003, REQ-006, REQ-012, REQ-013; AC-005, AC-012, AC-016; DEC-008, DEC-009, DEC-013, DEC-014 | Architecture review: Fail (ARCH-REV-005, AR-009) |
| SR-008 | Design | ARCH-REV-005 | AR-009 | Approved, SR-007 reviewed | Approved, design Ready | UC-004; REQ-013; AC-016 | Architecture review: Pass (ARCH-REV-006) |
| SR-009 | Evidence | `/delivery_engineer` before the merge | N/A | Approved, reviewed | Approved, unchanged | REQ-011; DEC-015 | Delivery continues |
| SR-010 | Evidence decision | API-REV-004 | N/A | Approved | Approved, unchanged | AC-006, AC-008; DEC-011, DEC-016 | Validation continues on hosted ARM64 runners |
| SR-011 | Evidence decision | The user | N/A | Approved | Approved, unchanged | AC-006, AC-008; DEC-016, DEC-017 | Validation continues on this Mac |

## Revision Entries

### SR-001 — Docker always runs the latest Grok

- Phase and classification: Mixed, `Initial Baseline`.
- Triggering evidence: the Task; the user's decisions in the Solution Designer's conversation, 2026-12-20/21, quoted in `investigation-notes.md`.
- Prior status: N/A. An earlier idea, a channel switch on nodes with the channel kept in `state.json`, was never written down as a baseline. The user's decision made it unnecessary.
- Current status: requirements Approved; design Ready.
- Intended behavior changed: baseline.
- Approval: DEC-001 to DEC-003 by the user; the rest by the Solution Designer within the direction.
- Task size and risk: see `design-spec.md`.
- Remaining gaps: RK-001 (no signed-in 2.x turn inside a Docker node).
- Next action: architecture review, as `handoff.md` records.

### SR-002 — One Switch rule for every install

- Phase and classification: Mixed: requirement change by the user, and `Design Impact` from the architecture review.
- Triggering evidence: the user's message quoted as number 6 in `investigation-notes.md`; `design-review-report.md` round 1.
- Intended behavior changed: a node names the channel of its installed Grok and offers the Switch by the same rule as a Mac. Updates never change the channel. SR-001 had moved nodes to 2.x by an update and had no Switch there. The image with the latest Grok is unchanged.
- Approval: DEC-007 by the user's own words; DEC-008 and REQ-010 by the Solution Designer within the direction.
- Findings:
  - AR-001: DS-002 says how an install is stopped, for which processes, and on Windows; a time-out shows as one; file mapping and unit test added; REQ-010, AC-013.
  - AR-002: UC-002, REQ-003, the example and the walk start from real states; the user was told that existing containers must be recreated; the container test's node, the check on a built image and the other suites are described.
  - AR-003: the documents and comments are in the file mapping.
  - The reviewer's question whether a new image may replace a node's own 1.x: yes, DEC-002 says why.
- Design sections changed: Current State, Data Contract, DS-002, DS-005 (new), mapping, removal, rejection log, walk, guidance. DS-001 is unchanged. In DS-004, the case without a start frame now asks the running prompt. DS-003 is unchanged.
- Task size and risk: unchanged, Medium and High.
- Remaining gaps: RK-001.
- Next action: architecture review of SR-002.

### SR-003 — A restart never changes the version

- Phase and classification: `Design Impact` from the architecture review, round 2.
- Triggering evidence: `design-review-report.md` round 2; `evidence/arch-rev-002-checks.txt`.
- Intended behavior changed: no. UC-004 and REQ-003 now say plainly that the same image is not taken again.
- Approval: DEC-009 by the Solution Designer within the direction; the user is informed that the node's state file gets one more field, without a migration.
- Findings:
  - AR-004: `seenImage` in `state.json`, with the meaning of a missing field and of an older server; both cases in the data validation, the walk and the tests. Prototype run with the real class.
  - AR-005: `[unified]` means unified, everything else stable; the unknown-channel case is gone.
  - AR-006: `user-installs.ts` and the test harness are in the mapping.
- The design's escalation trigger "`state.json` needs a new field" was met. The classification stays Medium and High.
- Remaining gaps: RK-001.
- Next action: architecture review of SR-003.

### SR-004 — A beta release belongs to this ticket

- Phase and classification: requirement change by the user, 2026-12-21, number 7 in `investigation-notes.md`.
- Intended behavior changed: after the merge, one beta is released and checked (UC-010). No product behavior changes.
- Approval: DEC-010 by the user.
- Design and review impact: none. The review of SR-003 (Pass) stays valid. Its Low finding AR-007 is with implementation.
- Task size and risk: unchanged.
- Next action: implementation continues; Delivery releases the beta after the merge.

### SR-005 — The real checks wait for a calmer Mac

- Phase and classification: `Evidence Decision`, asked by API/E2E in API-REV-002, 2026-12-21.
- Decision: DEC-011. No substitute evidence and no accepted risk.
- Evidence: one-minute load 24.79 to 37.93 at 05:19 to 05:21 UTC (API/E2E), 48 at 06:21 on this Mac's clock (Solution Designer); limit 20 in `TESTING.md`. The busiest processes were Docker's virtual machine, with work inside the user's container `autobyteus-server-0`, and macOS indexing. No heavy run of this ticket was going.
- Requirements, design and approvals: unchanged.
- Next action: API/E2E runs its other checks, then the real ones when the load allows.

### SR-006 — No code for the old npm copies

- Phase and classification: requirement change by the user, number 8 in `investigation-notes.md`; the design follows.
- Intended behavior changed: Grok copies that an older AutoByteus installed from npm are not kept usable. The new image's Grok runs from the first start, and going back to the old 1.x is not possible.
- Not changed, by the user's words: Grok 1.x support and the shared Switch rule on nodes. The Solution Designer had first proposed to remove those too; the user declined.
- Approval: DEC-012 by the user.
- Design: `earlierEntry`, its fallback `programOf` and the old-layout fixtures go. `copyExists` and `runArgv` use `entry` alone, as before this ticket. The persisted-data decision is `Discard` for these copies, through the existing rule for a missing copy. `seenImage`, the status re-check, both channels and the Switch stay.
- Also to change: `docs/modules/agent_runtimes.md` (the sentence on existing 1.x store copies), release notes (the old Grok 1.x is gone after recreating).
- Task size and risk: unchanged, Medium and High; the delta itself is a removal.
- DEC-011 stays: the real checks on a rebuilt image, with AC-006 in its new form.
- Next action: architecture review of the delta.

### SR-007 — "Use previous version" is removed

- Phase and classification: requirement change by the user, number 9 in `investigation-notes.md`; the design follows. It includes SR-006.
- Intended behavior changed: no agent runtime offers going back. The node records only the copy in use. What a version does that fails its start check is unchanged: the version in use stays.
- Approval: DEC-013 by the user; DEC-014 and REQ-013 by the Solution Designer within the direction.
- Withdrawn: DEC-008 and DEC-009 with `seenImage`. It was never released and only served users who had gone back.
- AR-008: no fixture keeps the old npm layout. The design's mapping says which tests go.
- Unchanged: the shared Switch rule and 1.x support on nodes, stopping an install, the row's re-check after an adoption, UC-006, UC-007 and the beta.
- Task size and risk: Medium and High. More files change now, but almost all of it is removal along existing lines.
- Next action: architecture review of SR-007.

### SR-008 — An old copy keeps its Node

- Phase and classification: `Design Impact` from the architecture review, round 5.
- Finding AR-009: at a server start the replaced copy stayed, but its private Node was deleted. Now both go together at the next start. The rule reads the store's folders and stores nothing. It also covers a new pinned Node, which the reviewer's example did not.
- Intended behavior changed: no. AC-016 names the Node, too.
- Also done: the texts for the documentation and the release note are in the design's guidance, as the reviewer suggested. FU-004 records a related gap that existed before.
- Approval, size and risk: unchanged.
- Next action: architecture review of SR-008.

### SR-009 — No release hold, and the signed-in checks belong to the beta

- Phase and classification: evidence only. Requirements and design are unchanged.
- Trigger: Delivery's question about a release hold, autobyteus-888 and the signed-in CLIs.
- The hold: it was #882's, "until #882 is merged and confirmed". The Project Task Manager lifted it on 2026-12-20 after v1.5.20-beta.4 (its board: "882 DONE beta.4. RELEASE HOLD LIFTED"; also commit `69d6cfdad0`). v1.5.20-beta.5 followed. No later hold was found on the board, in its journal, in the Task or in the tickets on `personal`.
- autobyteus-888: Codex conversations started on the sign-in do not resume after Codex is set to an API key. It came with autobyteus-779, which v1.5.20-beta.5 already contains (checked with `git merge-base --is-ancestor`). This beta does not add the fault or change it.
- The signed-in checks: DESIGN.md rule 14 and RELEASE.md, "Release smoke check". The user asked for the beta (DEC-010).
- Approval: DEC-015 by the Solution Designer; it applies the user's decision and the project's rules.
- Next action: Delivery continues.

### SR-010 — The merged code is checked on hosted ARM64 runners

- Phase and classification: evidence decision. Requirements and design are unchanged.
- Trigger: API/E2E could not start any heavy check on the merged code (`497ec9be6a`); the 1-minute load was 45.7 to 79.18, the limit is 20.
- Looked at on 2026-12-21, 09:41: load 72 to 77 with 27% to 74% of the CPU idle and 78% of the memory free. 32 Spotlight index workers, about 60 mostly idle processes marked as runnable, and the work of two other tickets. No quiet window can be promised. The disk has 45 GB free (98% used), which is little for an image build and a desktop build.
- Options: wait for the Mac; go over the load limit; a hosted runner; accept the pre-merge evidence. The merge changed how a runtime's row is read (it now also reads the sign-in choice), so the pre-merge recreation does not prove the first settled row. Going over the limit would break a rule of TESTING.md for a deadline nobody set.
- Decision: DEC-016. The repository is public, so its standard runners cost nothing. Precedent: autobyteus-876 (DEC-003 there).
- Conditions: a throwaway branch; its commit removes every other workflow, so that nothing else can start; `permissions: contents: read`; no secrets; made-up data and the stand-in model only; no login, no push of an image, no release workflow. The branch and its runs are deleted afterwards, and the output is kept in the ticket.
- Approval: Solution Designer within the direction.
- Next action: API/E2E continues API-REV-004.
- Correction, 2026-12-21: the decision missed that a hosted run needs the user's GitHub login. The tester's GitHub skill stops without AutoByteus's GitHub integration and forbids `gh`'s own login. The user's earlier permission (autobyteus-844) covers delivery only. The user is asked; nothing was pushed or started. My own use of the login was read-only: the repository's visibility, its branches and the last five runs.
- Answer, 2026-12-21: the user allows his GitHub login for these tests (his words are in DEC-016). The conditions above stay. API/E2E continues.
- Who does what, 2026-12-21: the tester's GitHub skill still requires AutoByteus's integration, so the tester does not use the login. API/E2E writes the throwaway commit and judges the results. The Solution Designer pushes that commit, collects the logs and deletes the runs and the branch, with the login the user allowed for these tests. The conditions stay.

### SR-011 — The merged code is checked on this Mac, without waiting

- Phase and classification: evidence decision by the user, 2026-12-21 (DEC-017). Requirements and design are unchanged.
- It replaces DEC-016: no hosted runner, no push, no wait for a load of 20 or less. Nothing had been pushed or started.
- Still valid: one heavy run at a time, capped workers, separate test homes, and the user's containers and app untouched. A timeout under load is looked into, not repeated until it passes.
- The disk has about 43 GB free. The free space is checked before the image build and the desktop build.
- Next action: API/E2E runs API-REV-004.
