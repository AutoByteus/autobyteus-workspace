# Release Requested — v1.5.15-beta.6 (Project Task autobyteus-689)

- From: Solution Designer, 2026-12-01 · To: `/delivery_engineer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). **Gate message received: START NOW.** autobyteus-688's Solution Designer confirmed "covered": the founder's conversation-order bug fails on the `v1.5.15-beta.5` tag and passes on `origin/personal` `e11a7373a2`.
- The founder's words (2026-12-01, read by the PM): "If it's the same bug which is already fixed, then I would professionally release a version immediately. But if it's not certain, ask the software engineering team to investigate whether it's already fixed. After the investigation, if the answer is already fixed, then it is released immediately." Standing rule: every release = the latest `origin/personal`.
- Release kind: **beta** (pre-release), version **`v1.5.15-beta.6`**. The tag exists neither locally nor on `origin`, and there is no remote release branch (checked 2026-12-01). Stable `v1.5.14` is not touched.
- Nothing to design: work already merged, no software change requested.
- Full Task: `get_project_task` autobyteus-689 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Model: the beta.5 record `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.5-autobyteus-686-20261201/` (your report, notes and follow-ups).

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.6`
- Branch: `codex/release-v1.5.15-beta.6` (local; nothing pushed)
- Base: `origin/personal` @ `e11a7373a2` (2026-12-01 09:27 CET); 32 commits since `v1.5.15-beta.5`. The PM has asked the other teams not to land on `personal` until the release is out; if a newer tip lands anyway, use it and check what it adds.
- Finalization target: `origin/personal`. Ticket folder: `tickets/in-progress/release-v1.5.15-beta.6/` (this file).
- Disk: 345 GiB free on `/`.
- Not yours, leave alone: `autobyteus-worktrees/beta5-688` (autobyteus-688's investigation worktree, detached at the beta.5 tag) and `test-maintenance-546-round-c` (546 Round C, on hold).

## What is in it (Solution Designer's check: all ancestors of `origin/personal`)

First-parent merges since beta.5:
- **autobyteus-681** `585526d725`: one agent response is one block, live and after a load, on desktop and phone (web only). Fixes the stray tool-call blocks the founder saw in a Team member's conversation in beta.5.
- **autobyteus-684** `d8df477ad6`: an Org started from its own view keeps a working composer (Stop offered, Send back).
- **autobyteus-685 Round A** `08dae358b0`: test code only, plus `TESTING.md` +12 lines (`9f39fa40e3`: assert the product's order and wait for what an assertion reads).

Release-relevant files outside `tickets/` since beta.5: only `TESTING.md`. **No app-data migration, Prisma, workflow, script, Docker or RELEASE.md change**, so there is no new migration to record (the release script still runs `migrations:record-released`; expect no change). The release can be rolled back safely; say so.

Not in it: autobyteus-685 Round B and later; 677 FU-001/FU-002; autobyteus-314; autobyteus-333; autobyteus-656; and the other carried follow-ups of beta.5. Check the exact list yourself.

## What to do

Follow RELEASE.md end to end exactly as for beta.5; nothing is weakened for speed.

1. **Pre-flight first:** the desktop signing witness check (no current witness = stop), the Extensions catalog check (again before the tag and after publishing), Claude/Codex/Grok usable for the smoke, disk, build machine and GitHub workflow state. **Send the pre-flight result to `/project_task_manager` as soon as you have it** (pass or fail), in a message naming autobyteus-689.
2. Then: Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the full live release smoke under `env -i` with an allowlist and `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` (Claude, Codex and Grok run for real), `scripts/desktop-release.sh beta`, the four workflows (Desktop, Docker, Android, iOS), assets verified, `latest*.yml` after the six server packages, Docker `:beta` moved and `:latest` unchanged on `v1.5.14`, iOS TestFlight upload, the catalog check after publishing, the record copy under `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.6-autobyteus-689-20261201/` with checksums, finalization on `origin/personal`, the founder's checkout fast-forwarded (`git fetch` + `git merge --ff-only`, his uncommitted files intact), worktree, branches and temp files removed.
3. Tell the PM in one line just before you push the tag.

## Release notes (inputs; confirm each against the final build)

- **681:** `/Users/normy/autobyteus_org/autobyteus-delivery-records/response-blocks-681-20261201/release-notes.md`.
- **684:** `/Users/normy/autobyteus_org/autobyteus-delivery-records/org-view-live-684-20261201/release-notes.md`.
- Neither has an upgrade action. "What you need to do": a normal update from beta.5 (no data conversion this time; the beta.5 one already ran). Say plainly that **beta.5's stray tool-call blocks in a Team member's conversation (old tool calls drawn after the newest text) are fixed by this beta**.
- Say plainly what is NOT in it (above).

## Constraints (Task)

- RELEASE.md, DESIGN.md and TESTING.md apply (a project rule changes only with the founder's agreement). No secrets in any file, log or message. No stable release, no force-push, no tag moved or deleted.
- The founder's real settings, database and nodes are never test targets: every server a test starts runs under `env -i` with an allowlist.
- Do not restart, update or touch his running app or any of his nodes. His app updates itself, and the update restarts it and interrupts running agents; the PM tells him and checks his installed version and Docker nodes afterwards.
- **Gates that need the founder (he is awake):** a waiver of a failed smoke (a runtime that cannot be tested because of a usage limit or a sign-in) is HIS decision, never yours, mine or the PM's. Only Grok has a standing waiver, and only for a usage limit. If a gate fails: retry once if the cause is a flake or a limit window, then do NOT tag; tell the PM at once and report `Blocked` to me with exactly what is blocked and what you tried; I ask him and relay his words verbatim.

## Done when (Task)

`v1.5.15-beta.6` is published as a pre-release with all four workflows green and the assets present, the notes are right (including what is not in it), the release record is saved, the worktree, branches and temp files removed. Return `Delivery Completed` to me with: the tag, the commit, the workflow runs, the contents, what is left open, and how each of his nodes gets the update without doing it (the Mac desktop app, docker-8001, docker-8003, ryan-ai-linux).

## Route

- 2026-12-01: `Release Requested` → `/delivery_engineer` (run `delivery_engineer_32ac77d8f74545caa56072700fcd773f`).
