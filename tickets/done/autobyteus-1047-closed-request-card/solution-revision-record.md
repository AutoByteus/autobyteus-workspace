# Solution revision record: autobyteus-1047

## SR-001 (2026-12-30): requirements and design

- Trigger: the Task and its second point (comment of 2026-12-30); the user's words on the gray line and on the question under "You"
- Prior status: `N/A`. Status now: requirements `Approved`, design `Ready`
- Covers: UC-001 to UC-006, REQ-001 to REQ-004, AC-001 to AC-006, DEC-001 to DEC-005
- Approval: Solution Designer within the direction; the user informed in the conversation
- Replaces: DEC-013 of autobyteus-1016. Corrects: its FU-003
- Classification: Small, Low. Route: Implementation Engineer
- Remaining gaps: none

## SR-002 (2026-12-30): the UI goes to the Product Team first

- Trigger: the user, 2026-12-30: "I think you can delegate to the product team to work on the UI first."
- Prior status: requirements `Approved`, design `Ready`. Status now: requirements `Draft`, design `Needs Revision`
- Changed: DEC-005; the status of both documents. The Implementation Engineer was told to stop before it built anything
- Approval: none valid until the UI design is approved
- Route: Product Team (`handoffs/product-design-request.md`), then requirements and design again
- Remaining gaps: the look of the closed call, of his message, and of what a tap opens

## SR-003 (2026-12-31): the design of the first part passed my review; the tool can offer a website

- Triggers: the Product Team's result (design commit dce3a857); the user: "it should be done in this ticket. Ask the project task manager to merge it into the current ticket."
- Prior status: requirements `Draft`. Status now: `Draft`, extended
- First part: my review passed on the screens and in the running page. Accepted: answers beside a message of his show only what he filled in (their difference 2), the request written
  out in the opened card, the clicked call always in view on the computer. His confirmation is open; the documents take these over then
- Added: UC-007, UC-008; REQ-005 to REQ-007; AC-007 to AC-009; DEC-007, DEC-008. FU-002 is now part of this ticket
- Design impact: the tool's input changes for every agent, so the classification will be new (likely High risk, with architecture review)
- Route: Product Team (`handoffs/product-design-revision-1.md`)

## SR-004 (2026-12-31): one action `review` for files and links

- Trigger: the user, on my proposal of a fourth action: "So basically for review I think not only we are able to review files but we should also be review links right?"
- Changed: REQ-005, REQ-008, AC-007, AC-009, DEC-007; added DEC-009. `try_website` in SR-003 and in the Product brief is replaced
- Status: requirements `Draft`; route unchanged (Product Team first)

## SR-005 (2026-12-31): an optional `description` for `review` and `other`

- Trigger: the user asked whether `other` can have a description; on my proposal for both actions: "yes let's do it"
- Added: UC-009, REQ-009, AC-010, DEC-010. It changes autobyteus-1016's rule that everything else stands in the chat
- Status: requirements `Draft`; route unchanged (Product Team first)

## SR-006 (2026-12-31): two requests in a row, and no product name in the tool's text

- Triggers: the user asked whether an agent can call the tool twice in a row and whether the UI covers it; then, with a screenshot of the Tools page, why the text names our product
- Added: REQ-010, REQ-011, AC-011, DEC-011, DEC-012; supplement `tool-text.md`
- My review of design commit 26d3a3a0 in the running page, phone and computer: pass for what it shows. It had no sample of two requests in a row
- Status: requirements `Draft`; route: Product Team (`handoffs/product-design-revision-2.md`)

## SR-007 (2026-12-31): the tool is no longer given to every agent

- Trigger: the user, with a screenshot of an agent that asked him for "none" by mistake: "I want to remove the tool as a default tool for every agent ... it should be like a normal tool."
- Added: UC-010, REQ-012, AC-012, DEC-013. This replaces REQ-001 and DEC-001 of autobyteus-1016
- Evidence: `runtime-agent-tool-exposure.ts:111` turns it on for every run with a member context outside an application; the tool is in the shared registry, so the Agent and Team editors can already list it
- Design impact: server only; the Product design does not change
- Status: requirements `Draft`; route unchanged

## SR-008 (2026-12-31): the tool's text is written for someone who does not know our app

- Trigger: the user: "the agent is just like a person. The agent doesn't know our product ... why our product terms are inside the description"; he also confirmed SR-007
- Changed: REQ-010, DEC-011, `tool-text.md` (description, arguments and results rewritten); added FU-003 for other tools
- Status: requirements `Draft`; route unchanged

## SR-009 (2026-12-31): the text opens with when to call the tool, and when not

- Trigger: the user's wording: "Only call this tool when the business requires the user to step in ... In any other cases, there is no need to use this tool."
- Changed: the opening of `tool-text.md`; AC-009 measures both sides, needed and not needed
- Status: requirements `Draft`; route unchanged

## SR-010 (2026-12-31): the task decides whether the user is asked

- Trigger: the user: "only when the business says that, when the agent is performing some business ... and the task business requires that the users to step in"
- Added: REQ-013; changed: AC-009, the opening of `tool-text.md`, the note beside the tools
- Status: requirements `Draft`; route unchanged

## SR-011 (2026-12-31): every text an agent reads of this tool

- Trigger: the user took out the sentence on asking in the reply, and asked for a check of the arguments "from the agent, because consider the agent as a person"
- Changed: `tool-text.md`: description, arguments, results and refusals. Found: `choices` did not say that it needs two; a missing argument was refused in a parser's words; `computer_id` was unclear to an agent without a computer
- Status: requirements `Draft`; route unchanged

## SR-012 (2026-12-31): the text follows a person doing a task

- Trigger: the user: "thought of from a person perspective, when a person is ... doing a task ... It says that in certain cases it needs the user to step in"
- Changed: the description in `tool-text.md`: the task reaches a point that needs the user, and each action is such a point
- Status: requirements `Draft`; route unchanged

## SR-013 (2026-12-31): what was decided is written down for the implementation

- Trigger: the user: "write down in the requirement for the changes ... because the later implementation engineer can directly implement it. Otherwise ... they change the phrases"
- Changed: `tool-text.md` is settled and binding word for word (AC-013, DEC-014); new section "The Tool's Input"; REQ-001, REQ-003, AC-001, AC-003, DEC-001, DEC-003, DEC-006 now say what he decided about the plain card, instead of my first idea
- Approval: the user for the tool and its text; the rest waits for his word on the design
- Design impact: `design-spec.md` still stands on SR-001 and is rewritten after that word

## SR-014 (2026-12-31): examples in the tool's text

- Trigger: the user asked which reviews don't fit, and then for examples in the description
- Changed: `tool-text.md`: examples in each action's line and one complete call for each action. The fields stay
- Checked: the kinds of request I could think of fit the three actions. A thing that exists only on the screen of the agent's computer has no link or file; it goes through `other` with `computer_id`, and what to change is written in the chat. `computer_id` for `review` was considered and left out: rare, and it can be added later
- Status: the tool and its text settled with the user; the rest `Draft`; route unchanged

## SR-015 (2026-12-31): the text held against the real calls

- Trigger: the user: look in the Work Journals when the tool was called, and check whether the description is good enough
- Evidence: `evidence/real-calls.md`, 15 calls
- Changed: one line added to `tool-text.md` (nothing already decided; no repeat after another topic); AC-009 gets three cases from real use
- Status: the tool and its text settled, this line told to the user; the rest `Draft`; route unchanged

## SR-016 (2026-12-31): the text stays as settled in SR-014

- Trigger: the user: "what you wrote earlier is already good enough ... let's do not make changes now ... the most important thing is that this tool is a normal tool, it's no longer a default"
- Changed: the line added in SR-015 is out again, with its two cases in AC-009. REQ-012 (an ordinary tool, never by default) is confirmed as the most important point
- Status: the tool and its text settled; the rest `Draft` until he confirms the design; route unchanged

## SR-017 (2026-12-31): two requests in a row pass my review

- Trigger: the Product Team's result (design commit 2db41cb2)
- My review: pass, tried in the running page in both widths, recorded frame by frame. At the same moment: the first is a card from the start, the second becomes the form after about half a second, nothing jumps. While a form is open: its card stands where the form stood, the new form under it, his typed words are in the message box before what he had written there. Answers by form and by message go to the second only; the first opens with its questions. Not checked: a real phone with its keyboard, a screen reader
- Decided on their open points: (1) an answer already on its way when a second request arrives closes the second, as today: a moment of a fraction of a second, the agent gets the answer with its question and can ask again, so the node is not changed for it, and the design's sentence on it goes; (2) how far apart real calls of one turn arrive is measured in the live check; (3) words in a form are not kept over a reload, as today; a Windows node in its own Linux is checked in the architecture
- Status: requirements `Draft`: only the user's word on the design is missing

## SR-018 (2026-12-31): an agent can say which choice it recommends

- Trigger: the user, with a screenshot of a form with two choices: "it should give recommendations. For example, what is recommended?"
- Added: UC-011, REQ-014, AC-014, DEC-015; the field `recommended` in "The Tool's Input" and `tool-text.md`, with the first example call
- Status: requirements `Draft`; route: Product Team (`handoffs/product-design-revision-3.md`)

## SR-019 (2026-12-31): every question can carry a recommended answer

- Trigger: the user: "if you ask a user a certain question, it should give recommended answer ... if it has multiple choices ... it should also give a recommended answer"
- Changed: UC-011, REQ-014, AC-014, `tool-text.md`: `recommended` is for every question, not only for one with choices
- Status: requirements `Draft`; route: Product Team (`handoffs/product-design-revision-3.md`, updated)

## SR-020 (2026-12-31): a recommended answer is the rule

- Trigger: the user: "every question, whenever it's asking a question, it should give recommended answers"
- Changed: REQ-014, AC-014, DEC-015, UC-011 and `tool-text.md`: agents are told to give one for every question, and leave it out only when they can't know an answer
- Status: requirements `Draft`; route: Product Team (`handoffs/product-design-revision-3.md`, updated)

## SR-021 (2026-12-31): when an agent recommends, and when not

- Trigger: the user: "make recommended as optional"; "if you're a solution designer, you normally can give the user recommended answers for technical questions or for solutions ... And for some questions, for example ... what is your phone number? What is your name?"
- Changed: the words of `recommended` and of `answer_questions` in `tool-text.md`; REQ-014. The field was optional already
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-022 (2026-12-31): recommending is the normal case

- Trigger: the user: "the agent should try to give the user recommendations ... in any cases ... only it doesn't give you the recommendation when they don't know it"
- Changed: the words of `recommended` in `tool-text.md`; REQ-014. Still an optional field
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-023 (2026-12-31): an agent finds out what it can before it asks

- Trigger: the user: "if the agent is able to find out, then it should also not ask any question ... the agent should work hard"
- Changed: a line in the description and the words of `recommended` in `tool-text.md`; REQ-013; an unwanted case in AC-009
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-024 (2026-12-31): find and reason out

- Trigger: the user, after reading the whole tool: "Before you ask, try hard to find and reason the answer yourself."
- Changed: that line in the description in `tool-text.md`; REQ-013
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-025 (2026-12-31): what a recommendation is based on

- Trigger: the user: "when you're giving recommendations follow common sense reasoning or industry practices"
- Changed: the words of `recommended` in `tool-text.md`; REQ-014
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-026 (2026-12-31): a question carries what he needs to know to answer it

- Trigger: my proposal, after the user asked whether the text now works like a thoughtful person; the user: "maybe you're right ... the text is the question itself"
- Changed: the words of `questions[].text` and the first example call in `tool-text.md`. No new field; the design does not change
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-027 (2026-12-31): my pass on the UI is the user's approval

- Trigger: the user: "after you finish reviewing the UI, the logic and the cleanliness of the UI, if it's a pass from you, it's automatically a pass from me, then you don't need me anymore"
- Approval: the tool and its text by the user; the UI by my review, on the logic and on how clean it looks, in the running page on phone and computer
- Route: Product Team (revision 3), my review, integration, then design and architecture review without another question to him. A release still needs his word (given with SR-028)

## SR-028 (2026-12-31): the ticket ends with a stable version

- Trigger: the user: "Some agents are asking so many questions"; "Just write in your requirements, this ticket needs a stable version."
- Changed: Release, in "Problem And Desired Outcome". I had offered a separate first release for REQ-012 alone; his word is one stable version for the ticket
- Until then: a rule in the memory that all agents of this computer share asks them to ask him only when the task needs him
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-029 (2026-12-31): a beta in this ticket, the stable version in its own

- Trigger: the user corrected SR-028: "Just in this ticket we will release a beta in this ticket"; "for a stable release we need a separate ticket"
- Changed: Release, in "Problem And Desired Outcome"; added FU-004
- Status: requirements `Draft`; route unchanged (Product Team)

## SR-030 (2026-12-31): the recommended answer is already picked or filled in

- Trigger: the user, after trying the running design (commit `36b4e7f3`): "for choices, it should pre-select for me ... for the recommended answer, it should pre-fill for me ... Basically, to save ... some work". He asked for my view; I agree
- Before: "Nothing is picked or filled in for him"; that was my decision, not his
- Changed: UC-011, REQ-014, AC-014, DEC-015. New with it: a recommendation he did not touch counts as his answer only when he presses Send, not beside a chat message and not when a new request replaces the form
- Unchanged: `tool-text.md`; the tool's input
- My review of `36b4e7f3`: the rest passed on phone and computer; this part goes back to the Product Team (revision 4)
- Status: requirements `Draft`; SR-027's approval applies when revision 4 passes my review

## SR-031 (2026-12-31): the UI passed my review; requirements approved; design complete

- Trigger: the Product Team's revision 4 (commit `d348c35e`)
- My review, in the running page: phone 390x844: one question with a recommended answer (emptied, taken back, changed, sent), one with choices (Send alone), six questions, a second request while he writes; computer 1440x900: one question, six
  questions with a chat message beside the form. Several picks, Chinese and the largest text by the pictures. Result: Pass. Not checked: a real phone, a screen reader
- Approval: the user, 2026-12-31 (SR-027): "if it's a pass from you, it's automatically a pass from me". Requirements `Approved`, the UI specification included
- Changed in the requirements: REQ-011 and REQ-014 say what happens to recommendations he did not touch and what "touched" means; both as in the UI specification
- Design: `design-spec.md` for the whole ticket. A draft holds only what he touched (my earlier rule, comparing with the recommendation, lost "another choice and back"); every new form takes no tap for half a second
- Classification: `Large`, `High`
- Product Team: integrated as `dd0bcd9e` on `personal` of the design repository, 2026-12-31
- Route: `/architecture_reviewer`

## SR-032 (2026-12-31): one form replaces another without losing a word; imports without new cycles

- Trigger: architecture review round 1 (ARCH-REV-001, Fail, Design Impact), AR-001 to AR-005. All accepted: an agent that asks again while he types is a normal case (REQ-011)
- AR-001: a request's row counts only when its call has returned; the old search stays for loading earlier pages
- AR-002: a table says who ends a draft and when; the list message no longer ends a replaced one. "Words that wait for each run" is gone. `sending` is set where the message is sent, so it holds for form and message box
- AR-003: the row reading in `askedUserAction.ts`, the summary with the contract's parser, a folder `components/userAction`. Tried with stubs of all planned imports: `check:module-cycles` exit 0
- AR-004: `useRequestInFeed` owns the focus of a swap, beside its place. Found with it: the message box keeps his cursor
- AR-005: the labels are replaced by section names
- Taken from the review's suggestions: "delivered, and the new request is still open"
- Requirements, `tool-text.md` and the UI specification: unchanged, approval holds
- Classification: `Large`, `High`; route: `/architecture_reviewer`, round 2

## SR-033 (2026-12-31): a request stays open while the chat can't take a message

- Trigger: architecture review round 2 (ARCH-REV-002, Fail, Design Impact), AR-006. Accepted: a lost connection is ordinary, above all on the phone, and my SR-032 would have undone his picks
- Changed: `openRequestId` says only what is open (the list; for another node the chat's rows). The form stays on the screen with all he entered and only its buttons wait. "On its way" now comes first in DS-006, so "Sending…" shows in an Org's chat too
- Which holds, when the list empties while something is on its way: the draft stays until the outcome, and `deliver` ends it
- Walks and a test for "connection lost and back" added
- Requirements, `tool-text.md` and the UI specification: unchanged, approval holds
- Classification: `Large`, `High`; route: `/architecture_reviewer`, round 3

## SR-034 (2026-12-31): the beta's notes also carry the Windows fix of autobyteus-1049

- Trigger: `/project_task_manager`: the fix is merged but in no release yet, and the next beta or stable release must carry its notes
- Changed: Release, in "Problem And Desired Outcome". No behavior of this ticket, no design, no approval is affected
- Route: none; `/delivery_engineer` is told

## Receipt (2026-12-31): Delivery Completed DR-001 verified, Terminal

- Checked: merge `e7b28793bf` on `personal` and in `v1.5.23-beta.1`; the prerelease is public with 30 assets, stable stays 1.5.22; the four release runs succeeded on the tag's commit; `e569d8c41b` is in no earlier tag; the published notes say that agents have the tool only
  when it is added, and carry the text of autobyteus-1049
- Checked in the code on `personal`: description, 12 arguments and note of the tool are word for word `tool-text.md`; the tool is on only when the definition or Team lists it
- Evidence for AC-001 to AC-014: `release-deployment-report.md` and `evidence/`. Not tested: a physical iPhone, a screen reader's spoken output
- Follow-ups FU-001, FU-003, FU-004 (urgent) and FU-005 sent to `/project_task_manager` with the result
