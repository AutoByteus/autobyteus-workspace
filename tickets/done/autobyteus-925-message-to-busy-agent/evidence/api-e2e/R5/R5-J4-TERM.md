# R5-J4-TERM: AC-016 boundary: Terminate run in the ~2 s in which the conversation reopens

- Command: `node probes/api-stop-journeys.mjs term`
- Commit: `e6a4fb3c0e`
- Environment: isolated app `iso-54723-8add` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T14:27:25.611Z
- Result: **Pass** (10 of 10 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the run has one program | Pass | {"firstProgram":[{"pid":1879,"conversation":"(new)","agent":"autobyteus-8461a5078f66b77a"}]} |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| when the end is shown, no program of the run is left | Pass | {"left":[],"seconds":1.56} |
| nothing starts in the 30 s after the end | Pass | {"late":0} |
| the message is not answered after the end | Pass | {"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","user: What is 17 + 25? Reply with only the number. Do not run any command."],"tray":[],"box":"","status":"offline"} |
| the command was stopped | Pass | {"processes":0} |
| no error is shown when the run has ended | Pass | {"errors":[],"rows":[],"card":false,"status":"offline"} |
| after a reload of the window the message is stored once, not answered | Pass | {"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","user: What is 17 + 25? Reply with only the number. Do not run any command."]} |
| no error is shown after the reload | Pass | {"errors":[],"rows":[],"card":false,"status":"offline"} |

## Timeline

- t+7.6 s run stop_engineer_f5ce1c3c798149eeb0050521f90d82ce opened in the chat view
- t+67.5 s the command ./job.sh 102 is running
- t+79.6 s Stop pressed with the empty box
- t+80.4 s Terminate run clicked 0.9 s after Stop; programs then: [{"pid":17389,"conversation":"c701f6aa-f75a-4a4f-83c8-d79f1a5c006c","agent":"autobyteus-8461a5078f66b77a"}]
- t+112.2 s shown at the end: status offline; tray []; box ""; first program [{"pid":1879,"conversation":"(new)","agent":"autobyteus-8461a5078f66b77a"}]

## Conversation shown at the end

```text
user: Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me its last line.
agent: [read_file success] [read_file error] [run_command interrupted]
user: What is 17 + 25? Reply with only the number. Do not run any command.
```

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 no agy program
2.7 pid 1879 conversation (new) agent autobyteus-8461a5078f66b77a
79.7 no agy program
79.9 pid 17389 conversation c701f6aa agent autobyteus-8461a5078f66b77a
81.9 no agy program
```

## Run stream frames (seconds after the case began)

```text
5.1 down AGENT_STATUS idle
8.2 up SEND_MESSAGE "Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me "
8.3 down AGENT_STATUS initializing
8.3 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_
8.3 down AGENT_STATUS running
8.3 down TURN_STARTED turn=…6a8500df19
18.7 down TOOL_EXECUTION_STARTED read_file turn=…6a8500df19
18.7 down TOOL_EXECUTION_SUCCEEDED read_file turn=…6a8500df19
25.6 down TOOL_EXECUTION_STARTED read_file turn=…6a8500df19
25.6 down TOOL_EXECUTION_FAILED read_file turn=…6a8500df19
67.5 down TOOL_EXECUTION_STARTED run_command turn=…6a8500df19
77.9 up SEND_MESSAGE "What is 17 + 25? Reply with only the number. Do not run any command."
77.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_engin
79.6 up INTERRUPT_GENERATION
79.6 down TURN_INTERRUPTED turn=…6a8500df19
79.6 down AGENT_STATUS idle
79.6 down AGENT_STATUS initializing
79.7 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
81.8 down AGENT_STATUS running
81.8 down TURN_STARTED turn=…e123323232
81.8 down TURN_INTERRUPTED turn=…e123323232
81.8 down AGENT_STATUS idle
81.9 down AGENT_STATUS offline
81.9 down AGENT_STATUS offline
112.5 down AGENT_STATUS offline
```
