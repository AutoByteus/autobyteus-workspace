# Solution Revision Record

| Revision ID | Phase | Trigger | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Task autobyteus-927 | N/A | Draft | all | First coherent requirements draft, used for the Product Team's design |
| SR-002 | Requirements | The Product Team's design, first round (`145a426a`) | Draft | Draft | UC-006, UC-007, UC-013, REQ-010 to REQ-012, AC-010 to AC-012, DEC-008, DEC-009 | Design checked; requirements extended; corrections asked |
| SR-003 | Requirements | The Product Team's design, second round (`1a87a6e5`) | Draft | Draft, ready for the user | DEC-010, DEC-011, REQ-003, DEC-002 (wording) | Design consistent with the requirements; no further corrections |
| SR-004 | Requirements | The user's direction in this conversation, 2026-12-23 | Draft, ready for the user | Draft | all | A conversation instead of forms and pages; creating, evaluating and improving in one place; several at once |
| SR-005 | Requirements | The Product Team's third round, early version (`631118e8`) | Draft | Draft | AC-003, REQ-014 | Direction right for the Solution Designer; shown to the user |
| SR-006 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-013 withdrawn; REQ-015, AC-011, DEC-002, DEC-007, DEC-011 | One fixed builder, nothing else to select |
| SR-007 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-014, UC-015, REQ-009, REQ-016, REQ-017, DEC-007, DEC-012, DEC-013, PRE-001 | Two kept, signed-in computers, old and new, visible in the Agent Builder |
| SR-008 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-014, DEC-014 | The builder guides the preparation; the page creates both computers |
| SR-009 | Requirements | The two computers in the design (`9c65fa4d`) | Draft | Draft | UC-006 | Design of the first evaluation right; shown to the user |
| SR-010 | Requirements | The complete design (`e6d874cf`) | Draft | Draft, ready for the user | DEC-015 | Design complete and consistent; no corrections |
| SR-011 | Requirements | The user's words on the complete design, 2026-12-23 | Draft, ready for the user | Draft | UC-014, REQ-016, REQ-018, DEC-014, PRE-001, PRE-002 | The builder creates the two computers itself and asks for the sign-in |
| SR-012 | Requirements | autobyteus-54's draft requirements (its SR-003) | Draft | Draft | UC-014, DEC-016, PRE-002 | 927 uses 54's request as it is |
| SR-013 | Requirements | The builder creates the computers itself, in the design (`41c1a7f7`) | Draft | Draft, ready for the user | DEC-015 | Names with a hyphen; design consistent, no corrections |
| SR-014 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-016, REQ-002, REQ-010, REQ-015, REQ-019, REQ-020, AC-001, AC-011, AC-014, AC-015, DEC-007, DEC-010, DEC-011, DEC-017 | The builder is the Agent Package Creator from its GitHub package, not an internal agent |
| SR-015 | Requirements | The user's question what the right product is; the state without the package (`056f39b9`) | Draft | Draft | DEC-018, DEC-019, REQ-006 | Own copy for package agents; removing the evaluation cards recommended to the user |
| SR-016 | Requirements | The user's words, 2026-12-23 | Draft | Draft | REQ-002, REQ-008, REQ-009, REQ-014, REQ-017 to REQ-019, REQ-021, AC-006, AC-013, AC-016, DEC-007, DEC-019, DEC-020 | Thin page; the package names the builder |
| SR-017 | Requirements | The user's idea, 2026-12-23 | Draft | Draft | REQ-002, DEC-020 | The mark is on the agent or team, not a file of the package |
| SR-018 | Requirements | The user's words, 2026-12-23 | Draft | Draft | REQ-002, REQ-015, AC-011, DEC-020, DEC-021 | Found by the category `agent-builder`; a choice when there are several |
| SR-019 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-001, UC-002, REQ-004, REQ-014, REQ-022, AC-003, DEC-004, DEC-022 | The page starts from the list of agents, by drag or click, not from a chat |
| SR-020 | Requirements | The user's words, 2026-12-23 | Draft | Draft | REQ-004, DEC-022 | Select to evaluate, write to create, go on in the conversation |
| SR-021 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-003, REQ-013, REQ-015 | Runtime and model are chosen for both ways; a new agent is added when it is finished |
| SR-022 | Requirements | The user's words, 2026-12-23 | Draft | Draft | REQ-018, AC-012, AC-017 | One right panel with a collapse button; the computers stand beside the sign-in question |
| SR-023 | Requirements | The user's words, 2026-12-23 | Draft | Draft | UC-001, UC-002, REQ-004, REQ-014, AC-003, DEC-004, DEC-022 | Back to one chat, with the list of agents beside it |

### SR-001: first requirements draft

- Classification: Initial Baseline. Triggering evidence: the user's words in the Task; investigation E-01 to E-10.
- Requirements status: Draft. Design status: not created.
- Approval: none yet. The user decides DEC-003 and approves the requirements with the design; nothing is built before.
- Prerequisite: PRE-001 (autobyteus-924), sent to `/project_task_manager`.
- Next action: the Product Team designs from `product-design-request.md`; then the check of its result and the user's approval.

### SR-002: the design's first round

- Classification: Refinement. Trigger: the Product Team's message of 2026-12-23 with commit `145a426a` and its eight points.
- Checked: the specification and all 42 pictures against UC-001 to UC-011 and the app's own pages.
- Accepted: DEC-008. Added from the designer's points: verdict words (UC-006), REQ-010, REQ-011, the hidden evaluator in REQ-012.
- Added from the check: comparing versions not evaluated before (UC-013), runs outside Workspaces (REQ-012), a restart as a reason
  (UC-007), the corrected duration (DEC-009, my error in the brief).
- Asked of the Product Team: these corrections, and the list without its second filter.
- Approval: none yet. DEC-003 is still open with the user.
- Next action: check the corrected design, then show it to the user with the requirements.

### SR-003: the design's second round

- Classification: Refinement. Trigger: the Product Team's message of 2026-12-23 with commit `1a87a6e5`.
- Checked: the changes in the specification and its texts, and every changed or new picture, in English and Chinese. All eight corrections are in.
  Not done: clicking through the reference myself.
- Decided: DEC-010, DEC-011. Corrected: the claim that one agent did all 33 evaluations (authorship was not checked report by report).
- Approval: none yet. The user approves the requirements and the design together and decides DEC-003.
- Next action: his answer; then the Product Team is told, and the architecture phase starts.

### SR-004: the user's direction

- Classification: Requirement change by the user, after he saw the second round.
- He decided: the place is a conversation with the evaluator; it also creates agents and teams; several run at the same time.
- Superseded: the design of the second round (`1a87a6e5`) and the requirements it was made from (form, list with verdicts, result pages).
- Kept: own menu item, computers, verdict in words, kept copies, the runs outside Workspaces, the usual model.
- Decided by the Solution Designer: DEC-007 (one agent), DEC-008 (asks before it changes an existing agent). IDs assigned anew.
- Approval: none yet; the user approves with the design.
- Next action: the Product Team's third round.

### SR-005: the third round's early version

- Checked: the specification, all 17 pictures, and the first journey clicked through in the reference.
- Accepted from the designer: one click opens an agent's conversation (AC-003); one conversation for each agent or team (REQ-014).
- Asked: evaluating must be visible on the opening page.
- Done by the designer in `bac40885`: evaluating is named on the opening page and is an equal answer after the click. Checked.
- The user chose the name Agent Builder (DEC-010). The remaining states and Chinese texts are being designed.
- Approval: none yet; he approves the finished design with these requirements.

### SR-006: one fixed builder

- The user: the Agent Builder must not offer many things to select; it creates, evaluates and optimizes, as the Agent Package Creator does.
- Withdrawn: choosing an own agent or team in the builder's place (UC-013). Recommended to him: the builder is internal (DEC-011).
- The Product Team was told and includes it in the version it is finishing. Approval: none yet.

### SR-007: the two computers and the sign-in

- The user: tests run in two computers with AutoByteus inside, one old, one new; he signs in there; the UI must show this.
- Changed: the tests' computers are kept and signed in once, not temporary with an API key only. One pair tests one comparison at a time,
  which replaces "two comparisons at the same moment" (DEC-013, open with the user).
- PRE-001 grew: autobyteus-924 has to make a computer use its own sign-in. The same idea is its option E.
- Asked of the Product Team: the sign-in, the two computers side by side, waiting. Approval: none yet.

### SR-008: the guided preparation

- The user: the evaluator guides the user to two computers and the sign-in, as prerequisites of an evaluation; he asked for a suggestion.
- Suggested: DEC-014. The Product Team was told. DEC-013 is still open with him. Approval: none yet.
- Added after his next words ("more like a studio"): the setup has a fixed place on the page (REQ-018). The Product Team was told.

### SR-009: the two computers in the design

- Checked: pictures VIS-040 to VIS-053, and the first evaluation clicked through from the agent to the result, both sign-ins included.
- Accepted from the designer: keeping a new version without a comparison (UC-006); both sign-ins at the first setup; engine and computers as two steps.
- Still to come from the designer: the remaining states, Chinese texts, full specification. Approval: none yet; DEC-011, DEC-013 and DEC-014 were
  recommended to the user, and he has not objected.

### SR-010: the complete design

- Checked: the full specification and all 45 pictures. The first evaluation was clicked through in `9c65fa4d`; the states added since were not clicked through by me.
- Decided: DEC-015. No corrections asked.
- Approval: none yet. The user is asked to approve the requirements and the design together, with DEC-011, DEC-013 and DEC-014 as recommended.

### SR-011: the builder prepares the computers itself

- Classification: Requirement change by the user, when asked for the approval. The rest of the design (`e6d874cf`) he did not question.
- Replaced: the page's own setup (its button Create and its steps). The builder does it with its tools and skill; the page only shows.
- New prerequisite: PRE-002 (autobyteus-54). PRE-001 grew: an agent has to be able to create a kept computer with AutoByteus.
- Next action: the Product Team changes this part; then the user's approval.

### SR-012: one form for asking the user

- Two Product Teams had begun to draw the same request. 54 owns it; 927 shows a placeholder and withdraws its three extra wishes (DEC-016).
- Both sides were told. Next action: as in SR-011.

### SR-013: the design with the builder creating its computers

- Checked: the changed specification and all 36 changed pictures. The way from the new agent to the kept new version was clicked through in Chrome over
  the shared address: both screens connect, a missing sign-in is named, "Done" starts the evaluation; no page errors.
- DEC-015: the names have a hyphen, because the product refuses a colon in a kept computer's name.
- Accepted: the evaluation goes on when the user writes, not by itself after the last sign-in (DEC-016); the user switches View only to Control himself;
  the Computer Engine is installed in Settings; the builder says the download size and does not ask first; the screens are small and can be maximized.
- For the build: the app lists kept computers in the Computers tab only in its own window, not in a browser.
- Approval: none yet. The user is asked to approve the requirements and the design together, with DEC-011 and DEC-013 as recommended.

### SR-014: the builder comes from its package

- Classification: Requirement change by the user, when asked for the approval. He rejected my recommendation of an internal agent (DEC-011): it could
  improve only with app releases. Confirmed in E-20.
- The design stays, except one new state: the package is missing (UC-016). The Product Team is asked for it.
- Smaller for the app: no copy of the builder and its skills, no internal agent team. New: the page must keep working with later versions of the package (REQ-019).
- Approval: none yet. Recommended to the user: DEC-007, DEC-013, DEC-017.

### SR-015: a thin page

- The user asked how the right product should look. My answer: the app gives the place, the computers and the way to ask; everything about evaluating
  stays with the agent. The cards of the design break this, so I recommended to remove them (DEC-019). His answer is open.
- Checked: the six new pictures (VIS-003 to 006, 071, 083) and the new section of the specification; not clicked through by me. No corrections.
- The designer found that automatic updates would replace a kept new version of a package agent. Decided: the user's own copy (DEC-018).
- Approval: none yet.

### SR-016: the package names the builder

- The user agreed to the simple page ("Exactly") and asked what happens when the agent becomes a team one day.
- Answer: the package says which agent or team it is (DEC-020), so the choice between the Creator and its Team is no longer made in the app (DEC-007).
- Consequence of the thin page, decided by me: a piece of work is an ordinary conversation; no card for a created agent, no answer buttons, no own place for the computers.
- Next action: the Product Team simplifies the screens; then the user's approval.

### SR-017: a mark on the agent or team

- The user's own proposal replaces mine of SR-016. Nothing changes on the screens, so the Product Team needs no message.

### SR-018: the category, and a choice when there are several

- The user prefers the category that exists over a new field, and lets the user choose when several agents have it.
- The Product Team is asked for the choice beside the model, shown only then.

### SR-019: a list and an area instead of a chat

- The user: he does not see how many agents he can optimize, and an evaluation that runs to the end needs no chat.
- The thin page stays: the app sends one fixed order and shows a state; the builder does the rest in a conversation behind the piece of work.
- The Product Team is asked to draw it. He then sees it and decides (DEC-022).

### SR-020: two ways in, one conversation behind both

- The user confirmed it: he selects what he wants to evaluate, he writes what he wants to create, and the chat stays for further input.

### SR-021: runtime and model, and when a new agent appears

- The user: the builder is an agent like any other, so he has to choose its runtime and model, also when he drags an agent.
- The user: a new agent is shown when it is finished. Decided by me: he can have it earlier on request; which model the tested agent uses (REQ-013).
- Early look at the new main page (`2f976e24`): the four pictures seen; drag, Start, "Working" and "Needs you" tried in Chrome over the shared
  address, no page errors. The specification and the older pictures still show the earlier design. Next: the user looks at it.
- The user's first feedback: two tabs, Agents and Agent Teams, instead of one long list (REQ-022). Sent to the Product Team.
- `fbcb2915`: the two tabs, the full description outside the list, one runtime and model choice under the title. All six pictures seen, not clicked by me. Waiting for the user.
- The user on `fbcb2915`: the heading above the search is redundant. Sent to the Product Team, with the order to check every other text of the page by the same measure.
- `8ecde34b`: the redundant texts are gone, on the page and in its states. The six changed pictures seen, no corrections; not clicked by me. Waiting for the user.

### SR-022: one right panel

- The user: the list needs the collapse button of the app's panel, and a sign-in needs the computers displayed. Sent to the Product Team.
- For PRE-001 (924): the builder must be able to open the runtime's sign-in page in each computer, so that the user finds it on the screen.
- Checked: `2278b8c7`, the pictures 1, 3 and 8 to 11. The panel is right. The screens in it are too small for a sign-in; DEC-023 is asked.
- The user asked whether a person with only the downloaded app can evaluate at all. No, not with today's skill (E-24). My earlier statement that the
  evaluator uses computers today was wrong for its usual way. New: REQ-023, AC-018, U-6.

### SR-023: one chat, the agents beside it

- The user came back to the chat page after trying the page with two boxes. From that page stay: the list with its tabs, dragging, the collapse button, the Computers tab.
- He agreed that computers are the way for end users, and wants to use them himself too (REQ-023).
- He asked how to sign in, when the computer has only a server: E-25.
- The user wants to discuss the page and the sign-in before more is drawn. The Product Team was asked to stop; the address keeps showing `2278b8c7`.
- His idea for the sign-in: a window of its own for each computer, as for a controlled node. It exists for kept computers (E-26).
- Corrected: I had told the user that Sign in exists in a computer's window. It does not, because a computer is a relayed node (E-26). Idea to discuss for 924: a kept computer works like an ordinary Docker node, with accounts of its own.
- The user doubts the way with kept computers and asks for one inside the application. Recommended: test copies of the app's server on the same computer (DEC-024, E-27). His answer is open.

### SR-024: tests in two test copies

- Tried with the user's permission, works (E-28). The user: use this approach; the Mac's Claude skills and hooks in it are fine; the default
  account is enough; no browser tools needed.
- DEC-024 decided. Gone: the two computers, the sign-in, the Computers tab, the names, the enlarged screen (DEC-006, DEC-012, DEC-015, DEC-023,
  AC-017); autobyteus-924 is no longer a prerequisite. Changed: UC-014, UC-015, REQ-007, REQ-009, REQ-012, REQ-016 to REQ-018, REQ-023,
  AC-007, AC-010, AC-012, AC-013, DEC-013, DEC-014.
- Open: the user's word on the page (the chat, his agents and teams beside it). Then the Product Team gets the change.
- The user asked again whether computers with the login relay would be simpler. After the comparison he confirmed the test copies: "directly using
  the server is much better, because any user possibly can use that." The relay is no part of 927: a person with only the downloaded app cannot
  import the Claude token it needs, and Anthropic's rule on login tokens still seems to cover it.

### SR-025: the New chat page, as it is

- The user, with a picture of New chat: this page, with Agent Builder as its title; without a builder it says so and offers the package.
  Changed: REQ-001, REQ-020, UC-016, DEC-004. Sent to the Product Team.

### SR-026: a sentence instead of an install button

- The user: one click that installs a whole package scares a person who does not know what it installs. DEC-025; changed: UC-016, REQ-020,
  AC-015, DEC-017. The filled-in address in Settings is my addition.

### SR-027: the trial; no tool for asking

- Trial with the user's permission: the evaluator did a whole evaluation with only the installed app (E-32). REQ-016 needs only the skill.
- The user dropped autobyteus-54. PRE-002 dropped, DEC-016 new: plain text, no own state "needs you". The Product Team gets it with the user's
  word on the page.
- The user: the builder is the Agent Package Creator Team. Its category is `agent-builder` since `3342df0` on `main` of `autobyteus-agents` (DEC-007).
  The trial (E-32) used the Creator alone: one with the Team is still to do.

### SR-028: one button for the panel

- The user on `e4e55264`: the collapsed panel shows two icons, but it is one panel. REQ-018 changed. I had seen the picture and not noticed it.

### SR-029: a team as builder is set up like a team

- The user: with a team as builder, the page should follow the setup of an agent team. New chat already does it (E-33): REQ-024, AC-019 new.
- Checked: `61b237a7`, all pictures seen, and clicked in Chrome: collapse and open, drag, member settings, send; no page errors.

### SR-030: the page names its builder

- The user asked for the builder's name on the page and chose "Agent Builder", below it "by" and the name. DEC-026 new, REQ-001 and AC-011 changed.
- Clarified: REQ-015, the last choice that is kept includes the builder (question of the designer).
- Checked: design `1f251a6c` and `e989fb07`, the specification and the pictures VIS-112 to 120. No finding.
- For the architecture: "working" must cover the time the builder waits for its test copies; what "the files written for it" are when the user chose a workspace of his own.

### SR-031: a short instruction on the page

- The user wants the page to say what it does and how: describe a task for a new agent; drag an agent or team in and start, with a comment if one likes. DEC-027 new, REQ-001 and AC-001 changed. With the designer.

### SR-032: the text explains it to people who do not know agents

- The user: a normal user asks why there is another chat, and does not know what an agent or "optimizing" is. The text says for create and improve what he does and what he gets. DEC-027, REQ-001, AC-001 changed.
- He describes improving as looking at how the agent or team worked in the past. The builder does that today only when asked: REQ-025, AC-020 new, a change of its skill.
- Checked: design `4d607758`, pictures in every state. The exact text stands in the design's `ui-ux-spec.md`.
- For the architecture: the skill change for REQ-025 must be in `autobyteus-agents` before the app with this text is released. The text is the one place where the app names what the builder does (REQ-019); a change there needs an app release.

### SR-033: two cards with one short sentence each

- The user saw the long text on the page: too many words, and it looks like text put on the page. Two cards, one simple sentence each. DEC-027, REQ-001, AC-001 changed. REQ-025 stays.

### SR-034: plain text at the top instead of cards

- The user, to the designer: cards look like something to click, and the text belongs to the top, not right above the field. DEC-027, REQ-001 changed; the words stay. Design `53699648`; pictures 101, 105, 106, 110 checked. No finding.

### SR-035: the text at the top, the title back in the middle, an info button

- The user, to the designer, about `53699648`: only the two lines belong above, the title stays where it was, the text must not be grey, and an info button is possible. DEC-027, REQ-001 changed. Design `d2cf3f19`; pictures 101, 104, 110, 122 checked. No finding. Not yet seen by the user.

### SR-036: Create and Improve as two small diagrams

- The user, to the designer, about `d2cf3f19`: a more stylish font that catches the eye, or a drawn picture like an infographic. DEC-027, REQ-001 changed. Design `8e098f77`; pictures 101, 106, 110, 118 checked. No finding. Not yet seen by the user.
- For the architecture: the first font file in the app (Bricolage Grotesque, Open Font License, 41 KB) ships with its licence text; nothing is loaded from the network.

### SR-037: the diagrams are always there; Improve says it can decide by itself

- The user, to the designer, about `8e098f77`: "This is great"; no info button, good at every width, and Improve says that one can tell what is wrong or let it decide. DEC-027, REQ-001 changed. Design `ee7e000a`; pictures 101, 108, 123 checked. No finding. The final approval is open.
- Open question of the user: a tool for the evaluation environment, and a tab at the right for progress and results.

### SR-038: examples to click, a tab for progress and results, a tool for the test copies

- The user: typical orders to click below the field, such as creating a video producer or learning from past mistakes. REQ-026, AC-021, DEC-028 new.
- His idea of the same day: a tool that makes the evaluation environment, and a tab at the right for progress and published results, with all other tabs kept. REQ-027, AC-022, AC-023, DEC-029, DEC-030 new; REQ-008, REQ-016 changed. Recommended to him; with the designer to be drawn.
- Checked: design `06318479`, thirteen pictures seen, an example clicked: fills the field, sends nothing, comes back when the field is empty. REQ-004: the user's words come before the fixed order. Asked for: the analysis ("What I found") as a published result in the example.
- For the architecture: how the steps tool stays out of the conversation; whether talking to a test copy gets a readable row too (today a command).
- 2026-12-28, at the user's request: this branch merged with `origin/personal` `c6f7f8ce80`; the design branch with its `origin/personal` `cc9e01d7` (merge `d83229a4`), no conflicts. The designer compared pictures before and after: the Agent Builder pages are unchanged. The final approval is open.
- For the architecture: since the design's source `8a5a843427` the New chat page changed in its model menu and workspace menu. The reference has shared folders in the workspace menu, but its files differ from the app's; the app's own menus are used as they are.
- 2026-12-28, at the user's request: the design page is also shared on the home network, `http://<home-network-address>:3927/agent-builder`, by `~/.cache/ev927/lan-forward.mjs`. Cleanup when the design ticket closes: `pkill -f ev927/lan-forward.mjs`.

### SR-039: one additional tab in the app's right side, with ideas

- The user: many people do not know what they can improve or create; ideas belong at the right, and the right side shall be the app's own tabs with one more. Confirmed 2026-12-28. The tab is called Builder: ideas and the list of agents on the main page, ideas for improving when an agent is in the field, steps and results in the conversation. REQ-008, REQ-018, REQ-022, REQ-026, REQ-027, AC-021, AC-022, DEC-028, DEC-030 changed; DEC-031, E-35 new. The panel of its own, the tab Progress and the three buttons below the field go. With the designer.

### SR-040: feedback, struggle and clean instructions as the first ideas

- The user named the improvements that matter: the feedback he gave again and again ("the number one question"), where an agent struggled and succeeded only after several tries, and whether agent and skills are well structured without redundant text. REQ-025, REQ-026 changed, AC-024 new. "Work the way I like it" became "Learn from my feedback". With the designer.
- For the architecture: the package's skill must look for feedback and repeated tries in the journals, and check the text's structure on its own order.
- Checked: design `ec93c412`, nine pictures seen and clicked in the browser: ideas for creating and improving, a second idea, own words with an idea, another tab and back, choosing another agent. No finding. The designer's own decisions accepted: the card "A weekly task", the name Builder also in Chinese, a link to the ideas in a narrow window, an unchanged idea goes with its agent, open or closed remembered for the Agent Builder alone. The final approval is open.

### SR-041: sample questions, not buttons

- The user about `ec93c412`: the ideas look like buttons instead of questions or ideas. My check above missed it: I compared with my brief, which allowed buttons, not with his words "sample questions". REQ-026, AC-024, DEC-028 changed: whole sentences in the person's own voice, shown as text; what is shown is what is written. With the designer, who shows me variants first.
- The designer showed four ways: only sentences, quotation marks, thin lines, a line at the left. Chosen: only sentences, because the others look like a menu or are restless. Asked for: the questions above them darker (the user on 2026-12-24: grey text cannot be read).
- Checked: design `74c2b236`, the page itself seen and clicked, team and Chinese pictures seen. The sentences read as what people say; a click writes exactly the sentence and sends nothing. No finding. The final approval is open.
- For the architecture: the builder's skill has to take a question from this list ("Do the members work well together?") as an order to answer it and to improve; only "How good is it? Only test it, change nothing." changes nothing.
- The reference starts with the five example conversations (`7073018e`); before, a fresh browser had none and the user could not open Documentation Writer. Checked in the browser.

### SR-042: the sample questions below the message field

- The user about `7073018e`: the questions belong under the input box in the main area, as the examples before, not into the tab. REQ-022, REQ-026, AC-021, DEC-028 changed. The tab Builder on the main page is only the list of agents and teams, and stays when one is in the field. Four sentences seen, "More" for the others. With the designer.
- Checked: design `489cae6b`, five pictures seen and the page clicked: sentences below the field, "More", replacing, the list stays with the chosen agent marked. No finding. In a low window (1280 x 600) two to three of the four sentences are seen without scrolling; accepted. The final approval is open.
- The user: the question "Which agent or team should get better?" above the list goes; the tab begins with the switch and the search. With the designer. No requirement changes.
- Checked: design `990fc206`, seen on the page: the question is gone, switch and search are one row of the same height. No finding. The final approval is open.

### SR-043: tests work with every runtime

- The user, 2026-12-29: first work on the tools; and "it should work for all the different runtime". REQ-013 changed, AC-025 new, E-36.
- Proposed to him, open: split into test tool, builder skill, page, in this order; a test uses the account in use instead of only the default one (would change DEC-024 and the scope).
- For the architecture: sign-ins from the vendor programs; keys through Key Vault sharing between app and copy, to be tried; keys of custom providers are not shared today.
- 2026-12-29, at the user's request all runtimes were tried before the design: all six work in one copy (E-37); other accounts work by environment variable, Antigravity only when `HOME` is given to its program alone (E-38); faults and traces in E-39.
- For the architecture: the tool gives the copy the account folder per runtime (not `HOME` for the whole copy); keys by a grant made for one copy and revoked with it, without turning on sharing for others; `--host 127.0.0.1`; the check before the first run names a missing login; the vendors' leftovers.

### SR-044: part 1, the test tools, designed

- The user, 2026-12-29: "you can do the design … don't send to architecture review immediately … I want to review first." `design-spec.md` written; not handed on.
- Requirements: split into three parts (proposed); REQ-012, AC-025 and the scope now say "the account in use"; DEC-032 and DEC-033 new, both proposed. Status of part 1: Ready for Approval.
- Prototype (E-40 to E-44, `probes/instance/`): start in 3 s with a private credential, reachable from this computer only; a key put into the instance reached a model; everything gone 1 s after a `kill -9`; four vendors' test chats found by one stored ID and deleted.
- Changed against what I had told the user: the keys are put into the instance and deleted with it, instead of a temporary access to the app's Key Vault; no watcher process.
- Open: the user's review; Linux and Windows are untried.

### SR-045: evaluation instance, outside the app's data

- The user, 2026-12-29: the name "evaluation instance"; and its data must not be in the production data folder, "similar to how the test instance works". DEC-034, DEC-035 new; the folder moves from the app's data folder to a private temporary folder. Requirements and design use one word; earlier entries keep "test copy".
- E-45: a program that a tested agent detaches completely survives a stop. Written down as a limit.
- For part 2: a person without Git needs a copy of a normal folder as the test project; the skill describes only Git.
- Open: the user's review.
- The user again, the same day: the data belongs in a temporary folder and is thrown away, or the evaluator names the folder. Taken: always the temporary folder; no argument.

### SR-046: requirements brought into line with the design

- The user, 2026-12-29: "do you need to update your requirement or you need to update your design?" Both read against each other.
- Requirements: REQ-016, AC-012, AC-023 now say what the design already did: nothing in the app's data folder, test chats removed, gone after 60 minutes without activity, results copied out first; DEC-036 new, limit of 6 in DEC-013. DEC-024, DEC-029 and wording corrected.
- Design: no decision changed; title, evidence table and scope line only.
- Open: the user's review; DEC-032 and DEC-033 are proposed.
- The user, the same day: why copy the keys and not use the relay? Checked (E-47): possible only with a new mix in the relay, and not for all keys. Recommended: stay with copying (DEC-033); his answer is open.
- The user: "Okay, anyway, you can copy". DEC-033 decided. Proven so far with an invented key and a small fake model (E-41); a real key by copying, and image, sound and search keys, are for the implementation to prove.
- The user: are all returned fields necessary for the evaluator? Checked against its skill: five are, `agents`, `teams` and `runtimes` save calls and stay. `node` renamed to `nodeJsProgram`.
- The user: the evaluator's journals show what is necessary. Analysed (E-48); this replaces the line above: `runtimes` is removed from the answer, a missing login or key shows in the first message to the tested agent. The other fields stay.

### SR-047: part 1 approved, to architecture review

- The user, 2026-12-29: "since you validated send for review". With it DEC-032 (account in use) and the order tools, skill, page are decided; both were named to him as part of this yes. DEC-033, DEC-034, DEC-035 were his own decisions before.
- Prior status: part 1 `Ready for Approval`, design `Draft`. Now: part 1 `Approved`, design `Ready for Architecture Review`. Parts 2 and 3 unchanged, not approved.
- Checked before sending: `origin/personal` `f348a5a549`, 28 commits newer than this branch's last merge; of the files the design touches only `GLOSSARY.md` changed there.
- Classification: `Architecture Design Complete`, size `Medium`, risk `High`. Route: architecture review ([handoff-architecture-review.md](handoff-architecture-review.md)).

### SR-048: design revised after ARCH-REV-001

- Trigger: [design-review-report.md](design-review-report.md), round 1, Fail, `Design Impact`, AR-001 to AR-009. All nine accepted: each names a real sequence or a real gap. Requirements and their approval are unchanged.

| Finding | What changed in the design |
| --- | --- |
| AR-001 | The dependency table lists every import with its file and spine step; the node ID and "relayed" come in as values |
| AR-002 | New owner `RunRecords` reads the chat IDs from the instance's files, team members included; Codex's delete runs with the stored account folder (E-50) |
| AR-003 | The protection against file tools is dropped, as proposed. NA-8 says what protects the files |
| AR-004 | New table "The instance's environment": seven steps, last one wins, update checks off (E-51) |
| AR-005 | 20 s, then the whole process tree by force, with the existing sweep (E-50) |
| AR-006 | New owner `InstanceCaller`: "ended" is what the run history records; a sleeping run keeps its instance (E-49) |
| AR-007 | The start goes on without that key; new field `keysNotCopied`, only when there is one; test-only keyrings left out |
| AR-008 | `agent_execution.md` and "Launch credential" in the glossary added |
| AR-009 | Header of the investigation notes corrected |

- From the residual risks: the start limit is 50 s instead of 120 s, below the 60 s after which some runtimes give up a tool call; a relayed node refuses with `EVALUATION_INSTANCE_UNAVAILABLE`. An instance inside an instance after a power failure is left as it is: the user, 2026-12-29: "Loose power is not within our control."
- Classification unchanged: `Medium`, `High`. Route: architecture review again.

### SR-049: design revised after ARCH-REV-002

- Trigger: [design-review-report.md](design-review-report.md), round 2, Fail, `Design Impact`, AR-010 to AR-012. AR-001 to AR-009 are resolved. All three accepted; requirements and their approval are unchanged.

| Finding | What changed in the design |
| --- | --- |
| AR-010 | `InstanceCaller` only keeps the root, or the Org around it, and asks the existing `RootHistory`; four imports are gone |
| AR-011 | Order of the start: ordinary keys, packages, then Qwen and the custom providers at the same time, up to 15 s, their own limit. `keysNotCopied` says what the instance answered; "not confirmed in time" only when it gave no answer (E-52) |
| AR-012 | The rule is turned around: this node's settings are kept unless a step removes them. The list of settings that models need is gone, so `MEDIA_OPERATION_TIMEOUT_MS`, `CODEX_APP_SERVER_APPROVAL_POLICY` and the user's own names go along (E-52) |

- From the residual risks: an application's agent is refused with `EVALUATION_INSTANCE_UNAVAILABLE`; the two compaction limits reach an instance; Codex's delete uses an account entry of its own.
- Found while revising: `OWNER_RUN_NETWORK_VISIBLE` is on when absent, so the three visibility settings are set to `false` instead of removed.
- Classification unchanged: `Medium`, `High`. Route: architecture review again.
- Review result: Pass, ARCH-REV-003, 2026-12-29; handed to implementation by the reviewer. AR-013 (Low): the Change Scope said that no settings go along, against the environment table; the sentence is corrected, the design is unchanged.

### SR-050: two evidence decisions for part 1

- Trigger: request of `/api_e2e_engineer`, 2026-12-29, branch at `bdc0543e76`. Behavior, design and approval are unchanged.
- **DEC-037**, a real key in an instance: accepted as not tried, with other evidence. Corrected in the request: a node connected to a Key Vault that another node shares is not a relayed node. `relayedNodeSettings` reads the provider relay's
  settings, not the vault connection, so such a node must be able to start an instance, and its keys are copied. This is a supported way (E-41, DEC-033) and is tested with invented keys.
- **DEC-038**, Windows: the condition moves from part 1 to part 2, before an agent that lists the tools is published. It was the design's own condition, not one of the user's.
- Both decided by the Solution Designer, because the risk is low and bounded; the user is informed in the conversation.

### SR-051: the rule for test chats, after API-22

- Trigger: [code-review-report.md](code-review-report.md), round 2, `Design Impact`, CR-004 (High); API/E2E round 1, API-22 against AC-012. Reality check: a tested agent that reads a log or starts a server is a normal test; accepted.
- Cause: E-43 drew a rule for all files of a chat from one short turn per runtime, and searched only the home.

| Finding | What changed |
| --- | --- |
| CR-004 | A runtime writes into the instance's folder where the vendor lets us name the place (Grok's whole home, Claude's saved command output). Only the rest is deleted, by complete chat ID. Nothing is deleted by guess. All deleting and rewriting in the user's Grok home goes, `prompt_history.jsonl` included (E-53, E-54) |
| Found while revising | Claude left background output in the computer's temporary folder; the same rule covers it (E-54) |
| CR-001 | The refusal names its reason |
| CR-002 | `agent_tools_mcp_server.md` is in the File Mapping |
| CR-003 | Antigravity's list is under Limits; it is not edited (E-55) |
| Decision on AC-013 | DEC-039: recommended as a named limit, FU-004 as a Task of its own |

- Approval: behavior and scope are unchanged. Two limits narrow the words of approved criteria (AC-012: DEC-040; AC-013: DEC-039). Both wait for the user, asked on 2026-12-30. The design does not depend on his answers; the delivery does.
- Prior status: design `Reviewed`. Now: `Ready for Architecture Review`. Size `Medium`, risk `High`, unchanged. Route: architecture review ([handoff-architecture-review.md](handoff-architecture-review.md)).

### SR-052: design corrected after ARCH-REV-004

- Trigger: [design-review-report.md](design-review-report.md), round 4, Fail, AR-014 to AR-016. All three accepted: a sandbox profile and an image are supported, normal use, and I may not count an open question as answered.

| Finding | What changed |
| --- | --- |
| AR-014 | Grok's settings files and `hooks` are copied, its other folders linked. The sign-in under a profile was tried: works with `workspace` and `read-only`, not with `strict`; under Limits (E-56) |
| AR-015 | Codex's leftover places are deleted by ID after its own delete. Antigravity's `annotations/` is added too: it holds a title, and one more folder in the list costs nothing |
| Found while revising | Claude's `file-history` and `telemetry`, Codex's `browser/sessions`: from a search with all chat IDs of this Mac instead of one more trial (E-57) |
| AR-016 | No change of the design. It waits for the user's answer to DEC-040. SR-051 said that the design does not depend on it; that is true for a yes only |

- Status: `Ready for Approval`. Not sent to round 5 before the user has answered. Size `Medium`, risk `High`, unchanged.

### SR-053: leave what we do not control

- Trigger: the user's answer to DEC-040, 2026-12-30: leave what is not easy to remove, add no odd logic, keep the code clean.
- **SR-051 and SR-052 are withdrawn.** The design is SR-049's again: a test's chat is deleted by its complete ID, as built. Even less than built: the rewriting of Grok's `prompt_history.jsonl` goes, because it edits a vendor's file.

| Finding | Now |
| --- | --- |
| CR-004, API-22 | The saved output is a known limit, decided by the user (AC-012, DEC-040). What was wrong was the promise that nothing stays |
| AR-014 | No longer applies: there is no private Grok home |
| AR-015 | Codex's images stay, under the same decision; the wrong sentence "its own delete is complete" is gone |
| AR-016 | Closed by the user's answer, recorded in AC-012 |
| CR-001, CR-002, CR-003 | Refusal with its reason; one document; the limits named |

- My mistake: I answered "a file stays" twice with more machinery, before asking whether it has to go.
- Approval: AC-012's limit by the user. DEC-039 (AC-013, force quit) is still open and holds up the delivery only.
- Size `Medium`, risk `High`, unchanged. Route: architecture review, round 5 ([handoff-architecture-review.md](handoff-architecture-review.md)).
- Review result: Pass, ARCH-REV-005, 2026-12-30; handed to implementation by the reviewer. AR-017 (Low): Grok's own list keeps every message of the test, not only the first; the sentence under Limits is corrected, the design is unchanged.

### SR-054: nothing is deleted in the runtimes' folders

- Trigger: the user, 2026-12-30, after SR-053: old test data does not influence the product, so no code to remove it. Asked whether the deleting of the chats should go too, he said "Yeah, clean it up."
- Reason: the app deletes a runtime's chat nowhere else (E-58), so tests were the only special case.
- Changed: `VendorChats`, `RunRecords.chats`, `vendorFolders` and `antigravityHome` leave the design and the code. The removal is now: end the process, delete the folder. Nothing is added.
- Requirements: AC-012 changed (the chats stay), AC-013 with its limit; both decided by the user (DEC-040, DEC-039). No question to him is open for part 1.
- Follow-up: FU-004 stays the Task for the force quit.
- Prior status: `Reviewed` (ARCH-REV-005). Size `Medium`, risk `High` (keys, processes), unchanged. Route: architecture review, round 6 ([handoff-architecture-review.md](handoff-architecture-review.md)).
- Review result: Pass, ARCH-REV-006, 2026-12-30; handed to implementation by the reviewer. AR-018 (Low): Guidance 5 now also names the description of `stop_evaluation_instance`; the design is unchanged.

### SR-055: a beta with part 1

- Trigger: the user, 2026-12-30: release a new beta for this ticket, so that he can configure the tools (DEC-041).
- Changed: requirements only, "Release: required" in the Document Status and in the scope of part 1. Behavior, design and approvals are unchanged; no review is repeated.
- Sent to `/delivery_engineer` at the user's request.

### SR-056: part 1 is delivered

- Receipt of `/delivery_engineer`, checked 2026-12-30: merge `1d6604be06` is in `origin/personal` (`64adb0d798`); tag `v1.5.22-beta.9` on `9ed7d842ee`, a pre-release with 30 files; GitHub Latest still `v1.5.21`; the tag has both tools and no code that deletes in a runtime's folder; AC-012, AC-013, AC-023 and AC-025 have passing evidence.
- Not checked by anyone: the two tools in the installed beta. They passed in the desktop app built from the same source (API-14).
- DEC-042 added: added accounts with a real sign-in, accepted as not tried.
- **Result for part 1: `Terminal`.** The Task and the ticket stay open for parts 2 and 3. FU-003 to FU-006 sent.

### SR-057: part 2 begins with the evaluation skill

- Trigger: the user, 2026-12-30, after the beta (DEC-043).
- Delegated to `/agent_package_creator_team`: team run `agent_package_creator_team_a9b7412b442c4a489361764976054df3`, coordinator `agent_package_creator_6a9654365c274934b10c5cc83545d727`. Expected: a pull request in `autobyteus-agents` with proof, not merged.
- Open: the check on a real Windows PC (DEC-038), for which the user has to switch the PC on.

### SR-058: the evaluation skill is ready as a pull request

- Trigger: result of the Agent Package Creator Team, 2026-12-30: https://github.com/AutoByteus/autobyteus-agents/pull/250, commit `5304cae`, open, not merged.
- Checked by me: the pull request holds only the evaluation skill and the two tools in `agent-config.json`; `main` has not moved since its base; the journals of the four runs (N1 to N4) and of the old text's run (O1) show what the report says. The runs used a copy of v1.5.22-beta.9 with our source, `pnpm`, `node`, `python3` and `git` blocked by a sandbox on the developer's Mac.
- Result: an agent, a Team and an Org were evaluated with the two tools, a missing sign-in was told to the user without a verdict, and no instance was left. The old text finished the one-agent request too, in 11.8 minutes instead of 2.9, with a start script it wrote itself.
- Remarks on the tools: none is a fault. Orgs and the app's version are FU-008. The app's message about a missing sign-in names "the node this agent runs on"; the skill gives the user the right place, so it stays.
- With v1.5.21 (stable) the two names are skipped, as any unknown tool; the skill then says that the evaluation could not run. The old way needed our source there.
- Requirements and design are unchanged.
- Open before the merge: the check on a real Windows PC (DEC-038). Still to do in part 2: creating and improving without `python3` and Git (REQ-023) and beginning with the user's earlier conversations (REQ-025). Not a follow-up: both are this ticket's requirements.

### SR-059: the evaluation skill may be merged

- Trigger: the user, 2026-12-30 (DEC-044). The merge no longer waits for the Windows PC; the check stays open and follows it.
- Sent to the Agent Package Creator Team: merge pull request 250, finish its ticket, report the merge commit.
- Requirements' behavior and the design are unchanged.

### SR-060: the evaluation skill is merged; the Windows PC is ready for the check

- The skill is merged into `main` of `autobyteus-agents`: `1a98f08`, with `5304cae` unchanged. Checked by me on `origin/main`. The team used the admin flag, because GitHub wants a review that the author's account can't give.
- The user pointed to the way Windows was tested before (2026-12-30). It is his real PC over SSH, with his standing permission of 2026-12-14; it answered at 11:25. So nobody has to switch it on.
- Decided by me: `/api_e2e_engineer` does the check of DEC-038 now, since that role has the scripts for this PC ([handoff-windows-pc-check.md](handoff-windows-pc-check.md)). No sign-in or key goes to the PC.
- Requirements' behavior and the design are unchanged.

### SR-061: the Windows check moves to a Windows machine of GitHub Actions

- Trigger: the user, 2026-12-30: his Windows PC has a fault after an upgrade of the app; test in a virtual machine if possible (DEC-045).
- A Windows virtual machine on the developer's Mac: not usable, WSL 2 needs a virtual machine inside it and the M1 Max can't do that (finding of ticket 792).
- GitHub's machines: ticket 792 took them as unable to run WSL 2 from documents, without a trial. The page of the action `Vampire/setup-wsl` says that WSL 2 is available on later `windows-2022` images; it does not name `windows-2025`. Older pages say the opposite. So a trial decides.
- The fault on the PC is not part of this check. Nothing about it is known yet but that it came with an upgrade.
- Requirements' behavior and the design are unchanged.

### SR-062: the user releases his Windows PC for the check

- Trigger: the user, 2026-12-30 (DEC-046). The PC is there only for testing our Windows releases; the engineer may uninstall and reinstall the app.
- Trial on GitHub done: WSL 2 starts on `windows-2025` (kernel 6.18.58.1, version 2) and the `windows-2022` job passed; run 52732973155. This corrects ticket 792. It stays the second way.
- The failed upgrade is not in this ticket's scope. The engineer saves its evidence before the reinstall; I send it on as its own Task.

### SR-063: the PC belongs to the repair of the upgrade fault

- Trigger: the user, 2026-12-30: "I'm afraid that the other engineering team is already testing on Windows." Checked in the run records: another Software Engineering Team works on the PC now, on the fault itself (the app is at 1.5.22-beta.9, the server in its Linux at 1.5.19-beta.2, `NEEDS_NEW_IMAGE`). That installation is its test case.
- DEC-046 is withdrawn, DEC-045 holds: a fresh installation of beta.9 on a GitHub Windows machine. The fault has its own Task already, so none is asked for.
- That a fresh Windows installation has the two tools and an old one, still stuck, does not have them is no fault of this ticket: the stuck server is older than the tools.

### SR-064: the Windows check is passed

- Result of `/api_e2e_engineer` (API-REV-003), 2026-12-30: Pass, 38 of 38 with the published v1.5.22-beta.9, installed fresh on GitHub's `windows-2025`; the app set up its Linux itself. I checked the run's log against "What to show" (`evidence/R3-run3-windows-38-of-38.log`).
- The condition of DEC-038 is met on the terms of DEC-045. Left open there and accepted as low risk: Windows 11 Home itself, a runtime with a real sign-in on Windows, an upgraded installation (its repair is another Task), a force quit.
- FU-008 and FU-009 sent.
- **The evaluation part of part 2 is done.** Next in part 2: creating and improving without `python3` and Git (REQ-023), and beginning with the user's earlier conversations (REQ-025). Waiting for the user's word on who does it. Part 3 waits for his yes to the page's design.

### SR-065: the rest of part 2 begins

- Trigger: the user, 2026-12-30, asked whether the next piece starts or the ticket pauses: "ask the agent package creator, does the evaluation already work? If work, ask the agent package creator to use it to finalize, to just use its skill to finalize."
- My reading, told to him: first the Agent Package Creator tries the two tools once in his real app; if that works, it finishes part 2 (REQ-023, REQ-025) and evaluates that change with them.
- Sent to the same team run, which keeps its knowledge of the skill. Expected: a short answer to the first step, then a pull request, not merged before the user has seen the result.
- Requirements and design are unchanged.

### SR-066: `python3` may be assumed

- Trigger: the user, 2026-12-30 (DEC-047). Changed: REQ-023, AC-018. Approved by him with these words.
- Effect: part 2 has no scripts to rewrite. It keeps: own agents without a Git repository, and improving from the user's earlier conversations. The evaluation scripts stay on `nodeJsProgram`. Told to the Agent Package Creator.
- Parts 1 and 3 and the design are not touched.

### SR-067: the evaluation works in the user's real app

- Result of the Agent Package Creator, 2026-12-30: one small test agent evaluated with its own two tools and the merged skill in the installed v1.5.22-beta.9: right result, clean scan, `stopped: true`. This closes the gap named in SR-056 (the tools in the installed beta).
- One convenience added to FU-008 (the answer as a file). `keysNotCopied` named the user's Qwen key as refused by Qwen: told to him, not a fault of the tools.
- The rest of part 2 has started.

### SR-068: the rest of part 2 waits for the user's yes

- Trigger: the Agent Package Creator, 2026-12-30: the user told it that he does not fully understand what this update would change. It paused before any edit; analysis and draft exist, the review of round 1 has eight findings.
- My reading of "finalize" in SR-065 went further than his words. Asked again, in plain words.
- Changed: the builder's text says nothing about a missing `python3` (REQ-023, DEC-047; the user's words). REQ-025 names the app's catalog of runs as the way in; its behavior is the same.

### SR-069: part 2 is complete

- Trigger: the user's no to the second update, 2026-12-30 (DEC-048). REQ-025, AC-020, AC-024 and the rest of REQ-023 leave this ticket. No follow-up is made of them: he does not want them now. Plan, draft and review stay in `autobyteus-agents/tickets/done/creator-downloaded-app-only/`.
- **Parts 1 and 2 are delivered:** the tools in v1.5.22-beta.9, the skill with merge `1a98f08`.
- Part 3 (the page) is not started; it waits for the user's word. Its sample questions (REQ-026) must fit what the builder does without REQ-025.

### SR-070: the ticket is closed

- Trigger: the user, 2026-12-30 (DEC-049). Parts 1 and 2 are what he wanted; the page is out (FU-010).
- Delivered: the tools in v1.5.22-beta.9 (`1d6604be06` in `personal`), the skill with merge `1a98f08` in `autobyteus-agents`, checked on macOS, on Windows (SR-064) and in the installed app (SR-067).
- Left for delivery: the ticket's records since the release are only on the local branch. They go into `personal`, the ticket folder moves to `done`, the worktree and branch go. No source change, no release.

### SR-071: part 3 goes on

- Trigger: the user, 2026-12-30 (DEC-050), shortly after SR-070. The ticket stays open; the closing is withdrawn before the folder was moved in `personal` ([handoff-summary.md](handoff-summary.md)). Its documents are in `personal` (`8f83fdd355`).
- State of the design: the main page and the tab Builder were accepted by him on single points (24 and 28 December); his final yes is missing. The design was shown to him again on 2026-12-30.
- Impact of DEC-048 on the design: the sample questions stay, because the builder reads earlier conversations when asked. The look back on its own, with the page "What I found" in every improvement, does not come; the design's example conversations have to say so (Product Team, with the final approval).
- Next: his yes, then the design's integration by the Product Team, then architecture for part 3.

### SR-072: two changes to the page's design

- Trigger: the user's look at `990fc206`, 2026-12-30 (DEC-051; REQ-026 changed). Sent to the Product Team's designer together with the effect of DEC-048 and the tools' real names.
- Expected: two or three ways for the sentences on the real page, for him to choose. His final yes stays open.
- Added the same day, from the user's picture of his window: the vertical spacing is not balanced ("at the bottom, there are a lot of empty space, and then the input area is moved a little bit to up … in the upper area … content has squeezed"). Sent to the designer for the same round: share out the free height, more air at the top, title and field lower. The order on the page stays (DEC-027).

### SR-073: a white page without drawings

- Design `30865716` answers SR-072: three ways for the sentences (A recommended), the link gone, the height shared out. Pictures checked. Accepted by me: "More" swaps the four sentences for the other four, because eight do not fit into his window; REQ-026 holds.
- The user, looking at way A: no drawings, no coloured ground (DEC-052). Sent to the designer, with two or three ways for the type to choose from.

### SR-074: way A chosen, sample sentences dark and lower

- Design `43c512d5` answers SR-073: white page, three ways for the type. Pictures checked; A recommended.
- The user leaves the choice to the recommendation (A) and gives one small feedback on the sample sentences (DEC-053). Read as his yes to the page with this change, and told to him so; the design is merged only after the pictures of the change are checked.

### SR-075: sample sentences in the app's normal font

- The user saw the sentences in the serif font while the designer was still working and finds the font odd. They get the app's normal font (DEC-054). Create and Improve keep the serif font.

### SR-076: a sample sentence does not look like a link

- The user finds the underline under the mouse misleading. The sentences get a small arrow at rest and a grey ground under the mouse, no underline and no blue (DEC-055).

### SR-077: plain sentences, highlighted under the mouse

- The user saw the arrow on the page and had the designer remove it (DEC-056). REQ-026 aligned with DEC-053 to DEC-056.
- Design `087b2228` holds this state; the two short texts at the top are in the app's normal font too. Pictures checked. Shown to the user; the design is not merged yet.

### SR-078: no steps and no results at the right in a conversation

- The user finds the steps in the tab Builder strange. Checked in the code: no way for an agent to show steps, published files are not shown by the app (E-34 holds at the present state). REQ-027 withdrawn, REQ-008, REQ-018 and AC-022 changed (DEC-057); the server part of the page gets smaller. Sent to the designer.

### SR-079: the conversation is the app's own

- Design `fc7cf6b8` answers SR-078: Team or Activity stands at the right, no tab Builder; the right side keeps its place and width. Pictures checked. DEC-058 answers its open point. Shown to the user for his final yes.

### SR-080: logic review of the design, not passed

- The user asked for a full review of the logic before he decides. Read: the whole specification and its code; clicked in a clean browser: improve, only test, create a team, two at once, own words and sentences, narrow window, no package, several builders; compared with the app's documents and code and with the builder's present skill.
- Seven findings to the designer: members of the team can't be opened (also seen by the user), "@" delegates instead of improving, the order must ask before replacing, an agent from a package becomes a second agent, the delete question is not true, rows with the same name, writing while it works (autobyteus-925 is not in the design's base). DEC-059 to DEC-062; UC-011, REQ-004 and REQ-024 changed.
- Known and not solved by the page: the builder's creation skill is written for a Git repository (branch, pull request). Outside Git it worked in one trial (E-32, with an evaluation skill changed for it). DEC-048 keeps the change of that skill out of this ticket; to be tried with the finished page (AC-002, AC-005, AC-018).

### SR-081: a team is shown as a team

- The user's direction on SR-080's first finding: the row follows the builder's kind (DEC-063). Checked in the app: opening a team's run unfolds its members. Sent to the designer.

### SR-082: second logic review, passed with two small corrections

- Design `0856a9db` solves the seven findings of SR-080 and SR-081; each clicked again, also with a single agent as builder and in a low window. The order's words are now "Keep a new version only if I say yes"; an agent from a package becomes "<name> (improved)".
- To correct: no people sign in the row (the app's team rows have none; DEC-063 aligned) and no folding by itself. The user: "just like … the left side, like a run tree".
- The builder's skill: FU-011.

### SR-083: the design passes the logic review

- Design `92af6daf`: both corrections of SR-082 are in; the whole click-through repeated on this state. Passed. Shown to the user for his final yes; nothing merged.

### SR-084: requirements and design say the same; part 3 approved

- The user made the start depend on consistency. Every requirement and decision compared with the design `92af6daf`: the design is consistent, its 59 pictures match its text. In the requirements seven old passages described earlier stages of the design (the drawings, steps and results at the right, the look of the sentences, the name of the own copy, asking the user, what Delete keeps, the input list for the architecture); corrected. No intended behavior changed.
- DEC-064: part 3 approved by the user on 2026-12-31, with a new beta after it. The designer finalizes the design; architecture design of part 3 begins.

### SR-085: architecture of part 3

- The design is finalized by the Product Team (`623d5625`): nothing changed in look or behavior since `92af6daf`. Architecture designed in [design-spec-part-3.md](design-spec-part-3.md); evidence E-59 to E-68. Requirements unchanged.
- Contract first: one new small file says which conversations were started on the page; the row's name is the title every run has. The validation changed the first version: no field in the history rows (an older app would show an empty list, tried), no stored name, own runs outside the limit of six.
- Decided within the direction: a conversation keeps the app's normal address; one started under a Project also stands in that Project; the waiting mark of the closed strip stands at Agent Builder; on the phone these conversations stand in the normal list.
- The design walk found two holes, both closed: a Team's name was lost when a member was opened, and the page's order was lost when the first message was not delivered.
- `Large`, `High`: to the architecture review.

### SR-086: the five findings of the architecture review

- Trigger: ARCH-REV-007, `Fail`, `Design Impact` (AR-019 to AR-023). Each checked in the code and accepted (E-69). Requirements, data contract, approval and classification (`Large`, `High`) unchanged.
- AR-019: both history reads tell `agentBuilderRunsStore` which runs are the page's before the lists are rebuilt; both queries ask for the flag. AR-020: what the page shows now has a small store of its own. AR-021: the editing rules and the marks for starting take the draft they are for; `isKept` answers whether it still counts; `chatDraftProjectChoice.ts` and the importers of the moved types are in the File Mapping.
- AR-022: the standalone application host composes the part too; walk and reason corrected. AR-023: the limit about removed folders was wrong and is gone.
- From the review's notes: an empty list of Org runs for the page; the Team's node says whether its title is stored. Found while correcting: the demo server's history rows need the field.
- The corrected imports were tried with stub files: no web file joins a circle (E-70). Design case 102 added. Back to the architecture review, round 2.
- Review round 2: `Pass`, ARCH-REV-008 on `40fd33cc48`. AR-024 (Low): the missing row `AgentEventMonitor` to `agentBuilderStore` added to the dependency table; the reviewer checked that no circle grows. The implementation engineer has the package.

### SR-087: a full node tells the builder to wait

- Trigger: the implementation engineer, IMP-43, `Design Impact`: with two real conversations one held all 6 instances, the other wrote "Could not run" and delivered an untested agent. Real and reachable: the user wants several at once (DEC-005, UC-007).
- Cause: the refusal said "Stop one first", also to a conversation with none. Decided (DEC-065): better words in the refusal and in the tool's description. No limit per conversation, no change of the skill, no queue.
- Intended behavior, approval and classification unchanged. No structure, interface or dependency changes, so no new architecture review; the source review covers it.

### SR-088: the sandbox of autobyteus-1050 is merged first

- Trigger: `/project_task_manager`, 2026-12-31. `origin/personal` has the sandbox (`e787c92280`), this ticket merges second. Evidence only; requirements, design and approval unchanged.
- Added to the design: the two conflicts and how they are resolved, the two lines of the release notes, what to check where both meet, and that the builder's skill needs an update for the sandbox (1050's FU-001).

### SR-089: the test outputs in the builder's answer come after the beta

- Trigger: CRR-007 on R4-09, `Requirement Gap` on AC-006. The builder's skill, not the page, keeps outputs as archives and did not link them.
- The user decided (DEC-066): no change of the skill here; a follow-up (FU-020) for the Agent Package Creator Team after the beta. AC-006 is accepted as met in part for this beta. Its text, the design and the classification are unchanged.
- The release notes should say it as a known limit.

### SR-090: the latest `personal` is in the ticket's branch

- Trigger: the user, 2026-12-31. `origin/personal` (`bca32134ed`, after v1.5.23) merged as `febb2ee0db`; the branch is 0 commits behind. Evidence only: requirements, design, approval and classification unchanged.
- The two files expected in the design (Meeting autobyteus-1050 At The Merge) were the only conflicts; both sides kept.
- Checked on the merged code: no new module circles; server typecheck; 483 server unit tests (evaluation instances, their tools, agent builder, run history); web typecheck; the whole web suite, 8142 passed and 10 failed. None of the 10 comes from this ticket: 4 are FU-012 and FU-014, 6 are red on `personal` alone (FU-021).
- The sandbox of autobyteus-1050 is in no release yet (v1.5.23 does not have it), so this ticket's beta is the first with it.
