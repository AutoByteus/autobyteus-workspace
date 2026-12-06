# Handoff — autobyteus-55 (Solution Designer → Architecture Reviewer)

## Round 2 (SR-004), answering ARCH-REV-001

- AR-001: design-spec § Adopting A Server Response, one rule for load/refresh, the sign-in refresh, the Configure-section refresh, slot PUT, slot DELETE and settings PUT. Refresh keeps edits (no requirement change: REQ-016 makes Discard the one way back to the saved state; REQ-021 forbids lost work). New examples cover "type a setting, sign in, refresh" and "reset one slot"; six setup-owner test rows are in the file mapping.
- AR-002: `useApplicationSetup` takes `applicationId` as a ref (immediate watch: clear, then load when not empty); the shell passes the loaded application's id (Ownership Map, Dependency Rules).
- AR-003: "slot has unsaved edits" ⇔ a change targets that slot, from `applicationSetupChanges.ts`; the save sequence and the adoption rule read it; `hasUnsavedDraftChanges` is removed (Removal Plan).
- Your implementation note on the sign-in fix's first reading is in Guidance For Implementation.
- Requirements unchanged (SR-003); classification unchanged (Large/High).

- Outcome: `Architecture Design Complete`, `task_size=Large`, `architectural_risk=High` → independent architecture review (handoff rule for Large or High).
- Task: Project Task `autobyteus-55` in project `project_f34a9537-07d7-449a-b78f-16368f1aa619` (delegated by `/project_task_manager`, run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`). Read it with its five comments; comments 4 and 5 are Ryan's setup-page direction.
- Worktree / branch: `/home/autobyteus/workspace/autobyteus-55`, branch `autobyteus-55-setup-without-default-runtime` (pushRemote `no_push`), base `origin/personal` at `cfd111ac9a`; finalization target `origin/personal`.
- Ticket folder: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/`

## Documents

| Document | State |
| --- | --- |
| `requirements-doc.md` | Approved at SR-003 (Solution Designer within the direction; user informed) |
| `investigation-notes.md` | Current (SR-003) |
| `design-spec.md` | Ready (SR-003) |
| `solution-revision-record.md` | SR-001..SR-003 |
| `follow-ups.md` | FU-001..FU-005, none urgent, none sent yet (sent when the ticket leaves the team) |

## What the design does, in short

1. Server: only definition errors quarantine. Host issues (a runtime not signed in, a key missing, a runtime or model not available, a stale saved choice) leave the application `ACTIVE`, so its setup loads and saves; launches stay refused (409). The standalone host still fails fast.
2. Contract: `ApplicationLaunchIssue.cause?` (tagged: `RUNTIME_NOT_AVAILABLE`, `SIGN_IN_REQUIRED`, `API_KEY_REQUIRED` with `providerName`, `MODEL_NOT_OFFERED`; each with `runtimeKind`), set where the validator decides each issue. Walks and examples are in design-spec § Data Contract.
3. Web: one page-level setup owner (`useApplicationSetup`, with the slot part moved out of the 524-line panel). It covers a plain notice with fixes (including Studio's own sign-in button), only user decisions up front, one save for the page, and an entry bar fixed at the bottom with Enter, the plain reason, Save / Discard / Save and enter. Changed fields are marked, and the blocked Enter takes the user to the first thing to fix. A failed save keeps edits.

## Points worth the reviewer's attention

- The readiness split rule is per issue scope (design-spec § Concrete Examples), not per readiness status.
- The setup owner is shared by the setup page and the immersive Configure section; the panel refreshes on mount there when nothing is unsaved.
- The page save sequence (slots in page order, then settings; continue after a failure) and the slot-draft adoption rule (REQ-021).
- The "Save and enter" rule (DEC-012) and the blocker order (REQ-018).
- Size constraints: the panel, the shell and the team editor must not grow (the first two shrink; FU-005 for the team editor).

## Environment notes

- `pnpm` is reached as `COREPACK_ENABLE_DOWNLOAD_PROMPT=0 corepack pnpm`; `install --frozen-lockfile` was run in the worktree.
- The validator unit test needs the Prisma client generated first (the server package's prepare); the adapter test passes.
- `git status` shows `autobyteus-web/docker-compose.yml` and two `tickets/done/**/electron-*-latest.log` files as modified with an empty diff (file mode only). They are not part of this ticket and must not be committed.

## After review

Ryan sees the final texts (EN, zh-CN) and screenshots before the merge (REQ-010, AC-014), including his own case (AC-021). AC-009 is the rerun of autobyteus-36's API-24 with released Lead Radar 1.0.0 on a node without a Codex login (Task comment 6). autobyteus-36 is finalized and its designer is terminal, so the result goes to the Project Task Manager, which also removes Lead Radar's README note after the merge; this team does not touch Lead Radar.
