# Investigation Notes (autobyteus-782)

> Draft, 2026-12-23. **Do not push this folder before the fix is on `personal`**: the repository is public (Task constraint).

## Meta

- Worktree `autobyteus-worktrees/autobyteus-782-phone-owner-boundary`, branch `codex/autobyteus-782-phone-owner-boundary`, base and finalization target `origin/personal` at `0b243f0d3e`. Not pushed.
- Requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan. First step of the Task: explain the solution to him; nothing is built before he agrees.
- Authorities read, 2026-12-23: `requirements-engineering.md`, `reality-check.md`, `ticket-scope.md`, `design-principles.md` (in full), the repository's `DESIGN.md`, `docs/design/node_access_model.md`.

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

## Second round (after Ryan's question about one permission list, 2026-12-23)

| ID | Finding | How |
| --- | --- | --- |
| E-1 | GraphQL has 153 mutations and 142 queries; 31 `requireOwner(context)` calls in 5 resolver files. No `@Authorized` or middleware | `grep` over `src/api/graphql` |
| E-2 | **The web already keeps an exact list of what the phone sends**: `autobyteus-web/demo/graphql/operations.ts` (answered by the iOS demo) and `unreachable-operations.json` (never sent to the demo node, each with a reason). `scripts/mobile-build-checks.mjs` and `mobileBuildChecks.spec.ts` fail when an operation is in neither. Seven groups are sent by the phone although the demo leaves them out: `accounts`, `pendingRemoteStart`, `tracePages`, `cancelPrepared`, `registeredWorkspace`, `staticCatalog`, and `ListApplications` and `GetApplicationById` (their reason "desktop pages only" is out of date since autobyteus-781). The second was missed in SR-001 and found by the architecture review: `ApplicationKeptPage.vue` reads `applicationDetails`, which only `fetchApplicationById` fills (`stores/applicationStore.ts:228-277`) | Read; import trace from `app.vue`, the plugins and `pages/mobile.vue` (`evidence/phone-import-trace.mjs`, 856 files), then the callers of each doubtful store |
| E-3 | REST: an unlisted route is open to phones (`node-route-permissions.ts`, last line of `routeAccessFor`); a WebSocket is closed until listed. Open to phones today without a phone screen: `/rest/upload-file`, `/rest/media` (list and delete), the Project Task context file routes | Read |
| E-4 | Folders under the data folder: see the table below | `getAppDataDir()`/`dataDir` joins in `src` |
| E-5 | Comparing path texts misses other letter case and `/System/Volumes/Data/...` on macOS: Node's `realpath` keeps both. Comparing `dev` and `ino` of each parent folder with the data folder caught all four forms (direct, link, letter case, alias); 26 us per check | Ran `evidence/folder-identity-check.mjs` on throwaway files |
| E-6 | Wrapping the resolver of every Query and Mutation field refuses aliases, fragments and mutations before they run; a listed field in the same request still runs. In that trial it also answered, but only because the fields could be null: 276 of the 295 root fields may not be, and then one refusal empties the whole answer (measured in ARCH-REV-001); `__typename` (the phone's credential check) needs no entry | Ran `evidence/central-check-try.mjs` on a three-field schema |
| E-7 | Every file reply over REST is `sendUserFile`, except application pages, extension pages and Project Task context files (`tests/architecture/others/user-file-replies.test.ts` keeps it so). GraphQL reads files in `fileContent`, `folderChildren`, `searchFiles` only | Read |
| E-8 | The phone's viewer shows "could not be opened" for a refusal code it does not know (`utils/fileExplorer/nodeFileContent.ts`). The file explorer stream does not retry after close code 4004 | Read |
| E-10 | **AutoByteus's own secrets outside the data folder** (after CR-001). (a) `/proc`: the desktop app passes the owner credential in the environment (`electron/server/baseServerManager.ts:313`, `docker/starter/server-supervisor.mjs:62`); deleting the variable does not change `/proc/<pid>/environ`. Reproduced by the code review. (b) `/home/autobyteus/server-packages/data-copy/` holds a copy of the data folder during an update with migrations (`docker/starter/data-copy.mjs:1-4`); the path is fixed in `starter-paths.mjs:12`, the same for Docker and WSL. (c) The desktop's `node-credentials.json` is encrypted by the operating system, and without a keychain nothing is written (`nodeCredentialStore.ts:66-72`): no leak. (d) The placeholder Codex login, account folders, MCP token, node key and certificate are in closed folders of the data folder | Read; a search for owner-only files (`0o600`), temporary folders and credential names over the server, the starter and the desktop app |
| E-9 | Downloads of private GitHub packages and skills are archives; the credential is a request header and is not stored in the package folders | Read (`github-request.ts`, `github-repository-client.ts`) |

### What the phone sends (GraphQL root fields; the test of AC-004 is the authority)

- **Queries:** application, agentBackgroundTaskView, agentDefinitions, agentOrgDefinitions, agentOrgRunModelOptions, agentRunCollaboration, agentRunHistoryPage, agentRunModelOptions, agentRuntimeAccountIdentities, agentRuntimes, agentTeamDefinitions, availableAgentRuntimes, collaborationParticipantMessages, collaboratorMentionCandidates, fileContent, folderChildren, getAgentOrgExecutionCheckpoint, getAgentOrgMemberFileChanges, getAgentOrgRootHistory, getAgentOrgRunConfig, getAgentOrgRunInspection, getAgentRunResumeConfig, getRunFileChanges, getTeamMemberFileChanges, getTeamRunExecutionCheckpoint, getTeamRunResumeConfig, listApplications, listUnavailableApplications, listCollaborationRootHistory, listWorkspaceRunHistory, pendingRemoteStarts, personProfile, providerModelCatalogSnapshots, remoteLaunchOptions, runTree, runtimeAvailability, runtimeAvailabilityKinds, runtimeCurrentModelDescriptors, searchFiles, switchProposal, taskWorkerTasks, teamRunModelOptions, workspaceMetadata, workspaces.
- **Mutations:** cancelPendingRemoteStart, cancelPreparedAgentRun, checkAgentRuntimes, createWorkspace, ensureProviderModelCatalog, prepareAgentRun, reloadProviderModelCatalog, startPendingRemoteStart, stopTeamRunMember, terminateAgentOrgRun, terminateAgentRun, terminateAgentTeamRun, updateStoppedAgentOrgRunConfig, updateStoppedAgentRunSelection, updateTeamRunSelections, useAgentRuntimeAccount.

Derived with `evidence/phone-root-fields.mjs`; it cannot read documents built from parts, so the background task view and the two pending-start mutations were added by reading. The avatar operations read `agentDefinitions`, `agentTeamDefinitions` and `agentOrgDefinitions`. `/rest/media` and `/rest/upload-file` are called only by stores of desktop pages (`pages/media.vue`, the definition forms, the profile settings).

### The data folder (E-4)

| Open to a phone: the owner's content | Closed: everything else, for example |
| --- | --- |
| the default workspace (`getTempWorkspaceDir()`, configurable), `memory`, `media`, `download`, `draft_context_files`, `received_files`, `projects`, `ad-hoc-tasks`, `skills`, `skill-sources`, `agents`, `agent-teams`, `agent-orgs`, `agent-packages`, `application-packages`, `internal-workspaces`, `computers`, `applications/<folder>/workspace` | `db` (vault and root key), `.env`, `mcps.json`, `node-access`, `remote-access`, `remote-collaboration`, `mcp-gateway`, `integrations`, `node-certificate`, `vault-sharing`, `memory-sync`, `agent-runtimes`, `runtimes`, `extensions`, `logs`, the rest of `applications/<folder>` |

## Consequence for the design

Superseded in part by the second round: writing files and changing skills are closed by the list, so only reading needs the folder rule.

Closing the whole data folder would break the phone's default workspace, project task files and skills. So: closed by default, open only for a short list of content folders, judged by real path for a phone's credential.

## Stays reachable after the fix

- A run the phone starts works as the node's user, with `autoExecuteTools` as the phone sets it: it can read or change any file, the vault files included (autobyteus-441, autobyteus-310).
- Files outside the data folder, read-only (Ryan's decision in autobyteus-436), such as another program's own sign-in files.

## Open

- Prove the write paths, the skills path and reading through a workspace on an isolated node before the change (failing tests first).
