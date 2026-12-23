# Handoff: architecture review of autobyteus-782

> **This round (SR-006): one sentence of the requirements, nothing else.** QR-001 and AC-006 now say that the node's existing request log is not part of the promise (DEC-009, answering CR-003). The design and the code are unchanged; your Pass ARCH-REV-004 covers both. Nothing is to be built: after a Pass the open work is API/E2E's, to adjust case API-13 to the new text and run it again. The rest of this file is the package as reviewed in ARCH-REV-004.

- Package: `autobyteus-782-phone-owner-boundary`, `SR-004` (answers AR-004; with SR-003 it answers CR-001 of the code review; see the revision record). Classification: `Architecture Design Complete`, `Medium`, risk `High` (security boundary of every node).
- Route: `/architecture_reviewer`, by the handoff rule for High risk.
- Task: autobyteus-782 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager`.
- Goal: a paired phone's credential can do only what the phone page offers, and cannot open AutoByteus's own files in the data folder.
- Approval: the direction by Ryan, 2026-12-23 (his words in the requirements); details DEC-002 to DEC-005 by the Solution Designer.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-782-phone-owner-boundary`, branch `codex/autobyteus-782-phone-owner-boundary`, base and target `origin/personal` at `dd3f17beb8` (merged in).

**Constraints for every role**

- The repository is public: commit locally, push nothing of this branch before the fix is on `personal`.
- Own isolated nodes and test keys only. Never Ryan's nodes, never a real key.
- No release without Ryan's word; the Solution Designer asks him.
- `DESIGN.md`, `TESTING.md`, `RELEASE.md` are not changed.

**It replaces** the reviewed design `phone-credential-secrets.md` (a check in 28 methods, ARCH-REV-005) and its open AR-008.

**What changed since ARCH-REV-002 (SR-002, Pass)**

- The file rule closes two more places to a phone: the system's process information, and the server packages folder of Docker and WSL nodes (design, "The Phone File Rule", steps 2 and 3; UC-009, REQ-008, AC-011, AC-012, DEC-007).
- SR-004: step 1 of the rule judges the file that opens (AR-004), with one more case in AC-011.
- FU-782-03 leaves the credential's way to the node to autobyteus-441. AC-005 counts refusals on the phone's side.
- Everything else is as reviewed and built (IR-001, `79bd8d7bae`).

**Not proven yet:** that `statfs` reports the process file system in the node's container and in WSL; it is from the Linux manual. AC-011 proves it first.

**Looked at in ARCH-REV-001 and 002**

1. The phone list against the phone's screens (investigation notes, "What the phone sends"; design, REST routes).
2. The content folders that stay open inside the data folder, and that everything else there is closed.
3. The one check at `/graphql` replacing 31 `requireOwner` calls.

**Expected next:** Pass goes to implementation by the reviewer's own rule, for one round with CR-001 and CR-002 (`code-review-report.md`), starting with a merge of `origin/personal`; findings come back to the Solution Designer.
