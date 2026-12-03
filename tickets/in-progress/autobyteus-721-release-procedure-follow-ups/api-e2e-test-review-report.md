# Test-Code Review — autobyteus-721, after API/E2E round 1 (API-REV-001) (CRR-002)

- Source reviewed: `362c25e0cb` (CRR-001 Pass; `362c25e0cb` only adds the follow-up row's Sent note). API/E2E: **Pass, 96%**. Medium / High.
- Durable test code changed by API/E2E: **none**. The one durable change is TESTING.md's "Choosing the path" row (`8fdbab7fcc`, its own commit). The evidence is in `4dad9d417c`.

| Item | Verdict |
| --- | --- |
| TESTING.md row (`8fdbab7fcc`) | **Correct.** It sits in the "Choosing the path" table with the table's two columns. It names the five files and their owner (`reviewedSigningCode` in `check-release-trust.mjs`), matching the code. The command is the one I ran, with the resolved-TMPDIR note for FU-721-01. The behavior it states is true: the drift test fails until the review is appended, and the gate refuses to tag until then. The review contents match the design's list and the entries' comments. Minor: listing the five file names here duplicates the code's list, but the row names the owner, so a reader finds the authority. |
| AC-001 evidence | The real CLI on a scratch commit exits 1, naming `.github/workflows/release-desktop.yml`, before any witness read. No scratch worktree or branch remains (`git worktree list`, `git branch --list`). |
| AC-002 evidence | The real gate on the head exits 0: code to tag `7ad305aeb0`, witness v1.5.15-beta.8 (run 47051619179), `signingCode: '7ad305aeb0'`. |
| AC-006 evidence | One uncommitted byte in `sign-release.mjs`: (f) fails naming it and 83 pass. The clean control is 84/84. This agrees with my own mutation in CRR-001. |
| AC-008 | **Accepted as the design's alternate.** HTTP 422 on all four attempts (the ref is not on GitHub, and `personal` has no dispatch trigger yet). Delivery proves it on `personal` after the merge, and each run must pass. |

- **Result: Pass.** No findings. Next: `/delivery_engineer`.
- Delivery must:
  - prove AC-008 on `personal` after the merge;
  - merge RELEASE.md (`2280db8890`) only after the PM passes on the founder's yes. The rest can merge without it (design, "Change Sequence");
  - send FU-721-01 with the ticket's result.
