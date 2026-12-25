# J6-GK-PRICE: AC-017: a Grok 2 agent in a conversation of about 120,000 tokens takes a message while it writes

- Command: `node probes/api-r6-journeys.mjs price`
- Commit: `8b03949c9d`
- Environment: isolated app `iso-58318-8ef8` built from this worktree, desktop window; grok `grok-4.7` (grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified], the operator's signed-in account); macOS arm64
- Date: 2026-12-25T18:48:38.572Z
- Result: **Did not complete** (7 of 10 checks)
- Stopped by: locator.click: Timeout 20000ms exceeded.
Call log:
  - waiting for locator('[data-test="right-side-tab-list"]:visible').getByText('Token', { exact: true }).last()


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| turn 1, without a message, counts 1 call | Pass | {"calls":1} |
| the conversation is about 120,000 tokens (between 100,000 and 190,000 a call) | Fail | {"input":36244} |
| Grok takes the message into the running turn and answers it there | Pass | {"runningAtSend":"584daf30a2e6","answeredIn":"584daf30a2e6","turnsSinceAsk":1} |
| one turn ran for the request and the message | Pass | {"started":1,"completed":1} |
| the story is shown, and the answer 42 after it | Pass | {"characters":6384} |
| Grok named 1 model call for this turn and the server recorded 2 | Fail | ["20.7 {\"reports_model_call\":false,\"grok_named_modelCalls\":null}"] |
| turn 2: the turn counts 2 model call(s) | Pass | {"added":2,"input":75160} |
| turn 2: its input is over 200,000 together and under it per call, so the count decides the price step | Fail | {"input":75160,"perCall":37580} |
| turn 2: priced at the step for about 120,000 tokens, not the one above 200,000 | Pass | {"spent":"0.0574","atStandard":"0.0574","atLong":"0.1148"} |
| turn 2: the row's unit prices are the standard ones ($2 input, $0.50 cache read, $6 output) | Pass | {"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}} |

## Timeline

- t+5.8 s run count_engineer_a16e5d33fd854a008abc84f963c1f523 opened in the chat view
- t+38.1 s the harbour log (440040 characters) sent
- t+45.0 s after turn 1: {"calls":1,"input":36244,"standard":33684,"cacheRead":2560,"output":253,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.070166,"billing":"unknown"}
- t+50.8 s the message sent with Enter while the story was written (5.8 s after the request, 757 characters of it shown)
- t+69.0 s after turn 2: {"calls":3,"input":111404,"standard":36140,"cacheRead":75264,"output":2941,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.127558,"billing":"unknown"}

## Conversation shown at the end

```text
user: Entry 1: The harbour master recorded the tide gauge by the north jetty before the morning bell. Entry 2: A young surveyor measured a cracked lantern under the clock tower while the rain kept on. Entry
agent: The user has given me a very long harbour log with thousands of entries, and then instructed: "That is our harbour log. The user instructed me to reply exactly "OK" and not use any tools. I will not read the offloaded file. I will reply exactly "OK". OK
user: Without using any tool, write me a story of about 900 words about the lighthouse keeper of that harbour. Start now.
agent: The user wants me to write a story of about 900 words about the lighthouse keeper of "that harbour" - referring to the harbour log from the previous conversation. I'm drawing on the harbour log's people and objects to shape the story. The characters include the harbour master, a young surveyor, the 
user: One more thing: what is 17 + 25? Finish the story first, then answer with the number.
agent: The user is asking me to: 1. Finish the story first Then answer what 17 + 25 is. The lighthouse keeper story is already complete. 17 + 25 equals 42. The lighthouse keeper’s story is finished. Mara kept the light through the night, came down at first light, and found the harbour already at its work: 
```

## Usage frames of the run (seconds after the case began)

```text
41.9 {"reports_model_call":false,"grok_named_modelCalls":null}
65.7 {"reports_model_call":false,"grok_named_modelCalls":null}
```

## Run stream frames (seconds after the case began)

```text
3.3 down AGENT_STATUS idle
38.1 up SEND_MESSAGE "Entry 1: The harbour master recorded the tide gauge by the north jetty before the morning "
38.1 down AGENT_STATUS initializing
38.1 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
38.1 down AGENT_STATUS running
38.1 down TURN_STARTED turn=…cebd850c25
41.9 down TURN_COMPLETED turn=…cebd850c25
41.9 down AGENT_STATUS idle
45.4 up SEND_MESSAGE "Without using any tool, write me a story of about 900 words about the lighthouse keeper of"
45.4 down AGENT_STATUS initializing
45.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
45.4 down AGENT_STATUS running
45.4 down TURN_STARTED turn=…4daf30a2e6
50.8 up SEND_MESSAGE "One more thing: what is 17 + 25? Finish the story first, then answer with the number."
50.8 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count_engi
65.7 down TURN_COMPLETED turn=…4daf30a2e6
65.7 down AGENT_STATUS idle
```
