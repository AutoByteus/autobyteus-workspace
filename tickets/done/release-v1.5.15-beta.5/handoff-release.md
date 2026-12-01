# Release Requested — v1.5.15-beta.5 (Project Task autobyteus-686)

- From: Solution Designer, 2026-12-01 ~02:00 CET · To: `/delivery_engineer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). **The gate is met** (PM-verified 2026-12-01 01:52 CET). The whole process runs now, pre-flight first. The earlier "Phase 1 / Phase 2" request of 2026-11-30 was withdrawn and is superseded by this one.
- The founder's words (2026-11-30 ~22:50 CET, read by the PM): "we will need to release a new version which includes autobyteus-675, and also on the linux node there is one ticket which is running about enabling the runtime switch for a delegated task agent and task agent team from different nodes ... a new version will be released which includes both. Tomorrow morning ideally, when I wake up and come here, a new version is running and both are included at least; of course if other tickets are also on personal that's also fine." His standing rule (2026-11-18): every release = the latest `origin/personal`.
- Release kind: **beta** (pre-release), version **`v1.5.15-beta.5`**. The tag exists neither locally nor on `origin`, and no remote release branch exists (checked 2026-12-01 ~01:58 CET). Stable `v1.5.14` is not touched.
- Nothing to design: work already merged, no software change requested.
- Full Task: `get_project_task` autobyteus-686 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (description and comments).
- Your condensed reading from the withdrawn request: `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.5-prep-20261130/prep-record.md`.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.5`
- Branch: `codex/release-v1.5.15-beta.5` (local; nothing pushed)
- Base: `origin/personal` @ `8f293d0440` (fetched 2026-12-01 ~01:58 CET); 225 commits since `v1.5.15-beta.4`. Use a newer tip if one lands before the tag.
- Finalization target: `origin/personal`. Ticket folder: `tickets/in-progress/release-v1.5.15-beta.5/` (this file).
- Disk: 377 GiB free on `/` (checked by the Solution Designer).
- Do not touch autobyteus-546 Round C's worktree (`test-maintenance-546-round-c`); it stays on hold.

## What is in it (Solution Designer's check: all ancestors of `origin/personal`)

Gate merges:
- **autobyteus-675** one Model Routing switch: merge `4e56764bba`, record `8f293d0440`.
- **autobyteus-677** message sender and "New task" notice, with the ONE-TIME migration `message-sender-marks` of stored runs that **cannot be rolled back** (founder's decision DEC-002): merge `f47c335a44`, record `1131b41003`.
- **autobyteus-18 (ryan-ai-linux node)** peer runtime switch: merge `e9363062cb`.

Also since beta.4 (first-parent merges): 673 `970df995c0`, 674 `fb7d6eadd9`, 680 `a57e77f03e`, 546 Round A `5ef0fec8a4` and Round B `24b80073db` (tests only), 622 Claude Monitor/TaskStop `5de1f1dc16`, autobyteus-37 application configuration + secret vault `44bc84cd20`, 654 small fixes `40d4e0c4e3`. Check the list yourself.

Not in it: **autobyteus-681** (one response = one block; fix in work) and the open follow-ups (677 FU-001, FU-002; autobyteus-314; autobyteus-333; autobyteus-656).

Release-relevant files outside `tickets/` since beta.4: the new migration under `autobyteus-server-ts/src/app-data-migrations/migrations/message-sender-marks/` and its registry entry (the first migration since beta.4: the release script records it with `pnpm -C autobyteus-server-ts migrations:record-released` before the release commit, `released-migration-order.json`); `RELEASE.md` (one paragraph from 680: the public launcher scripts are served from `personal`, not part of a release); `scripts/public/docker/.../DockerRuntime.ps1` (680). No Prisma or workflow file changed.

## What to do

Follow RELEASE.md end to end exactly as for beta.4; nothing is weakened for speed.

1. **Pre-flight first** (what can stop the release). Report any failure to `/project_task_manager` at once, in a message that names autobyteus-686, and to me as `Blocked`:
   - the desktop signing witness check (`node scripts/desktop-package/check-release-trust.mjs`; no current witness = stop);
   - the Extensions catalog check (again before the tag and after publishing);
   - are Claude, Codex and Grok usable for the smoke (signed in, with quota)? The smoke itself is the real test. Known risk: the Claude account behind this team hit a weekly limit at 18:38 on 2026-11-30 (its notice said it resets Dec 3, 18:00 Berlin);
   - disk space, the build machine and the GitHub workflow state.
2. Then the rest of RELEASE.md: Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the full live release smoke with `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`, `scripts/desktop-release.sh beta` (records the migration order), the four workflows (Desktop, Docker, Android, iOS), assets verified, `latest*.yml` after the six server packages, Docker `:beta` moved and `:latest` unchanged on `v1.5.14`, iOS TestFlight upload, the catalog check after publishing, the record copy under `/Users/normy/autobyteus_org/autobyteus-delivery-records/release-v1.5.15-beta.5-autobyteus-686-20261201/` with checksums, finalization on `origin/personal`, the founder's checkout fast-forwarded (`git fetch` + `git merge --ff-only`, his uncommitted files intact), worktree, branches and temp files removed.
3. Tell the PM in one line just before you push the tag, as in beta.4.

## Release notes (inputs; confirm each against the final build)

Start with "What you need to do". Inputs:
- **675:** its `release-notes.md` in `/Users/normy/autobyteus_org/autobyteus-delivery-records/one-model-routing-switch-autobyteus-675-20261201/tickets/done/one-model-routing-switch/`. Its "What you need to do": a node that had turned the old usage-limit switch off while Model Routing was on now switches at a usage limit; the old setting stays listed under Settings > Server Settings as a custom setting that can be deleted; the removed setting and mutation only ever shipped in v1.5.15-beta.4. **Remove** the beta.4 sentence "With Model Routing on, the Model Router is asked but cannot answer a switch request yet, so the node's history picks the runtime after up to 40 seconds." (line 15 of `tickets/done/usage-limit-fallback-646/release-notes.md`). **Correct** beta.4's implication that usage-limit switching works with Model Routing off: it now needs Model Routing on; off = a run at its limit stops with the limit message and the person switches it by hand.
- **677:** `tickets/done/message-sender-677/release-notes.md`. Its "Upgrading" section MUST reach the beta notes (RELEASE.md: a release with a user action). A task one agent delegates to another agent, Team or Org member opens with a "New task" notice (also in Chinese), live and after a reload, on desktop and phone (before: a "You" row with the founder's picture); a message from another node's owner shows as "Owner of node <name>"; "You" and his picture appear only beside messages he wrote. The one-time migration converts stored runs on the first start by itself (a copy per file, rewrite, check, copy deleted; a file it cannot rewrite is restored and retried at the next start; a damaged file is left alone and named in the log). **It cannot be rolled back, so the release cannot be undone.** 21.6 s on synthetic data of the founder's size (7,514 run files, 8.6 GB); a first read from cold disk may take longer. Not fixed: 681; 677 FU-001 (the notice is missing on a long run's earlier trace pages); FU-002 (another node's owner reads "You" when viewing a run on that other node).
- **Peer runtime switch (autobyteus-18, other node):** a run that ANOTHER node delegated to this node now switches its agent runtime from Settings like a local run; the delegating node's message by run ID makes the switch and its replies still arrive.
- **673:** nothing to do; the 25 MB context-file limit is gone. Plus 674, 680, 622, autobyteus-37, 654 as user-visible changes since beta.4.
- **Known weakness** (include if you judge it useful): 646's exhaustion memory can record a model (e.g. Opus) as exhausted with another model's reset time (a Sonnet-only weekly limit), and nothing clears it early; it acts only while Model Routing is ON (default OFF); the fix is an item in autobyteus-314.
- **Not in this release:** 681 and the follow-ups above, said plainly.

## Constraints (Task)

- RELEASE.md, DESIGN.md and TESTING.md apply. No secrets in any file, log or message. No stable release, no force-push, no tag moved or deleted.
- **The founder's real settings, database and nodes are never test targets.** A server started for a test must run under `env -i` with an allowlist: an API/E2E run on 675 found that an inherited `DATABASE_URL` pointed a built test server at his LIVE database (it stopped at "database is locked"; nothing was applied).
- Do not restart, update or touch his running app or any of his nodes (a restart interrupts running agents; his desktop app updates itself).
- **Gates that need the founder:** he is asleep. A waiver of a failed smoke (e.g. Claude or Codex cannot be tested because of a usage limit or a sign-in) is HIS decision, never yours, mine or the PM's. Only Grok has a standing waiver, and only for a usage limit. If a gate fails: retry once if the cause is a flake or a limit window, then do NOT tag; tell the PM at once and report `Blocked` to me with exactly what is blocked and what you tried (I ask the founder and relay his words verbatim), and wait.

## Done when (Task)

`v1.5.15-beta.5` is published as a pre-release with all workflows green and the assets present, the notes are right (including what is not in it and the irreversible migration), the release record is saved (delivery-records), the worktree, branches and temp files removed. Return `Delivery Completed` to me with: the tag, the commit, the workflow runs, the contents (which tickets), what is left open, and how each of the founder's nodes gets the update without doing it: the Mac desktop app, docker-8001, docker-8003, ryan-ai-linux.

## Route

- 2026-12-01 ~02:00 CET: `Release Requested` → `/delivery_engineer` (run `delivery_engineer_32ac77d8f74545caa56072700fcd773f`).
