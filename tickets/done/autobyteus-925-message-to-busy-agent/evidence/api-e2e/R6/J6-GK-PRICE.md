# J6-GK-PRICE: AC-017: a Grok 2 agent in a conversation of about 120,000 tokens takes a message while it writes

- Command: `node probes/api-r6-journeys.mjs price`
- Commit: `8b03949c9d`
- Environment: isolated app `iso-58318-8ef8` built from this worktree, desktop window; grok `grok-4.7` (grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified], the operator's signed-in account); macOS arm64
- Date: 2026-12-25T18:53:03.184Z
- Result: **Pass** (19 of 19 checks)


## Checks

| Check | Result | Observed |
| --- | --- | --- |
| part 1, without a message, counts 1 call | Pass | {"calls":1} |
| part 2, without a message, counts 1 call | Pass | {"calls":2} |
| part 3, without a message, counts 1 call | Pass | {"calls":3} |
| part 4, without a message, counts 1 call | Pass | {"calls":4} |
| part 5, without a message, counts 1 call | Pass | {"calls":5} |
| part 6, without a message, counts 1 call | Pass | {"calls":6} |
| Grok sent the model every message whole | Pass | {"offloaded":false} |
| the conversation is about 120,000 tokens (between 105,000 and 180,000 a call) | Pass | {"lastInput":122814,"parts":6} |
| Grok takes the message into the running turn and answers it there | Pass | {"runningAtSend":"edf708bc3694","answeredIn":"edf708bc3694","turnsSinceAsk":1} |
| one turn ran for the request and the message | Pass | {"started":1,"completed":1} |
| the story is shown, and the answer 42 after it | Pass | {"characters":11954} |
| Grok itself counted 1 model call for this turn | Pass | {"turn":7,"modelCalls":1,"input":249525,"cacheRead":245632,"output":8909} |
| the turn with the message: the turn counts 2 model call(s) | Pass | {"added":2,"input":249525} |
| the turn with the message: its input is over 200,000 together and under it per call, so the count decides the price step | Pass | {"input":249525,"perCall":124763} |
| the turn with the message: priced at the step for about 120,000 tokens, not the one above 200,000 | Pass | {"spent":"0.1841","atStandard":"0.1841","atLong":"0.3681"} |
| the turn with the message: the row's unit prices are the standard ones ($2 input, $0.50 cache read, $6 output) | Pass | {"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}} |
| the Token tab shows 8 calls for the run and the standard unit price, not the long-context one | Pass | Estimated cost $0.60 Billing unknown · Input 714K · Output 9,119 · Cache hit 82.6% grok-4.7 · Grok Build · Billing unknown · 8 calls Part Tokens Per 1M Est. cost Uncached input 124,530 $2.00 $0.25 Cache hits 589,440 $0.50 $0.29 Output 9,119 $6.00 $0.05 Thinking 6,517 in output |
| no error is shown in either turn | Pass | {"errors":[],"rows":[],"card":false,"status":"idle"} |
| after a reload the run still counts the same calls at the same cost | Pass | {"calls":8,"input":713970,"standard":124530,"cacheRead":589440,"output":9119,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.598494,"billing":"unknown"} |

## Timeline

- t+5.3 s run count_engineer_37ca9642dbfe437ba610fcdf7b7eb1b3 opened in the chat view
- t+12.8 s part 1 answered: that call carried 32002 input tokens; run {"calls":1,"input":32002,"standard":29442,"cacheRead":2560,"output":35,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.060374,"billing":"unknown"}
- t+20.9 s part 2 answered: that call carried 50165 input tokens; run {"calls":2,"input":82167,"standard":47607,"cacheRead":34560,"output":70,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.112914,"billing":"unknown"}
- t+27.4 s part 3 answered: that call carried 68326 input tokens; run {"calls":3,"input":150493,"standard":65885,"cacheRead":84608,"output":105,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.174704,"billing":"unknown"}
- t+33.9 s part 4 answered: that call carried 86488 input tokens; run {"calls":4,"input":236981,"standard":84149,"cacheRead":152832,"output":140,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.245554,"billing":"unknown"}
- t+44.1 s part 5 answered: that call carried 104650 input tokens; run {"calls":5,"input":341631,"standard":102399,"cacheRead":239232,"output":175,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.325464,"billing":"unknown"}
- t+50.6 s part 6 answered: that call carried 122814 input tokens; run {"calls":6,"input":464445,"standard":120637,"cacheRead":343808,"output":210,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.414438,"billing":"unknown"}
- t+69.5 s the message sent with Enter while the story was written (18.9 s after the request, 1523 characters of it shown)
- t+96.4 s after that turn: {"calls":8,"input":713970,"standard":124530,"cacheRead":589440,"output":9119,"unit":{"input":{"status":"single","pricePerMillion":2},"cacheRead":{"status":"single","pricePerMillion":0.5},"output":{"status":"single","pricePerMillion":6}},"cost":0.598494,"billing":"unknown"}

## Grok's own record of the session's turns (usage.json)

```text
{"turn":1,"modelCalls":1,"input":32002,"cacheRead":2560,"output":35}
{"turn":2,"modelCalls":1,"input":50165,"cacheRead":32000,"output":35}
{"turn":3,"modelCalls":1,"input":68326,"cacheRead":50048,"output":35}
{"turn":4,"modelCalls":1,"input":86488,"cacheRead":68224,"output":35}
{"turn":5,"modelCalls":1,"input":104650,"cacheRead":86400,"output":35}
{"turn":6,"modelCalls":1,"input":122814,"cacheRead":104576,"output":35}
{"turn":7,"modelCalls":1,"input":249525,"cacheRead":245632,"output":8909}
```

## Token tab (token-tab)

```text
Estimated cost
$0.60
Billing unknown
·
Input 714K
·
Output 9,119
·
Cache hit 82.6%
grok-4.7
·
Grok Build
·
Billing unknown
·
8 calls
Part
	Tokens	Per 1M	Est. cost
Uncached input	124,530	$2.00	$0.25
Cache hits	589,440	$0.50	$0.29
Output	9,119	$6.00	$0.05
Thinking	6,517		in output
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
agent: The user wants me to write a story of about 900 words about the lighthouse keeper of that harbour, without using any tools. The harbour log cycles through a roster of recurring characters. This appears to be a memory test. The log entries pair specific actions with recurring objects: a cracked lante
user: One more thing: what is 17 + 25? Finish the story first, then answer with the number.
agent: The lighthouse stood at the harbour’s edge, and from its gallery the keeper could see the north jetty, the clock tower, the east warehouse, and the salt marsh beyond. His name was never written in the harbour log. The harbour master recorded the tide gauge by the north jetty before the morning bell,
```

## Usage frames of the run (seconds after the case began)

```text
9.3 {"reports_model_call":false,"grok_named_modelCalls":null}
17.7 {"reports_model_call":false,"grok_named_modelCalls":null}
24.0 {"reports_model_call":false,"grok_named_modelCalls":null}
30.7 {"reports_model_call":false,"grok_named_modelCalls":null}
40.8 {"reports_model_call":false,"grok_named_modelCalls":null}
47.2 {"reports_model_call":false,"grok_named_modelCalls":null}
93.2 {"reports_model_call":false,"grok_named_modelCalls":null}
```

## Run stream frames (seconds after the case began)

```text
0.0 down AGENT_STATUS idle
0.1 down AGENT_STATUS idle
2.8 down AGENT_STATUS idle
6.7 up SEND_MESSAGE "Entry 1: The harbour master recorded the tide gauge by the north jetty before the morning "
6.7 down AGENT_STATUS initializing
6.7 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
6.7 down AGENT_STATUS running
6.7 down TURN_STARTED turn=…4c4b643018
9.3 down TURN_COMPLETED turn=…4c4b643018
9.3 down AGENT_STATUS idle
14.3 up SEND_MESSAGE "Entry 1001: The schoolteacher borrowed the winter blankets outside the bakery as the tide "
14.3 down AGENT_STATUS initializing
14.3 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
14.3 down AGENT_STATUS running
14.3 down TURN_STARTED turn=…1525baeeb5
17.7 down TURN_COMPLETED turn=…1525baeeb5
17.7 down AGENT_STATUS idle
22.3 up SEND_MESSAGE "Entry 2001: A travelling tinker packed two brass hinges near the chapel steps as the frost"
22.3 down AGENT_STATUS initializing
22.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
22.4 down AGENT_STATUS running
22.4 down TURN_STARTED turn=…898bbde193
24.0 down TURN_COMPLETED turn=…898bbde193
24.1 down AGENT_STATUS idle
28.9 up SEND_MESSAGE "Entry 3001: The pilot boat captain compared the herring barrels under the arches under a c"
28.9 down AGENT_STATUS initializing
28.9 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
28.9 down AGENT_STATUS running
28.9 down TURN_STARTED turn=…b5bcaf3498
30.7 down TURN_COMPLETED turn=…b5bcaf3498
30.7 down AGENT_STATUS idle
35.5 up SEND_MESSAGE "Entry 4001: Our archivist labelled a bundle of letters below the lighthouse when the ferry"
35.5 down AGENT_STATUS initializing
35.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
35.5 down AGENT_STATUS running
35.5 down TURN_STARTED turn=…11c7b944c1
40.8 down TURN_COMPLETED turn=…11c7b944c1
40.8 down AGENT_STATUS idle
45.5 up SEND_MESSAGE "Entry 5001: The lamp maker inspected the grain stores beside the salt marsh with the lamps"
45.5 down AGENT_STATUS initializing
45.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
45.5 down AGENT_STATUS running
45.5 down TURN_STARTED turn=…150e4bd3ee
47.2 down TURN_COMPLETED turn=…150e4bd3ee
47.2 down AGENT_STATUS idle
51.4 up SEND_MESSAGE "Without using any tool, write me a story of about 900 words about the lighthouse keeper of"
51.4 down AGENT_STATUS initializing
51.4 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"initializing","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count
51.4 down AGENT_STATUS running
51.4 down TURN_STARTED turn=…f708bc3694
69.5 up SEND_MESSAGE "One more thing: what is 17 + 25? Finish the story first, then answer with the number."
69.5 down AGENT_COMMAND_ACK SEND_MESSAGE accepted {"status":"running","background_tasks_running":0,"last_turn_failed":false,"recoverableBlock":null,"agent_id":"count_engi
93.2 down TURN_COMPLETED turn=…f708bc3694
93.2 down AGENT_STATUS idle
99.3 down AGENT_STATUS idle
```
