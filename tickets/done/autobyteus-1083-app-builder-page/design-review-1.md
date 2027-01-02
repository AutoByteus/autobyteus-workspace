# Review of the App Builder design, round 1 (2027-01-01)

Reviewed: part 1 at `bd8ba69a`, part 2 at `2f9155d8`, in Chrome at 1512x862, 870x738 and 1100x640, English and one page in Chinese.
Journeys walked: build from a sentence to the opened app; an app in the field in three states; "How is it going?"; delete; all starting
states; Applications to App Builder; part 2 open, settings.

**Result: not yet. The look is right; the logic needs four corrections (1 to 4).** Beside Agent Builder and Applications it is one
family, the texts are short, and nothing on the page repeats another thing. Keep: the tab "Apps", no "by" line, Build alone without an
app, the first sentence by the app's state, "Build an app" in Applications, the avatar.

## Must change

| # | Now | Should be | Why |
| --- | --- | --- | --- |
| 1 | With an app in the field, sending always starts a new conversation | **While an app has agreed work open** (Building or Stopped) and the conversation that handed it out still exists, what he sends goes into **that** conversation, which opens with his message at its end. Otherwise a new conversation. One rule for all sentences and his own words | A team that stopped can be woken only by the conversation that gave it the Task (`collaboration_model.md`, CM-13). From a new one, "Go on with the work." would fail, exactly in the state it is offered for. Also two conversations would manage one app. The page can know the conversation: the Task names it |
| 2 | States Building, Stopped, Next, Ready, New, Can't be opened | Drop **Next**. **Building**: the current part's team is alive. **Stopped**: agreed parts are open and no team is at work on them. **Ready**: nothing open, at least one part done. **New**: nothing agreed yet | "Next: Fees" reads as if it came by itself, but nobody is working, and the page already offers "Go on with the work." for it |
| 3 | Deleting a conversation whose team builds: "This can't be undone. Your apps stay." / Stop and delete | Say what stops: "The work on “Questions for the evening” stops. This can't be undone. Your apps stay." / Stop and delete | Stopping the App Builder does not stop the team today; each is a run of its own. We will stop the team too, because otherwise it builds a part that nobody puts into the app. He must know that |
| 4 | After "Everything we agreed on is in your app. It's ready.", Open shows "This app is still empty."; before that the App Builder says "It is still empty" | The opened app shows the three parts as the other example apps do. For a new app, say what is true: it is an example that writes a short text on a topic (see the real conversation, 16:50) | The user will click exactly this. And the starter app is not empty |
| 5 | The first "your app is there" has only an underlined name; the blue button comes at the end | The button there too, in the paragraph after the sentence | It is the best moment of the journey: an app after one sentence. He asked for "you can open the app" right there |
| 6 | In the menu the building conversation has the blue dot; its own heading says "Idle" in green | The same dot and word in both places: working while the team of an open part is at work | Two answers to one question |
| 7 | Part 2: a gear on every card beside Open, and ⋯ on the same card | No gear. "Settings" as the first entry of ⋯, also while the app runs | Two ways to the same card's actions, eight times on a page. Settings are needed rarely; approved rule of 774: what is rare lives in ⋯ |
| 8 | Part 2: no example where something is missing | One app in the examples that lacks a model, so that Open leads to its page with the reason | The user decides on this part and should see both cases |
| 9 | Without the App Builder package, "Change: Drag and drop one of your apps" stands there without a list of apps | Only "Build", as without any app | Your own reason: it would be untrue |

## Answers to your questions

1. **The link:** yes, as you drew it: an ordinary link to `/applications/<app id>`, alone in its paragraph a button. It must work in New chat and in every conversation view; please show one New chat example. The sentence in the agent's text goes to the Agent Package Creator team.
2. **His app before its Project exists:** "New" is right. The link comes from the folder: the App Builder keeps all apps in one place. I settle it in the technical design; an app that can't be told is not shown until its Project exists.
3. **The dot:** your rule, see 6. The state of the team is known for each Task.
4. **Stop and delete:** it does not stop the team today. We will build it; see 3.
5. **Older package:** yes. The list of installed agent packages is known, so "installed but without an App Builder" can be told from "not installed".
6. **New conversation about an app:** right for an app without open work: the agent finds the Project. Wrong while work is open; see 1.

## Not asked for

Nothing else. No further state, text or control.
