# J6-GK-PRICE: AC-017: a Grok 2 agent in a conversation of about 120,000 tokens takes a message while it writes

- Command: `node probes/api-r6-journeys.mjs price`
- Commit: `8b03949c9d`
- Environment: isolated app `iso-58318-8ef8` built from this worktree, desktop window; grok `grok-4.7` (grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified], the operator's signed-in account); macOS arm64
- Date: 2026-12-25T18:51:18.829Z
- Result: **Fail** (17 of 19 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| part 1, without a message, counts 1 call | Pass | {"calls":1} |
| part 2, without a message, counts 1 call | Pass | {"calls":2} |
| part 3, without a message, counts 1 call | Pass | {"calls":3} |
| part 4, without a message, counts 1 call | Pass | {"calls":4} |
| part 5, without a message, counts 1 call | Pass | {"calls":5} |
| part 6, without a message, counts 1 call | Pass | {"calls":6} |
| Grok sent the model every message whole | Fail | {"offloaded":true} |
| the conversation is about 120,000 tokens (between 105,000 and 180,000 a call) | Pass | {"lastInput":122814,"parts":6} |
| Grok takes the message into the running turn and answers it there | Pass | {"runningAtSend":"792d9942df32","answeredIn":"792d9942df32","turnsSinceAsk":1} |
| one turn ran for the request and the message | Pass | {"started":1,"completed":1} |
| the story is shown, and the answer 42 after it | Pass | {"characters":11828} |
| Grok itself counted 1 model call for this turn | Fail | {"turn":2,"modelCalls":1,"input":75160,"cacheRead":72704,"output":2688} |
| the turn with the message: the turn counts 2 model call(s) | Pass | {"added":2,"input":247800} |
| the turn with the message: its input is over 200,000 together and under it per call, so the count decides the price step | Pass | {"input":247800,"perCall":123900} |
| the turn with the message: priced at the step for about 120,000 tokens, not the one above 200,000 | Pass | {"spent":"0.1505","atStandard":"0.1505","atLong":"0.3010"} |
| the turn with the message: the row's unit prices are the standard ones ($2 input, $0.50 cache read, $6 output) | Pass | {"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}} |
| the Token tab shows 8 calls for the run and the standard unit price, not the long-context one | Pass | Estimated cost $0.56 Billing unknown · Input 712K · Output 4,099 · Cache hit 82.8% grok-4.7 · Grok Build · Billing unknown · 8 calls Part Tokens Per 1M Est. cost Uncached input 122,805 $2.00 $0.25 Cache hits 589,440 $0.50 $0.29 Output 4,099 $6.00 $0.02 Thinking 1,584 in output |
| no error is shown in either turn | Pass | {"errors":[],"rows":[],"card":false,"status":"idle"} |
| after a reload the run still counts the same calls at the same cost | Pass | {"calls":8,"input":712245,"standard":122805,"cacheRead":589440,"output":4099,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.564924,"billing":"unknown"} |

## Timeline

- t+5.3 s run count_engineer_42237f7f5fdb4519b40b9ae8b776478a opened in the chat view
- t+12.2 s part 1 answered: that call carried 32002 input tokens; run {"calls":1,"input":32002,"standard":29442,"cacheRead":2560,"output":35,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.060374,"billing":"unknown"}
- t+18.6 s part 2 answered: that call carried 50165 input tokens; run {"calls":2,"input":82167,"standard":47607,"cacheRead":34560,"output":70,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.112914,"billing":"unknown"}
- t+28.5 s part 3 answered: that call carried 68326 input tokens; run {"calls":3,"input":150493,"standard":65885,"cacheRead":84608,"output":105,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.174704,"billing":"unknown"}
- t+35.0 s part 4 answered: that call carried 86488 input tokens; run {"calls":4,"input":236981,"standard":84149,"cacheRead":152832,"output":140,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.245554,"billing":"unknown"}
- t+41.0 s part 5 answered: that call carried 104650 input tokens; run {"calls":5,"input":341631,"standard":102399,"cacheRead":239232,"output":175,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.325464,"billing":"unknown"}
- t+50.5 s part 6 answered: that call carried 122814 input tokens; run {"calls":6,"input":464445,"standard":120637,"cacheRead":343808,"output":210,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.414438,"billing":"unknown"}
- t+56.5 s the message sent with Enter while the story was written (5.9 s after the request, 682 characters of it shown)
- t+77.7 s after that turn: {"calls":8,"input":712245,"standard":122805,"cacheRead":589440,"output":4099,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.564924,"billing":"unknown"}

## Grok's own record of the session's turns (usage.json)

```text
{"turn":1,"modelCalls":1,"input":36244,"cacheRead":2560,"output":253}
{"turn":2,"modelCalls":1,"input":75160,"cacheRead":72704,"output":2688}
```

## Token tab (token-tab)

```text
Estimated cost
$0.56
Billing unknown
·
Input 712K
·
Output 4,099
·
Cache hit 82.8%
grok-4.7
·
Grok Build
·
Billing unknown
·
8 calls
Part
	Tokens	Per 1M	Est. cost
Uncached input	122,805	$2.00	$0.25
Cache hits	589,440	$0.50	$0.29
Output	4,099	$6.00	$0.02
Thinking	1,584		in output
```

## Conversation shown at the end

```text
user: Entry 1: The harbour master recorded the tide gauge by the north jetty before the morning bell. Entry 2: A young surveyor measured a cracked lantern under the clock tower while the rain kept on. Entry
agent: The user wants me to reply with exactly "OK" and not use any tools. OK
user: Entry 1001: The schoolteacher borrowed the winter blankets outside the bakery as the tide fell. Entry 1002: The harbour master recorded the rope ladder at the foot of the slipway during the autumn fai
agent: The user wants me to reply with exactly "OK" and not use any tools. OK
user: Entry 2001: A travelling tinker packed two brass hinges near the chapel steps as the frost lifted. Entry 2002: The schoolteacher borrowed the coal ledger behind the net loft before the morning bell. E
agent: The user wants me to reply with exactly "OK" and not use any tools. OK
user: Entry 3001: The pilot boat captain compared the herring barrels under the arches under a clear sky. Entry 3002: A travelling tinker packed a torn chart near the pump house as the tide fell. Entry 3003
agent: The user wants me to reply with exactly "OK" and not use any tools. OK
user: Entry 4001: Our archivist labelled a bundle of letters below the lighthouse when the ferry was late. Entry 4002: The pilot boat captain compared the signal flags across the footbridge as the frost lif
agent: The user wants me to reply with exactly "OK" and not use any tools. OK
user: Entry 5001: The lamp maker inspected the grain stores beside the salt marsh with the lamps still lit. Entry 5002: Our archivist labelled an unfamiliar moss on the upper quay under a clear sky. Entry 5
agent: The user wants me to reply with exactly "OK" and not use any tools. OK
user: Without using any tool, write me a story of about 900 words about the lighthouse keeper of that harbour. Start now.
agent: The user wants me to write a story of about 900 words about the lighthouse keeper of that harbour, without using any tools. I'm drawing on the harbour log entries to shape the story. The log features a wide cast of characters, from the harbour master and a young surveyor to the night clerk and an ol
user: One more thing: what is 17 + 25? Finish the story first, then answer with the number.
agent: The lighthouse keeper of that harbour was a woman named Elowen Voss, and she had kept the light for nineteen winters. She lived in the stone house below the lighthouse, where the fog bell hung and the gulls quarrelled on the gallery rail. From her window she could see the north jetty, the clock towe
```

## Usage frames of the run (seconds after the case began)

```text
9.1 {"reports_model_call":false,"grok_named_modelCalls":null}
15.1 {"reports_model_call":false,"grok_named_modelCalls":null}
25.4 {"reports_model_call":false,"grok_named_modelCalls":null}
31.6 {"reports_model_call":false,"grok_named_modelCalls":null}
37.9 {"reports_model_call":false,"grok_named_modelCalls":null}
47.2 {"reports_model_call":false,"grok_named_modelCalls":null}
74.6 {"reports_model_call":false,"grok_named_modelCalls":null}
```

## Run stream frames (seconds after the case began)

```text
2.8 down AGENT_STATUS idle
6.6 up SEND_MESSAGE "Entry 1: The harbour master recorded the tide gauge by the north jetty before the morning "
6.6 down AGENT_STATUS initializing
6.6 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
6.6 down AGENT_STATUS running
6.6 down TURN_STARTED turn=…f3de6ba5e3
9.1 down TURN_COMPLETED turn=…f3de6ba5e3
9.1 down AGENT_STATUS idle
13.5 up SEND_MESSAGE "Entry 1001: The schoolteacher borrowed the winter blankets outside the bakery as the tide "
13.5 down AGENT_STATUS initializing
13.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
13.5 down AGENT_STATUS running
13.5 down TURN_STARTED turn=…29e3e59ba8
15.1 down TURN_COMPLETED turn=…29e3e59ba8
15.1 down AGENT_STATUS idle
19.9 up SEND_MESSAGE "Entry 2001: A travelling tinker packed two brass hinges near the chapel steps as the frost"
19.9 down AGENT_STATUS initializing
20.0 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
20.0 down AGENT_STATUS running
20.0 down TURN_STARTED turn=…86d56aef63
25.4 down TURN_COMPLETED turn=…86d56aef63
25.4 down AGENT_STATUS idle
29.9 up SEND_MESSAGE "Entry 3001: The pilot boat captain compared the herring barrels under the arches under a c"
29.9 down AGENT_STATUS initializing
29.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
29.9 down AGENT_STATUS running
29.9 down TURN_STARTED turn=…7c34389077
31.6 down TURN_COMPLETED turn=…7c34389077
31.6 down AGENT_STATUS idle
36.4 up SEND_MESSAGE "Entry 4001: Our archivist labelled a bundle of letters below the lighthouse when the ferry"
36.4 down AGENT_STATUS initializing
36.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
36.4 down AGENT_STATUS running
36.4 down TURN_STARTED turn=…6f4e2d01af
37.9 down TURN_COMPLETED turn=…6f4e2d01af
37.9 down AGENT_STATUS idle
42.4 up SEND_MESSAGE "Entry 5001: The lamp maker inspected the grain stores beside the salt marsh with the lamps"
42.4 down AGENT_STATUS initializing
42.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
42.5 down AGENT_STATUS running
42.5 down TURN_STARTED turn=…6960e99a39
47.2 down TURN_COMPLETED turn=…6960e99a39
47.2 down AGENT_STATUS idle
51.0 up SEND_MESSAGE "Without using any tool, write me a story of about 900 words about the lighthouse keeper of"
51.0 down AGENT_STATUS initializing
51.0 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
51.0 down AGENT_STATUS running
51.0 down TURN_STARTED turn=…2d9942df32
56.5 up SEND_MESSAGE "One more thing: what is 17 + 25? Finish the story first, then answer with the number."
56.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count_engi
74.6 down TURN_COMPLETED turn=…2d9942df32
74.6 down AGENT_STATUS idle
80.7 down AGENT_STATUS idle
```
