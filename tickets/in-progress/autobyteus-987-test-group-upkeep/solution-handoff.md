# Handoff to code review: autobyteus-987

- **Result:** `Architecture Design Complete`, SR-007, and implemented. Size `Medium`, risk `Low`. **Ryan asked for this code review** before anything is merged.
- **Request:** engineers evaluate and reorganize the test groups themselves in every ticket, and all groups are put in order once, in this ticket. His words are in `requirements-doc.md`.
- **Approval:** Ryan, 2026-12-28.
- **Who did what:** the implementation engineer split `runtime-management` and wrote the rule and role texts. The Solution Designer did the rest, so its own work has had no second reader yet.

## What to review

| Repository | Worktree | Base → head | Target |
| --- | --- | --- | --- |
| Superrepo | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-987-test-group-upkeep` | `c6f7f8ce80` → `codex/autobyteus-987-test-group-upkeep` | `personal` |
| `autobyteus-agents` | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-agents-987-test-group-upkeep` | `a71d375` → `14e4016` | `main` |

Never edit the main checkout of `autobyteus-agents`: running teams read it. Nothing is pushed.

## Where a second reader helps most

1. **The groups.** Does each of the 79 hold one feature, as its text says (REQ-007)? The ten new ones and `runtime-availability` first. Table: `implementation-handoff.md`, "Group Evaluation, all groups".
2. **Only paths changed** in the moved tests (AC-005).
3. **The rule and the role texts** say the same thing (AC-001). No package reviewer read them. They also change your own skill.
4. **DEC-014.** AC-003 is not met as written, and I accepted that. Is the reason good enough?

## Known, not from this ticket

- Three checks of `others` fail on the base too (FU-006), as do 3 tests of `org-definition-navigation.spec.ts` (FU-002) and one case in each of five probes (FU-004).
- MRP-01 failed once after the move and passed twice when repeated (`evidence/regroup-comparison.txt`).
- Some probes were only shown to load, not run: list at the end of `implementation-handoff.md`.

## Next

- Findings, or a pass, go to `/solution_designer`. API/E2E already has its evidence here: every moved test ran before and after.
- After a pass the Solution Designer finalizes both repositories, superrepo first or both together, as Ryan asked. No release.
