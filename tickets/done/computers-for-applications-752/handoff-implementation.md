# Handoff: implementation, autobyteus-752 "Computers for applications" (SR-003)

- From: Solution Designer, 2026-12-08
- To: `/implementation_engineer`
- Route: Large / High, so the package went to architecture review first. ARCH-REV-002 passed at 9.9 (round 2). I held
  the Pass because the Task requires the founder's approval of the design. He has now ruled: "if architecture reviewer
  approves, then it's approval." The package is released to implementation.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752` (it belongs to
  implementation alone)
- Branch: `codex/computers-for-applications-752`, base `origin/personal` `7d7e6b621d`. No product code has changed yet.
  The ticket folder is still untracked; commit it with your first commit.
- Ticket folder: `tickets/in-progress/computers-for-applications-752/`

## Package

| File | What |
| --- | --- |
| `requirements-doc.md` | Approved (SR-001): REQ-001–014, AC-001–011, QR-001–004, DEC-001–008 |
| `investigation-notes.md` | Evidence, the architecture investigation findings, the prototype results |
| `design-spec.md` | SR-003, approved. Data contract C1–C5; lifecycle rule (Identities, relationships, invariants); spines DS-001–DS-010; ownership O-1–O-16; file mapping; Change Sequence 1–7 |
| `solution-revision-record.md` | SR-001 to SR-003 |
| `design-review-report.md`, `architecture-review-revision-record.md` | ARCH-REV-001 (Fail 9.3), ARCH-REV-002 (Pass 9.9), the residual risks |
| `follow-ups.md` | FU-752-01–03. They are not in scope; add any new follow-up you find there |
| `prototype/` | The page contract with real `autobyteus/chrome-vnc:1.5.0` and noVNC in an opaque-origin page. It is evidence, not code to copy |

## What to build

Follow the design's Change Sequence 1–7 and its Final File Responsibility Mapping. In short:
- **Contracts:** the contracts package.
- **Computers:** in `ComputerManager`:
  - announcements;
  - `remove(id, reason)`;
  - `listComputers`;
  - `start()`;
  - the **lifecycle rule (AR-001)**.
- **Application computers:**
  - a new area with the service interface and its Studio and standalone implementations;
  - the relay;
  - the capability;
  - the run-control and catalog-transition steps.
- **Routes:**
  - the page REST and WebSocket routes;
  - the shared close codes in `src/api/websocket/computer-desktop-closes.ts`;
  - the permissions;
  - the standalone refusal.
- **Frontend SDK:**
  - `computers.list()`;
  - the separate entry `@autobyteus/application-frontend-sdk/computer-screen`.
- **Demo:** the very small application `applications/computer-desk/`.
- **Docs and glossary.**

## Points to hold to

1. **No bootstrap change.** The SDK derives the page URLs (C3, C4). Pages built with SDK 0.1.2 or older must keep
   working (QR-002).
2. **Which application a computer belongs to** is derived only in `StudioApplicationComputerService.ownerOf` and is
   never stored (O-4). Routes, the capability handler, run control and catalog transition call the service, never the
   manager or the lookup (Dependency Rules).
3. **The lifecycle rule (AR-001), with every test listed in step 7:**
   - `ready` is set only by compare-and-set from `starting`;
   - a single removal claim decides the one remover;
   - `removed` is announced only when the claimed state was `ready`;
   - `create` ends with `COMPUTER_REMOVED_WHILE_STARTING`.
4. **AR-005.** `COMPUTER_REMOVED_WHILE_STARTING` is the one addition to the 739 tool contract. List it wherever the 739
   refusal codes are listed (`autobyteus-server-ts/docs/modules/computers.md`, about line 69).
5. **Document the residual risks** from the review report: a crash can give a `removed` without a `ready`; a peer can
   stay until the next start sweep; FU-752-03.
6. **Project rule files** (`DESIGN.md`, `TESTING.md`, `RELEASE.md`) are not changed. Send a lesson for them to me.

## Safety rules (Task and founder)

- **Docker:** run experiments with one container at a time, give it a name and remove it by that exact name. Never touch
  the founder's running nodes (`autobyteus-server-0..2`), other running containers or the Docker launcher's state.
- **Keys:** use real provider keys only through `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`. Never read keys from
  `.env` files or the environment.
- **Machine load:** run one heavy build or test at a time, with capped workers.
- **No publishing:** no release, image publication or npm publication. The npm question (DEC-006) goes to the founder
  at delivery.

When you finish, hand off by your rules.

## Release 2: SR-004 and SR-005, 2026-12-09

After the base refresh (merge commit 45a8905c9a), IMP-13 led to SR-004 (run deletion) and ARCH-REV-003's AR-006 led to
SR-005 (the record-write check). Both passed ARCH-REV-004 at 10/10, and by the founder's standing rule a Pass is the
design approval. Build:

1. **Run deletion (SR-004, DEC-010, AC-012).**
   - New method `removeBindingComputers(applicationId, bindingId)` in the service, with reason `run_deleted` (internal;
     the relay already skips it). The standalone implementation returns `[]`.
   - `deleteRunBinding` calls it after the run removal succeeds and before `deleteBindingLookups`. Any failure rejects
     the delete and keeps the rows and the binding.
   - Update the doc comments of `deleteRunBinding` and `ownerOf`.
2. **Record-write check (SR-005, AR-006).**
   - In the serialized step that writes the record, `create` refuses with `COMPUTER_RUN_ENDED` when
     `deps.isRunActive(caller.runId)` is false.
   - `isRunActive` is injected in `computer-composition.ts`.
   - `listComputers` reads through the serialized tail.
   - Add the new code to `computer-refusal.ts` and to `computers.md`'s list of 739 codes.
3. **Confirm first** that team member runs are covered by `hasActiveRun` (`flat-team-agent-execution-handle.ts:212`
   passes `agentRunManager` to the member's activation). If a member can stay active after its team ended and no
   member-to-team lookup exists, send it back to me as a Design Impact.
4. **Tests:** the step-7 lists for SR-004 and SR-005 in `design-spec.md`. Promote the IMP-13 probe into the suite.
   Hold a `create` before its record write and end the run with delete and with Stop. Cover a team member, an
   unaffected active run, and a record written before the run ended.
5. **Docs:** `agentExecution.delete` also removes the run's computers, with no `computerRemoved`; add `run_deleted`
   among the internal reasons; add `COMPUTER_RUN_ENDED`.

Residual, not in scope: a failed termination in `endBinding` (80's existing behavior) is FU-752-07.

Then rerun only the changed area on top of your rerun of 45a8905c9a, and hand off by your rules (code review). My doc
edits in the ticket folder are uncommitted; commit them with your next commit.

## Release 2, addition: the demo's licence (DEC-009), 2026-12-09

The founder decided: `applications/computer-desk` is **AGPL-3.0-only** ("Demo app of course agpl").
- In `applications/computer-desk/package.json`, set `"license": "AGPL-3.0-only"`.
- Delete `applications/computer-desk/LICENSE`.
- Remove any other Apache-2.0 claim in the demo (README, file headers), so that `python3 scripts/check_licensing.py`
  passes.
- Do not change `LICENSING.md`, `check_licensing.py` or the two existing samples.
- Run `python3 scripts/check_licensing.py` before handing off.
