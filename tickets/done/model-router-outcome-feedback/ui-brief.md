# UI Brief — Model Routing page (autobyteus-314)

From the Solution Designer of autobyteus-314. This is the desired UI, proposed for the Product Team to design, test with the founder and specify.

- Data: `design-spec.md` § Data Contract (SR-003).
- Decisions: `requirements-doc.md` D-1' … D-12.
- Today's page:
  - code: `autobyteus-web/components/settings/model-routing/`; text: `autobyteus-web/localization/messages/{en,zh-CN}/modelRoutingSettings.ts`;
  - the founder's screenshot (pre-beta.4) is `evidence/ui/founder-model-routing-page-before-beta4.png`.
  - Since v1.5.18-beta.4 the Configuration tab also has an **Auto-approve** row under the router.

## What the founder wants (his words, 2026-12-16)

- "I want to have the statistics or the telemetry from the model routing, for example it failed, those kind of events stored … go to the model router page to look at … the decisions for the request and the decisions it made."
- "every failure should be recorded, every decision should also be recorded … then we could actually even look at the statistics on the model routing page."
- Usage the node cannot tell is shown as "not reported" or "unknown", never guessed.

## Users and moments

- **The founder, checking afterwards** (desktop, sometimes phone). Typical questions:
  - "Why did my writer switch to Grok?"
  - "Is the router working?"
  - "How often does it fail, and why?"
  - "Do I usually take its proposals?"
- **The founder, setting up or changing the router**: choosing its model, turning auto-approve on or off, talking to it.

## Proposed UI

### 1. Status strip (top of the page, all tabs)

Today it shows the live-read problems: blocked, signed out, model missing, could not be read. Add the router's last failed request:

> ⚠ The Model Router's last request failed: You've hit your limit · resets 6pm. · 10:01 · **See request**

- **See request** opens that row in Decisions.
- It disappears after the next request the router answers, or when the router's model is changed.
- A live-read problem replaces it: for example "claude-fable-5-2 Claude Agent SDK is blocked until 18:00 (Weekly · Fable)".

### 2. Decisions tab: one list of every router request

Today the list holds only delegation starts, grouped by Task. Proposed: one chronological list, newest first, of both kinds of request.

**Filters:**
- kind: All · Delegation · Usage limit;
- outcome: All · Answered · Failed · Cancelled;
- period.

**Only the router's work (the founder, 2026-12-16):** "what has been requested? What is answered? What model is being proposed? That's it." One row per router request. Nothing that happened after the answer is shown: no "you took it", "switched", "you chose …", "switch failed", "used agent history", and no "not routed" rows (no request was made).

**A row (collapsed):**
- icon: ✓ answered · ⚠ failed · ⊖ cancelled;
- who asked and why: "writer · Opus limit" / "release checker · autobyteus-31";
- answered: "→ ■ gpt-5.5" (several agents: the models, comma-separated);
- failed: "router failed: no answer"; cancelled: "cancelled: routing turned off";
- the time.

**Expanded:**
- each proposal: agent, runtime, model, settings and the router's one-sentence reason;
- on failure: the detail, one line, only when the record has one;
- one link: **Router conversation**.

**No task kind, no "View decision" (the founder, 2026-12-16, D-21; D-22):** the proposal line has no task kind, and run Settings lose the task-kind tag and the "View decision" link (its target, the decision log, is removed). Run Settings keep "Model Router" and the router's reason.

**Failure codes in words** (en; zh-CN alike):

| Code | Words |
| --- | --- |
| `NOT_ACTIVE` | The router could not be used: \<reason\> |
| `START_FAILED` | The router could not start |
| `BUSY` | The router was busy with another request |
| `TIME_LIMIT` | No answer within the time limit |
| `TURN_FAILED` | The router's turn failed: \<message\> |
| `NOT_TAKEN` | The router did not take the request |
| `STOPPED` | The router stopped |

`Cancelled` means the need ended: the turn closed, routing was turned off, or the router was changed. Show it as neutral grey, not as a failure.

### 3. Overview tab: REMOVED (the founder, 2026-12-16, D-18)

The founder: "I think let's remove this functionality." No Overview tab and no period statistics; the page keeps Configuration, Decisions and Runtimes. The text below is the withdrawn proposal, kept for the record.


Keep today's "Who chose the launches" tiles and "By task kind". Add a **Router** section for the period:

- **Tiles:**
  - requests (with the split delegation / usage limit);
  - answered %;
  - failed (count);
  - median answer time.
- **Why it failed:** a bar per failure code, with counts.
- **Proposals at usage limits:**
  - taken / changed by you / switched by itself;
  - switch outcome: switched / failed.
- **Per router model**, when the router's model changed within the period: answered % and median time per model, so the founder can compare, e.g., Fable with Sonnet 5.5.

Today "By task kind" counts delegations only. It should include usage-limit proposals too.

### 4. Configuration tab

- **Changing the router's model:**
  - while the change applies, the selector shows "Switching the router to \<model\>…";
  - then the status strip clears;
  - if a request was open, it is cancelled; Decisions shows it as cancelled.
- **Talk to the router:** unchanged.
- **The Model Routing switch:** unchanged in 314. The founder asked about it; it stays, on by default, and pauses routing while keeping the router set up.

### 5. Runtimes tab: usage words (D-11)

- **Remove** any "exhausted until …" mark: the node no longer remembers failures.
- **Keep two words, each with one meaning:**
  - **"not reported"**: the runtime or provider does not give it, e.g. Grok on a free plan: "Billing period · remaining not reported · resets 1 Jan".
  - **"unknown: \<reason\>"**: AutoByteus asked and it failed just now (timed out, sign-in check failed).
- Only "blocked until …" marks a model unusable.

A one-line legend under the list is welcome: "Not reported: the provider does not give this. Unknown: it could not be read just now."

### 6. The failed turn's card: the router's progress, live (the founder, 2026-12-16, D-23)

The founder: "when the turn failed … the front end will show the card. Because the model router is starting to work … you first send one event … then you send back and send another event … if model router failed, you still can send the event."

When a turn fails on a usage limit while Model Routing is on (auto-approve off), the card shows the router's progress **by itself**. Nothing has to be opened, and nothing polls. The server sends each change as an event.

| State (event) | The card shows | "Switch model" preselects |
| --- | --- | --- |
| Choosing | "Router is choosing a model…" (no time shown, per the approved Product spec) | The agent's usual model (history), meanwhile |
| Answered | "Router suggests ■ grok-5", plus its one-sentence reason | The router's pick |
| Failed | "Router failed: no answer" (the page's short words), plus the detail on one line when there is one | The usual model; the card says which |
| No router state (routing off, or the server restarted) | The card as today, with no router line | The usual model |

- Continue and Switch model work in every state. The person never has to wait for the router.
- A reload or a second screen shows the current state at once, then follows the events.
- Team and Org members' cards behave the same. Applications' own pickers are unchanged.
- Words are short and scannable, the same failure words as Decisions (§ 2).

## Constraints

- Desktop and phone (the mobile shell), English and Chinese (zh-CN), using the existing settings page components and style.
- Uses only the data in the contract. If the design needs another fact, name it, and the Solution Designer adds it to the contract.
- No credentials, keys or raw error payloads on screen. Messages are the runtime's text as the run already shows it, cut to 300 characters.
- Empty states:
  - no requests yet;
  - Model Routing off;
  - router not set.

## Expected result

An approved UI/UX specification with a runnable UI reference covering:
- the status strip;
- the Decisions tab, collapsed and expanded rows: answered, failed, cancelled, both kinds;
- the Configuration "switching" state;
- the Runtimes tab words.

Desktop and phone, en and zh-CN. The founder approves it. Return it to the Solution Designer of autobyteus-314 to build it into the design.

## Wording: short and scannable (the founder, 2026-12-16; this overrides the wording above)

The founder: "Can you please simplify the text a little bit? Are you imagining people were reading the complete text? Of course not." People scan. Every line has a few words, the key fact first; detail only when a row is opened.

| Place | Today | Short |
| --- | --- | --- |
| Model Routing switch | "On: the Model Router chooses the runtime and model for delegated agents that have no usable default, and proposes where a run continues when its runtime reaches its usage limit. Off: neither; …" | "The router picks a model when an agent has none, or hits its limit." |
| Auto-approve | "On: at a usage limit, a run switches to the router's proposal by itself. Off: the proposal waits on the failed turn's card for you. An application's run always waits for you." | "Switch to the router's pick without asking you." |
| Time limit | "Time the Model Router may take (minutes) · Applies to new requests. A delegation may have a shorter time limit." | "Router time limit (minutes)" |
| Status strip | "The Model Router's last request failed: the router's turn failed. The model is overloaded. Try again in a moment. · Today, 10:31 AM · See request" | "⚠ Router failed: model overloaded · 10:31 · See" (detail cut to one line; full text in the opened row) |
| Decisions row, closed | Several labeled pieces | "writer · Opus limit → Codex gpt-… · you chose" (a ⚠ when the router failed) |
| Decisions row, open | "Asked / Failed / Instead / Then / Router" blocks | Four short lines: "Opus hit its limit" · "Router failed: model overloaded (4 s)" · "Offered: Codex gpt-… (writer's most used)" · "You took it · switched" |

Failure words are as short: "timed out", "busy", "no answer", "failed: <detail>", "couldn't start", "stopped", "not available: <reason>"; cancelled: "Routing turned off", "Router changed", "No longer needed".
