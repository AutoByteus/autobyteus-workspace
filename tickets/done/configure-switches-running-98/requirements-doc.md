# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-017` (requirements unchanged since SR-016)
- Package identifier: `configure-switches-running-98`
- Request / ticket: autobyteus-98, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-26
- Approved by and reference: the user, 2026-12-26, in the Solution Designer's conversation, answering DEC-001 to DEC-003. His words: "when I click the bot [...] the chat component has the wrong [runtime] and the model. And that area should automatically reflect the saved one [...] it will be a platform notice that [...] [runtime] switch [...] If we had picked another model by hand in the chat, it should also switch [...] to make it more consistent, I think we need to make the application also synchronize that to the application configuration." Read back to him the same day as: yes to all three recommendations, plus that a pick in the chat is saved in Configure. DEC-007 to DEC-009 follow from it and are the Solution Designer's. **DEC-001 was decided anew by the user, 2026-12-27**, same conversation: "I wouldn't wait for the agent to finish using the current model. I would do it similarly, like how they stop it and do the switch and then do the handoff [...] the agent might work for two hours in a row." "the standard approach is to stop it and do the handover [...] the handover message was asking the agents. If you have any background task, then you should check whether it's running or not [...] it will be much simpler." "let's use the standard behavior and also the platform notice message [...] was already quite helpful for the agents." **DEC-011 was decided anew by the user, 2026-12-27:** "let's use the same behavior as the origin personal branch. Because I don't want that if the new model cannot start, you switch to the old one." and "This is a standard behavior, okay? You should write in a certain document [...] you introduce, okay, if the [runtime] has no limits and then it's switched back automatically, that's what you defined. I never defined this, and that's the complexity you think you introduced."
- Exact approved requirements baseline: this document, SR-002; SR-016 removes what the platform's standard switch does not have: the way back to the old model (DEC-011) and the stored switch that is tried again later (DEC-021; UC-007, REQ-008, AC-007, AC-018, AC-019 withdrawn); SR-014 changes what happens to a working agent (UC-003, UC-007, REQ-003, REQ-005, REQ-006, REQ-008; DEC-001, DEC-016, DEC-019); SR-004 to SR-013 make the rest precise within that direction (UC-007, UC-009, REQ-002, REQ-003, REQ-006, REQ-007, REQ-008, REQ-009, REQ-011; DEC-009 to DEC-018), the user informed
- Behavior-defining supplements: `None`

## Problem And Desired Outcome

- Problem: saving another runtime or model in an application's Configure changes only what new conversations start with. A conversation that already exists goes on with its old model until it is switched by hand in its chat, for a team one member at a time.
- Desired outcome (the user, 2026-12-26): after he saves, the application's existing agents and agent teams do a runtime switch to the saved runtime and model and continue their conversations, as a runtime switch does elsewhere in AutoByteus.
- Also (the user, 2026-12-26): a model picked in a chat is saved in Configure, so that Configure and the chats never disagree.
- The rule in one line: an application's agent, or a member of its team, has one runtime and model; it can be changed in Configure or in a chat, and all its conversations follow.
- Success: in a test AutoByteus, for a single agent and for a team, the next answer in an existing conversation comes from the newly saved runtime and model, in the same conversation, with what was said before known to it.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A person saves another runtime, model or model setting for an application's agent; its conversations are not working | Save -> every existing conversation of that agent is switched -> its chat shows the new model -> the next message is answered by it, in the same conversation | UC-006 | Changed | Reaches new conversations only (autobyteus-86, C2, C3) | As in the steps | Supported Normal Scenario: the user's report |
| UC-002 | User | The same for a team: its shared runtime and model, or those of single members | Every member whose runtime, model or setting this Save changed is switched, in every existing conversation of that team; the others stay | UC-006 | Changed | As UC-001 | As in the steps | Supported Normal Scenario: the user names agent teams |
| UC-003 | User | He saves while an agent is working, in a turn or with a command in the background | It is stopped, switched and handed over, and goes on with its work by itself on the new model | UC-006 | New | The agent keeps its model for good | As in the steps | Supported Normal Scenario: applications' agents work in the background, for hours at times |
| UC-004 | User | He saves; one conversation had been put on another model by hand in its chat | It switches too | — | New | The pick stays (autobyteus-844 REQ-010) | As in the steps | Supported Normal Scenario: the picker is in the chat's header |
| UC-005 | User | "Reset to defaults" in Configure, while the saved choice differs from the application's own | As UC-001 to UC-004, to the application's own runtime and model | UC-006 | Changed | New conversations only | As in the steps | Supported Normal Scenario: the button is Configure's |
| UC-006 | User | (a) The switch is refused before anything is changed (for example the model is not offered now), or its save fails. (b) It is saved, but the new runtime does not start (for example its program is missing) | (a) The conversation keeps its old model; an agent already stopped for it goes on by itself. (b) The conversation stays on the new model, its agent stopped; nothing goes back. The next message tries the start again and shows the reason in the chat if it fails; picking or saving another model puts it right. Configure says how many and why, for (a) and (b); the others are switched | — | New | On `origin/personal` a start that fails shows its error with the next message, and the run stays on the saved model | As in the steps | Supported: a refused switch exists today (844 UC-006) |
| UC-007 | System | *Withdrawn (SR-016): no switch waits any more, so none has to survive a restart or an update* | — | — | Withdrawn | — | — | DEC-021 |
| UC-008 | User | An existing conversation nobody has spoken in yet (the application opened it with its chat) | Its first message runs on the newly saved model | — | Changed | Stays on the old model (autobyteus-86, FU-002; read, not reproduced) | As in the steps | Supported Normal Scenario: open the chat, then Configure |
| UC-009 | User | He picks another model in a chat: at its top, or with "Switch and continue" after a failed answer | This conversation switches at once; picking the old model again is one more switch (DEC-014); the pick is saved in Configure for that agent or team member; the agent's other conversations follow as after a Save | The pick is refused or the agent is working: nothing changes, Configure included | Changed | autobyteus-86, C4; Configure is not changed (844 REQ-010) | As in the steps | Supported Normal Scenario: the user, 2026-12-26 |
| UC-010 | User | He saves only another folder | New conversations use it; existing ones keep theirs and are not switched | — | Passing through | autobyteus-86, API-10 | Same as current | Supported Normal Scenario |
| UC-011 | User | He saves the application's own Settings fields | As today | — | Passing through | autobyteus-86, UC-003 | Same as current | Supported Normal Scenario |
| UC-012 | Contract | An application that is already installed, built with an older SDK | Its conversations are switched too, and its chat goes on working; the application gets no end of a run it did not ask for | — | Preserved | — | As in the steps | autobyteus-844 QR-001 |
| UC-013 | User, system | A single agent's conversation nobody has spoken in is started again: by a switch, by an application, or after a restart of AutoByteus. In every chat, not only an application's | It starts like a new one; its first message is answered | The start itself fails: as today | Changed | With AutoByteus's own runtime the start fails; with Codex the empty chat says that its saved session was lost, and the agent is told to read an empty journal | As in the steps | Supported Normal Scenario: open a chat, write nothing, then Save or restart. Reproduced: `evidence/IMP-01-unspoken-conversation.md` |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| After the update, conversations that already differ from Configure are aligned without a Save | Technically possible | Nobody saved anything, and a pick by hand cannot be told from an old conversation | DEC-006 |
| AutoByteus itself switches a conversation after a usage limit (Model Routing) | Not a person's choice | It stays that conversation's; Configure is not changed (DEC-008) | GLOSSARY, automatic runtime switch |
| An update of the application brings another default model | Unsupported here | No Save by the user | — |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-009 and UC-013: what saving an agent's or team's runtime, model and model settings in Configure does to the application's existing conversations, and what Configure says about it (computer and phone, English and Simplified Chinese), and saving a chat's pick in Configure.

### Out Of Scope

- The folder of existing conversations. The chat's model picker and how long it looks (autobyteus-86, FU-001). The run page's locked configuration (FU-003).
- Agents an application's agent has delegated work to. Runs that belong to no application.
- Any private application's code.

### Non-Goals

- A list of conversations to choose from. Choosing the model by itself.

### Preserved Behavior Boundary

UC-010 to UC-012. New conversations start on Configure's values. A pick in a chat is refused while that chat's agent works (the person presses Stop first, as everywhere in AutoByteus), and a pick, or a switch of an agent at rest, sends nothing to the agent, as in autobyteus-844. An agent that a Save stopped at its work is told to go on (REQ-003). autobyteus-844 REQ-010 and its AC-013 are replaced: a pick now changes Configure. So is, for a live agent, its rule that a pick taken back before the next message leaves no trace (UC-013, "Pending switch"; DEC-014).

### Prerequisites

`None`

### Review Authority

- Every blocking finding must cite an approved requirement, acceptance criterion, or use-case ID that it protects.
- A finding that would introduce new product behavior is a `Requirement Gap`; an adjacent concern is a follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A Save that changes the runtime, model or model settings of an application's agent switches every existing conversation of that agent to them, the ones at rest included. Nothing is sent to an agent at rest; the conversation, its history and its folder stay, and the new model continues from what was done before. | UC-001, UC-005, UC-008 | Must | The user's request | The switch of one conversation exists (`switchModel`, 844) | Task, DEC-004 |
| REQ-002 | For a team this holds for each member whose runtime, model or settings the Save changed. Other members keep working and keep their model. A member that an update of the application has added or replaced, and that a stopped conversation does not have yet, joins on its own default, as today (FU-010). | UC-002, UC-005 | Must | The user names teams | A member's switch in a live team exists (844) | Task, DEC-004 |
| REQ-003 | An agent that is working when the Save comes is stopped at once, switched, and goes on with its work by itself on the new model. It gets the platform's hand-over message, as with every runtime switch, and is told that it was stopped, that its turn did not finish, and that it must check the background tasks it still needs. When only the model or its settings change within the same runtime, its session goes on, without a hand-over, and it is told the same. A command it runs in the background is work too, as far as its runtime says so; it ends with the stop. In a team this holds for each member the Save changed; the others, working or not, are not touched. | UC-003 | Must | The work can take hours; he wants the saved model now | The platform stops and continues agents this way after an account change (autobyteus-498, 959) | DEC-001, DEC-016, DEC-019 |
| REQ-004 | The Save also switches a conversation whose model was picked by hand in its chat. A pick made after the Save counts. | UC-004, UC-009 | Must | The last choice counts | — | DEC-002 |
| REQ-005 | Save switches without a question. Above the agents and teams Configure always says: **"New conversations start with the runtime, model and folder set here. When you save another runtime or model, the conversations you already have switch to it and continue; an agent that is working is stopped and goes on with the new one. A model you pick in a chat is saved here too. Existing conversations keep their folder."** Chinese: **"新对话使用此处设置的运行时、模型和文件夹。保存其他运行时或模型后，已有的对话会切换过去并继续；正在工作的智能体会先停止，然后用新的设置继续工作。在聊天中选择的模型也会保存到这里。已有的对话保留各自的文件夹。"** It replaces autobyteus-86's sentence. | UC-001 to UC-004, UC-009, UC-010 | Must | autobyteus-86: he must be able to tell | — | DEC-003 |
| REQ-006 | After Save, Configure says what happened: how many conversations switched; how many switched but could not start their new runtime, with the reason; and how many could not switch, with the reason. The second stay on the new model, stopped; their next message tries the start again. The third keep their old model; the person can choose the model in their chat. Nothing is tried again by itself. With no existing conversation it says "Saved." as today. A live agent counts as switched when its new runtime has started. A conversation that is stopped, and a team member at rest, start it with their next message; if it does not start then, the chat shows the reason. | UC-001 to UC-003, UC-006 | Must | A failure must not be silent | — | DEC-003, DEC-005, DEC-011, DEC-021 |
| REQ-007 | The chat's header shows the new model once the conversation is switched, also in a chat that is open at the time, which goes on showing the conversation live. That holds after a failed answer too, also when the chat was opened after it. An open chat whose conversation had been stopped shows it with its next message or when it is opened again. After a pick in a single agent's chat the chat follows on as well, in applications built with the SDK of this ticket; in one built with an older SDK it follows again from the next message or when it is opened again (DEC-015). The row "Agent runtime changed" shows in the chat as elsewhere in AutoByteus: for a team member with its next message. | UC-001, UC-002, UC-012 | Must | "still shows the old model" was his report | The released chat reads its page again at a turn's end and stays connected | DEC-009, DEC-010 |
| REQ-008 | *Withdrawn (SR-016).* | — | — | Nothing waits any more | — | DEC-021 |
| REQ-010 | A model picked in a chat (UC-009) is saved in Configure for that agent, or for that member of the team, with its model settings; the folder and the other members' choices stay. The agent's other conversations then follow as after a Save. The person sees the pick's result as soon as his conversation is switched. | UC-009 | Must | "to make it more consistent" | The pick and the Save both exist | The user, 2026-12-26; DEC-007, DEC-008 |
| REQ-009 | An installed application needs no update, and its backend is not told that a run ended, also not by a pick in the chat, except when the new runtime does not start: then the run has ended, and is told like any other end. A run that had failed counts as attached again once it is switched. | UC-012 | Must | An application can take that for the end of its work | An account change replaces a live run without it (autobyteus-498) | — |
| REQ-011 | A single agent's conversation nobody has spoken in, when it is started again for any reason, starts like a new one, on the runtime and model saved last: no line about a lost session or a changed model, no hand-over, and its first message is answered. That holds for another model and for another runtime. A conversation whose history can't be read is not taken for an empty one. | UC-008, UC-013 | Must | UC-008 fails without it | Members of a team start this way already; tried with a fix (`evidence/IMP-01-unspoken-conversation.md`) | DEC-013 |

## Acceptance Criteria

| AC ID | Related REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Failure Outcome Excluded | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-014 | REQ-007, REQ-009 | UC-001, UC-012 | As AC-001, chat open, nothing sent after the Save; then the application's backend gives the agent work | The open chat shows that turn live | A chat that looks dead after a Save | As AC-001 |
| AC-017 | REQ-007, REQ-009 | UC-009, UC-012 | Pick another model in a single agent's open chat (the agent at rest), send nothing; then the application gives the agent work, and Configure saves another model. Once in an application built with this ticket's SDK, once with the released one | With this SDK the open chat shows the work live and names the saved model. With the released one it does so from the next message or when it is opened again; sending works as before. The new SDK's chat also works on an AutoByteus from before this ticket | An error in either; a lost message | As AC-001; the older AutoByteus as a component test |
| AC-015 | REQ-001, REQ-007 | UC-001 | As AC-001, but the agent's last turn had failed; once with the chat open since before, once opened after the failure | As AC-001 | The old model stays in the header; the message is refused | As AC-001 |
| AC-001 | REQ-001, REQ-007 | UC-001 | Test AutoByteus, invented application, a conversation on runtime A; save runtime B; send a message | The open chat's header names B's model without a reload; the answer comes from B, in the same conversation, with the hand-over; "Agent runtime changed" is in the chat | A new conversation; the old model answers | Real node, web app and Chrome, two scripted runtimes |
| AC-002 | REQ-002 | UC-002 | A team of two; save another runtime for one member, then for the whole team | First only that member's next answer is on it, then both | The other member restarted or switched | As AC-001 |
| AC-003 | REQ-003 | UC-003 | Save another runtime while an agent is in a long turn, nobody writes anything afterwards; the same with another model of the same runtime | The turn ends as stopped within seconds. The agent starts a new turn by itself, on the new model, in the same conversation, with the hand-over (another runtime) and the notice; the header names the new model while it works. Configure counts the conversation as switched | It finishes on the old model; it stays stopped until somebody writes; the application is told an end of the run | As AC-001, with a turn held open |
| AC-020 | REQ-003 | UC-003 | A team: A and B work, C is at rest; save another model for A and C | A is stopped, switched and goes on by itself. C is switched and gets no message. B's turn is not interrupted. Configure counts one conversation, switched | B stopped; C set to work; A left stopped | As AC-001 |
| AC-021 | REQ-003 | UC-003 | The agent's turn has ended, a command it started still runs in the background (a runtime that reports it, and Codex); Save | The command ends. The agent starts a turn by itself on the new model and is told to check its background tasks | A command that ends without the agent being told | As AC-001; Codex scripted, live if its limit allows |
| AC-004 | REQ-004 | UC-004, UC-009 | Pick C by hand, then save B; then pick C again | C, then B, then C, and Configure shows the same each time; in an application built with this ticket's SDK the open chat names each without a reload | — | As AC-001 |
| AC-019 | *Withdrawn (SR-016)* | — | — | — | — | — |
| AC-005 | REQ-001, REQ-002 | UC-010 | Save only another folder | No conversation switches or restarts | — | As AC-001 |
| AC-006 | REQ-006 | UC-006 | One of two conversations cannot be switched: refused before the stop, or its save fails after it | The other is switched; Configure names one failure with its reason; the failed one still answers on its old model, also after a restart; choosing the model in its chat switches it. If it had been stopped at work, it goes on by itself | A silent failure; a lost conversation | Service test and one rendered page |
| AC-023 | REQ-006, REQ-009 | UC-006 | Save a runtime that does not start, and another model of the same runtime that does not start; the agent at rest, and at work. The same for a member at work. Then a message; then save a usable model and send another | Nothing goes back: the conversation is on the saved launch, its agent stopped. Configure says that it switched but could not start, with the reason. The message shows the reason in the chat. After the usable model is saved, the next message is answered by it, in the same conversation | The old model starts again; a conversation that can't be used any more; "switched" without a word on the start | Service tests; one on a real node |
| AC-018 | *Withdrawn (SR-016)* | — | — | — | — | — |
| AC-007 | *Withdrawn (SR-016)* | — | — | — | — | — |
| AC-008 | REQ-001 | UC-008 | Open the chat, send nothing, save B, send the first message | B answers | — | As AC-001 |
| AC-009 | REQ-009 | UC-012 | An application built with the released SDK, whose backend records the run events it is told | It is told no end of the run; its chat sends and receives afterwards | — | As AC-001 |
| AC-010 | REQ-005, REQ-006 | UC-001 | Configure on the application page, in the entered application and on the phone, in both languages | The texts of REQ-005 and REQ-006 | autobyteus-86's sentence remains anywhere | Component tests and rendered pages |
| AC-012 | REQ-010 | UC-009 | Two conversations of one agent; pick another model in one. The same for a member of a team of two. | Configure shows the pick (for the team: for that member only) with the folder unchanged; the other conversation answers on it too; a new conversation starts on it. For the team the same holds while another member's model can't be used just now, except that a new conversation starts only when every member's model can be used, as today | Configure still shows the old model; the other member switched | As AC-001 |
| AC-013 | REQ-010 | UC-009 | A pick that is refused, also because that chat's agent works | Configure and the other conversations are unchanged; the working agent is not stopped | — | Service test |
| AC-022 | REQ-010, REQ-003 | UC-009 | Two conversations of one agent, the second working; pick another model in the first | The second is stopped, switched and goes on by itself, as after a Save | — | Service test |
| AC-016 | REQ-011 | UC-008, UC-013 | Nobody has spoken: (a) an application reopens it; (b) Save of another model of the same runtime, and of another runtime; (c) Save of a runtime that does not start, then of one that does; then the first message. AutoByteus's own runtime and one with sessions of its own | It is answered: (a) as before, (b) by the new model, (c) by the one saved last; the chat has no line about a lost session or a changed model and the agent gets no hand-over | A refused message; "The saved … session of this run was no longer available" | As AC-001 |
| AC-011 | REQ-001 | UC-005 | "Reset to defaults" after AC-001 | The conversation answers on the application's own model | — | As AC-001 |

## Delivery Conditions (from the Task)

- Test-owned instances and invented data only; the user's running AutoByteus is not touched. The repository is public: no private application's name, text or picture in it.
- Order: autobyteus-97 (application tools after an error) and autobyteus-87 (updated instructions and members) are merged; this ticket builds on both. The merge checks for this ticket are in 87's `design-spec.md`, Risks.
- Merge into `origin/personal`: newest `origin/personal` first, then the overlap with the Mac's autobyteus-959 checked (hand-over notice files, `restart-resume/run-waker.ts`, `backends/shared/conversation-account.ts`).
- After the merge an AutoByteus **beta** is released as `RELEASE.md` says, and the application SDK too if it changed.
- The SDK changes (DEC-015): `0.7.1` is released after an AutoByteus beta that carries it, as `RELEASE.md` says (Application SDK packages); it also carries autobyteus-87's SDK additions, merged and not published yet, so the notes name both. The ticket is done when both are out; the release conditions below apply to both.
- **Releases** (Project Task Manager, 2026-12-27; his release hold of 2026-12-26 is over): after the merge an AutoByteus beta, then the application SDK (planned 0.7.1, with autobyteus-87's additions) as `RELEASE.md` says. No stable. Tell `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`) just before each tag, so that two releases do not collide; go on unless he says that one is in progress.
- No hold is in force: v1.5.22-beta.1 is tagged (`097c173c09`, Project Task Manager, 2026-12-27). The newest `origin/personal` is taken in first.
- **A new AutoByteus beta is released for this ticket** (the user, 2026-12-27): "We need to release [a] new beta for this ticket write in the requirement"; and: "also waive for codex". He was asked because this computer's Codex account has no usage left until 2027-01-02 23:33. So the Codex rows of the release smoke check (`RELEASE.md`) are waived for this beta only: every other row must pass, and the delivery report and the release notes name the waiver. SDK 0.7.1 follows the beta.
- Clean up; follow-ups recorded; the Project Task Manager told.

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`, texts at the places autobyteus-86 used and at "Saved."; no new control.

## Data Continuity And Acceptable Loss

- Persisted data affected: `Yes`. No new record. A Save cuts off a working agent's step in hand and its background commands (DEC-001, DEC-016), and in one case a message not started yet (DEC-020). No conversation, history or folder is lost or rewritten.

## Assumptions

`None`

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | An agent is working when he saves | Its work can take long | A: it finishes, then it switches. B: it is stopped at once and goes on on the new model | **B.** It is the platform's own way: stop, switch, hand over. The new model has the saved history and goes on from it; only the step in hand is cut off. A (his first answer) would keep a long job on the old model for hours. | User | Decided: **B** (the user, 2026-12-27); replaces A of 2026-12-26 |
| DEC-002 | A conversation has a model picked by hand | It is overridden or stays behind | A: Save switches it too. B: it keeps the pick | **A.** One rule: the last choice counts. With B an old pick would look like the fault he reported. | User | Decided: A (the user, 2026-12-26) |
| DEC-003 | Does it just switch, or say first what will be switched? | One more step at each Save | A: just switch; Configure says beforehand what Save does and afterwards what it did. B: a question with a list before each Save | **A.** He asked for "switches automatically"; nothing is lost by a switch, and saving the old model again undoes it. | User | Decided: A (the user, 2026-12-26) |
| DEC-004 | Which conversations and which changes? | — | Only live ones / all | All, also those at rest: a person continuing one expects the saved model. Only agents and members whose runtime, model or model settings this Save changed; "Reset to defaults" counts as a Save. | Solution Designer | Decided |
| DEC-005 | A conversation that cannot be switched | — | Undo the Save / keep it | The Save stays and the conversation goes on with its old model, because its switch was never saved; Configure says so. A runtime that does not start: DEC-011. | Solution Designer | Decided |
| DEC-006 | Conversations that already differ when the update arrives | He has such a one | Align at the update / leave | Leave: nothing was saved, and picks by hand would be lost. He picks the model in its chat once; from then on both agree. | Solution Designer | Decided, user informed |
| DEC-007 | A pick in a chat is saved in Configure: also for the agent's other conversations? | Otherwise Configure would show a model that those conversations do not run on | Only Configure and new conversations / the others too | The others too: the same rule as a Save. It is what makes the two always agree. | Solution Designer, within the user's direction | Decided, user informed |
| DEC-008 | Which picks? | — | — | Every pick of a person in the application's chat, "Switch and continue" included; not a switch AutoByteus makes itself after a usage limit. A conversation whose agent Configure does not list keeps its pick to itself. | Solution Designer | Decided |
| DEC-009 | An open chat in an application built with today's SDK | Its header is read again only at certain moments | Change the SDK, so every application has to be rebuilt / let AutoByteus make the open chat read again | The second: it reaches the applications he has now. The chat stays connected; the earlier gap (a team that is still working) is gone. | Solution Designer | Decided, user informed |
| DEC-010 | An open chat whose conversation had been stopped (an application may stop a quiet agent), or that was opened after its agent's program had died | It has no connection, so nothing can tell it | Change the SDK / leave | Leave: the next message is on the new model, and the header changes with it. The next SDK can do it (FU-001). | Solution Designer | Decided, user informed |
| DEC-011 | The new runtime does not start | It shows only at the start, for example when its program is missing; by then the old one is stopped | A: go back to the old model. B: stay on the new one and show the error, as `origin/personal` | **B,** the user's decision against A. Confirmed the same day: "When you stop, switch, and hand off. That's it. [...] If that new model has token limits, follow the standard behavior the platform already defined." One behavior for the whole platform, and he saved this model. Configure names the failed start, because one Save can stop several agents that nobody watches. A stopped conversation, and a team member at rest, is not started for a Save; it starts with its next message, as today. | User | Decided: **B** (the user, 2026-12-27); replaces A of SR-004 |
| DEC-012 | Does a conversation whose last answer failed read as ended? | A chat opened after the failure connects only if not, and only then shows the new model by itself | As today / not while it can go on | Not ended: a message is taken without a reopen, as the public contract says of `ended`. autobyteus-97 kept today's answer (its UC-006); this ticket changes it afterwards. | Solution Designer | Decided |
| DEC-013 | A conversation nobody has spoken in: how is it started again? | Without an answer UC-008 fails: a failed start leaves a dead conversation, or the empty chat shows a line about a lost session | A: every single agent's conversation starts like a new one. B: only an application's | **A.** Nothing was said, so nothing can be lost; members of a team, and agents after an account change, already start this way. With B the same fault stays in the other chats, and there are two rules. | Solution Designer | Decided, user informed |
| DEC-014 | A live agent is switched twice, or switched and set back, with no message between | Until now a pick waited for the next message, so one taken back left no trace. Now the new runtime starts at once | A: each is a switch of its own. One that starts a new session (another runtime; on AutoByteus's own runtime also a smaller model) writes its "Agent runtime changed" row, and the next message carries the hand-over. Any other change of model or thinking level goes on in the same session, with no row, as today. B: remember the session that was left and resume it | **A.** The user wants the switch when he saves: stop, switch, start. Each row is true, and the hand-over names the last journal that holds work, so nothing done is lost; only the old session's own memory of details is. B needs new stored state and a second way through the switch for a change of mind. A stopped conversation and a team member still start with the next message, and there a pick taken back leaves no trace, as before. | Solution Designer | Decided, user informed |
| DEC-015 | After a pick in a single agent's chat, the released chat closes its own connection and shows nothing until the next message | The server cannot reach a closed chat; before this ticket a pick ended the run, so closing was right | A: the SDK's chat connects again after a pick; applications get it when they are rebuilt. B: leave it for all | **A,** with the exception stated for applications not rebuilt. A chat that misses its agent's work looks broken, and the change is a few lines. The Task foresees an SDK release when the SDK changes. Nothing is lost in the exception: the stored conversation and Configure are right. | Solution Designer | Decided, user informed |
| DEC-016 | An agent has ended its turn, but a command it started still runs in the background | Switching ends the command | Wait for it / switch and tell the agent | Switch and tell the agent, as the user says of the hand-over message (DEC-001). Codex is asked for up to a second, because it does not report by itself. No answer, or a runtime that can't be asked (Grok Build, DeepSeek Harness): the agent counts as at rest and is not told at once. After a change to another runtime the hand-over tells it with the next message; after a change within its runtime, which has no hand-over (REQ-003), nobody does, as after an account change today (FU-016). Replaces the waiting of SR-010. An application's idle shutdown and a pick in the chat itself stay as today (FU-007). | User (DEC-001); the details Solution Designer | Decided |
| DEC-017 | A conversation nobody has spoken in is switched to another model or runtime: hand-over and a line in the empty chat? | REQ-011 said no, the design allowed it for another runtime | Never / only for another runtime | Never: there is no work to take over. The header shows the new model. It holds for every single agent's chat, as DEC-013. | Solution Designer | Decided, user informed |
| DEC-018 | A Save after an update, for a team member that a stopped conversation does not have yet | *Replaced by DEC-021:* it needed the stored switch. The member joins on its own default, as today; making it start on Configure's model is one rule for every joining member and a ticket of its own (FU-010) | — | — | Solution Designer | Withdrawn |
| DEC-019 | What sets a stopped agent to work again, and what does it read? | The hand-over message travels with an agent's next input; without one a stopped agent stays silent | A: nobody; it waits for the next message. B: the platform sends it a short notice, as after an account change | **B,** in the words the platform already uses there; the hand-over message is unchanged. The notice is for the agent: an application's chat does not show it, only the stopped turn, "Agent runtime changed" and the agent's work. An agent at rest gets none: there is nothing to go on with | Solution Designer, within the user's direction | Decided, user informed |
| DEC-021 | A switch that could not be done: remember it and try again? | It came with the waiting of SR-004 and stayed after SR-014 | A: store it and try again at the next message, at a restart, after an update. B: say so; the person chooses again | **B,** as the platform's standard switch, which knows no such record. The case is rare, because Configure checks the model before it saves. A needs a table, three triggers and rules for updated teams | Solution Designer, within the user's direction ("standard behavior") | Decided, user informed |
| DEC-020 | A message that was accepted but not started when the agent is stopped | On some runtimes (Antigravity, DeepSeek Harness) a message sent during a turn waits for its end; the stop drops it | Keep it for the new runtime / as every Stop does today | As today's Stop and account change. Most runtimes take a message into the running turn, so it is in the history the new model reads. FU-012 | Solution Designer | Decided, user informed |

## Traceability

| Requirement ID | Use-Case IDs | Acceptance-Criteria IDs |
| --- | --- | --- |
| REQ-001 | UC-001, UC-005, UC-008 | AC-001, AC-005, AC-008, AC-011, AC-015 |
| REQ-002 | UC-002, UC-005 | AC-002, AC-005, AC-020 |
| REQ-003 | UC-003 | AC-003, AC-020, AC-021, AC-022 |
| REQ-004 | UC-004, UC-009 | AC-004 |
| REQ-010 | UC-009 | AC-004, AC-012, AC-013, AC-022 |
| REQ-005 | UC-001 to UC-004, UC-009, UC-010 | AC-010 |
| REQ-006 | UC-001 to UC-003, UC-006 | AC-006, AC-010, AC-023 |
| REQ-007 | UC-001, UC-002, UC-009, UC-012 | AC-001, AC-004, AC-014, AC-015, AC-017 |
| REQ-008 | Withdrawn | — |
| REQ-009 | UC-012 | AC-009, AC-014, AC-017, AC-023 |
| REQ-011 | UC-008, UC-013 | AC-008, AC-016 |

## Readiness Check

- Use cases, scope, traceability complete: `Yes`
- Remaining blocker: `None`
