# Requirements Document: runtime-accounts-498

## Document Status

- Status: **Approved** (SR-015). SR-010: approved by the user on 2026-12-21, after he read the package ("that's it. You can send for additional review"); the page: "right now the UI is perfect", the same day. SR-015: the user's own direction of 2026-12-21, D-8
- Current solution revision ID: SR-015 (Switch stops the agents on the runtime at once, and each continues on the new account from its work journal, for all four runtimes; conversations are not shared between accounts: D-8). Before it: SR-010 (accounts named by their email, added by signing in, sign-in in a terminal inside AutoByteus: D-5, D-6; no usage and no labels: D-7). SR-011 to SR-014 and SR-016 changed the design only (SR-016 made AC-006 exact for an agent that is just starting). Earlier: solution-revision-record.md
- Package identifier: `runtime-accounts-498`
- Request / ticket: Project Task `autobyteus-498`, "Manage multiple subscription accounts per provider in AutoByteus, starting with Claude Code"
- Requested by: `/project_task_manager` for the founder
- Requirements owner: Solution Designer
- Date: 2026-12-21
- Approved by and reference: SR-015: the user, 2026-12-21 ("Let's do handover for all the solutions"; "In the middle of work, you don't have to let it finish. Just stop it, do proper handover. As long as the agent is idle, it's running, whatever, stop it."). It replaces D-3 and what SR-006 said about shared conversations. SR-010: the user, 2026-12-21 (Status above). Earlier revisions: the Solution Designer, 2026-12-21, within the user's direction of that day (Solution Designer conversation: "Let's do it for all of them", the relay decision, the request for a proper UI). The UI/UX package is approved under his standing rule. Requirement changes after this need renewed approval. SR-006 (2026-12-21): approved by the Solution Designer within the same direction (REQ-006 and REQ-008 unchanged; it adds the outcomes that keep them true when an account's first conversation is made before Default has any), and the user is informed. SR-007 (2026-12-21): the reset shown on a failed-turn card is that account's own, or none; approved the same way, the user informed. SR-009 (2026-12-21): the API-key case is removed by the user's own decision in autobyteus-888 ("let's completely remove that feature"), merged into `personal`.
- Exact approved requirements baseline: none yet
- Behavior-defining supplements: `design-spec.md`, Data Contract (`report.md` holds the relay assessment and a draft letter)

## Problem And Desired Outcome

- Problem: a user with several subscriptions of his own at one provider must sign out and in again in a terminal every time he wants to work on another one. AutoByteus knows one account per runtime and shows no choice.
- Affected actors: users who run Claude, Codex, Grok or Antigravity on their own subscription.
- Desired outcome: each account is signed in once, from inside AutoByteus. After that the user sees which account is in use and changes it by hand.
- Definition of success: the user sees at a glance which account a runtime uses, adds another one and switches to it, without opening a terminal of his own, and knows from the page when the change takes effect.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| User with several own subscriptions | Choose which account a runtime's agents use | Manual switch in Settings | His own accounts only; never automatic |
| User with one account | Keep working; sign in without a terminal of his own | Agents run as today; the page shows his email | No new step |
| Providers (Anthropic, OpenAI, xAI, Google) | Their terms are kept | The unmodified vendor program runs its own login command, visibly; the user logs in on the vendor's page. No credential is handled by AutoByteus | Investigation-notes "Provider Terms (2026-12-21)", E-30 |

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | User opens Settings → Agent Runtimes | Each runtime's Accounts cell lists its accounts, one line each, by the email its program reports. The one in use is green, every other one grey -> he knows which account runs now | A sign-in that can't be read: its last known email and "Couldn't check", never shown as signed in. Signed in but no email reported: "Email unknown". Two accounts with one email: each also shows its organization | New | One "Signed in" state, no email (E-02, E-09); all four programs report it (E-28) | REQ-001, REQ-002 | Supported Normal Scenario: the user's request (2026-12-20, 2026-12-21) |
| UC-002 | User | User presses "+ Add account" | A terminal opens under the runtime's row and runs the vendor's own login command for a new, separate sign-in; the vendor opens its page in the browser; he logs in there -> the terminal closes and the account is in the list by its email, not in use | Cancelled, failed or timed out: nothing is added; after a failure the program's last lines stay readable. Sign-in can't be confirmed: nothing is added, said so. The account is already listed: nothing changes, said so. | New | He signs out and in again on the one account (E-01) | REQ-003 | Supported Normal Scenario: each vendor program can keep a separate sign-in (E-15); login commands run in a terminal inside AutoByteus (E-29, E-31) |
| UC-011 | User | A runtime is not signed in, or an account's sign-in ended; he presses "Sign in" | The same terminal, for that account -> its line shows the email the program now reports. Never signed in: the cell shows only the Sign in button, and the account is in use as soon as it is signed in | As UC-002. He logs in with another account than before: the line shows that account, and the page says so. That account is on another line too: both lines stay, and the page says so. The sign-in can't be confirmed: the line says "Couldn't check" and the page asks for Check again. | Changed | Codex and Grok: a button without a terminal; Claude and Antigravity: a hint to use their command line | REQ-003 | Supported Normal Scenario (the user, 2026-12-21) |
| UC-012 | User | User leaves or reloads the page while a sign-in runs | It goes on; when he returns, the terminal is there with what was printed so far | The close icon, the program's end or the 10-minute limit ends it | New | A running sign-in already outlives the page (E-31) | REQ-003 | Supported Normal Scenario: the browser takes him away from the page |
| UC-003 | User | User presses "Switch" on another account | It is the one in use, and every agent running on that runtime is stopped at once, idle or working (UC-005) -> new agents use it; a stopped one uses it from its next message (UC-004). The page says so | Its sign-in ended since the last check, or can't be read: refused with the reason, the account in use stays and no agent is stopped. An agent can't be stopped: the switch stands, and the page says how many still use the old account | New | Terminal sign-out and sign-in | REQ-004, REQ-005 | Supported Normal Scenario |
| UC-004 | System | User sends a message to an existing conversation of that runtime after a switch | The agent starts on the account in use and takes the work over: the provider's conversation is a new one, the agent first reads its own work journal, and the chat in AutoByteus goes on unchanged | The agent does not start: the message fails with the reason, as today. The conversation was already begun on the account now in use, and was not used on another one since: it simply continues | New | A run whose provider conversation is lost, or that changes its runtime, already continues from its work journal (E-22, E-43) | REQ-006 | Supported Normal Scenario; the user's decision D-8 |
| UC-005 | User | User switches while agents of that runtime are running, idle or working (a reply or a background task) | They are stopped at once, as with Stop. What was said and done stays in the chat. The page says that working agents were stopped. A message continues each on the new account (UC-004) | None: a stopped agent is not continued by itself | New | Not applicable | REQ-006 | Supported Normal Scenario; the user's decision D-8 |
| UC-006 | User | An agent stopped at a usage limit; the user switches the account in Settings, returns and presses Continue on the failed-turn card | With several accounts the card names the one that reached the limit, by email. The work continues on the account in use, from the work journal (UC-004) | The account in use is at its limit too: the card shows that account's limit and reset | Changed | Continue retries on the same account (E-12) | REQ-006, REQ-007 | Supported Normal Scenario; the wording of the card depends on D-2 |
| UC-007 | User | User removes an added account | After a confirmation it is signed out with the vendor's own command and its folder is removed. The user's chats and work journals stay in AutoByteus; the provider's own copy of that account's conversations goes with the folder | Not offered on the account in use, nor on the sign-in he had before AutoByteus (removing that would sign him out in his own terminal). An agent that Switch could not stop still runs on it: refused until it is stopped. The runtime is being installed or updated, or the account is being signed in: not possible until that ends. | New | Not applicable | REQ-008 | Supported Normal Scenario |
| UC-008 | System | The sign-in of the account in use ends | The run fails and says that the runtime is signed out, with a way to Settings → Agent Runtimes, where that line is amber with "Sign in". With several accounts a failed-turn card also names the account by email | The user switched meanwhile: the card says which account is used now, and that he can continue; if that one is signed out too, it says to sign in again. AutoByteus never falls back to another account by itself | Changed | A general sign-in failure (E-05) | REQ-005, REQ-009 | Supported Normal Scenario |
| UC-009 | User | User has one account and never adds another | Agents run as today. The page shows his email instead of "Signed in", and "+ Add account" | Signed out: the Sign in button | Changed (page only) | Each vendor's default store (E-02) | Same behaviour of agents | Supported Normal Scenario |
| UC-010 | System | The node is relayed | Same as current; the accounts are not used, and the row stays as today, with no account list and no Add account | Same as current | Passing through | Relay configuration (E-09). The API-key case this row had was removed with the choice itself (autobyteus-888) | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| AutoByteus moves work to another account by itself at a limit | Not permitted | Terms, and the user's direction for this phase | T-A3, T-O3, T-X2 |
| The usage-limit card offers another account | Unclear | It ties the feature to passing a limit | D-2; Anthropic's answer |
| AutoByteus reads, keeps or moves a sign-in, or offers a login page of its own | Not permitted | Terms; the user: "we never manage anything for the user". Starting the unmodified program's own login command, visibly, is D-5 | T-A1, E-30 |
| Another person's account, or a pool shared by several users | Not permitted | Terms; not requested | T-A1, T-A4 |
| A different account for each agent, at the same time | Unclear | Not requested; one active account per node meets the goal | A later request |

## Scope Guardrail (Mandatory)

### In Scope

UC-001 to UC-008, UC-011 and UC-012, for **Claude, Codex, Grok and Antigravity**, on the node the window is bound to. One set of rules for all four; only the account's folder and the login command differ.

### Out Of Scope

- Automatic switching, and any change to Model Routing. The Model Router keeps reading usage limits; it reads the active account's and never chooses an account.
- DeepSeek Harness and the native runtime: they use API keys, so they have no accounts.
- API keys and the Key Vault; "Continue with my API key" (autobyteus-773).
- Removing subscription logins from the provider relay (D-4, decided: its own Task, FU-003).

### Non-Goals

- Proving in automated tests that two real subscriptions work; that is a check by the user on his own accounts, per provider, before release.
- Naming accounts by hand (labels, renaming), and showing plan or usage on this page. Model Routing shows the usage of the account in use.
- The Applications setup page's own sign-in step: unchanged.
- Signing in on a node that has no browser of its own: as today, status only.

### Preserved Behavior Boundary

UC-009 (agents), UC-010. The vendor programs run unmodified and keep their own credentials.

### Prerequisites

None. The Key Vault server (autobyteus-779) is done.

### Review Authority

As in the template: a blocking finding cites a REQ, AC or UC ID; new behavior or policy is a Requirement Gap that needs the user's approval.

## Requirements

| ID | Requirement | Use cases | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | Each node keeps, per runtime (Claude, Codex, Grok, Antigravity), a list of the user's accounts: the sign-in his vendor program already has (his own, always first) and the ones he adds. Exactly one is in use; at first it is his own. | UC-001, 009 | Must | Identify the account in use | E-06 | Task |
| REQ-002 | An account is shown by the email its vendor program reports, with the organization only where two accounts of a runtime have the same email. The one in use stands out by colour; a sign-in that ended or can't be read looks different from a signed-in one. Reading them uses no tokens. | UC-001 | Must | "Which account" at a glance | E-28 | User, 2026-12-21 (D-6, D-7) |
| REQ-003 | The user signs in from the page, for all four runtimes: AutoByteus runs the unmodified vendor program's own login command in a visible terminal under the runtime's row, and the user logs in on the vendor's page. Adding an account is one such sign-in; it never changes which account is in use. | UC-002, 011, 012 | Must | Many users can't use a terminal | E-29, E-31 | User, 2026-12-21 (D-5) |
| REQ-004 | The user switches to a signed-in account with one action inside AutoByteus. | UC-003 | Must | The goal | E-06 | Task |
| REQ-005 | The account changes only by the user's action. AutoByteus never switches, suggests or falls back to another account by itself. | UC-003, 008 | Must | Terms; this phase | N/A | Task |
| REQ-006 | A switch applies at once. Every agent running on that runtime is stopped, idle or working. New agents use the new account; an existing conversation uses it from its next message, continued from its work journal. The same rule holds for all four runtimes. The page says this at the switch. | UC-003 to 006 | Must | One rule that does not depend on whether a provider accepts another account's conversation | E-43, E-44 | User, 2026-12-21 (D-8) |
| REQ-007 | At a usage limit, and when a sign-in ended, the card names the account it happened on when the runtime has several, never a wrong one, and offers no other account. | UC-006, 008 | Must | T-A3 | E-12 | D-2 |
| REQ-008 | The user can remove an account he added, not his own sign-in and not the account in use. Removing it signs it out with the vendor's own command and keeps every chat and work journal in AutoByteus. | UC-007 | Must | Control over his sign-ins; never sign him out of his own tools | E-11 | Designer; told to the user 2026-12-21 |
| REQ-009 | AutoByteus never reads, copies, stores, moves, shows or logs an account's credential or token. What a sign-in prints is only shown in its terminal and never stored or logged; what the user types there goes only to the vendor's program. AutoByteus keeps folders, the choice of account and, on that node only, the email and organization the program reported. | all | Must | T-A1; the user: "we never manage anything for the user" | N/A | Task; D-5, D-6 |
| REQ-010 | Account folders have the protection the vendors' own folders have today: private to the user, refused for folder sharing. Folder paths and account emails never appear in prompts, tool answers, conversation history or other agent-visible text. | all | Must | They hold sign-ins; emails are private | E-13 | Task |
| REQ-011 | Changing the account changes only the account: the user's settings, instructions, skills and plugins of that runtime are the same on every account, and the commands an agent runs see the user's own home. Known exception, said on the page: MCP servers the user added inside Claude Code itself belong to one account. Since SR-015 the same is true of what Claude noted in its own memory folder, which lies beside its conversations. | UC-003, 004 | Must | A separate folder otherwise starts empty (T-A5) | E-17 | Designer |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected outcome | Failure outcome | Verification intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 002 | 001, 009 | Update with one existing sign-in | One line with its email, in use, and "+ Add account"; agents run as before, no new sign-in | Signed out: only the Sign in button | Automated |
| AC-002 | 001, 002 | 001 | Several accounts: one signed out, one unreadable, two with the same email | The one in use green (amber when its sign-in ended); the others grey; the unreadable one says "Couldn't check"; the same email twice shows the organizations. No plan, no usage | No email reported: "Email unknown" | Automated |
| AC-003 | 003, 009 | 002 | Add an account | The login command runs in the terminal for a new sign-in only; the account then appears by its email and is not in use; the user's own sign-in is untouched | Cancelled, failed, timed out or not confirmed: nothing added, no folder left. Already listed (same email and organization): nothing changes, said so | Automated with stand-in programs; the user's check on real accounts |
| AC-004 | 004, 006 | 003 | Switch to another account; start a new agent | The new agent's process runs on it | Sign-in ended or unreadable: refused, the account in use unchanged. No running agent is stopped then | Automated |
| AC-005 | 006 | 004 | Switch; message a conversation begun on the other account; for each of the four runtimes, a single agent, a Team member and an application's agent | A new provider conversation on the account in use; its first message tells the agent to read its work journal, and that the user did not refuse a step that was interrupted (SR-018); the chat shows everything from before and one line that the account changed. A second message on the same account continues that conversation, without another hand-over | The agent does not start: the message fails with the reason | Automated; the user's check on real accounts |
| AC-006 | 006 | 005 | Switch while one agent works, one is idle and one is just starting | None of them is left running on the old account; the interrupted reply is marked as interrupted; the page says that working agents were stopped; each continues with its next message on the new account. The one that was just starting starts on the new account instead, and the message that started it arrives there, once. An agent stopped before is not touched | One can't be stopped: the switch stands and the page says so | Automated |
| AC-007 | 005, 007 | 006 | The account in use at its limit, another account free | With several accounts the card names it by email, and its reset; nothing switches and no other account is offered. With one account: as today | The failed account is no longer in use: its email, no reset time. It was removed, or its line is another account now: no name and no reset; never a wrong name or another account's reset | Automated |
| AC-008 | 006 | 006 | After AC-007, switch, press Continue | The work continues on the account in use, from the work journal | That one at its limit: its own reset is shown | Automated |
| AC-009 | 008 | 007 | Remove an added account | Signed out, folder gone; every chat still opens, and a message continues it on the account in use | In use, or the user's own sign-in: not offered, and refused by the node. The runtime is being installed or updated: not possible meanwhile. An agent still runs on it: refused with the reason, nothing deleted or signed out | Automated |
| AC-010 | 005, 007 | 008 | The sign-in of the account in use ends | The run fails and says that the runtime is signed out, with the way to Settings → Agent Runtimes; with several accounts the failed-turn card names the account. The stored text holds no email and no folder path | Switched meanwhile: the card names the account used now. Never runs on another account by itself. A start that is refused names the runtime only | Automated |
| AC-011 | 009, 010 | all | Scan data, logs, API replies, conversation history and agent-visible text after a sign-in; try to share an account folder | No credential, token, sign-in output or typed input anywhere; emails only in the node's accounts file and the page's and card's own answers; sharing refused | — | Automated |
| AC-012 | 011 | 003, 004 | A personal instruction, skill and setting exist | The same on both accounts | Claude's own MCP servers are per account | Automated |
| AC-013 | 001 | 010 | A relayed node | Runs as today; the row is today's, with no account list and no Add account | — | Automated |
| AC-014 | 006, 008 | 002, 004, 007 | Claude, Codex, Grok and Antigravity: add an account and switch to it, have a conversation, switch back, message it; remove the added account; message it again | It goes on each time with its chat complete: from the work journal after a change of account, and in the same provider conversation while the account stays. AutoByteus writes nothing into the user's own vendor folder | As AC-005 | Automated with stand-in programs; the user's check on real accounts |
| AC-015 | 003 | 011 | Press Sign in on a runtime that was never signed in, and on an account whose sign-in ended, for each of the four runtimes | The vendor's login command runs for that account; the line shows the reported email; never signed in: it is in use at once | Another account than before: the line shows it, said so; also on another line: both stay, said so. Not confirmed: "Couldn't check", with Check again as the way on | Automated with stand-in programs; the user's check on real accounts |
| AC-016 | 003, 009 | 012 | Leave, reload, or open a second window during a sign-in | The same terminal with everything printed so far; typing works | Close icon, program end or 10 minutes: the program is ended and nothing of it stays running. No update of that runtime can start meanwhile, and no sign-in during an update | Automated |

## UI, Interaction, And Experience Requirements

- Applicable: Yes. The table of today with "Accounts" instead of "Account": one line per account (dot, email, Switch or Sign in, trash icon), then "+ Add account"; the sign-in terminal pushes down under the row. The user approved this page on 2026-12-21 ("right now the UI is perfect").
- Text at a switch: "Agents use {email} from their next message." When working agents were stopped, also: "Agents working on {email} were stopped. Send a message to continue." When some could not be stopped, instead: "{n} agents could not be stopped and still use {email}. Stop them, then continue." The places and the look are the approved ones; only these words and the Remove refusal change (D-8)
- Every text in English and zh-CN.
- A window that can only show a remote node's status (no browser can open there) offers Switch and Remove, but not Add or Sign in, as today's rule.
- Product Design: the redesign `runtime-accounts-redesign-498` in the design repository `autobyteus-web-design`, merged. Its UI/UX specification (`tickets/done/runtime-accounts-redesign-498/ui-ux-spec.md`, VIS-01 to VIS-39, on `personal` @ `3c327d02`; he approved the content at `8e8c938d`) replaces the first design (`4b73aa7c`). The rules of every case were corrected by the Solution Designer on 2026-12-21 (L-1 to L-17, solution-revision-record.md, SR-010).

## Quality And Non-Functional Requirements

| ID | Related | Area | Requirement | Scope | Verification |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-009, 010, AC-011 | Security, Privacy | As stated there | All | Automated scan |
| QR-002 | REQ-003, 005, 007 | Compliance | Terms re-read before release | All four | Delivery |
| QR-003 | DEC-011 | Release | The ticket ends with a beta release that contains it; no stable release | Desktop and server | Delivery, by `RELEASE.md` |

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes, new: the list of added accounts and the choice, and the last reported email and organization per account. Without them the user's own sign-in is in use, so nothing is migrated.
- Must be preserved: today's sign-ins, the vendors' settings, and every chat and work journal in AutoByteus. A conversation from before this ticket, and any on an unchanged account, continues in the provider's own conversation as today.
- Acceptable loss (D-8): a removed account's sign-in and the provider's copy of its conversations; at a change of account, what the provider's conversation held beyond the work journal (the journal shortens long tool output), and the rest of a reply or background task that Switch stopped.

## External Contracts And Dependencies

| Contract | Constraint | Evidence | Risk |
| --- | --- | --- | --- |
| `CLAUDE_CONFIG_DIR`, `CODEX_HOME` | One folder per account | T-A5, T-O2 | Low; documented |
| `GROK_AUTH_PATH` | One sign-in file per account | E-15 | Medium: named in Grok's own guide, not in its list of variables |
| `HOME` for Antigravity | One home folder per account | E-15, E-17 | Medium: Antigravity has no variable of its own; a Linux desktop keyring is not checked |
| Provider terms | Manual use of one's own accounts | T-A1 to T-A5, T-O3, T-X2, T-G1 | Unclear when the purpose is to pass a limit (U-1). OpenAI and xAI forbid circumventing rate limits in so many words |

## Assumptions

| ID | Assumption | Validation | Status |
| --- | --- | --- | --- |
| ASM-001 | A sign-in finished in the in-app terminal works for all four programs; an agent then works on that account; signing one account out leaves the user's other sign-ins alone, also when both are the same account | The check with the user on real accounts (below), per provider, before release | Open |
| ASM-002 | OpenAI accepts a Codex conversation begun on another account | Not needed any more: no conversation is continued on another account (D-8, E-43) | Closed by D-8 |
| ASM-003 | On Linux (a desktop, Docker, and the Windows app, whose server runs in its own Linux) two Antigravity accounts stay apart in the system keyring | A check on Linux during implementation; if not, Antigravity accounts are not offered there | Open |

### The Check On Real Accounts, With The User (DEC-009)

The user registers a second account and does this check together with the API/E2E engineer, after the automated checks pass and before release.

- **Who does what (the user, 2026-12-21).** The API/E2E engineer starts a separate test instance of the app and hands it over. The user works in it himself: "+ Add account", the sign-in on the vendor's page, Switch, Remove. The engineer tells him the next step, watches the result and records it. The engineer never enters, reads, copies or records a password, code, token or sign-in file, and records no email.
- **Set-up.** An isolated desktop instance of the build under test (`docs/isolated-app-instances.md`), with its own window and its own temporary app data folder. Its first account is the user's real own sign-in on this computer, the second one is what he adds there. So the user's running AutoByteus and its data are not touched. His own accounts stay signed in. Only new test conversations are used, never his existing ones.
- **The end.** Every account added there is removed on the page (Remove signs it out) before the instance is stopped. Stopping deletes the instance's data folder, and a sign-in in the system keychain would otherwise be left behind. If the check takes several sittings, the instance keeps its data folder (`--keep`).
- **When.** Only when the user is there and says that he is ready. Nobody starts it without him.

| Step | Expected | Settles |
| --- | --- | --- |
| 1. Start a test conversation on his own account, and tell it a word to remember | A reply | — |
| 2. "+ Add account", sign in with the second account | The terminal closes; the second email is in the list, not in use; his own account is unchanged | AC-003, ASM-001 |
| 3. Switch to it and start a new agent that uses a tool | It works on the second account | AC-004 |
| 4. Ask the conversation of step 1 for the word | The agent works on the second account and knows the word from its work journal | AC-005 |
| 5. Give an agent a longer task and switch back while it works | It stops at once and the page says so; a message continues the task on his own account | AC-005, AC-006 |
| 6. Remove the second account | It is gone; his own account is still signed in; the chats are still there and can be continued | AC-009, AC-014, ASM-001 |
| 7. Only after asking him again, because his own sign-in could end: add the account he already has | "… is already in the list"; his own account is still signed in | AC-003, ASM-001 |
| 8. Codex, if he has a company workspace | Its name is reported, so it is told apart from his personal account | ASM-001 |

- **Per provider.** Done for each provider for which he has a second account. The others are recorded as Not Tested, never as passed, and the user decides about them before release.

## Decisions

| ID | Question | Reasoning | Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| D-1 | Build accounts with a manual switch now, and for which providers? | Anthropic documents several accounts, one folder each. It does not say whether changing accounts to pass a limit is acceptable, and its Usage Policy forbids bypassing restrictions. The feature never signs in, never handles a credential and never switches by itself. | Yes, and send the draft letter at the same time | User | **Decided 2026-12-21: yes, all providers in this ticket** ("Let's do it for all of them. Not next tickets.") |
| D-2 | Should the usage-limit card offer another account? | A button that appears because a limit was reached makes passing the limit the feature's purpose, which is the unclear part | No, until the providers answer | User | Recommendation applies; told to the user, who called the proposal right |
| D-3 | Do existing conversations move to the new account? | Otherwise the conversation that stopped could never continue on the new account | Yes, from the next message | User | Yes, from the next message, stands. How (reopening the provider's conversation) and "work in progress finishes first" are replaced by D-8 |
| D-4 | Keep, restrict or remove subscription logins in the provider relay (autobyteus-581, autobyteus-19)? | The relay stores or reads a login and makes calls with it for another machine; Anthropic says developers may not "collect, store, or intermediate" them. More accounts do not change that | The relay carries API keys only; Claude, Codex and Grok logins are removed. A machine that runs on a subscription signs in itself | User | **Decided 2026-12-21:** "the relay only works for API keys, but for credentials, we don't support that anymore." Its own Task after this one |
| D-5 | May the page start the vendor's own login command in a visible terminal inside AutoByteus, for Claude and Antigravity too? | Many users don't know how to open a terminal. The command, the program and the browser login are the same as in a separate terminal (E-29); Anthropic's page does not name this case (E-30), and the user was told that this is a reading, not a guarantee | Yes: AutoByteus starts the unmodified program's own login command and shows it; the user signs in on the vendor's page. AutoByteus never handles, reads, stores or logs credentials | User, 2026-12-21: "When user clicks sign in there, we just use the PTY to invoke the command for the user … we never manage anything for the user." | **Decided** |
| D-6 | How is an account named? | "Signed in" does not say which account is in use; all four programs report the email (E-28) | By its email, on this page and on the failed-turn card only; replaces DEC-002 | User, 2026-12-21; page approved the same day | **Decided** |
| D-7 | Show usage, plan and an "In use" label on the page? | Model Routing shows usage; the email is enough; colour shows the account in use | No to all three. Known cost, told to the user: how much another account has left is visible only after switching to it | User, 2026-12-21 | **Decided** |
| D-8 | What happens to running agents and to a provider's conversation at a switch? | Codex conversations hold parts only the first account can read; a refusal can come after the conversation opened, and then nothing takes over (E-43). No vendor documents sharing. AutoByteus already continues an agent from its work journal when its runtime changes | For all four runtimes: stop every running agent at once, idle or working, then hand over from the work journal. No shared conversations | User, 2026-12-21: "Let's do handover for all the solutions"; "Don't let it finish no need" | **Decided** |
| DEC-005 | How do two sign-ins count as one account? | A person can have one email in two organizations | Same email and same organization (Codex: workspace) as the program reports them | Solution Designer | Decided |
| DEC-008 | Is what a program reports stored in one form for all providers, or in each provider's own fields? | The providers report different things; the user: each "just reflected the real provider … it's not like we have to make them the same" (2026-12-21) | Each provider's own fields, in a part of its own; the ids and the choice are the same for all | User's direction; model by the Solution Designer | Decided |
| DEC-006 | What happens when a sign-in finishes with an account that is already listed? | Moving a sign-in between accounts would mean handling credentials | Add: the new sign-in is discarded. Sign in on a line: the line shows what its program reports, even if that is on another line too | Solution Designer | Decided |
| DEC-007 | Is the user's own sign-in removable? | It is the sign-in of his own terminal | No | Solution Designer; told to the user twice, no objection | Decided |
| DEC-001 | One active account per node, or one per agent? | The request is a simple switch | Per node | Solution Designer | Decided |
| DEC-003 | One account manager, or one per provider? | The rules (list, one active, refusals, removal) are the same for all four; only the folder and the sign-in differ | One manager, with a small strategy per provider, as the runtimes already have | Solution Designer | Decided |
| DEC-002 | How are accounts named? | — | Replaced by D-6 | Solution Designer | Superseded |
| DEC-009 | How is the feature checked on real second accounts? | Only a real second account shows whether the sign-in, the switch and the hand-over work with the real programs. The user does not want to have to work out the test alone | He registers a second account and does the check with the API/E2E engineer, who guides him ("The Check On Real Accounts"). It is the one exception to "no live account changes", and only with him present | User, 2026-12-21 | Decided |
| DEC-010 | Evidence for API-10g (Grok on an added account; AC-001, AC-004, AC-005, AC-012), as DEC-004's gate can't be used there? | The product removes the variables that gate needs; Grok 1.x accepts a local login and model server | 1.x: the real program end to end with a local login server. 2.x: a test-only adapter around the real program. Loopback only (solution-revision-record.md, SR-013) | Solution Designer, 2026-12-21, under the user's constraint "no live account changes"; the user informed | Decided |
| DEC-011 | Is this ticket released, and how? | The release guide asks for the user's decision; until now none was recorded | A beta release, with the merge into `personal` that it needs, after the release guide's own checks and QR-002 pass. No stable release. Steps 7 and 8 of the check on real accounts were not done; they are recorded as Not Tested, the user is told so, and they don't hold the beta unless he says so | User, 2026-12-22: "This ticket needs to release a beta" | **Decided** |
| DEC-004 | Evidence for API-10 (AC-001, AC-004, AC-005, AC-012; TESTING.md "Runtime offers and agent launches"): which environment runs the real CLIs, given that no real account may be used? | TESTING.md asks for real CLIs, disposable homes and a local model endpoint where supported. The ticket forbids real sign-ins and credentials. IMP-02: `agy` exits before it sends any request | Codex, Claude and Grok: real CLIs, disposable homes and a loopback responder, through the product's account path (details in solution-revision-record.md, SR-008 addendum). Antigravity's instructions, tool and reply on an added account: accepted untested scope for this round, recorded as Not Tested (not a pass) and added to the user's pre-release check (ASM-001). Release waits for that check | Solution Designer, 2026-12-21, under the user's constraint "no live account changes"; the user informed | Decided |

## Traceability

| Requirement | Use cases | Acceptance criteria |
| --- | --- | --- |
| REQ-001, 002 | UC-001, 009, 010 | AC-001, 002, 013 |
| REQ-003 | UC-002, 011, 012 | AC-003, 015, 016 |
| REQ-004, 005 | UC-003, 008 | AC-004, 007, 010 |
| REQ-006, 007 | UC-003 to 006 | AC-004 to 008, AC-014 |
| REQ-008 | UC-007 | AC-009, AC-014 |
| REQ-009, 010 | all | AC-011 |
| REQ-011 | UC-003, 004 | AC-012 |

## Architecture Phase Input

- Verify: what happens when a vendor program replaces a shared entry (a link) with a file.
- Verify: environment values that outrank a sign-in (`CLAUDE_CODE_OAUTH_TOKEN`, profiles, vendor API keys, an existing folder variable) for "Default" and for added accounts.
- Answered: running agents are stopped at a switch (D-8).
- Windows: nothing of its own. The Windows app runs its server in its own WSL Linux (the user's remark, 2026-12-21; E-40).
- Expected classification: Large, High (a new stored contract, sign-ins, conversation continuity); confirmed with the design.

## Readiness Check

- Use cases listed with status, evidence and desired behavior: Yes
- Scope and non-goals clear: Yes
- Requirements testable and traceable: Yes
- Rejected scenarios recorded: Yes
- Product design: approved by the user as a page; the specification follows
- Assumptions and decisions visible: Yes
- Content ready for approval: Yes
- Remaining content blocker: none
