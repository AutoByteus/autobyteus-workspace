# The real calls of `request_user_action` so far, held against the new text

- Source: the recorded traces behind the Work Journals of this computer, 2026-12-30 19:20 to 2026-12-31 06:40, since its
  app had the tool: 92 turns of 8 agents. The user's idea: "you can look at all those work journals ... then you can check
  whether your current description is good enough".
- Limit: 15 calls, by two agents only, and none of `other`. Calls on other computers are not in these records, also not the
  call "none" that the user showed in a screenshot.

| Calls | What the agent was doing | Was the user needed? | With the new text |
| --- | --- | --- | --- |
| 1 | He asked for a dummy question to try the tool | Yes | Same call |
| 6, coordinator | Decisions on starting work or a release, with choices | 5 yes. 1 no: he had just said "send to the same windows team please", was asked whether to, and had to say it again | Not covered: it had to know his last message. That agent also follows a rule of its own to ask before it wakes a stopped team, which this text can't change |
| 1, designer | `review_files` with four screenshots of a page that was running | Yes, but for the page | `review` with the link |
| 7, designer | The same question seven times: "Shall we build it like this?" with yes or no, and "What should change?" | Yes, once | One `review` with the link: "Looks good" or what to change is exactly this pair. The repeats came after he wrote about something else, which closes the request; one `review` with the link makes them less likely |

- Three calls were answered with the form. Most of the others were closed by what he wrote in the message box, an answer or
  another topic. So the card after a typed message matters more than the one after Send.
- Asked in the reply without the tool: two short questions of the designer in the middle of a talk with him. He was there
  and answered. No case where he was away and not told.
- I proposed a line against both (nothing already decided, no repeat after another topic). The user, 2026-12-31: the text
  "is already good enough ... let's do not make changes now". So the text stays.
- No call had a wrong shape; none was refused.
