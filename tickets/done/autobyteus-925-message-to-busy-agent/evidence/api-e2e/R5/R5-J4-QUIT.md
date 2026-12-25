# R5-J4-QUIT: AC-016 boundary: the app is quit right after a Stop while a message waits

- Command: `node probes/api-stop-journeys.mjs quit`
- Commit: `e6a4fb3c0e`
- Environment: isolated app `iso-54723-8add` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T14:50:15.494Z
- Result: **Pass** (5 of 5 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| the app has programs of this and earlier runs to end | Pass | {"atQuit":[{"pid":12239,"conversation":"c9e4f16d-432e-4e38-81c5-1f7f85df558e","agent":"autobyteus-e8c05a66d2791381"},{"pid":19211,"conversation":"9917e774-2349-44b8-a7f6-f60127825b32","agent":"autobyteus-4651fce953f95753"},{"pid":35435,"conversation":"266a3029-1aa5-4f1f-97b8-43df481a20d3","agent":"autobyteus-3443fc3776d7088e"},{"pid":36699,"conversation":"c84907d3-ee70-44ad-82ab-2978bf4d8193","agent":"autobyteus-117bb06dcada4e63"},{"pid":55985,"conversation":"f075588f-b97f-4ce1-acbc-edcdffbc83e2 |
| no program of this app is left or started in the 30 s after the quit | Pass | {"programsBefore":18,"conversations":8,"later":[],"stillAlive":[]} |
| the command was stopped | Pass | {"processes":0} |

## Timeline

- t+6.4 s run stop_engineer_9897e96643404dd6854fd8010c0930f6 opened in the chat view
- t+60.1 s the command ./job.sh 105 is running
- t+72.3 s Stop pressed with the empty box
- t+73.1 s SIGTERM to the app's main process 0.8 s after Stop; programs then: [{"pid":12239,"conversation":"c9e4f16d-432e-4e38-81c5-1f7f85df558e","agent":"autobyteus-e8c05a66d2791381"},{"pid":19211,"conversation":"9917e774-2349-44b8-a7f6-f60127825b32","agent":"autobyteus-4651fce953f95753"},{"pid":35435,"conversation":"266a3029-1aa5-4f1f-97b8-43df481a20d3","agent":"autobyteus-3443fc3776d7088e"},{"pid":36699,"conversation":"c84907d3-ee70-44ad-82ab-2978bf4d8193","agent":"autobyteus-117bb06dcada4e63"},{"pid":55985,"conversation":"f075588f-b97f-4ce1-acbc-edcdffbc83e2","agent":"autobyteus-27125b1198854c76"},{"pid":67680,"conversation":"(new)","agent":"autobyteus-31821cdbe23cb3b5"},{"pid":71415,"conversation":"1c574c65-985e-49a8-b312-04534a12149d","agent":"autobyteus-0f953b327bddec3b"},{"pid":73305,"conversation":"771a31a7-5277-4787-b721-7e4f50eb3115","agent":"autobyteus-301b46074c8cbe3e"},{"pid":96254,"conversation":"6ab2d290-5f25-4192-b3a6-8239026f0ea0","agent":"autobyteus-42fceecc5a09fea6"}]
- t+75.5 s the app's main process is gone after 2.4 s

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e | pid 96254 conversation 6ab2d290 agent autobyteus-42fceecc5a09fea6
2.1 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 21616 conversation (new) agent autobyteus-3443fc3776d7088e | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e | pid 96254 conversation 6ab2d290 agent autobyteus-42fceecc5a09fea6
72.6 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 35435 conversation 266a3029 agent autobyteus-3443fc3776d7088e | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 67680 conversation (new) agent autobyteus-31821cdbe23cb3b5 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e | pid 96254 conversation 6ab2d290 agent autobyteus-42fceecc5a09fea6
73.4 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 35435 conversation 266a3029 agent autobyteus-3443fc3776d7088e | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 73305 conversation 771a31a7 agent autobyteus-301b46074c8cbe3e | pid 96254 conversation 6ab2d290 agent autobyteus-42fceecc5a09fea6
73.6 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 35435 conversation 266a3029 agent autobyteus-3443fc3776d7088e | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b | pid 96254 conversation 6ab2d290 agent autobyteus-42fceecc5a09fea6
73.8 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 35435 conversation 266a3029 agent autobyteus-3443fc3776d7088e | pid 36699 conversation c84907d3 agent autobyteus-117bb06dcada4e63 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b
74.6 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76 | pid 71415 conversation 1c574c65 agent autobyteus-0f953b327bddec3b
74.8 pid 12239 conversation c9e4f16d agent autobyteus-e8c05a66d2791381 | pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76
75.0 pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753 | pid 55985 conversation f075588f agent autobyteus-27125b1198854c76
75.2 pid 19211 conversation 9917e774 agent autobyteus-4651fce953f95753
75.4 no agy program
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
3.9 down AGENT_STATUS idle
7.0 up SEND_MESSAGE "Run this command in the foreground and wait for it to finish: `./job.sh 105` Then tell me "
7.0 down AGENT_STATUS initializing
7.2 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_
7.2 down AGENT_STATUS running
7.2 down TURN_STARTED turn=…1a37763e23
14.9 down TOOL_EXECUTION_STARTED read_file turn=…1a37763e23
15.0 down TOOL_EXECUTION_SUCCEEDED read_file turn=…1a37763e23
20.0 down TOOL_EXECUTION_STARTED read_file turn=…1a37763e23
20.0 down TOOL_EXECUTION_FAILED read_file turn=…1a37763e23
59.8 down TOOL_EXECUTION_STARTED run_command turn=…1a37763e23
70.6 up SEND_MESSAGE "What is 17 + 25? Reply with only the number. Do not run any command."
70.6 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_engin
72.3 up INTERRUPT_GENERATION
72.4 down TURN_INTERRUPTED turn=…1a37763e23
72.4 down AGENT_STATUS idle
72.4 down AGENT_STATUS initializing
72.4 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
```
