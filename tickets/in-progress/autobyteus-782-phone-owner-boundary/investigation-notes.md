# Investigation Notes (autobyteus-782)

> Draft, 2026-12-23. **Do not push this folder before the fix is on `personal`**: the repository is public (Task constraint).

## Meta

- Worktree `autobyteus-worktrees/autobyteus-782-phone-owner-boundary`, branch `codex/autobyteus-782-phone-owner-boundary`, base and finalization target `origin/personal` at `0b243f0d3e`. Not pushed.
- Requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan. First step of the Task: explain the solution to him; nothing is built before he agrees.
- Authorities read: `requirements-engineering.md`, `reality-check.md`, the changes of `design-principles.md`.

## Established

| Subject | Finding | How |
| --- | --- | --- |
| Saved keys, server settings | A phone adds, replaces, deletes keys and redirects a saved key through a setting | Proven on a test node (910 IMP-14, IMP-15) |
| Vault files | A phone downloads the vault database and its root key by `/rest/node-files` | Measured 2026-12-11 (`probe03-results.json`) |
| Writing in the data folder | `createWorkspace` accepts any folder; the file explorer writes in it. A workspace **above** the data folder (the home folder) reaches it too, and a move or delete of a folder above it would take it along | Read, not run |
| Skills | `addSkillSource` takes any folder with a `SKILL.md`; `skillFileContent`, `uploadSkillFile`, `deleteSkillFile` then work below it. A second way to the data folder, not named in the Task | Read, not run |
| Runtime accounts | `agent-runtimes.ts` has no owner check | Read |
| File replies | Every user file over REST goes through `sendUserFile` (`user-file-reply.ts`): node files, workspaces, context files, run file changes, message references, media, avatars | Read |
| Phone screens | They use `CheckAgentRuntimes` and `UseAgentRuntimeAccount` only, no key, setting or sign-in operation (`useMobileAccounts.ts`). Files are browsed and read; no screen writes a file | Read (import trace from `pages/mobile.vue`, then the callers) |
| What lies in the data folder | Secrets and node state (`db`, `secret-store`, `secrets`, `.env`, `mcps.json`, `node-access`, `remote-collaboration`, `mcp-gateway`, `agent-runtime-accounts`, `runtimes`, `integrations`, backups…) **and the user's own content** (`temp_workspace`, `skills`, `agents`, `projects`, `media`, `memory/semantic*`, `received_files`…) | Folder names and `app-config.ts` |

## Consequence for the design

Closing the whole data folder would break the phone's default workspace, project task files and skills. So: closed by default, open only for a short list of content folders, judged by real path for a phone's credential.

## Stays reachable after the fix

- A run the phone starts works as the node's user, with `autoExecuteTools` as the phone sets it: it can read or change any file, the vault files included (autobyteus-441, autobyteus-310).
- Files outside the data folder, read-only (Ryan's decision in autobyteus-436), such as another program's own sign-in files.

## Open

- Prove the write paths and the skills path on an isolated node before the change (failing tests first).
- AR-008: name what stays open (model routing, update checks).
