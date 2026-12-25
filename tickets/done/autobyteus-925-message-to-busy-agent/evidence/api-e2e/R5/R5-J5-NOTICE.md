# R5-J5-NOTICE: CR-005: a skill notice cut off by Stop then Terminate is told at "continue"

- Command: `node probes/api-stop-journeys.mjs notice`
- Commit: `e6a4fb3c0e`
- Environment: isolated app `iso-54723-8add` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T14:29:29.457Z
- Result: **Pass** (12 of 12 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the notice waits behind the working turn | Pass | {"notices":0,"command":1} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| the Stop had started the notice's turn, and the conversation was reopening at the click | Pass | {"starts":1,"atClick":[{"pid":34372,"conversation":"c84907d3-ee70-44ad-82ab-2978bf4d8193","agent":"autobyteus-117bb06dcada4e63"}]} |
| no program of the run is left | Pass | {"left":[]} |
| the program never got the notice: agy's own conversation does not hold its header (the first prompt is found in it) | Pass | {"control":24,"header":0} |
| no error is shown when the run has ended | Pass | {"errors":[],"rows":[],"card":false,"status":"offline"} |
| "continue" carried the notice: agy's conversation holds its header now | Pass | {"header":9} |
| the conversation shows the notice in the turn that told it | Pass | {"notices":["[Platform notice — skill updated]\n\nYour skill package `notice-probe-my336wyg` has been upd"]} |
| the agent has heard of the change | Pass | {"reply":"\n[Platform notice — skill updated]"} |
| no error is shown to the end of the journey | Pass | {"errors":[],"rows":[],"card":false,"status":"idle"} |
| after a reload of the window the history holds the notice and "continue" once | Pass | {"noticeRows":3,"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 93` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","agent: [Platform notice — skill updated] Your skill package `notice-probe-my336wyg` has been updated (`/private/var/fold","user: continue","agent: [Platform notice — skill updated] Your skill package `notice-probe-my336wyg` has been updated (`/private/var/fold","user: Quote the first line  |
| no error is shown after the reload | Pass | {"errors":[],"rows":[],"card":false,"status":"idle"} |

## Timeline

- t+6.6 s run notice_skill_my336wyg_e944b2aeaec64ddfae56b47f4e8a2ba5 opened in the chat view
- t+41.6 s the command ./job.sh 93 is running
- t+51.6 s the skill of the working agent is changed
- t+57.8 s Stop pressed with the empty box
- t+58.7 s Terminate run clicked 0.9 s after Stop; programs then: [{"pid":34372,"conversation":"c84907d3-ee70-44ad-82ab-2978bf4d8193","agent":"autobyteus-117bb06dcada4e63"}]
- t+68.8 s rows when ended: ["user: Run this command in the foreground and wait for it to finish: `./job.sh 93` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","agent: [Platform notice — skill updated] Your skill package `notice-probe-my336wyg` has been updated (`/private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/autobyteus-isolated-root-ny5UhQ/server-data/skills/notice-probe-my336wyg`). Changed files: - `SKILL.md` (changed) Re-read the updated files before "]; tray []; box ""

## Conversation shown at the end

```text
user: Run this command in the foreground and wait for it to finish: `./job.sh 93` Then tell me its last line.
agent: [read_file success] [read_file error] [run_command interrupted]
agent: [Platform notice — skill updated] Your skill package `notice-probe-my336wyg` has been updated (`/private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/autobyteus-isolated-root-ny5UhQ/server-data/skills/notice-probe-my336wyg`). Changed files: - `SKILL.md` (changed) Re-read the updated files before
user: continue
agent: [Platform notice — skill updated] Your skill package `notice-probe-my336wyg` has been updated (`/private/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/autobyteus-isolated-root-ny5UhQ/server-data/skills/notice-probe-my336wyg`). Changed files: - `SKILL.md` (changed) Re-read the updated files before
user: Quote the first line of the latest platform notice you were given. Reply with that line only. Do not run any command.
agent: [Platform notice — skill updated]
```

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 no agy program
2.1 pid 23707 conversation (new) agent autobyteus-117bb06dcada4e63
58.0 pid 34372 conversation c84907d3 agent autobyteus-117bb06dcada4e63
60.7 no agy program
73.4 pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS offline
4.0 down AGENT_STATUS idle
7.2 up SEND_MESSAGE "Run this command in the foreground and wait for it to finish: `./job.sh 93` Then tell me i"
7.2 down AGENT_STATUS initializing
7.2 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"notic
7.2 down AGENT_STATUS running
7.2 down TURN_STARTED turn=…4bbd1ca322
19.2 down TOOL_EXECUTION_STARTED read_file turn=…4bbd1ca322
19.2 down TOOL_EXECUTION_SUCCEEDED read_file turn=…4bbd1ca322
19.2 down TOOL_EXECUTION_STARTED read_file turn=…4bbd1ca322
19.2 down TOOL_EXECUTION_FAILED read_file turn=…4bbd1ca322
41.6 down TOOL_EXECUTION_STARTED run_command turn=…4bbd1ca322
57.8 up INTERRUPT_GENERATION
57.9 down TURN_INTERRUPTED turn=…4bbd1ca322
57.9 down AGENT_STATUS idle
57.9 down AGENT_STATUS initializing
58.0 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
60.4 down AGENT_STATUS running
60.4 down TURN_STARTED turn=…5b3583615d
60.4 down SYSTEM_TASK_NOTIFICATION turn=…5b3583615d "[Platform notice — skill updated]

Your skill package `notice-probe-my336wyg` has been upd"
60.4 down TURN_INTERRUPTED turn=…5b3583615d
60.4 down AGENT_STATUS idle
60.5 down AGENT_STATUS offline
60.5 down AGENT_STATUS offline
68.9 up SEND_MESSAGE "continue"
68.9 down AGENT_STATUS offline
68.9 down AGENT_STATUS initializing
75.1 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"notic
75.1 down AGENT_STATUS initializing
75.1 down AGENT_STATUS running
75.1 down TURN_STARTED turn=…052dd7404f
75.1 down SYSTEM_TASK_NOTIFICATION turn=…052dd7404f "[Platform notice — skill updated]

Your skill package `notice-probe-my336wyg` has been upd"
82.5 down TOOL_EXECUTION_STARTED read_file turn=…052dd7404f
82.5 down TOOL_EXECUTION_SUCCEEDED read_file turn=…052dd7404f
82.5 down TOOL_EXECUTION_STARTED read_file turn=…052dd7404f
82.6 down TOOL_EXECUTION_SUCCEEDED read_file turn=…052dd7404f
94.3 down TOOL_EXECUTION_STARTED run_command turn=…052dd7404f
188.3 down TOOL_EXECUTION_SUCCEEDED run_command turn=…052dd7404f
193.6 down TURN_COMPLETED turn=…052dd7404f
193.6 down AGENT_STATUS idle
198.6 up SEND_MESSAGE "Quote the first line of the latest platform notice you were given. Reply with that line on"
198.6 down AGENT_STATUS initializing
198.6 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"notic
198.6 down AGENT_STATUS running
198.6 down TURN_STARTED turn=…75404fef5a
210.5 down TURN_COMPLETED turn=…75404fef5a
210.5 down AGENT_STATUS idle
211.0 down AGENT_STATUS idle
```
