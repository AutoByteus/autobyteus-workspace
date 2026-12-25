# R4-J4-SETTINGS-MEMBER: AC-016 boundary: a member's settings saved right after a Stop while a message waits

- Command: `node probes/api-stop-journeys.mjs settings-member`
- Commit: `d58becc94b`
- Environment: isolated app `iso-62460-d22e` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T12:32:39.067Z
- Result: **Pass** (7 of 7 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| when the end is shown, no program of it is left | Pass | {"left":[],"seconds":0.206} |
| no command goes on | Pass | {"first":0,"second":0} |
| the new setting is saved | Pass | {"saveText":"Saved. lead uses the new settings from its next message."} |
| nothing starts after the end and the save (30 s) | Pass | {"late":0} |
| the next message is answered, by a program with the new model | Pass | {"models":["gemini-4-hydrogen-low"],"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]","user: What is 12 * 12? Reply with only the number. Do not run any command.","agent: 144"],"since":32593} |

## Timeline

- t+2.7 s team run stop_crew_7742419c613742c28dc988e4a867a32e, member /lead opened
- t+38.1 s the command ./job.sh 103 is running
- t+50.3 s Stop pressed with the empty box
- t+50.5 s settings header "Stop lead" clicked 0.2 s after Stop; programs then: []
- t+87.4 s chat after the save: status offline; tray ["Run this command in the foreground and wait for it to finish: `./job.sh 104` Then tell me its last line."]; box ""; rows ["user: Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me its last line.","agent: [read_file success] [read_file error] [run_command interrupted]"]

## Conversation shown at the end

```text
user: Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me its last line.
agent: [read_file success] [read_file error] [run_command interrupted]
user: What is 12 * 12? Reply with only the number. Do not run any command.
agent: 144
```

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
7.2 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 72468 conversation (new) agent autobyteus-f3e0616906df44ea | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
50.6 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
91.7 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS offline
0.1 down AGENT_STATUS idle
0.2 down AGENT_STATUS offline
3.3 up SEND_MESSAGE member=…c4efe951 "Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me "
3.4 down AGENT_STATUS initializing member=…c4efe951
8.8 down AGENT_STATUS initializing member=…c4efe951
8.8 down AGENT_STATUS running member=…c4efe951
8.8 down AGENT_STATUS initializing
8.8 down AGENT_STATUS running
8.8 down TURN_STARTED turn=…a641791a86
8.8 down AGENT_STATUS running member=…c4efe951
8.8 down AGENT_STATUS running member=…c4efe951
15.5 down AGENT_STATUS running member=…c4efe951
15.5 down AGENT_STATUS running member=…c4efe951
15.5 down TOOL_EXECUTION_STARTED read_file turn=…a641791a86
15.5 down AGENT_STATUS running member=…c4efe951
15.5 down TOOL_EXECUTION_SUCCEEDED read_file turn=…a641791a86
22.6 down AGENT_STATUS running member=…c4efe951
22.6 down AGENT_STATUS running member=…c4efe951
22.6 down TOOL_EXECUTION_STARTED read_file turn=…a641791a86
22.6 down AGENT_STATUS running member=…c4efe951
22.6 down TOOL_EXECUTION_FAILED read_file turn=…a641791a86
38.0 down AGENT_STATUS running member=…c4efe951
38.0 down AGENT_STATUS running member=…c4efe951
38.0 down TOOL_EXECUTION_STARTED run_command turn=…a641791a86
48.7 up SEND_MESSAGE member=…c4efe951 "Run this command in the foreground and wait for it to finish: `./job.sh 104` Then tell me "
50.3 up INTERRUPT_GENERATION member=…c4efe951
50.4 down TURN_INTERRUPTED turn=…a641791a86
50.4 down AGENT_STATUS idle member=…c4efe951
50.4 down AGENT_STATUS idle
50.4 down AGENT_STATUS initializing member=…c4efe951
50.4 down AGENT_STATUS initializing
50.4 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted member=…c4efe951
50.5 down AGENT_STATUS offline member=…c4efe951
50.6 down AGENT_STATUS offline member=…c4efe951
50.6 down AGENT_STATUS offline member=…c4efe951
87.9 up SEND_MESSAGE member=…c4efe951 "What is 12 * 12? Reply with only the number. Do not run any command."
87.9 down AGENT_STATUS initializing member=…c4efe951
93.4 down AGENT_STATUS initializing member=…c4efe951
93.4 down AGENT_STATUS initializing
93.4 down AGENT_STATUS running member=…c4efe951
93.4 down AGENT_STATUS running
93.4 down TURN_STARTED turn=…621bb1b76c
93.4 down AGENT_STATUS running member=…c4efe951
93.4 down AGENT_STATUS running member=…c4efe951
95.0 down AGENT_STATUS running member=…c4efe951
95.0 down AGENT_STATUS running member=…c4efe951
95.1 down AGENT_STATUS running member=…c4efe951
95.1 down AGENT_STATUS running member=…c4efe951
95.1 down TURN_COMPLETED turn=…621bb1b76c
95.1 down AGENT_STATUS idle member=…c4efe951
95.1 down AGENT_STATUS idle
```
