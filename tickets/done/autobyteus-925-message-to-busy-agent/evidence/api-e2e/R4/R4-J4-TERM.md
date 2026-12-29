# R4-J4-TERM: AC-016 boundary: Terminate run in the ~2 s in which the conversation reopens

- Command: `node probes/api-stop-journeys.mjs term`
- Commit: `d58becc94b`
- Environment: isolated app `iso-62460-d22e` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T12:25:38.282Z
- Result: **Pass** (7 of 7 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the run has one program | Pass | {"firstProgram":[{"pid":23176,"conversation":"(new)","agent":"autobyteus-28308413ecf86b97"}]} |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| when the end is shown, no program of the run is left | Pass | {"left":[],"seconds":1.154} |
| nothing starts in the 30 s after the end | Pass | {"late":0} |
| the message is not answered after the end | Pass | {"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","user: What is 17 + 25? Reply with only the number. Do not run any command.","agent: [error AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION: Provider rejected input after publishing a canonical turn start.]"],"tray":[],"box":"","status":"offline"} |
| the command was stopped | Pass | {"processes":0} |

## Timeline

- t+7.2 s run stop_engineer_58dba120c8714365ac44fa1484aa51e5 opened in the chat view
- t+47.4 s the command ./job.sh 102 is running
- t+59.5 s Stop pressed with the empty box
- t+60.3 s Terminate run clicked 0.8 s after Stop; programs then: [{"pid":34192,"conversation":"08cdd9a0-0df0-451a-b82d-f5d3e8dc2e51","agent":"autobyteus-28308413ecf86b97"}]
- t+91.8 s shown at the end: status offline; tray []; box ""; first program [{"pid":23176,"conversation":"(new)","agent":"autobyteus-28308413ecf86b97"}]

## Conversation shown at the end

```text
user: Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me its last line.
agent: [read_file success] [read_file error] [run_command interrupted]
user: What is 17 + 25? Reply with only the number. Do not run any command.
agent: [error AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION: Provider rejected input after publishing a canonical turn start.]
```

## agy programs under this app (seconds after the case began; one line per change)

```text
0.0 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
2.7 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 23176 conversation (new) agent autobyteus-28308413ecf86b97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
59.7 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
59.9 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 34192 conversation 08cdd9a0 agent autobyteus-28308413ecf86b97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
61.5 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
4.6 down AGENT_STATUS idle
7.8 up SEND_MESSAGE "Run this command in the foreground and wait for it to finish: `./job.sh 102` Then tell me "
7.8 down AGENT_STATUS initializing
7.8 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_
7.8 down AGENT_STATUS running
7.8 down TURN_STARTED turn=…9b32ea0c94
14.9 down TOOL_EXECUTION_STARTED read_file turn=…9b32ea0c94
14.9 down TOOL_EXECUTION_SUCCEEDED read_file turn=…9b32ea0c94
19.8 down TOOL_EXECUTION_STARTED read_file turn=…9b32ea0c94
19.8 down TOOL_EXECUTION_FAILED read_file turn=…9b32ea0c94
47.2 down TOOL_EXECUTION_STARTED run_command turn=…9b32ea0c94
57.9 up SEND_MESSAGE "What is 17 + 25? Reply with only the number. Do not run any command."
57.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_engin
59.5 up INTERRUPT_GENERATION
59.5 down TURN_INTERRUPTED turn=…9b32ea0c94
59.5 down AGENT_STATUS idle
59.5 down AGENT_STATUS initializing
59.7 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
61.3 down AGENT_STATUS running
61.3 down TURN_STARTED turn=…699033b904
61.3 down TURN_INTERRUPTED turn=…699033b904
61.3 down AGENT_STATUS idle
61.3 down ERROR AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION (Provider rejected input after publishing a canonical turn start.)
61.4 down AGENT_STATUS offline
61.4 down AGENT_STATUS offline
```
