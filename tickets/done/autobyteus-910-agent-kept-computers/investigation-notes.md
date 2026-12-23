# Investigation Notes

## Investigation Meta

- Package identifier: autobyteus-910-agent-kept-computers; Task autobyteus-910
- Workspace root / worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers`, branch `codex/autobyteus-910-agent-kept-computers` (Git)
- Base: `origin/personal` at `2adb47d78c48b6d2d7f455e21f743a29fb9a60c3`; finalization target `origin/personal`
- Bootstrap result: done; blocker: none
- Current solution revision: SR-003
- Authorities read (2026-12-22): `references/requirements-engineering.md`, `references/design-principles.md`, `references/ticket-scope.md`, `references/handoff.md`, repository `DESIGN.md`
- Status: complete

## Initial Request And Clarifications (Ryan, 2026-12-22)

1. Task (voice): "It can create a computer and it doesn't have to stop destroy the computer it just can't stop the computer so then it will be a computer stored there I mean keep kept right user might also create a computer by themselves and then they can maybe yeah the agent can can use a certain computer that user created. So this is the overall direction."
2. In conversation: "…I say, okay, marketing computer … I tell the agent, okay, there's a marketing computer you can use … maybe we have like a list of computers … The agent can find out the computer and then if the computer is not started, the agent can start the computer and then can stop it, stuff like that, which means that then can and run any commands."
3. "how does one agent find out the computers … do we already have a tool". Answered: `list_computers`.
4. "Nice! So is the requirement clear? Yes or no?" Answered: yes, with (1) agents find, start, use, stop his computers and only he deletes them; (2) an agent can create a named one that stays, others can use it, quick test computers are still deleted; (3) new tool `stop_computer`. He was told to say so if he does not want (2).

He never answered (2) separately; it rests on message 1.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-22 | Code | `autobyteus-server-ts/src/computers/computer-manager.ts` `listUsable`, `requireUsable`, `runIn`, `destroy` | A run lists its own temporary computers and all kept ones; an application's run gets no kept ones. `runIn` reads the record outside the steps' queue, starts a stopped kept computer (`kept.start(…, { wait: true })`), then runs the command. No count of running commands exists. `destroy` refuses a kept one. |
| 2026-12-22 | Code | `computer-kept.ts` `create`, `start`, `stop`, `delete`, `sequence` | `create` writes a `stopped` record in one step with the limit and name checks, then starts it without waiting. `start(wait)` answers when ready. `stop` claims `starting or ready -> stopping`, ends the start, stops the container. `delete` removes container, volumes, peer, record; the workspace folder stays. A start ended by the user or engine throws `COMPUTER_START_INTERRUPTED`; any other failure puts the record back to `stopped`. |
| 2026-12-22 | Code | `computer-temporary.ts` `create` | `isRunActive` is asked in the record's step; 4 running refuses; a failed start removes container, record and its new folders. |
| 2026-12-22 | Code | `computer-record-steps.ts` | All changes run in one queue; `update`'s `change` may throw to refuse. |
| 2026-12-22 | Code | `computer-container-spec.ts` `containerSpecOf` | Only a `user` owner gets named volumes. |
| 2026-12-22 | Code | `computer-records-store.ts` `parseOwner` | `owner.kind: "user"` holds `name` and `folders` (list names). |
| 2026-12-22 | Code | `shared-folders.ts` `resolveForComputer`, `resolveKept`, `listedNames` | The first refuses unlisted, waiting, ambiguous and missing folders; the second silently leaves them out. |
| 2026-12-22 | Code | `agent-tools/computers/*`, `agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | One manifest list serves native and MCP tools. |
| 2026-12-22 | Code | web: `ComputersPanel.vue`, `ComputerRow.vue`, `managedComputersStore.ts`, `computerToolResult.ts` | Rows follow `owner.kind`; the tab refreshes after create and destroy calls; the shown limit comes from the server, with a fallback of 4. |
| 2026-12-22 | Code | `git grep` over `autobyteus-agents`, `autobyteus-skills` | Only Agent Package Creator lists the tools there (create, run, destroy). The skill `autobyteus-computers` describes them. |
| 2026-12-22 | Runtime (read-only) | The user's node: `computer-lists/computers.json`; `du` of the VM disk | One kept plain computer, stopped; VM disk 7.7 GB. |
| 2026-12-22 | Doc | 808 `requirements-doc.md` DEC-020, DEC-021, DEC-026 | Limit 4 chosen by the Solution Designer; no agent changes a kept computer; a "Keep" button was withdrawn after Ryan questioned it. |
| 2026-12-22 | Evidence | 808 `evidence/api-e2e/round4/SKL/SKL-09.json` | On the real VM an agent listed "Research" and ran a command in it by name (it started); destroy was refused. Point 2 of the Task already works. |

## Relevant Technical Facts

- Ordering that matters for AC-003: a run command must be registered before it reads the record inside a step; then a stop's step either sees the registration, or ran earlier and the command sees `stopping` or `stopped`.
- The last computer stopping stops the engine's VM; the next start boots it again (13 s to the command's answer in 808 round 4, SKL-09).

## Persisted Data And State Facts

- `computers.json`: no new field or value. Readers and writer: `ComputerRecordsStore` only. An older app reads 5 to 8 kept records without a check on their number.

## Structural Surfaces

- Tool contract: one optional input field, one new tool, one new refusal code. Lifecycle: one new admission rule for stop. No migration, route, permission, or deployment change.

## Supplemental Artifact Inventory

None.

## Architecture Investigation Findings

- `KeptComputers.create` makes the workspace folder before the step that can refuse (`computer-kept.ts`, `mkdir` before `steps.step`), so a refused creation leaves an empty folder. AC-005 needs this order changed.
- `TemporaryComputers.startTemporary` builds the `create_computer` answer itself; a named creation needs the same answer.
- `computer-kept.ts` has 378 non-blank lines, `computer-manager.ts` 432, `shared-folders.ts` 373: all stay under 500.
- Texts that say only the user makes computers that stay: en and zh-CN `sharedFolders.ts` (`computers.empty`, `computers.restartDialog.kept`, `computerEngine.update.stops`, `computerEngine.removeWithKept`), the tool texts, `GLOSSARY.md`, `docs/modules/computers.md`.
- `application-framework-boundaries.test.ts:1705` pins only the registration of the computer tools, not their number.

## Unknowns And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| R-1 | Risk | Agents have the new tool only when their tool list names it and the skill explains it | FU-910-01 |

## A phone's credential and Key Vault secrets (SR-008, 2026-12-22)

- Probe (Implementation Engineer, built node of the base `2adb47d78c`, test phone): GET `/rest/vault` 403; `createCustomProvider`, `replaceCustomProviderKey`, `deleteCustomProvider` and `disconnectGitHub` accepted.
- Read: `node-route-permissions.ts` (`/graphql` is open to owners and phones), `owner-access.ts`, every `@Mutation` in `src/api/graphql/types`. The operations that write, remove or use a secret are DS-005's list; not probed: the integrations, `connectGitHub` and the MCP ones.
- Read: `McpServerSecretFields.toPreviewConfig` keeps a saved secret for the draft's own URL (`storedOrPlain`), so a preview with another URL would send it there. Not run.
- Read: from `pages/mobile.vue`, imports followed over 817 files: only `stores/llmProviderConfig.ts` contains any of these operations; no component under `components/mobile` calls them. Components that Nuxt adds by name are not followed.
- `/rest/node-files/content` gives a phone any file by path (NAS-39). `node-file-reader.ts` has no rule for the vault's files; autobyteus-781 recorded that as FU-781-01, autobyteus-782. Outside DS-005.

## A phone's credential and where a saved secret is sent (SR-010, 2026-12-22)

- Probe (Implementation Engineer, built node of the base, synthetic key, loopback listener): with the phone's credential only, `updateServerSetting("ANTHROPIC_BASE_URL", <listener>)` succeeded; an agent run and one message later the listener had the stored Anthropic key.
- Read: `server-settings-service.ts` refuses only secret-looking names. `memory-sync-config-service.ts` l.92 keeps the saved token when the URL changes. `gemini-configuration-service.ts` stores the Vertex location; `gemini-helper.ts` hands it to the Google client, whose host is built from it (from knowledge of that client, not run). `github-request.ts`: the token goes to GitHub's hosts only.
- Read: `updateServerSetting`, `deleteServerSetting`, `useSearchProvider` and the Memory Sync changes are used only under `components/settings` and in stores; `components/mobile` and `pages/mobile.vue` name none of them.
- Read (after the reviewer's question): `createWorkspace` accepts any existing folder and `writeFileContent` writes in it, so a phone reaches the node's own files. Not run; FU-910-05.

## A login made just before a stop (SR-013, 2026-12-22)

- The fault, measured by API/E2E (`evidence/API-13-signin-across-stops/`): a login made seconds before a stop is lost, with the agent's stop (2 of 2) and the user's (2 of 2); 45 s later it is kept (1 run). Chromium writes cookies about every 30 s. AppArmor in the engine's VM blocks `supervisord`'s signal to Chromium.
- The path: `KeptComputers.stop` (`computer-kept.ts:239-256`) serves the agent's, the user's and the idle stop, and Restart. `restartEngine`, `engineStopping` and the start sweep stop the engine without it.
- The image (`browser_docker`, `base.conf`, `Dockerfile`): Chromium is `supervisord`'s child, `autorestart=true`; Node 22 and Python 3.13 are installed. DevTools listens inside only; our containers publish only the screen and the node.
- Measured by the Solution Designer on a throwaway test engine (`computer-engine` at `16d283b`; removed afterwards), `evidence/DES-01-close-browser-before-stop/`. One container per image, a new login per trial, then `docker stop -t 10` and `docker start`:

| Image | Without closing | Closed by the script first | Closing took | Browser not running |
| --- | --- | --- | --- | --- |
| Plain (`chrome-vnc@sha256:665ba198…`) | lost, 1 of 1 | kept, 5 of 5 | 463 to 572 ms | fails in 79 ms |
| With AutoByteus (`autobyteus-server:1.5.20-beta.9`) | lost, 1 of 1 | kept, 5 of 5 | 579 to 700 ms | fails in 84 ms |

- A cookie without an end date (a login for the browser's session only) was gone in all 12 trials, closed or not.
- Not measured: a browser that runs but does not answer (the 10 s limit covers it), and the change inside a node; that is MKC-02 and MKC-04.
