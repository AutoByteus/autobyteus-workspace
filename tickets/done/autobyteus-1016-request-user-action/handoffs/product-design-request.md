# Product Design request: the card and the marks of `request_user_action`

- Classification: `Product Design Requested`, purpose `New Request`
- Package: `autobyteus-1016-request-user-action` (Task autobyteus-1016), SR-002 (2026-12-30: the user has settled the tool's input; this replaces the first request)
- From: Solution Designer, Software Engineering Team
- Requirements: `requirements-doc.md` in the folder above (behavior is approved; UC-001 to UC-006 and UC-013 need a look)

## What the user wants

- "When you need me to step in, for example, you ask me for certain stuff. You don't have that tool, you output it in the text directly."
- "if we make the request user action itself, this tool more capable" (one tool, for an action and for questions)
- Of the earlier, dropped version, after seeing it built: "i think it should be designed by the product team right?" and
  "ask the product team to give me the url, so i could test". So he wants an address where he can try your design.

An agent needs him: an answer, a decision, a sign-in, a look at a file. Today that is a line in the agent's reply, and he
overlooks it. Now the agent calls a tool. He sees it in the chat, answers in place, and sees from anywhere in the app which
agent waits for him.

## What the design must answer

1. **The card in the chat**, one for each of the tool's three actions. The input is settled with the user:

   | `action` | Arguments | The name he reads | He gives back |
   | --- | --- | --- | --- |
   | `answer_questions` | `questions`: one to ten, each a `text`, with `choices` or without (own words); `multiple`: he may pick several; `optional` | "Answer 2 questions", written by AutoByteus | His answers, with **Send** |
   | `review_files` | `reference_files`: one or more files | "Review 1 file", written by AutoByteus | That they are fine, or what to change |
   | `other` | `action_name`: the agent's own words, at most 60 characters; `computer_id`, optional | The `action_name` | **Done** |

   Files open from the card. **Show** is there only for `other` with a computer, and opens that computer's screen. To the
   user I described the review's answers as "Looks good" and "Change something"; the words and the form are yours to design.
   Often the card is all he sees: one runtime mostly writes no text beside it.
2. **Its states:** open; a required answer missing at Send; sending; not delivered (what he filled in stays); closed, because
   he answered, wrote in the chat, or the agent asked something else.
3. **His answer in the chat.** Send, Done, or a message in the box while the form is half filled in: all become his ordinary
   message, with the answered questions. How does that read?
4. **The tool call's own line.** Every tool call has one in the chat today ("request_user_action" with a green tick). Does it
   still help beside the card?
5. **The mark "waits for you"** in the run lists (single agent, Team, Org, member, delegated agent, Project, folded or open),
   on the strip when the list is closed, on a Task's page, on the phone's list and on the phone's way back from a chat.
   Where an agent waits deep inside, the marks lead him down to it.
6. **The phone:** all of the above with a thumb, and with the keyboard open.
7. The words, in English and Chinese.

## Real examples to design with (most come from models in a test)

- `answer_questions`: "What is the lamp's new name?" in his own words.
- `answer_questions`: "Which logo colour do you like best?", choices "Deep blue", "Warm orange", "Forest green".
- `answer_questions`: "Which features do you want in the next version?", several of four choices.
- `answer_questions`: six questions about a party, three optional, one with choices.
- `review_files`: one letter; also three files.
- `other`: "Sign in to LinkedIn" on the agent's computer.
- `other`: "Confirm on your phone", no computer.
- `other`: "Try the new design", with the address in the agent's message above the card.

## Constraints

- The behavior in the requirements is fixed. If the design shows that some of it is wrong, tell me rather than drawing around it.
- He likes few words, no control he did not ask for, and the look the app already has. In June he called a question tool
  annoying: it posted several questions and could not be answered.
- Out of scope: applications' own chats, a system notification, a page that lists all open requests.
- The design may go into a public repository: name no private application.

## Reference

The dropped version's screens (attached) show where the marks were; he had no objection to the places. The card there had no
button and no question and is no model.

## Expected back

The approved UI specification with its runnable reference and address, the final screens (computer and phone, English and
Chinese), and anything in the requirements that the design changes. I look at every screen before I approve; he gets the address.
