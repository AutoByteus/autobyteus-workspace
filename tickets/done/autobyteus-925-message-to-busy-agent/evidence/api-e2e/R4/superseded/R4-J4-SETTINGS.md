# R4-J4-SETTINGS: AC-016 boundary: new Team settings saved right after a Stop while a message waits

- Command: `node probes/api-stop-journeys.mjs settings`
- Commit: `d58becc94b`
- Environment: isolated app `iso-62460-d22e` built from this worktree, desktop window; Antigravity (real `agy` 1.6.4) `gemini-4-carbon-high`; macOS arm64
- Date: 2026-12-25T12:28:45.686Z
- Result: **Did not complete** (2 of 3 checks)
- Stopped by: timed out after 90000 ms: the settings can be edited

## Checks

| Check | Result | Observed |
| --- | --- | --- |
| the message waits in the tray | Pass | {} |
| the box is empty and its button is Stop | Pass | {"box":"","button":"Stop generation"} |
| the Stop started the waiting message's turn by itself | Fail | {"starts":0} |

## Timeline

- t+2.7 s team run stop_crew_bc819f0dd3894e9baefac677be76d0bc, member /lead opened
- t+45.2 s the command ./job.sh 103 is running
- t+57.4 s Stop pressed with the empty box
- t+64.6 s settings header "Stop lead" clicked; programs then: [{"pid":54932,"conversation":"38618167-0ff5-4131-98e3-252186392ea4","agent":"autobyteus-35e16e129c7da9d9"}]

## agy programs under this app (seconds after the case began; one line per change)

```text
0.1 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
7.4 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 45054 conversation (new) agent autobyteus-35e16e129c7da9d9 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
57.7 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 54932 conversation 38618167 agent autobyteus-35e16e129c7da9d9 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
64.8 pid 3884 conversation (new) agent autobyteus-dc8500e02a891def | pid 11218 conversation 621e650f agent autobyteus-7fca22963a345f97 | pid 86376 conversation 3b729855 agent autobyteus-0c39153bf0769189
```

## Run stream frames (seconds after the case began)

```text
0.1 down AGENT_STATUS offline
0.1 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
3.3 up SEND_MESSAGE member=…8f746f36 "Run this command in the foreground and wait for it to finish: `./job.sh 103` Then tell me "
3.4 down AGENT_STATUS initializing member=…8f746f36
9.1 down AGENT_STATUS initializing member=…8f746f36
9.1 down AGENT_STATUS running member=…8f746f36
9.1 down AGENT_STATUS running member=…8f746f36
9.1 down AGENT_STATUS running member=…8f746f36
16.2 down AGENT_STATUS running member=…8f746f36
16.2 down AGENT_STATUS running member=…8f746f36
16.3 down AGENT_STATUS running member=…8f746f36
31.3 down AGENT_STATUS running member=…8f746f36
31.3 down AGENT_STATUS running member=…8f746f36
31.3 down AGENT_STATUS running member=…8f746f36
45.2 down AGENT_STATUS running member=…8f746f36
45.2 down AGENT_STATUS running member=…8f746f36
55.8 up SEND_MESSAGE member=…8f746f36 "Run this command in the foreground and wait for it to finish: `./job.sh 104` Then tell me "
57.4 up INTERRUPT_GENERATION member=…8f746f36
57.5 down AGENT_STATUS idle member=…8f746f36
57.5 down AGENT_STATUS initializing member=…8f746f36
57.5 down AGENT_COMMAND_ACK INTERRUPT_GENERATION accepted member=…8f746f36
59.2 down AGENT_STATUS running member=…8f746f36
59.2 down AGENT_STATUS running member=…8f746f36
59.2 down AGENT_STATUS running member=…8f746f36
64.1 down AGENT_STATUS running member=…8f746f36
64.1 down AGENT_STATUS running member=…8f746f36
64.6 down AGENT_STATUS idle member=…8f746f36
64.8 down AGENT_STATUS offline member=…8f746f36
64.8 down AGENT_STATUS offline member=…8f746f36
```
