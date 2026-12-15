# Release Requested — autobyteus-846: stable v1.5.17

- **Classification:** `Release Requested`. It releases work already merged into personal, with no software change, so no requirements, investigation or design are written for it.
- **Task:** autobyteus-846. Its full text is in [task-autobyteus-846.md](task-autobyteus-846.md) and is the authority. It was requested by `/project_task_manager` for the founder.
- **The founder's words (to the PM, 2026-12-15):** "do you think we can release a stable version now? i think its worth it to release a stable version right? send to the last team which did the release, the earlier team which you sent to".
- **Workspace:**
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-846-stable-release`;
  - branch `codex/autobyteus-846-stable-release`;
  - base `origin/personal` at 243af4955b (refreshed 2026-12-15);
  - last stable v1.5.16, newest beta v1.5.17-beta.6.
- **Release gate:** there is no "PM go". Tag when the RELEASE.md checks and the Task's six proofs pass. If a check fails, or a point needs the founder's decision (for example FU-840-02 still present on the newest WSL, or a smoke that cannot run), stop, and tell the Solution Designer and the PM.
- **Carried over from 826 (still valid):**
  - The isolated Windows runner diagnostic: a temporary branch with a read-only job, no tag, no publication, deleted afterwards (as DEC-826-01). It is the Windows proof route here too.
  - The load rule: the Task sets "none when the 1-minute load is above 20". The founder's exception on 826 ("No worries, the machine is good enough") was given for that release. Do not assume it carries over: ask through the Solution Designer if the load blocks.
- **Report route:** return `Delivery Completed` to the Solution Designer, who verifies it and reports to the PM.

## The founder's words, 2026-12-15 (verbatim, in the Solution Designer's conversation)
- **The question asked:** may the delivery engineer run the heavy checks one at a time above load 20 for this release?
- **His answer, verbatim:** "Yes, waive codex because I have no limit now"
- **What it grants:**
  1. The load exception for 846: heavy runs may go above the 1-minute load of 20, one at a time, with capped workers and the load recorded.
  2. A waiver of the Codex release smoke. His reason is that he has no Codex usage left now. The other runtimes' smoke cases still run. The report says the Codex smoke was waived in his words and is not proven.
