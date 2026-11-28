# Release Requested — v1.5.15-beta.4 (Project Task autobyteus-671)

- From: Solution Designer, 2026-11-28 · To: `/delivery_engineer`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word of 2026-11-28: "Go" (his answer to the PM asking for a new beta and whether the router gap is accepted for it).
- Release kind: **beta**, version **`v1.5.15-beta.4`** (next after `v1.5.15-beta.3`; the tag exists neither locally nor on `origin`, checked 2026-11-28).
- Nothing to design: work already merged, no software change requested.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.15-beta.4`
- Branch: `codex/release-v1.5.15-beta.4`
- Base: `origin/personal` @ `92d4d0dbdc` (fetched 2026-11-28); 94 commits since `v1.5.15-beta.3`, first-parent merges of 541 (`3482be4d4e`), 646 (`df0897c216`), 669 (`54208c82c4`), 670 (`7c43abb1b3`). Use a newer tip if one has landed.
- Finalization target: `origin/personal`
- Ticket folder: `tickets/in-progress/release-v1.5.15-beta.4/` (this file)
- Pre-check: `git diff --name-only v1.5.15-beta.3..92d4d0dbdc` outside `tickets/` touches no migration, Prisma, Docker, workflow, script file or RELEASE.md (confirmed by the Solution Designer too); confirm with the release guide's checks.
- Settings fact for the notes (`autobyteus-server-ts/src/model-routing/model-routing-settings.ts:57-64`): the **usage-limit switch** is ON unless set to `false` (`readUsageLimitSwitchEnabled`); the **Model Router** is OFF unless set to `true` (`readModelRoutingEnabled`).

## The Task's direction, in its words (follow `RELEASE.md` end to end, as for beta.3)

- Follow RELEASE.md end to end exactly as for beta.3: the desktop signing-readiness check, the Extensions catalog check, the Server Docker system-level check, licensing and hygiene checks, the Secret Gate over everything the release adds, the live release smoke (the Codex usage limit reset on 2026-11-27 and Codex passed 3/3 in beta.3; run Codex for real; a failure needs the founder's own verbatim waiver, the standing Grok usage-limit-only waiver exists), then `scripts/desktop-release.sh beta`, the four workflows (Desktop, Docker, Android, iOS), verification of the assets, the Docker `:beta` tag moving and `:latest` staying on v1.5.14, the iOS TestFlight upload, the record copy, finalization on origin/personal and the fast-forward of the founder's checkout (his uncommitted files intact).
- Release notes: start with "What you need to do". Honest content for users: a normal update from beta.3 (a desktop app on beta updates itself); the usage-limit switch is ON by default and can be turned off in Settings -> Model Routing; avatars: nothing to do (pictures appear when packages ship them or you upload one); the known router gap above; Docker nodes as in beta.3; phone apps: only the node pages change.
- The known router gap (Task, Facts): the built-in Model Router's instructions do not yet have the "Switch requests" section and `submit_runtime_switch` (autobyteus-667). Model Routing is OFF by default, so only a person who turned the router on is affected: with it on, every usage-limit switch waits up to 40 s for the router before the agent's history decides. Put this in the notes in one plain sentence. Do NOT change the router template in this release.
- The Extensions catalog check (RELEASE.md blocker): before the tag and again after publishing; the private key is never opened.
- Tell the Project Task Manager in one line when you are about to push the tag; do not wait for a reply unless the PM has told you to stop.

Constraints (Task): nothing is released to stable or to App Store review; a beta only. Never move or delete a published tag. If a gate fails, say so and stop: no silent waiver; the founder's own words are needed for any waiver other than Grok's usage-limit one. Nothing of the founder's real data in tests; no secrets in logs or notes. After the release: no worktree, branch, /tmp file or process of yours left; the record copy verified with checksums.

Done when (Task): v1.5.15-beta.4 is released and verified (tag on a commit on origin/personal, GitHub pre-release not draft with all assets, Latest still v1.5.14, four workflows green, Docker :beta moved and :latest unchanged, TestFlight build uploaded, the smoke including Codex passed or a recorded waiver, the catalog check passed before and after), the record copy saved, the founder's checkout in sync, and a short list of what only the founder can check.

## Notes from the Solution Designer

- Any stop (a failed gate, a Codex failure, anything other than Grok's usage limit): report `Blocked` to me with evidence and options; I ask the founder and relay his words verbatim.
- Open follow-ups not part of this release: autobyteus-333 (macOS retry, iOS demo-scan test), autobyteus-656 (Voice Input ffmpeg on a clean Mac).
- Return `Delivery Completed` to the Solution Designer when the completion gates pass.
