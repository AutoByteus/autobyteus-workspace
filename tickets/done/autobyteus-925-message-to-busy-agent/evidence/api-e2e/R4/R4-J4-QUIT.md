# R4-J4-QUIT: AC-016 boundary: the app is quit right after a Stop while a message waits

- Command: `node probes/api-stop-journeys.mjs quit`
- Commit: `d58becc94b`
- Environment: isolated app `iso-62460-d22e` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T12:42:31.717Z
- Result: **Pass** (5 of 5 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| the app has programs of this and earlier runs to end | Pass | {"atQuit":[{"pid":3884,"conversation":"(new)","agent":"autobyteus-dc8500e02a891def"},{"pid":9512,"conversation":"aecc3c2b-214f-4423-aab4-ff1a82a6ecc4","agent":"autobyteus-404cebc8fdfeda88"},{"pid":11218,"conversation":"621e650f-e62b-445e-a2fe-a5edb2d51ec6","agent":"autobyteus-7fca22963a345f97"},{"pid":30991,"conversation":"5beec7dd-7dc5-4159-8afb-22db02d871da","agent":"autobyteus-f6ba97a9271cfa1c"},{"pid":47502,"conversation":"01d7c05c-9e50-4cf4-ae6b-ca3f26535143","agent":"autobyteus-b9b87d20751 |
| no program of this app is left or started in the 30 s after the quit | Pass | {"programsBefore":14,"conversations":6,"later":[],"stillAlive":[]} |
| the command was stopped | Pass | {"processes":0} |

## Timeline

- t+6.4 s run stop_engineer_ceb3f92b187147f5bad76d2c9f41307a opened in the chat view
- t+49.4 s the command ./job.sh 105 is running
- t+61.5 s Stop pressed with the empty box
- t+62.3 s SIGTERM to the app's main process 0.8 s after Stop; programs then: [{"pid":3884,"conversation":"(new)","agent":"autobyteus-dc8500e02a891def"},{"pid":9512,"conversation":"aecc3c2b-214f-4423-aab4-ff1a82a6ecc4","agent":"autobyteus-404cebc8fdfeda88"},{"pid":11218,"conversation":"621e650f-e62b-445e-a2fe-a5edb2d51ec6","agent":"autobyteus-7fca22963a345f97"},{"pid":30991,"conversation":"5beec7dd-7dc5-4159-8afb-22db02d871da","agent":"autobyteus-f6ba97a9271cfa1c"},{"pid":47502,"conversation":"01d7c05c-9e50-4cf4-ae6b-ca3f26535143","agent":"autobyteus-b9b87d20751557c5"},{"pid":86376,"conversation":"3b729855-1df8-4601-bfb2-3e2d1263ba9c","agent":"autobyteus-0c39153bf0769189"},{"pid":87199,"conversation":"216a27b3-c33d-4411-96a0-6de1830152b1","agent":"autobyteus-f3e0616906df44ea"}]
- t+63.9 s the app's main process is gone after 1.6 s

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
2.1 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 35908 conversation (new) agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
61.7 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
61.8 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 47502 conversation 01d7c05c agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
62.7 pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 47502 conversation 01d7c05c agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
62.9 pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 47502 conversation 01d7c05c agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189 | pid 87199 conversation 216a27b3 agent autobyteus-f3e0616906df44ea
63.1 pid 9512 conversation aecc3c2b agent autobyteus-404cebc8fdfeda88 | pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 47502 conversation 01d7c05c agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
63.3 pid 30991 conversation 5beec7dd agent autobyteus-f6ba97a9271cfa1c | pid 47502 conversation 01d7c05c agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
63.5 pid 47502 conversation 01d7c05c agent autobyteus-b9b87d20751557c5 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
63.7 no agy program
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS offline
0.1 down AGENT_STATUS idle
3.8 down AGENT_STATUS idle
7.0 up SEND_MESSAGE "Run this command in the foreground and wait for it to finish: `./job.sh 105` Then tell me "
7.0 down AGENT_STATUS initializing
7.0 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_
7.0 down AGENT_STATUS running
7.0 down TURN_STARTED turn=…398ca3c70f
17.1 down TOOL_EXECUTION_STARTED read_file turn=…398ca3c70f
17.1 down TOOL_EXECUTION_SUCCEEDED read_file turn=…398ca3c70f
24.5 down TOOL_EXECUTION_STARTED read_file turn=…398ca3c70f
24.5 down TOOL_EXECUTION_FAILED read_file turn=…398ca3c70f
49.4 down TOOL_EXECUTION_STARTED run_command turn=…398ca3c70f
59.9 up SEND_MESSAGE "What is 17 + 25? Reply with only the number. Do not run any command."
59.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"stop_engin
61.5 up INTERRUPT_GENERATION
61.5 down TURN_INTERRUPTED turn=…398ca3c70f
61.5 down AGENT_STATUS idle
61.5 down AGENT_STATUS initializing
61.7 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted
```
