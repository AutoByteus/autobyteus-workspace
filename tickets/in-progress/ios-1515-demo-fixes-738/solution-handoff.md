# Solution Handoff: autobyteus-738 → implementation

- Classification: `Architecture Design Complete`, `task_size` Medium, `architectural_risk` Low → direct implementation route (handoff rule: Small/Medium and Low → `/implementation_engineer`). No independent architecture review on this route; implementation self-checks and API/E2E validation still apply.
- Task: Project Task `autobyteus-738` (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), from `/project_task_manager`. Name the Task key in each report.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738`, branch `codex/ios-1515-demo-fixes-738`, base `origin/personal` `b441ecbb5ca1ab34e14f6f237a90ce76ca3c387c`. Finalization target `personal` by the normal route.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-1515-demo-fixes-738/tickets/in-progress/ios-1515-demo-fixes-738/` (the ticket documents are not committed yet: commit them with the implementation).

## What to build (design-spec.md is the authority)

1. **D-4 (blocks submission):** the demo `/ws/agent/` route serves a Team's or Org's member named with its root, as the node does; commands on it get `ERROR COMMAND_NOT_ON_MEMBER_STREAM`; a wrong or partly named root is refused. Demo stream tests; an iOS demo UI test `testTheDemoOpensATeamAMemberAndAnOrg` in `DemoUITests` (the smoke set).
2. **D-3:** the demo's Messages answers the contract `{messages (newest first, ≤ 50, after before), counterparts: [], hasMore}`; `pastParticipants` removed; a demo test parses it.
3. **D-1:** no focus zoom on `/mobile` (composer font through `--composer-font-size`, 16 px under the `/mobile` root, 15 px default elsewhere; pairing paste field `text-base`); `useMobileKeyboardScrollRestore` puts the document scroll back when the keyboard closes.
4. **D-2:** `AgentRunStreamReconnection` marks its run "not reachable" at the second retryable loss since the last bind, clears it on bind / non-retryable loss / dispose; a small Pinia store holds it; the phone's run header shows "Not reachable" from it.

## Things to know

- **Scope (the Task):** no change to what a real node serves except the `/mobile` web bundle for D-1 and D-2. The PM is told this first (DEC-004), in a notice sent with this handoff. No server, contracts or native app change. DESIGN.md, TESTING.md and RELEASE.md are not changed.
- **D-1 measurement on your build (ASM-001):** the 16 px experiment was not run (machine load). Use the probe copies in `evidence/d1/` (`Ticket738KeyboardDiag.swift.probe-copy`, `Ticket738KeyboardProbe.swift.probe-copy`; investigation-notes D-1 says how they were installed and run) on a build with your change. Expect zoom 1.0, `scrollY` 0 after the keyboard hides, and "Back to runs" at y ≥ 62 pt. Never commit them; install them in a separate detached worktree of your commit, or remove them before committing. If the page still shifts, return a Design Impact.
- **Throwaway node for that measurement:** `autobyteus-web/tests/e2e/native-video-node.mjs` (README stack) under `env -i` with an allowlisted PATH, its own temp HOME and data root, at this Mac's LAN address, secrets file mode 600 outside the evidence. Stop it afterwards (`POST /stop` on its control port).
- **Secrets in evidence:** XCUITest logs the URLs it opens, so a pairing link reaches the xcodebuild log and the xcresult. Redact before keeping evidence (`probe-rerun-guide.md` step 8); search for `pairing%3DeyJ` / `pairing=eyJ`: no match.
- **Founder rules:** one heavy run at a time (check `uptime`); no wait loops; stop every background task before your handoff; delete only files you created, by exact name, never a glob in `/tmp`; nothing on the founder's nodes (8001/50433/8003), his Docker containers or volumes (`wg736-a/b/c` are Task 736's); never test against `~/.autobyteus`; no tag, no `release-ios.yml`, no App Store Connect.
- **Re-check after merge** (REQ-009, AC-012..014) belongs to API/E2E: the demo walk on iPhone and iPad including Team, Org, member and Messages; the smoke; a real-node Team and member; D-1 and D-2 on a real node; new demo screenshots as store candidates; the verdict "safe to submit the build from <commit>: yes/no". It runs in its own detached worktree of the exact commit (lesson L9) and follows `probe-rerun-guide.md`.

## Documents

- `requirements-doc.md` (Approved, SR-001)
- `investigation-notes.md`
- `design-spec.md` (Ready)
- `solution-revision-record.md`
- `probe-rerun-guide.md` (supplement)
- `follow-ups.md` (FU-738-001, FU-738-002; sent to the PM when the ticket leaves the team)
- `evidence/d1/` (measurement and probe copies)
