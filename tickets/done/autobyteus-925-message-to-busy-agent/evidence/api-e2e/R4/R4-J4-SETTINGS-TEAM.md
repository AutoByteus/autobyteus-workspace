# R4-J4-SETTINGS-TEAM: AC-016 boundary: the Team's settings saved after a Stop while a message waits

- Command: `node probes/api-stop-journeys.mjs settings-team`
- Commit: `d58becc94b`
- Environment: isolated app `iso-62460-d22e` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T12:35:31.703Z
- Result: **Pass** (8 of 8 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| the Stop started the waiting message's turn by itself | Pass | {"starts":1} |
| when the end is shown, no program of it is left | Pass | {"left":[],"seconds":0.205} |
| no command goes on | Pass | {"first":0,"second":0} |
| the new setting is saved | Pass | {"saveText":"Saved. Every member uses the new settings from its next message."} |
| nothing starts after the end and the save (30 s) | Pass | {"late":0} |
| the next message is answered, by a program with the new model | Pass | {"models":["gemini-4-hydrogen-low"],"rows":["user: Run this command in the foreground and wait for it to finish: `./job.sh 108` Then tell me its last line.","agent: [run_command interrupted]","user: What is 12 * 12? Reply with only the number. Do not run any command.","agent: 144"],"since":32509} |

## Timeline

- t+2.7 s team run stop_crew_880265e893fe430b922a4379d61f7234, member /lead opened
- t+39.0 s the command ./job.sh 107 is running
- t+51.2 s Stop pressed with the empty box
- t+59.9 s settings header "Stop Stop Crew" clicked 8.7 s after Stop; programs then: [{"pid":894,"conversation":"aecc3c2b-214f-4423-aab4-ff1a82a6ecc4","agent":"autobyteus-404cebc8fdfeda88"}]
- t+97.3 s chat after the save: status offline; tray []; box ""; rows ["agent: [read_file success] [read_file error] [run_command interrupted]","user: Run this command in the foreground and wait for it to finish: `./job.sh 108` Then tell me its last line.","agent: [run_command interrupted]"]
- t+107.8 s the waiting message after the next send: {"tray":0,"rows":1,"box":false,"commandRunning":0,"errors":[]}

## Conversation shown at the end

```text
user: Run this command in the foreground and wait for it to finish: `./job.sh 107` Then tell me its last line.
agent: [read_file success] [read_file error] [run_command interrupted]
user: Run this command in the foreground and wait for it to finish: `./job.sh 108` Then tell me its last line.
agent: [run_command interrupted]
user: What is 12 * 12? Reply with only the number. Do not run any command.
agent: 144
```

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
7.0 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea | pid 91747 conversation (new) agent autobyteus-404cebc8fdfeda88
51.3 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
51.5 pid 894 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
60.5 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
101.6 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS offline
0.1 down AGENT_STATUS idle
0.2 down AGENT_STATUS offline
3.3 up SEND_MESSAGE member=…147767cf "Run this command in the foreground and wait for it to finish: `./job.sh 107` Then tell me "
3.4 down AGENT_STATUS initializing member=…147767cf
8.9 down AGENT_STATUS initializing member=…147767cf
8.9 down AGENT_STATUS running member=…147767cf
8.9 down AGENT_STATUS initializing
8.9 down AGENT_STATUS running
8.9 down TURN_STARTED turn=…3aa2e3e4cb
8.9 down AGENT_STATUS running member=…147767cf
8.9 down AGENT_STATUS running member=…147767cf
17.2 down AGENT_STATUS running member=…147767cf
17.2 down TOOL_EXECUTION_STARTED read_file turn=…3aa2e3e4cb
17.2 down AGENT_STATUS running member=…147767cf
17.2 down AGENT_STATUS running member=…147767cf
17.2 down TOOL_EXECUTION_SUCCEEDED read_file turn=…3aa2e3e4cb
17.2 down AGENT_STATUS running member=…147767cf
17.2 down TOOL_EXECUTION_STARTED read_file turn=…3aa2e3e4cb
17.2 down AGENT_STATUS running member=…147767cf
17.2 down TOOL_EXECUTION_FAILED read_file turn=…3aa2e3e4cb
38.6 down AGENT_STATUS running member=…147767cf
38.6 down AGENT_STATUS running member=…147767cf
38.6 down TOOL_EXECUTION_STARTED run_command turn=…3aa2e3e4cb
49.6 up SEND_MESSAGE member=…147767cf "Run this command in the foreground and wait for it to finish: `./job.sh 108` Then tell me "
51.2 up INTERRUPT_GENERATION member=…147767cf
51.3 down TURN_INTERRUPTED turn=…3aa2e3e4cb
51.3 down AGENT_STATUS idle member=…147767cf
51.3 down AGENT_STATUS idle
51.3 down AGENT_STATUS initializing
51.3 down AGENT_STATUS initializing member=…147767cf
51.3 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted member=…147767cf
53.4 down AGENT_STATUS running
53.4 down AGENT_STATUS running member=…147767cf
53.4 down TURN_STARTED turn=…b97f754bb7
53.4 down AGENT_STATUS running member=…147767cf
53.4 down AGENT_STATUS running member=…147767cf
59.5 down AGENT_STATUS running member=…147767cf
59.5 down AGENT_STATUS running member=…147767cf
59.5 down TOOL_EXECUTION_STARTED run_command turn=…b97f754bb7
59.9 down TURN_INTERRUPTED turn=…b97f754bb7
59.9 down AGENT_STATUS idle member=…147767cf
59.9 down AGENT_STATUS idle
60.0 down AGENT_STATUS offline
60.0 down AGENT_STATUS offline member=…147767cf
60.0 down AGENT_STATUS offline
97.7 up SEND_MESSAGE member=…147767cf "What is 12 * 12? Reply with only the number. Do not run any command."
97.7 down AGENT_STATUS initializing member=…147767cf
103.1 down AGENT_STATUS initializing member=…147767cf
103.1 down AGENT_STATUS initializing
103.1 down AGENT_STATUS running member=…147767cf
103.1 down AGENT_STATUS running
103.1 down TURN_STARTED turn=…b6e2020ba1
103.1 down AGENT_STATUS running member=…147767cf
103.1 down AGENT_STATUS running member=…147767cf
104.7 down AGENT_STATUS running member=…147767cf
104.7 down AGENT_STATUS running member=…147767cf
104.7 down AGENT_STATUS running member=…147767cf
104.7 down AGENT_STATUS running member=…147767cf
104.7 down TURN_COMPLETED turn=…b6e2020ba1
104.7 down AGENT_STATUS idle member=…147767cf
104.7 down AGENT_STATUS idle
```
