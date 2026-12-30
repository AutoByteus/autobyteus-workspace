# Live Checks In An AutoByteus App

Never run a test in the user's own app, data or agents. The calls below worked with AutoByteus 1.5.15-beta.7 to 1.5.20 (December 2026). When one fails, read the tool's description or the app's GraphQL schema and adapt.

## 1. Run in a test copy

A test copy is a second start of the server of the AutoByteus app you run in: no window, its own empty data folder, the user's own logins of the agent runtimes. Nothing has to be installed. [test-copy.mjs](../scripts/test-copy.mjs) does every step; its head lists the commands. Run it with the program that runs your own node, which is above your shell:

```bash
p=$$; while [ "$p" -gt 1 ]; do c=$(ps -o command= -p $p); case "$c" in *"/dist/app.js --port "*) break;; esac; p=$(ps -o ppid= -p $p | tr -d ' '); done
export ELECTRON_RUN_AS_NODE=1; PROGRAM="${c%% /*/dist/app.js --port *}"
"$PROGRAM" <this skill>/scripts/test-copy.mjs start --dir /private/tmp/<short-name>
```

- **Start** one per version, each with its own new folder (short: the path of a socket in it must stay under 104 bytes). A repeat gets a fresh one, because memory search finds the earlier run.
- **Import** a copy of the package under test: `gql --dir D --query 'mutation($s:String!){importAgentPackage(input:{sourceKind:LOCAL_PATH,source:$s}){__typename}}' --vars '{"s":"<folder>"}'`. A package is a folder with `agents/<id>/agent.md` or `agent-teams/<id>/team.md` in it. Check with `{agentDefinitions{id name}}` that the text under test is loaded.
- **Models:** `{providerModelCatalogSnapshots(runtimeKind:"claude_agent_sdk"){llmModels{modelIdentifier name}}}`.
- **Run:** `run` for an agent or a team, with a workspace folder of its own for each version. A team's members and their run IDs are in `D/server-data/memory/agent_teams/<teamRunId>/team_run_execution_tree.json`; speak to the coordinator (`say --to`).
- **Say** what the user would say, as often as the scenario needs, then **wait**: it prints the last replies. For a team, check that the work is really finished.
- **Read** the run memory in `D/server-data/memory`. Copy what the report needs before you stop: **stop** deletes the copy's data. A copy also ends by itself when the user's app closes.
- The agents in a copy work on the user's computer with his rights: give them only copies of his files, and scenarios that send nothing to anybody.

### Agents with browser or screen tools

From 1.5.13 on, the browser tools run in the instance's own browser. In an older app, and for desktop tools in any version, an instance reaches the user's own browser or screen, where the user is signed in. Give the agent its own:

- **Display and browser:** for example `Xvnc :120 -localhost`, and Chromium on it with its own `--user-data-dir` and `--remote-debugging-port`.
- **Bridge:** run [test-browser-bridge.mjs](../scripts/test-browser-bridge.mjs) against that browser and start the app with `AUTOBYTEUS_BROWSER_BRIDGE_BASE_URL` and `AUTOBYTEUS_BROWSER_BRIDGE_TOKEN` pointing at it and `DISPLAY` set to the test display. Its test routes open a tab "another task" owns, and list every tab with who opened it.
- **Check** before the first call that the app's environment names only the test display and bridge, and afterwards that no tool call names the user's.

## 2. Run in a computer with AutoByteus

A disposable desktop in a container, with its own AutoByteus node; `autobyteus-computers` says how to create, use and destroy one. It has no Antigravity agents, media tools, integrations or browser tools, runs only released server code, and receives the request as a Task from you, not as a user's message.

- **One per version,** with `create_computer` and `autobyteus.agentPackages` from a copy: the old text from `git archive <old commit>`, the new from the branch. A repeat gets a fresh one, because memory search finds the earlier run. At most 4 at a time.
- **Prepare the copy first:**
  - a launch default with the model of real use, or `delegate_task` is refused: `"defaultLaunchConfig": { "runtimeKind": "claude_agent_sdk", "llmModelIdentifier": "opus", "llmConfig": null }` in `team-config.json` or `agent-config.json`;
  - a team-local agent to run alone goes into the copy's `agents/`;
  - a skill from another repository goes into the agent's `skills/`.
- **Inputs** go into `workspaceFolder` first; the request uses their path in the computer (`/home/autobyteus/workspace/...`). <!-- privacy-check: allow (the computer image's own path) -->
- **Run** with `delegate_task` to an address from the result's `node.agents` or `node.teams`, `node` set to the `computerId`, and the request word for word as the description. Answer as the user with `send_message_to` to that run ID and node.
- **Wait** with `wait-for-reply.mjs --memory <node.runMemoryFolder> --agent <runId>`: it also returns when the agent ends without a message to you. A waiting loop of your own holds back the messages that arrive.
- **It is removed** 30 minutes after its last use, and when your node restarts; a tool step that is silent for 30 minutes counts as no use. The folders stay.
- **Read** `workspaceFolder` and `node.runMemoryFolder`.

## 3. Observe, scan and clean up

- **Run memory:** `agents/<runId>/raw_traces_active.jsonl`, or `agent_teams/<teamRunId>/<memberRunId>/` for a member (`trace_type` `user`, `assistant`, tool calls; its modification time shows whether it still works). Messages: `team_communication_messages_active.jsonl` or `agent_org_communication_messages_active.jsonl`.
- **Scan** each transcript with [scan-transcript.py](../scripts/scan-transcript.py). An instance's own roots are its workspace, `dataRoot`, package copy and the app; its markers are the user's data folder and the other instances' folders. A computer's own roots are `--allow /home/autobyteus --allow /opt --allow /root`; its markers are the host's paths. <!-- privacy-check: allow (the computer image's own paths) -->
- **Memory:** start runs only when the user's apps keep at least 2 GB free and swap is not nearly full (macOS `memory_pressure`, Linux `/proc/meminfo`). A computer uses up to 6 GiB. Agents that build, test or run servers go one at a time until you have measured their peak (`ps -o rss=` over the process tree).
- **Clean up** whatever the outcome:
  1. Copy what the report needs into the artifact workspace, not following links out of a computer's folders.
  2. End the runs (`terminateAgentRun`, `terminateAgentTeamRun`, `terminateAgentOrgRun`), stop the instances, `destroy_computer` and remove its kept folder.
  3. Stop leftover servers and scripts the agents started: stopping an instance does not end them. Find them by the test folder's path.
  4. Remove package copies, temporary folders and copies of the user's material.
