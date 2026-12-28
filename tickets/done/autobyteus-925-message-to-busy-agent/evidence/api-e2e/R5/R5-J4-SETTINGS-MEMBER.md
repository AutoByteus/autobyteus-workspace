# R5-J4-SETTINGS-MEMBER: AC-016 boundary: a member's settings saved right after a Stop while a message waits

- Command: `node probes/api-stop-journeys.mjs settings-member`
- Commit: `e6a4fb3c0e`
- Environment: isolated app `iso-54723-8add` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T14:46:04.865Z
- Result: **Pass** (8 of 8 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| when the end is shown, no program of it is left | Pass | {"left":[],"seconds":0.206} |
| no command goes on | Pass | {"first":0,"second":0} |
| the new setting is saved | Pass | {"saveText":"Saved. lead uses the new settings from its next message."} |
| nothing starts after the end and the save (30 s) | Pass | {"late":0} |
| the next message is answered, by a program with the new model | Pass | {"models":["gemini-4-hydrogen-low"],"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","user: What is 12 * 12? Reply with only the number. Do not run any command.","agent: 144"],"since":32539} |
| no error is shown from the Stop to the next answer | Pass | {"errors":[],"rows":[],"card":false,"status":"idle"} |

## Timeline

- t+2.7 s team run stop_crew_020d9e107e7f4fe99c05c9909ede7001, member /lead opened
- t+44.0 s the command ./job.sh 103 is running
- t+56.2 s Stop pressed with the empty box
- t+56.4 s settings header "Stop lead" clicked 0.2 s after Stop; programs then: []
- t+93.8 s chat after the save: status offline; tray []; box ""; rows ["user: Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]"]
- t+104.0 s the waiting message after the next send: {"tray":0,"rows":0,"box":false,"commandRunning":0,"errors":[]}

## Conversation shown at the end

```text
user: Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me its last line.
agent: [read_file success] [read_file error] [run_command interrupted]
user: What is 12 * 12? Reply with only the number. Do not run any command.
agent: 144
```

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e
7.0 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e | pid 80327 conversation (new) agent autobyteus-42fceecc5a09fea6
56.4 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e
97.9 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e | pid 96254 conversation 6ab2d290 agent autobyteus-42fceecc5a09fea6
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.2 down AGENT_STATUS offline
3.3 up SEND_MESSAGE member=…f2f4b84c "Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me "
3.4 down AGENT_STATUS initializing member=…f2f4b84c
8.6 down AGENT_STATUS initializing member=…f2f4b84c
8.7 down AGENT_STATUS running member=…f2f4b84c
8.7 down AGENT_STATUS running member=…f2f4b84c
8.7 down AGENT_STATUS initializing
8.7 down AGENT_STATUS running
8.7 down TURN_STARTED turn=…b46f3847d9
8.7 down AGENT_STATUS running member=…f2f4b84c
15.7 down AGENT_STATUS running member=…f2f4b84c
15.7 down AGENT_STATUS running member=…f2f4b84c
15.7 down TOOL_EXECUTION_STARTED read_file turn=…b46f3847d9
15.8 down AGENT_STATUS running member=…f2f4b84c
15.8 down TOOL_EXECUTION_SUCCEEDED read_file turn=…b46f3847d9
24.9 down AGENT_STATUS running member=…f2f4b84c
24.9 down AGENT_STATUS running member=…f2f4b84c
24.9 down TOOL_EXECUTION_STARTED read_file turn=…b46f3847d9
24.9 down AGENT_STATUS running member=…f2f4b84c
24.9 down TOOL_EXECUTION_FAILED read_file turn=…b46f3847d9
43.8 down AGENT_STATUS running member=…f2f4b84c
43.8 down TOOL_EXECUTION_STARTED run_command turn=…b46f3847d9
43.8 down AGENT_STATUS running member=…f2f4b84c
54.7 up SEND_MESSAGE member=…f2f4b84c "Run this command in the foreground and wait for it to finish: `./job.sh 104` Then tell me "
56.2 up INTERRUPT_GENERATION member=…f2f4b84c
56.3 down TURN_INTERRUPTED turn=…b46f3847d9
56.3 down AGENT_STATUS idle member=…f2f4b84c
56.3 down AGENT_STATUS idle
56.3 down AGENT_STATUS initializing member=…f2f4b84c
56.3 down AGENT_STATUS initializing
56.4 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted member=…f2f4b84c
56.4 down AGENT_STATUS offline member=…f2f4b84c
56.5 down AGENT_STATUS offline member=…f2f4b84c
56.5 down AGENT_STATUS offline member=…f2f4b84c
94.3 up SEND_MESSAGE member=…f2f4b84c "What is 12 * 12? Reply with only the number. Do not run any command."
94.3 down AGENT_STATUS initializing member=…f2f4b84c
99.4 down AGENT_STATUS initializing member=…f2f4b84c
99.4 down AGENT_STATUS initializing
99.4 down AGENT_STATUS running member=…f2f4b84c
99.4 down AGENT_STATUS running
99.4 down TURN_STARTED turn=…147d0270ba
99.4 down AGENT_STATUS running member=…f2f4b84c
99.4 down AGENT_STATUS running member=…f2f4b84c
100.7 down AGENT_STATUS running member=…f2f4b84c
100.7 down AGENT_STATUS running member=…f2f4b84c
100.9 down AGENT_STATUS running member=…f2f4b84c
100.9 down AGENT_STATUS running member=…f2f4b84c
100.9 down TURN_COMPLETED turn=…147d0270ba
100.9 down AGENT_STATUS idle member=…f2f4b84c
100.9 down AGENT_STATUS idle
```
