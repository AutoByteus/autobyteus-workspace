# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-020` (an evidence decision; the approved behavior is SR-017's)
- Package identifier: `grok-update-channels-882`
- Request / ticket: Task autobyteus-882
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-20
- Approved by and reference: `User`, for the button (SR-003), in the Solution Designer's conversation, 2026-12-20:
  asked "Do you want this button?", the user answered "Yeah, of course […] I want to just click the command directly.
  That's the easiest", and then "make the UI as simple as possible […] Another channel has the latest version, just
  click update. That's it." The rest was approved as SR-001 by the Solution Designer within the direction, user informed
  The beta release (SR-005): `User`, 2026-12-20: "please write in the requirements that we need to release a new beta for
  this and check it."
- **Second part, Grok 2.x agent runs (SR-006): `User`, 2026-12-20,** in the same conversation: "Ok, ok, then we do the fix
  in this ticket. […] You do analysis and update the design. Yeah, increase the scope of this ticket." The tests before the
  merge: "why in the testing phase it's not found. Increase your writing requirements such as the testing must include
  that." The Task's description carries the same decision and the list to verify. Details within it: the Solution Designer
- **After the SDK experiment and the architecture review (SR-008): the Solution Designer, within the direction,** user informed on
  2026-12-20. The user's words: "just check whether it's much easier to integrate. If it's much easier to integrate, we do
  refactoring in these tickets." It is not (DEC-014), so Grok stays on ACP. REQ-010 and REQ-017 were made exact; DEC-015 is new. The user
  confirmed ACP the same day: "let's keep the ACP solution". SR-010 says which effort a run uses that names none
- **A message during a turn Grok started itself (SR-017, DEC-018): the Solution Designer, within the direction,** user informed on 2026-12-20. The user had pointed at how
  Claude handles such turns ("Maybe you'll learn something from there"). Only AC-022 and DEC-018 change
- Exact approved requirements baseline: SR-017
- State of the parts: the first part (UC-001 to UC-011) is built, validated and merged to `personal`. The second part
  (UC-013 to UC-024) is what is built now. The beta (UC-012) waits for it
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: Settings → Agent Runtimes said "Up to date" for Grok 1.x while Grok 2.x existed. The statement was true only
  for Grok's `stable` channel, and the page did not say so. Nothing told the user that a newer Grok is on the `unified`
  channel, or how to get it ([cause](investigation-notes.md#cause)).
- Desired outcome: the page says which channel "Up to date" is about, and when the vendor has a newer Grok on its
  unified channel, offers it with one button. The user never needs a terminal for it.
- Observable success: with Grok 1.x on `stable`, the row reads "Up to date on the stable channel", below it "Version
  2.0.25 is on the unified channel.", and has the button **Switch to 2.0.25**. One click switches. Nothing switches
  without that click.

### Second part: Grok 2.x agent runs

- Problem: no AutoByteus agent starts on Grok 2.x. Each start ends after 15 seconds with `ACP_MCP_SERVER_NOT_READY`.
  The new button **Switch to 2.0.25** moves users to exactly that version. Grok 2.x also differs in smaller ways that would
  lose a conversation's instructions, the chosen reasoning effort, the token counts and the usage limits ([cause](investigation-notes.md#grok-2x-agent-runs)).
- Desired outcome: an agent behaves on Grok 2.x as on Grok 1.x, and 1.x keeps working as it does.
- Our tests did not find it, because none of them ran an agent on a real Grok 2.x. From now on a version that AutoByteus
  offers must have run AutoByteus agents before the change that offers it is merged.

## Use Cases

Shared evidence: [investigation notes](investigation-notes.md). All are supported normal scenarios.

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Opens the page or presses Check again; Grok 1.x on `stable` or `alpha` is the newest of its channel; unified has a newer one | The row states the channel and shows the note | UC-005 | Changed | "Up to date" | "Up to date on the stable channel", the note with version and channel, and the Switch button |
| UC-002 | User | The same, but the own channel also has an update | Update as today, plus the note | UC-005 | Changed | "Update available (version X)" | The same, plus the note and the Switch button. Update still installs the own channel's version |
| UC-003 | User | Grok 2.x on unified (after the user switched) | Plain status | UC-004 | Passing through | "Up to date" or "Update available" | Same as current; no note |
| UC-004 | User | The vendor's own check fails | "Check failed" with its note | - | Passing through | The same | Same as current; no channel, no note from an earlier check |
| UC-005 | System | The own check works, the unified version can't be read | Status right, channel named, no note | Never "Check failed" for this | New | No current supported behavior | As described |
| UC-006 | User | Presses Update on the Grok row | Runs `grok update`; the channel stays | As today | Passing through | The same | Same as current |
| UC-012 | Operational | The ticket is validated and merged | A new beta with this change is released and checked | A failed release check: no release until it is resolved | New | No current supported behavior for this ticket | Beta users can update to it |
| UC-007 | System | Background check, update notification, automatic update | Only the own channel's versions count | - | Passing through | The same | Same as current: another channel never notifies and never updates |
| UC-008 | User | Opens the page of a node that installs its own agent runtimes | Status, Update, Use previous version | - | Passing through | The same | Same as current |
| UC-009 | User | Codex, Claude, Antigravity, DeepSeek Harness rows | As today | As today | Passing through | The same | Same as current |
| UC-010 | User | Opens the page of another node whose user installs Grok there | As UC-001 and UC-002, without the button: that window can't update there either | UC-005 | Changed | "Up to date" | The note gives the command to run on that node's computer |
| UC-011 | User | Presses Switch to <version> on the Grok row, on the desktop's own node | The row shows the running command and its latest line, then "Switched from X to Y."; the row is checked again and follows the new channel | Grok refuses or fails (not signed in, not allowed by the organization, no network): "Couldn't switch. Version X is unchanged." with Grok's own message; the button is there to try again. Agents of that runtime are running: the button can't be pressed and the reason shows. Another operation runs on the row: refused | New | No current supported behavior; the user runs the command in a terminal | As described |
| UC-013 | User | Starts a new agent on Grok 2.x | The agent starts, has its AutoByteus tools and its instructions, and answers | UC-017 | New | Fails after 15 s | As described |
| UC-014 | User, Agent | A Team or Org member, or a delegated task agent, starts on Grok 2.x | As UC-013, with its team tools | UC-017 | New | Fails after 15 s | As described |
| UC-015 | User | Restores a conversation, or continues one whose tools changed, on the Grok version that made it | It continues with its history, tools and instructions | UC-017; a conversation Grok no longer has: as today | Changed on 2.x | 1.x works; 2.x fails after 15 s | Works on both |
| UC-016 | User | Continues, on Grok 2.x, a conversation made on Grok 1.x (after Switch) | The same as UC-015; nothing is lost | UC-017 | New | Fails after 15 s; its instructions would be lost | As described |
| UC-017 | System | Grok can't read AutoByteus's tools, or ends while starting | The start fails within 15 s of the opened session and says why. An agent never runs without its tools | - | Changed | 1.x: fails. 2.x: always fails | Both fail only when the tools really weren't read |
| UC-018 | User | Works with an agent on Grok 2.x: tool calls, approve or deny, stop, a background command that ends later, compaction | As on Grok 1.x | As on 1.x | New | Not reachable | As described |
| UC-019 | User | Looks at the token usage of a Grok run | Every finished turn's tokens are counted once | A stopped turn for which Grok reports nothing is not counted, as today | Changed on 2.x | On 2.x only zeros would be recorded | Right totals on both |
| UC-020 | User | Looks at Grok's usage limits (Settings, Model Routing) on 2.x | The same facts as on 1.x: how much is left and when it resets | Not readable: the row says so, as today for any runtime. Never a guessed number | Changed on 2.x | "Could not be read" | As described |
| UC-021 | User | Runs Grok agents on a node whose provider keys are relayed | As UC-013, with either Grok version installed there | UC-017 | Changed on 2.x | 2.x fails after 15 s | Works |
| UC-022 | User | Everything on Grok 1.x | As today | Older than 1.0.48: the runtime is shown as too old, with the version to update to (DEC-015) | Passing through | Works | Same as current from 1.0.48 on |
| UC-023 | User | DeepSeek Harness agents, which share the agent connection code | As today | As today | Passing through | Works | Same as current |
| UC-024 | Operational | A change that offers a runtime version, or touches how agents run on Grok, is prepared for merge and for release | Real agents ran on the real Grok versions before the merge, and again before the tag | A failing check: no merge, no tag | New | Only fakes and the release smoke check with the one installed version | As described |

A conversation made on 2.x can't be opened on 1.x after going back. Grok 1.x answers that it does not have it, and the
existing lost-conversation handling applies. That is Grok's own limit.

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| Claude on its `stable` channel gets such a note | Not a defect | That channel applies only to a user who set it; Claude's default is the newest | Investigation, "The same defect in the other runtimes?" |
| Automatically going back to 1.x when 2.x fails | Not supported | AutoByteus never switches by itself (REQ-004) | Task |
| `enterprise` or another channel gets the note | Not supported | Such a channel is chosen by an organization. The row still names it | Vendor docs: an organization needs its admin first |

## Scope Guardrail

### Out Of Scope

- An automatic switch, a switch from a notification, a button that goes back to 1.x, and editing Grok's settings files.
- Offering Grok 2.x on nodes that install their own runtimes (FU-001). An agent runs there on 2.x if someone installed it.
- Making use of new Grok 2.x features.
- Moving Grok from ACP to the vendor's SDK (DEC-014).
- Releasing anything from `personal` before this part is merged and its checks passed.
- Announcing another channel's version in notifications.
- A stable release, a deployment, and installing the beta on the founder's computer: he updates when he wants.

### Non-Goals

- Predicting whether the vendor lets an account switch. Its command and page answer that.

### Preserved Behavior Boundary

UC-003, UC-004, UC-006 to UC-009, UC-022, UC-023. No stored data changes form and there is no migration.

### Prerequisites

None.

### Review Authority

As in the team's standard: a blocking finding cites a requirement, criterion or use case here; new product behavior is
a `Requirement Gap`.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | When a runtime's own check names its channel, the "Up to date" status names that channel. Without a named channel the text stays "Up to date" | UC-001, 003, 005, 010 | Must | The status is true only for that channel | Grok 1.x names it; 2.x does not (`Reproduced`) | Task; DEC-001 |
| REQ-002 | When Grok is on `stable` or `alpha` and the vendor's unified channel has a newer version than the newest of the own channel, the row shows that version and its channel. Where the window can update this runtime, it offers the Switch button (REQ-007); where it can't, it shows the exact command instead | UC-001, 002, 010 | Must | Users must know how to reach a supported newer channel | The public version file answers without an account (`Reproduced`) | Task; DEC-002 |
| REQ-003 | A failure to read the other channel's version changes nothing else on the row: no note, status as the own check says | UC-005 | Must | A second source must not break the first | - | Task ("unavailable/error cases") |
| REQ-004 | AutoByteus switches a channel only when the user presses the Switch button. Update, automatic updates and notifications keep following the own channel | UC-006, 007 | Must | Deliberate choices stay | - | Task |
| REQ-005 | Other runtimes' rows, and nodes that install their own runtimes, stay as they are | UC-008, 009 | Must | Scope | - | Task |
| REQ-007 | Pressing Switch runs the vendor's own switch command once, for that runtime, under the same rules as Update: not while its agents run, not while another operation runs, progress on the row, success only when a newer version then runs, otherwise the vendor's message and the version unchanged | UC-011 | Must | The user wants one click, no terminal | The command needs no input (founder's terminal); its signed-out refusal changes nothing (`Reproduced`) | User, 2026-12-20; DEC-003 |
| REQ-008 | After **both parts** passed their validation and are merged into `personal`, one new **beta** that contains them is released as `RELEASE.md` describes, and the published beta is checked. Until then nothing is released from `personal`. Not a stable release | UC-012 | Must | The user wants the change in a beta | N/A | User, 2026-12-20; DEC-008 |
| REQ-006 | The new texts exist in English and Chinese, and the documents explain the channel, the note and the switch, including that the switch needs a signed-in account | UC-001, 002, 010 | Must | Project convention | - | Task ("explain cause") |
| REQ-009 | An agent on Grok, 1.x or 2.x, counts as started only when Grok has read AutoByteus's tool list. AutoByteus decides this from what its own tool server saw, not from a Grok message | UC-013 to 016, 021, 022 | Must | It is the only fact that is right on both versions; Grok's messages are missing or wrong | `Reproduced` on both versions, tools reachable, unreachable and slow | Task; DEC-010 |
| REQ-010 | When Grok has not read the list 15 s after its session is open and its model and effort are set, the start fails with a message that Grok did not load its AutoByteus tools. When Grok ends before that, the start fails at once and says that Grok stopped | UC-017 | Must | An agent without its tools looks fine and does the wrong thing | `Reproduced` | Task |
| REQ-011 | A restored or continued conversation keeps the agent's instructions and its tool-approval setting, also across the change from 1.x to 2.x | UC-015, 016 | Must | Otherwise the agent silently loses its role | `Reproduced`: lost without, kept with | Task ("restored sessions") |
| REQ-012 | On Grok 2.x, tool calls and their results, approve and deny, stop, turns Grok starts itself, skills, switched-off Grok tools and compaction behave and show as on 1.x | UC-018 | Must | The user must not notice the version | `Reproduced` with a local model | Task |
| REQ-017 | The model and the reasoning effort chosen for a run apply on both Grok versions, for new and restored conversations, also when the user chose another model for a stopped run. The instructions stay. A model Grok does not offer fails the start with Grok's own message; a run that names no effort, or one that model does not offer, uses the model's default, the one the app shows | UC-013 to 016, 022 | Must | 2.x ignores the effort as AutoByteus gives it today, and only prints a warning | `Reproduced`: ignored today, applied through the session option on both versions. A model changed on a stopped run never reached Grok, on 1.x either | Task ("compatibility"); this investigation; AR-002 |
| REQ-013 | Each finished Grok turn's tokens are recorded once, with the numbers Grok reports for it. On 1.x nothing changes. Where Grok 2.x reports only the turn's total, the total is recorded, and no number of model calls or context fill is claimed | UC-019 | Must | Zeros would be wrong usage and cost | `Reproduced`: per-call zeros, right totals | Within the direction; DEC-011 |
| REQ-014 | On Grok 2.x the usage limits are read with the question 2.x answers. An answer AutoByteus does not recognise shows as "could not be read", never as a number | UC-020 | Must | Task names usage limits | The question exists; its answer for a signed-in plan is not seen yet (DEC-013) | Task |
| REQ-015 | **Before this ticket is merged, real AutoByteus agents run on the real Grok 1.x and the real Grok 2.x**, the newest of each line AutoByteus offers, in an automated test that stays in the repository. It needs no account: the test plays the model. A fake Grok is no proof that a Grok version works. `TESTING.md` gets the general rule: a runtime version that AutoByteus offers to install or switch to has run AutoByteus agents before the change is merged | UC-024, and through it UC-013 to 019, 021, 022 | Must | The user asked why testing missed it; it was left to the last check before the release | `Reproduced`: both real versions run whole turns against a local model | User, 2026-12-20; DEC-012 |
| REQ-016 | The release smoke check covers Grok 1.x and Grok 2.x, and names the version of each row | UC-024, 012 | Must | It ran only the version that happened to be installed | - | Task |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Expected Outcome | Alternate Or Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, 002 | UC-001 | Grok check answers channel `stable`, newest = installed; unified newer | "Up to date on the stable channel"; the note with the version and `unified`; the button "Switch to 2.0.25"; no command text | - | Server unit and GraphQL E2E with the scripted CLI; page test; once with a real Grok 1.x in an isolated home, before and after the fix |
| AC-002 | REQ-002, 004 | UC-002, 006 | The own channel is newer too | "Update available (version X)" with X of the own channel, Update offered, plus the note and the Switch button | Update runs exactly `grok update` | Server and page tests |
| AC-003 | REQ-001 | UC-003 | The check names no channel (Grok 2.x) | "Up to date"; no note; the unified version is not asked for | - | Server unit; once with a real Grok 2.x in an isolated home |
| AC-004 | REQ-003 | UC-005 | The unified source answers an error, times out or gives no version | "Up to date on the stable channel", no note | Never "Check failed" | Server unit and E2E |
| AC-005 | REQ-003 | UC-004 | The own check fails after a check that showed the note | "Check failed"; channel and note are gone | Check again brings both back when it works | Server unit or E2E |
| AC-006 | REQ-002 | UC-001 | Unified is not newer than the own channel's newest; or the channel is neither `stable` nor `alpha` | Channel named, no note | - | Server unit |
| AC-007 | REQ-004 | UC-007 | A background check sees a newer unified version | No notification, no automatic update; the row still shows the note afterwards | - | Server unit |
| AC-008 | REQ-005 | UC-008, 009 | Other runtimes; a node that installs its own runtimes | "Up to date", no channel, no note | - | Existing tests plus one assertion |
| AC-009 | REQ-002, 006 | UC-010 | A window on another node | The note with the command to run on that node's computer; no Switch button | - | Page test |
| AC-010 | REQ-006 | UC-001, 011 | Chinese | The status, note, button and outcomes are in Chinese; the command is unchanged | - | Page test, localization check |
| AC-011 | REQ-007 | UC-011 | Press Switch; the command succeeds and a newer version runs | Exactly `grok update --channel unified` runs once; "Switching…"; then "Switched from 1.0.116 to 2.0.25."; the next check names no note and no button | - | Server unit, E2E and browser probe with the scripted CLI |
| AC-012 | REQ-007 | UC-011 | The command fails, or ends without a newer version | "Couldn't switch. Version 1.0.116 is unchanged." and Grok's message; the channel, the note and the button are back after the re-check | Try again works | The same, and once with a real signed-out Grok 1.x in an isolated home: its real refusal shows and 1.x stays |
| AC-013 | REQ-007 | UC-011 | Agents of that runtime run; or an update, switch or sign-in runs on the row; or no newer channel is known | Nothing starts. With agents: the button is disabled with "Switch unavailable while N agents are running." | The server refuses too, whatever the page shows | Server unit, page test |
| AC-015 | REQ-008 | UC-012 | The change is merged and the release guide's checks pass | A new beta is published from a state that contains this ticket, with the checks and artifacts `RELEASE.md` names | A failed check or job is handled as the guide says; the result names what is missing | Release report |
| AC-016 | REQ-008 | UC-012 | The beta is published | The published macOS app, started with its own throwaway data and home and a Grok 1.x there, shows "Up to date on the stable channel", the note and the Switch button | If that start is not possible safely, the result says so and shows that the released code contains the change | Check of the downloaded beta, never over the founder's installed app, data or `~/.grok` |
| AC-017 | REQ-009, 015 | UC-013 | A new agent on real Grok 1.x and on real Grok 2.x | It starts, its first request to the model offers the AutoByteus tools and holds the instructions, it calls one AutoByteus tool and answers | - | E2E on both real versions |
| AC-018 | REQ-009, 015 | UC-014 | A Team with a Grok member, both versions | The member starts and uses a team tool | - | E2E on both real versions |
| AC-019 | REQ-009, 011, 015 | UC-015 | Stop and restore on the same version; and a definition change that gives the run a new tool | History, instructions and tools are there; the new tool is there after the next message | A conversation Grok does not have: as today | E2E on both real versions |
| AC-020 | REQ-011, 015 | UC-016 | A conversation started on real 1.x, restored with real 2.x | The next model request holds the earlier messages and the instructions exactly once | - | E2E |
| AC-021 | REQ-010, 015 | UC-017 | The tool server can't be reached from Grok | The start fails after 15 s, the message says Grok did not load its AutoByteus tools, no Grok process stays, also not 2.x's background service | Grok ends early: fails at once and says that Grok stopped. A late read (under 15 s) still starts | E2E on both real versions; unit for the early end, the late read, and a reopen that must not count the old process's read |
| AC-022 | REQ-012, 015 | UC-018 | Shell command, file write, file edit, AutoByteus tool; approve one, deny one; stop a running command; a background command that ends after the turn | Names, arguments, results, states and the self-started turn, with its note and its end, are shown as on 1.x; the next message runs. **A message sent while Grok runs a turn of its own, also in the middle of a goal, joins that turn and is answered before Grok's next own turn; a goal then goes on** | A command that ends during the user's turn while another message waits: the message is answered and the turn ends; Stop stops it, and a message that joined the turn too | E2E on both real versions, through the server; a goal on 2.x |
| AC-031 | REQ-017, 015 | UC-013, 015, 016 | A run with a model and an effort that are not Grok's defaults: new, restored, and restored after the user chose another model with other effort levels | The model request names that model and that effort and holds the instructions once | The run names no effort (what the app saves after a model change), or one the new model does not offer: the request names the new model's default, never the old model's effort. The model has no efforts: none is sent. Grok does not offer the model: the start fails with Grok's message | E2E on both real versions; unit |
| AC-023 | REQ-012 | UC-018 | `/compact` on 2.x, finished and stopped | Compaction shows started and completed, or ended without it; the run goes on | The label may say "automatic" for a manual one (FU-003) | E2E on real 2.x |
| AC-024 | REQ-013, 015 | UC-019 | Turns with one and with several model calls; a stopped turn; a restore | The run's tokens equal what the model stand-in reported, on both versions; nothing is counted twice; a zero report creates no record | A run or period with only 2.x usage shows its tokens, cost, model and runtime, in Settings and in the Token Meter. No model-call count and no context fill is shown for it, and a run that came from 1.x no longer shows its old prompt size | E2E on both real versions; unit; page tests |
| AC-025 | REQ-014 | UC-020 | Usage limits with 2.x signed in to a plan | Remaining percent and reset time as Grok gives them | No plan, an API key or an unknown answer: the existing "not reported" or "could not be read" texts | Unit with the recorded, cleaned answer; one signed-in read (DEC-013) |
| AC-026 | REQ-009, 015 | UC-021 | The relayed-node launch with a provider key, both versions | A run starts and a turn goes through the relay | The relay with a login token was never proven with a real account, on 1.x too (known limit of autobyteus-581) | E2E on both real versions with a local relay target |
| AC-027 | REQ-009 | UC-022, 023 | The existing Grok and DeepSeek Harness tests | Pass; the recorded Grok 1.x behavior is unchanged | - | Existing unit, replay and E2E tests |
| AC-028 | REQ-015 | UC-024 | The test of REQ-015 runs against the state before the fix | It fails on 2.x with the reported error and passes on 1.x | - | Recorded once by the implementer |
| AC-029 | REQ-015 | UC-024 | Someone changes what AutoByteus offers, or how Grok agents run | `TESTING.md` holds the rule and the test catalog leads to this test; the fake Grok reads the tool list like the real one and has a 2.x form | - | Review of the documents; catalog guard |
| AC-030 | REQ-016, 008 | UC-024 | The release smoke check | Rows for Grok 1.x and 2.x with their versions; all pass; at least the installed version runs with its real sign-in | A failing or missing row: no tag | Smoke summary in the release report |
| AC-014 | REQ-004 | UC-007, 011 | Automatic updates are on and unified is newer | The switch command never runs by itself | - | Server unit |

## UI, Interaction, And Experience Requirements

- Second part: no new UI; only the failure message of REQ-010 is new text, a server message in English like the one it replaces.
- Applicable: `Yes`; no separate UI/UX supplement: one button and its texts in an existing row, in its existing style.
  The user asked for the simplest possible UI: no dialog, no link, no command text where the button is.
- Texts (normative):

| Where | English | Chinese |
| --- | --- | --- |
| Status, channel known | Up to date on the {{channel}} channel | 已是 {{channel}} 渠道的最新版本 |
| Note | Version {{version}} is on the {{channel}} channel. | {{channel}} 渠道上有版本 {{version}}。 |
| Button | Switch to {{version}} | 切换到 {{version}} |
| Running | Switching… | 正在切换… |
| Succeeded | Switched from {{from}} to {{to}}. | 已从 {{from}} 切换到 {{to}}。 |
| Failed | Couldn't switch. Version {{version}} is unchanged. | 切换失败。版本 {{version}} 未改变。 |
| Blocked, one agent | Switch unavailable while 1 agent is running. | 有 1 个智能体正在运行，暂时无法切换。 |
| Blocked, several | Switch unavailable while {{count}} agents are running. | 有 {{count}} 个智能体正在运行，暂时无法切换。 |
| Announced | {{name}} switched to {{version}}. / {{name}} could not switch. | {{name}} 已切换到 {{version}}。 / {{name}} 切换失败。 |
| Note, another node | Version {{version}} is on the {{channel}} channel. To switch, run this in a terminal on that node's computer: | 版本 {{version}} 在 {{channel}} 渠道上提供。如需切换，请在该节点的计算机终端中运行： |
| Command, only under the note for another node; monospace, selectable | `grok update --channel unified` | the same |

- The note is secondary grey text under the status, not a warning. The button is the row's secondary (outlined) style, in
  the actions column, like Use previous version. With an own update too, Update comes first.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-002 | Privacy | The extra read is an anonymous GET of the vendor's public version file, only when the own channel is `stable` or `alpha` | Server unit: the one URL; no read otherwise |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: first part `No`. Second part: token records of Grok 2.x runs get a new value in an
  existing text field and use an existing scope (`per_turn`). No column, no migration, old records are read as before.

## External Contracts And Dependencies

| Contract | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| `grok update --check --json` | `channel` on 1.x, absent on 2.x | Probe | If it disappears: plain "Up to date", as today |
| `https://x.ai/cli/unified/latest` | Plain version text | Probe; the vendor's own unified config uses this source | If it moves: no note (REQ-003) |
| `grok update --channel unified` | Switches a signed-in account without asking anything; otherwise refuses and changes nothing | Founder's terminal; probe | A successful switch can't be tested here without an account |
| Grok reads the MCP tool list (`tools/list`) of each server given at session open and restore | On 1.x and 2.x | Probes | If a later Grok reads it only on first use, the start fails with the clear message, and REQ-015's test shows it before a merge |
| Grok `_x.ai/account/usage` (2.x), `_x.ai/billing` (1.x) | Usage limits | Probes; 2.x has no `_x.ai/billing` | The 2.x plan answer is not documented |
| Grok `turn_completed` usage | The turn's total | Probes, fixtures | The real xAI service behind 2.x is not seen yet. The first signed-in run compares the recorded tokens with Grok's total; if they differ, the rule goes back to design |

## Supplemental Artifacts

See the [inventory](investigation-notes.md#supplemental-artifacts).

## Assumptions

None.

## Decisions

| Decision ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Compare Grok with the newest of all channels and say "Update available"? | No. Pressing Update could not install it without switching the channel, and 2.x is a different product line with account conditions. So the status stays about the own channel and names it | Solution Designer | Decided |
| DEC-002 | Which other channel is worth a note? | Only `unified`: the vendor gives it to every new install, so staying on `stable` is not something an older user chose. `alpha` is for testers. This rule also keeps Claude's chosen `stable` out | Solution Designer | Decided |
| DEC-003 | A Switch button, or the command? | The button. First decided as the command only (SR-001); the user chose the button on 2026-12-20, because a terminal is hard for users. Grok's own message covers a refused account | User | Decided |
| DEC-005 | Let the Update button itself switch? | No, a button of its own with the version in its name. It is as simple for the user, says what happens, and Update and automatic updates can then never switch by accident | Solution Designer | Decided |
| DEC-006 | Ask "Are you sure?" first? | No. The label says it, the user asked for one click, and `grok update --legacy-stable` goes back | Solution Designer | Decided |
| DEC-008 | Release? | The Task allowed none. The user now asks for a beta and for checking it. This approves one beta release for this ticket; no stable release, no change to live data, no paid call | User | Decided |
| DEC-007 | Command text where there is no button? | Only for another node whose user installs Grok there: that window can't update it either, so it gives the command | Solution Designer | Decided |
| DEC-009 | Fix Grok 2.x runs here or in a ticket of their own? | Here. The button offers 2.x, so the ticket is complete only when 2.x works | User | Decided |
| DEC-010 | How does AutoByteus know that Grok has its tools? | Its own tool server sees Grok ask for the list. Rejected: waiting for another Grok message (`mcp_initialized`, `mcp/list` say "ready" even when the server can't be reached), or starting without a check. One rule for both versions, so there is nothing to choose by version | Solution Designer | Decided |
| DEC-011 | Which token numbers on 2.x? | The turn's total, because 2.x reports zeros per call. The cost estimate takes its price step from the whole turn, so a long turn above 200k tokens can be estimated too high (FU-004). Better than zero | Solution Designer | Decided |
| DEC-012 | What must testing include? | A real agent run on every Grok line AutoByteus offers, before the merge, without an account. The signed-in check stays in the release smoke check, as the second net and not the first | User | Decided |
| DEC-013 | May one signed-in check run on the founder's Grok 2.x before the merge? | Recommended: yes. It reads the usage limits (no tokens) and runs one short agent turn with a tool call (subscription quota). It shows three things nothing else can: the plan's answer, whether the real service accepts an agent's instructions (the vendor refuses them in its SDK, DEC-014), and that the recorded tokens equal Grok's total. It changes no setting. Without it: the limits stay "could not be read" on 2.x and become a follow-up, and the first signed-in run is the release smoke check | User, 2026-12-20: "Of course, go ahead. […] You don't even have to ask me." | Decided: yes for reading the limits, done the same day. **Corrected on 2026-12-20:** the question he answered was only about reading the limits ("It uses no tokens"). The Solution Designer wrongly recorded it as covering a signed-in turn before the merge too; one such turn was run on that basis (API-15c). Any further one: DEC-019 |
| DEC-014 | Move Grok from ACP to the vendor's official SDK (`@cursor/sdk`), now in this ticket? | The user's test was "much easier to integrate". Tried with version 1.6.1: no. (1) It refuses an agent's instructions unless the vendor enabled them for the account, and its staff wrote in October that no outside account has that. An AutoByteus agent without its instructions has no role. (2) It saves little code: 780 lines are Grok's own, the rest is shared with DeepSeek Harness and stays. The Claude SDK integration has about 7,000. (3) It needs a sign-in of its own, can't use Grok 1.x, old conversations, an xAI key or a relayed node, and no run works without an account, so REQ-015 would not be possible. ACP has none of these limits, and Grok 2.0.25's own guide documents it for "IDEs, SDKs, eval harnesses, and custom apps", with the fields we use. Look again when the vendor opens instructions to all accounts (FU-005) | User set the test and confirmed ACP; Solution Designer judged | Decided |
| DEC-015 | Which is the oldest Grok AutoByteus accepts? | 1.0.48 instead of 1.0.41. On 1.0.41 and 1.0.44, changing the model of a conversation makes Grok drop the agent's instructions without a word; 1.0.48 and later keep them. Rejected: a special path for versions from September, or the silent loss. The row already tells such a user to update | Solution Designer | Decided |
| DEC-016 | What proves the signed-in behavior of Grok 2.x, and when? (Evidence decision for AC-025 and the design's U-3, U-4 and U-6) | With the user's yes (DEC-013): **one signed-in Grok 2.x turn with a tool call before the merge,** by API/E2E. It shows that the instructions are accepted, that the recorded tokens equal Grok's total, and, read afterwards, the plan's limits. If the plan's use still shows as 0, its scale is proven after the release smoke check's turns, before the tag. A failure comes back to the Solution Designer: no tag. Only plan quota: never when the plan is used up, because pay-as-you-go would cost money. Replaces the first version (no account access), recorded in SR-013 | Solution Designer | Decided |
| DEC-017 | How long does AutoByteus support Grok 1.x? | While Grok offers it as its `stable` version (1.0.116 on 2026-12-20). Nothing new is built for 1.x only. When `stable` becomes 2.x, a later Task requires 2.x and deletes the 1.x code and tests (FU-007). No change to this ticket's behavior | User, 2026-12-20: "if they still offer stable but then that's fine" | Decided |
| DEC-018 | What happens to a message sent while Grok runs a turn of its own? | It joins that turn at once, on both versions, and Grok answers it next. Until now it was held until that turn ended (autobyteus-695). During a goal of Grok 2.x that could mean waiting for many turns, because Grok starts the next one faster than we can send (ARCH-REV-006). It is how Claude and Codex runs already work, so it is also the same for the user everywhere. Consequence: Stop ends the turn with the message in it; before, the held message ran after Stop. Rejected: keep the wait, since the user's correction may come too late | Solution Designer, within REQ-012; user informed | Decided |
| DEC-019 | The one signed-in turn failed without showing why (APIF-002). How do we get the missing proof of U-4 and U-6? | **Now, without an account:** API/E2E corrects the check (CR-006) and proves it with the stand-in cases of the reviewer's control. It reports three results separately, each also when another fails: instructions (the marker, which stands only in the instructions, is in the reply; other text around it is allowed and noted), tool call, recorded total equal to Grok's. It keeps facts without content. **Then, only with the user's yes: one more signed-in turn** with it, before the merge, under DEC-016's conditions (plan quota only, not when the plan is nearly used up). Marker missing: the instructions did not arrive, a design change, no merge. Not chosen: reading the reply of the failed session, because it opens a file among the user's own Grok sessions and can't prove the tool call or the total; leaving it to the release check, because a real failure would show only after the merge. API-15c stays a failed check | The check: Solution Designer. The turn: User, 2026-12-20, asked "May we run one short test turn on your signed-in Grok 2?": "Don't ask me anymore you can run" | Decided: yes. The corrected check is proven without an account (API-15d3). The answer also covers repeating this same short check in this ticket when its result requires it, under the same conditions; each run needs a reason from the Solution Designer. It covers nothing else on the account |
| DEC-020 | May Delivery run the signed-in instruction, tool and token check again for the release (AC-030)? | Yes, once on the commit to tag, together with the standard smoke check. Reason: that commit is not the tested one; it holds the merge with newer `personal`, and DEC-016 wants the proof before the tag. First read the plan's limits once; run both only when the plan is complete, at most 80 of 100 percent are used, and read again after: pay-as-you-go use must not have grown. No second attempt without the Solution Designer. The scale of `usedPercent` (0 to 100, U-3) is proven by API-15e, so no further comparison is needed. For later releases `RELEASE.md` names this check and a look at `grok usage` before it | Solution Designer, within the user's approval of signed-in release checks (`DESIGN.md` rule 14) and DEC-019 | Decided |
| DEC-021 | The release check stopped on a network outage after all signed-in rows had passed (DR-003). Repeat it, and what about the missing plan read? | **Repeat the complete smoke check** on the commit to tag, then the signed-in check of DEC-020, which never ran. Complete, because the script has no partial run and `RELEASE.md` asks for exit 0. First prove that both Grok installers finish in throwaway homes, so no plan quota is spent on a dead network. If only the network fails again, one further repeat is allowed; any other failure comes back. **The missing read:** the first read of the repeat stands in for it. If pay-as-you-go use is 0, nothing was spent. Otherwise, if the plan is below 100 percent in the same period, the plan never ran out, so it is concluded, not proven, that the run cost no money. If neither can be said, it stays unproven and the user is told. From now on keep the first read in a private file outside the repository until it is compared, then delete it | Solution Designer, within the same approvals as DEC-020 | Decided |
| DEC-004 | Hide the note for a user who went back to 1.x on purpose? | No. It only informs, and only on this page. Reading the vendor's private settings to hide it adds a dependency for little | Solution Designer | Decided |

## Traceability

REQ-001 → AC-001, 003, 004 · REQ-002 → AC-001, 002, 006, 009 · REQ-003 → AC-004, 005 · REQ-004 → AC-002, 007 ·
REQ-005 → AC-008 · REQ-006 → AC-009, 010 and the documents · REQ-008 → AC-015, 016 · REQ-007 → AC-011, 012, 013 (REQ-004 also → AC-014) ·
REQ-009 → AC-017, 018, 019, 026, 027 · REQ-010 → AC-021 · REQ-011 → AC-019, 020 · REQ-012 → AC-022, 023 · REQ-013 → AC-024 ·
REQ-014 → AC-025 · REQ-015 → AC-017 to 022, 024, 026, 028, 029, 031 · REQ-016 → AC-030 · REQ-017 → AC-031

## Readiness Check

- Use cases, scope, criteria, decisions and rejected scenarios complete and traceable: `Yes`
- Content ready for approval: `Yes`; remaining content blocker: none
- Approval recorded, exact basis recorded, ready for architecture design: `Yes`
