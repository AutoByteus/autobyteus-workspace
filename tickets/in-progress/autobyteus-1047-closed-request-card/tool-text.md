# The text of `request_user_action` (draft for the design)

Final after the measurement of AC-009. It replaces `REQUEST_USER_ACTION_TOOL_DESCRIPTION`.

```text
Ask the user for something only they can give or do. They are told that you wait, also while they are elsewhere, so call this instead of writing the question in your reply.
Choose the action and give its arguments:
- answer_questions, with questions: you need facts or a decision. The user answers in a form.
- review, with links, reference_files or both: the user should try or look at something and say whether it is fine or what to change. When it runs, such as a website, give its link, not screenshots or files of it.
- other, with action_name, and computer_id when it is done on the screen of a computer you created: anything else, such as a sign-in. The user presses Done.
Use it only when you cannot go on well without the user: find out yourself what you can, and decide small things yourself.
One request waits at a time: a new call replaces it, so put all questions in one call.
The call returns at once. The answer comes as the user's next message, so finish your turn after it. Done is only the user's word: check it yourself.
Never ask for a password or a code.
```

Result of a call that replaced an open request (REQ-011), added to the usual message:
`It replaced your earlier request, which the user has not answered. If you still need that one, ask it again after this answer.`
