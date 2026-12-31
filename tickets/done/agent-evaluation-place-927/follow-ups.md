# Follow-ups — autobyteus-927

| ID | What | Why not here | Urgent | Sent |
| --- | --- | --- | --- | --- |
| FU-001 | An address on the owner's AutoByteus VPN for a page that runs on his computer, as Tailscale Serve gives one today. Details below | The VPN is another feature; found when the user wanted to see this ticket's design page | No | `/project_task_manager`, 2026-12-28, at the user's request |
| FU-002 | On this Mac the web type gate runs out of its 4096 MB heap, so `pnpm -C autobyteus-web typecheck` is red and the desktop app cannot be built locally. Details below | No file this ticket changes is in that program | Yes (it blocks local desktop builds) | `/project_task_manager`, 2026-12-29, as evidence for the existing autobyteus-1018 |
| FU-003 | 42 declarations nothing reads (unused locals and imports) in `autobyteus-server-ts/src`, mostly `agent-collaboration`, `services` and `api`. Command: `tsc -p tsconfig.build.json --noEmit --noUnusedLocals --noUnusedParameters --rootDir ..` | None is in a file this ticket changes (`evidence/IMP-16-unused-and-sizes.log`) | No | `/project_task_manager`, 2026-12-30 |
| FU-004 | After a force quit of the desktop app on macOS while an agent works, the app's own server and the agents' programs go on, and the next launch fails with "address already in use". Found by API/E2E (API-15). Details below | The desktop app's server launch, unchanged by this ticket; the same without an evaluation instance. Known: `busy-quit-shutdown-orphan` FU-2, deferred with the user's approval (2026-10-05) | No (deferred by the user before) | `/project_task_manager`, 2026-12-30 |
| FU-005 | `docs/modules/agent_tools_mcp_server.md`, "Supported Tool Families", leaves out `get_agent_runtime_model` and `update_agent_runtime_model` (`src/agent-tools/delegated-agents`), which the default adapter set has | Older than this ticket (the provider is on `origin/personal`); found while adding this ticket's two tools to the list (CR-002) | No | `/project_task_manager`, 2026-12-30 |
| FU-006 | Evaluate agents on another machine that already runs AutoByteus and is signed in, for example a company's Docker node or a computer made in AutoByteus. The user's idea, 2026-12-30. Details below | A later step in his words ("write it as a follow up"); part 1 tests on the machine the builder runs on | No | `/project_task_manager`, 2026-12-30 |
| FU-007 | An evaluation instance gets its API keys through the app's relay, switched on by the app itself, instead of copies of the keys. The user's idea, 2026-12-30. Details below | Part 1 is delivered and works with copied keys (DEC-033); the relay lacks the needed mix today (E-47) | No | `/project_task_manager`, 2026-12-30 |
| FU-008 | Agent Orgs in the evaluation tools: a package with only `agent-orgs/` is refused, and the start's answer lists agents and teams but no Orgs. Also the app's version in that answer. Details below | Orgs are out of this ticket's scope (Scope Guardrail); the builder's skill has a way that works today | No | `/project_task_manager`, 2026-12-30 |
| FU-009 | Windows first start: the setup's first check gives up after 30 s and says "The download didn't finish", though nothing was being downloaded; the reason is written to no log. Found by API/E2E on a fresh GitHub Windows machine. Details below | The desktop app's Windows setup, unchanged by this ticket (`autobyteus-web/electron/windows`); found while setting up the published app for the check | No (Try again worked) | `/project_task_manager`, 2026-12-30 |
| FU-010 | Withdrawn: the page Agent Builder is part 3 of this ticket again (DEC-050) | - | No | Not sent |
| FU-011 | The Agent Package Creator's skill (`autobyteus-agents`): (1) for an agent of the user it always asks before a new version is kept, also when he only writes the agent's name; today `agent-package-creation`, Publish, merges a better version itself. (2) It could ask with the app's `request_user_action` (autobyteus-1016), so that the app shows the hand at the conversation. (3) It works for an agent outside a Git repository without a branch and a pull request (DEC-048) | The builder's package; the user kept further changes of it out of this ticket (DEC-048). The page asks for (1) in its order when an agent is in the field (DEC-061) | No | - |
| FU-012 | `autobyteus-web/components/workspace/history/__tests__/TaskWorkerTaskSummaryRow.spec.ts` fails 1 of 6 ("click, Enter or Space on the summary locates the Task …"). Line 82 clicks `.block.truncate` meaning the row's name; commit `8c1c3343e5` changed the name span from `block truncate` to `truncate`, so the selector now hits the Task summary button. Suggested Task: select the name by a selector of its own | Red on the base before this ticket: the spec and `WorkspaceDelegatedRunRow.vue` are the same there (`git diff 92f0f92b86` is empty for `components/workspace`), the commit is in `92f0f92b86`, and `origin/personal` still has line 82 | Yes (a test that fails on the base) | 2026-12-31, to `/project_task_manager` |
| FU-013 | Evaluation instances see each other's programs and folders: this is autobyteus-1050. The user asked for a trial of a sandbox that keeps the host's sign-ins; it works on macOS for all four vendor runtimes. Results, profile and open points: [probes/sandbox/result.md](probes/sandbox/result.md) | Has its own Task (1050); this ticket builds the page | No | 2026-12-31, to `/project_task_manager` |
| FU-014 | `autobyteus-web/services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` fails 3 of 27 ("restores an untouched rejected draft/attachments …", "defers view disposal until the exact pending submission finishes …", "a rejected Send to the stopped Org keeps untouched input …"): a refused `send()` resolves `undefined` where the test expects it to reject. Found by the implementation engineer in the whole web suite, 2026-12-31. The cause was not looked into. Suggested Task: decide whether a refused send to an Org should still reject, and make the code or the test say so | Red on the base before this ticket: at `92f0f92b86`, in a separate checkout, the same 3 tests fail (`evidence/IMP-39-base-two-specs.log`), and this ticket changes nothing under `services/agentOrgExecution` | Yes (a test that fails on the base) | 2026-12-31, to `/project_task_manager` |
| FU-015 | After the desktop window is made smaller and then larger again, the left menu stays as short as the small window made it: its items scroll although there is room. `autobyteus-web/composables/useAppLeftPanelSectionResize.ts`: a window resize only clamps the stored height (lines 70-72), and the height grows again only when the menu itself grows. Found by the implementation engineer while comparing the page at several window sizes, 2026-12-31: read in the code and seen in the built app of this branch | The left panel's existing behaviour; this ticket does not change that file (`git diff 92f0f92b86` is empty for it). The rows below Agent Builder make the menu longer, so it can be noticed sooner | No | - |
| FU-016 | A test run on Codex can read the user's own skills and send their text to the model's company. In the implementation engineer's live proof, 2026-12-31, the builder reported that in two test runs "Codex on its own opened `~/.agents/skills/ait-orchestration/SKILL.md`, so its text went to OpenAI" (its report was not checked against the runs' traces, which went with the instances). Evidence for autobyteus-1050 (FU-013), where the sandbox is | A tested agent working with the user's rights is decided (DEC-024); keeping tests away from his files is autobyteus-1050. This ticket's page starts no test itself | No | - |
| FU-017 | `autobyteus-web/tests/e2e/workspaces/workspaces-sidebar-dock-probe.mjs` fails at its first case: the page asks `ListApplications` and `/ws/user-action-requests`, and the shared stand-in `tests/e2e/fixtures/app-shell-stub.mjs` answers neither. Its later cases then do not run. Found by API/E2E, 2026-12-31 | The same failure on the base commit `92f0f92b86`; with both requests answered in a scratch copy, all four cases pass on this branch | Yes (also fails on the base commit) | 2026-12-31, to `/project_task_manager` |
| FU-018 | Live composer probes (Claude Haiku) are red on their own: `chat-draft-rows-live` D11 (the left section already stands at its largest height, the drag cannot grow it); `chat-entry-live` C06 and C16 (the model menu lists runtimes first), C09 (clicks the second button of the agent row, which is now Archive all), C22 (skills folder field not found); `chat-composer-menus-open-upward` U03 (no AutoByteus flyout without API-key models). Found by API/E2E, 2026-12-31 | D11, C16, C22 and U03 fail with the same message on the base commit `92f0f92b86`; C06 and C09 also fail there, at an earlier step. The base failed further cases that passed on this branch, so parts are also unsteady. On the merged code (`bd54d4d0b7`, 2026-12-31) U03 passes; D11, C06, C09, C16 and C22 still fail at the same steps | Yes (also fails on the base commit) | 2026-12-31, to `/project_task_manager` |
| FU-019 | Nuxt's auto-import offers names that no store exports: its scanner takes the property `actions:` of some stores (`semanticMemoryFolderStore.ts`, `fileSharesStore.ts`, `agentRunStore.ts`) and `getters:` of `serverStore.ts` for exports. A new parameter with such a name breaks the app on `pnpm dev`, while the release build only warns; this is how CR-006 of this ticket came about. Suggested: a check that fails when a build log has `is not exported by`, or these names left out of the auto-import. Found by code review, 2026-12-31 | Older than this ticket; the ticket only renames its own parameter | No | - |
| FU-020 | **After the beta with the page is released:** two changes of the skill `agent-package-evaluation` (`autobyteus-agents`), made by the Agent Package Creator Team itself. (1) Keep each test's outputs as files the app can show, not only as archives, and link them in the answer, old next to new. (2) Use the sandbox of evaluation instances (autobyteus-1050, its FU-001): the tested agent's project goes into the instance's `workFolder`, because on Linux and in the Windows app the instance does not see the caller's `/tmp`; several evaluations may run at once unless the start's answer has `withoutSandbox`. Done when, from the page, the user opens every test's output from the answer, old next to new, and sees the model (AC-006), and an evaluation works on Linux too. Evidence: `evidence/R4-09-evaluate-own-agent.log`. FU-011 is about the same package and can be looked at together | The user: the Agent Package Creator Team updates its own skill, after the beta (DEC-066) | No; right after the beta | - |
| FU-021 | `autobyteus-web/components/layout/__tests__/WorkspaceToolShell.spec.ts` fails 6 of 15 on `personal` since `d50eca9062` (autobyteus-1047): 4 "actual selected mapper/Files boundary …" and 2 "real lazy monitor does not reveal/focus obsolete content …". The parent of that commit passes 15 of 15. Two of the six, one of each kind, were run alone and pass, so the likely cause is something one test leaves for the next. Not proven. Suggested Task: find what is left over, and check that the app does not leave it too | Red on `personal` alone (`bca32134ed`), green on this ticket's branch before the merge; found at the merge, 2026-12-31 | No | Not sent |

## FU-001: a VPN address for a local page

**The user's words (2026-12-28):** "Is it possible to create one address using that VPN? … earlier we're able to use Tailscale and Tailscale is able to give us one Tailscale address. But how can we get one address ourselves for our own VPN? … if it's not supported, then I guess you have to send a message to the project task manager."

**Use case:** an agent starts a page on the user's Mac, for example a design at `http://127.0.0.1:3927/agent-builder`. The user opens it on his phone, which is on his AutoByteus VPN, without Tailscale.

**Today (read in code and documents, not tried on a phone):**
- The Mac is the VPN's server and has the address `10.94.0.1`. This address exists only inside the program `autobyteus-vpn`; it is not a network address of the Mac.
- The program answers there on two ports only: 8000 leads to the AutoByteus node, 8001 is for the VPN itself (`internal/vpn/network.go`, `internal/vpn/server/server.go`, `internal/vpn/member/member.go` in `autobyteus-tailscale`; `autobyteus-server-ts/docs/modules/private_network.md`, "What AutoByteus VPN's program opens"). So `http://10.94.0.1:3927` can't reach the page, whatever address the page's own server listens on.
- The skill `tailscale-serve-sharing` knows Tailscale only.

**Wanted:** something like Tailscale Serve: share one local port on the VPN address, see what is shared, stop sharing it; usable by agents, for example through a tool or skill.

**For whoever designs it:**
- A phone with the WireGuard app reaches `10.94.0.1` in its browser. Joined computers do not: there the VPN lives inside the program, and only the app reaches it, through the relay. The Mac itself can't open the address in a normal browser either.
- Only the chosen port, only for the devices on the VPN, nothing on the local network or the internet; off again when the work is done or the program restarts, or clearly listed.
- Pages are plain `http` there. Browsers then refuse microphone, camera and some other features; Tailscale Serve gives `https`.
- A page on another port of the node's address is another origin; check it against the node's origin rules.
- Dev servers may refuse an unknown host name or address (Vite's allowed hosts).

## FU-002: the web type gate runs out of memory on this Mac

**Found by:** implementation engineer, `implementation-handoff.md` (IR-001), 2026-12-29.

**What:** `autobyteus-web/scripts/typecheck.mjs` gives the Nuxt app's compiler `NUXT_APP_HEAP_MB = 4096`. Here it ends
with `JavaScript heap out of memory`: 3 of 3 runs (two gate runs, one `pnpm isolated-app start --build`, which runs the
gate). The gate then lists the files that compiler never checked as "fewer errors than the baseline", which hides the
cause among 27 such lines.

**Not broken everywhere:** this branch's web code equals `v1.5.22-beta.7`, whose desktop release build in GitHub Actions
passed the same gate on 2026-12-29. So the cap has little or no margin, and it depends on the machine.

**Evidence:** `evidence/IMP-08-web-typecheck.log`. The same program with an 8192 MB heap finishes with 58 test-file
errors, none above `typecheck-baseline.json` (58 + 26 of the Electron program = 84, the baseline), and reports
`Memory used: 4921419K`. `tsc --listFilesOnly` shows that no file this ticket changes is in that program.

**Suggested Task:** give the web type gate memory headroom (raise the limit or split the program, within what the 7 GB
release runners hold), and make a compiler that ends by a signal fail without reporting its files as improved.

**Checked by the Solution Designer, 2026-12-29 (belongs to the existing Task autobyteus-1018):** the difference is where the checkout lies, not the machine. This worktree lies inside
`/Users/normy/autobyteus_org`, which is a pnpm workspace itself (`pnpm-workspace.yaml`, `node_modules`). There Nuxt writes `../../../../node_modules` into the `exclude` list of
`autobyteus-web/.nuxt/tsconfig.json` instead of `../../node_modules`, so the compiler also reads 146 files of the repository's own packages, 132 of them Nuxt's.

| `exclude` | Files read | Result with 4096 MB |
| --- | --- | --- |
| as generated here | 5393 | out of memory |
| only that one entry corrected | 5247 | finishes, 2 of 2 runs: 58 errors in 27 test files, the same as with 8192 MB |

Run with the program alone (`vue-tsc -p … --noEmit`) and a temporary copy of the config, not through the gate. How to make Nuxt write the right entry was not looked into. The margin is small in a clean
checkout too (99% of the limit, autobyteus-1018).

## FU-004: a force quit leaves the app's server running

**What:** the macOS and Linux server managers start the server with `stdio: ['ignore', 'pipe', 'pipe']` and no parent
channel (`autobyteus-web/electron/server/macOSServerManager.ts`, `linuxServerManager.ts`). When the app's main process is
force-quit while an agent's command runs and nothing is written to the broken pipes, the server does not notice.

**Seen (`evidence/API-15-quit-and-force-quit-during-a-test.log`, part A, no evaluation instance):** 120 s after `kill -9` of
the main process the server, the Claude process and the command still ran; a new launch of the app ended with
`listen EADDRINUSE: address already in use`. The 2026-10-05 list said this outcome was untested.

**With this ticket (part B):** an evaluation instance is a child of that server, so it goes on as long as the server does.
Once the leftover server is ended, the instance ends by itself and the next start removes its folder and test chats. A
quit of the app is not affected.

**Suggested Task:** let the embedded server end when the desktop app that started it is gone, on macOS and Linux (for
example the parent channel this ticket already makes the server react to), and say what the next launch does with a
leftover server.

## FU-006: evaluate on another machine

**The user's idea (2026-12-30):** "if I'm a company right I have a separate machine with our product installed … for example I have a Docker node … already logged in right so the evaluation can also use other machines … that's also why we have this create computer".

**Use cases:** a company has one strong machine or Docker node, signed in once, and everybody's evaluations run there. Or a user does not want tests on his own computer: a tested agent works there with his rights (DEC-024), on another machine it does not reach his files.

**What part 1 already gives (from the design, not tried):** the two tools are in every AutoByteus, so a builder that runs on the other node starts its evaluation instances there, with that node's sign-ins and keys. An agent can already be delegated to a paired node (`delegate_task` with `node`).

**What is open:**
- How the user chooses the machine, and what the builder's page shows of a test that runs elsewhere.
- How the tested version gets there and the results come back. Files sent with a delegation are copied to the other node; whether that is enough for an agent package and its results was not looked into.
- A computer that takes its models from this node through the relay refuses to start an instance today (`EVALUATION_INSTANCE_UNAVAILABLE`). It could be the test place itself, without a second server inside.
- Whose sign-in and usage a shared machine spends, and who may use it. A subscription may not allow sharing; to be checked per provider.

**How the evaluator gets the results (the user's point, 2026-12-30):** the results lie on the testing machine; he suggests that the evaluator can reach that storage. Today it reads `memoryFolder` directly and calls an address that only the same machine can reach (`127.0.0.1`), so both have to be solved. Ways to compare, none tried:

| Way | For | Against |
| --- | --- | --- |
| The evaluator runs on the testing machine too, and only the report and the improved version come back | Nothing changes in the tools; the test records stay where they are | The evaluator's model has to be signed in there |
| The evaluator stays here and gets access to the storage there (the user's idea), for example a shared folder | He keeps one evaluator, on his own computer | A shared folder exists for computers in AutoByteus, not for a node elsewhere; the instance's address must be reachable as well |
| The evaluator asks the other node for the records through its API | Works for every paired node | New API; many records to transfer |

**Suggested Task:** after parts 2 and 3 are in use, decide with the user which of the two use cases comes first, then design the choice of the machine.

## FU-007: API keys through the relay instead of copies

**The user's idea (2026-12-30):** "for evaluation instance, there's nobody who's able to access the test evaluation instance … our system is able to just enable the relay for the evaluation instance itself, then we don't have to copy".

**Gain:** no API key leaves the app's own Key Vault, and the start no longer reads and stores keys or waits for a provider that checks one. `keysNotCopied` could go from the tool's answer. For the evaluator nothing changes: it copies no key today either, the app does.

**Today:** the app copies the keys in use into the instance's own Key Vault and deletes them with it. The instance gets none of the app's relay settings.

**What is missing (read, not tried; E-47, `docs/modules/credential_proxy.md`):**
- A mix. A node that uses the relay sends every runtime through it. A test needs API keys through the relay, and Claude, Codex, Grok and Antigravity on the computer's own sign-in, as now.
- Custom providers and the keys for image, sound and search are not covered. If they stay copied, there are two ways instead of one.
- The relayed node must be a paired peer. The app would pair the instance at the start and end that at its stop, also after a crash.
- The instance's own refusal to start instances on a relayed node (`EVALUATION_INSTANCE_UNAVAILABLE`) must still say the right thing.

**Not part of it:** subscription sign-ins through the relay. They work without it on the same computer, and Anthropic does not allow offering that for Claude (DEC-024). That nobody else reaches the instance does not change this.

**Suggested Task:** look at it together with FU-006 (tests on another machine), where copied keys would leave the computer and the relay gains most. Do it only if the relay can replace the copying completely.

## FU-008: Orgs and the app's version in the evaluation tools

**Found by:** the Agent Package Creator Team, 2026-12-30, while testing its new evaluation skill.

- **A package with only `agent-orgs/` is refused.** Seen in the code: `checkedPackages` in `evaluation-instance-contents.ts` wants `agents` or `agent-teams`. The app's normal import has the same older rule (`agent-packages/utils/package-root-summary.ts`), so both have to change together. Today the skill adds an empty `agents/` folder, and an Org ran that way.
- **The start's answer has no list of Orgs.** The evaluator knows the Org's ID from its folder, so nothing is blocked.
- **The answer is not in a file.** The skill's scripts need it as a file, so the evaluator copies its long paths by hand. It went right every time. Added after the note was sent (2026-12-30).
- **The app's version is not in the answer.** The evaluation report asks for it: one run wrote "not recorded", another gave the server's package number.

**Suggested Task:** accept a package with only Orgs in the import and in the tool, and add `orgs` and `appVersion` to the start's answer.

## FU-009: the Windows setup's first check times out and is named as a failed download

**Found by:** API/E2E, 2026-12-30, with the published `v1.5.22-beta.9` installer on fresh GitHub `windows-2025` machines.

**Seen:** the first try of the setup stopped in 2 of 2 runs that read it (and, from the same screen, in the run before
them). The state the window reads: step `download`, code `DOWNLOAD_FAILED`, detail = the app's first PowerShell call
(the lookup of an existing `AutoByteus` distribution under `HKCU\...\Lxss`) ended after its time limit. "Try again"
worked and the setup finished.

**Why it reads as a download:** `windowsSetup.ts` gives every error of the `check` step the code `DOWNLOAD_FAILED`, and
`WslHost.run` has a 30 s limit (`wslHost.ts`). The failure's detail is shown to the window only; `app.log` has no line.

**Not known:** whether a user's Windows 11 PC is ever that slow with its first PowerShell. The machines here were new.

**Suggested Task:** give the check more time or try it again once, name a failed check as what it is, and write the
failure's detail to `app.log`.
