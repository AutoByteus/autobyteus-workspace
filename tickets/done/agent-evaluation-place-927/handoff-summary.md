# Handoff summary — autobyteus-927

**All three parts are delivered with this round.** Part 1, the two test tools, and part 2, the builder's skill, were
delivered before. Part 3 is the page Agent Builder.

| Part | What | State |
| --- | --- | --- |
| 1 | Tools `start_evaluation_instance` and `stop_evaluation_instance` | Merged `1d6604be06`, released `v1.5.22-beta.9` (DR-001), in stable `v1.5.22` |
| 2 | The Agent Package Creator's evaluation skill uses the two tools | Merge `1a98f08` in `autobyteus-agents` (pull request 250), by the Agent Package Creator Team |
| 3 | The page Agent Builder | This delivery (DR-003); release state in `release-deployment-report.md` |

## What a user gets (part 3)

A page in the main menu, **Agent Builder**: he creates an agent or team, or has one tested and improved, by talking to a
builder. The builder is the agent or team with the category `agent-builder`, today the Agent Package Creator Team from
the public agent package. The same release is the first with the sandbox around test copies (autobyteus-1050).

## How it was checked

- Source review CRR-008 (`Pass`, 10/10), API/E2E API-REV-005 (`Pass`, 95%) on the merged code `bd54d4d0b7`, test-code
  review CRR-009, design SR-085/086 with ARCH-REV-008.
- Delivery judged the evidence per criterion: `release-deployment-report.md`, "Verification". No check by the user was
  waited for.

## Accepted and not proven

- DEC-066: AC-006 is met in part. The answer names the verdict, the model and the report; the single test runs' outputs
  are archives the app can't open. The rest is FU-020, after the beta.
- Not run: Windows for the page; a computer that never had developer tools (AC-018 was proven with them hidden by a
  restriction); a signed build locally (the release pipeline signs).
- The builder's skill does not yet use the sandbox's work folder, so on Linux and in the Windows app a test that works
  on project files can fail (FU-020; `design-spec-part-3.md`, "Meeting autobyteus-1050 At The Merge"). Not tried.
- Limits of parts 1 and 2 that stand: DEC-037, DEC-039, DEC-040, DEC-042, and Windows 11 Home with a real sign-in
  (DEC-045).
- Known test failures on the merged code, none from this ticket: FU-012, FU-014, FU-021 (10 in the web unit suite),
  FU-017 and FU-018 (browser and live probes).

## Base integration (round 3)

`origin/personal` `bca32134ed` was merged as `febb2ee0db` before validation, with two conflicts in which both sides are
kept. API/E2E tested the merged code; the commits after `bd54d4d0b7` hold ticket documents only. When delivery began the
branch was 0 commits behind, so delivery reran no tests.

## After this delivery

- FU-020 starts when the beta is out: the Project Task Manager creates its Task, and the Agent Package Creator Team
  changes its own skill. The other follow-ups go out through the Solution Designer.
