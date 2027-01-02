# Product Design Request: the App Builder page (autobyteus-1083)

- Purpose: New Request. Package: `autobyteus-1083-app-builder-page`. From: Solution Designer.
- The user, 2027-01-01: "since the app builder agent is already merged, right? I think we should work on the UI now for the app
  builder. ... Delegates to a software and product team to work on the UI".
- His idea from the start: "Like earlier we created this agent builder, I think we can also create one app builder. ... the user
  just says: I want to build a certain application." Many of these users know nothing about programming.

## What the person should get

A place in AutoByteus where somebody says which app they want, sees it grow, opens it, and comes back later with the next wish.
The App Builder agent exists and works in the normal chat (`autobyteus-agents/agents/app-builder`, category `app-builder`). A whole
real conversation with it: `autobyteus-agents/tickets/done/app-builder/evaluation/live/outputs/reading-group/conversation.md`.

## Decided

1. **It is the sibling of Agent Builder** (`evaluations-927`, in the design repository's default branch) and looks and behaves like
   it: its own item in the left menu directly below Agent Builder, New chat's page with the title "App Builder", "by" and the
   agent's name, his conversations below the menu item, the plain sentence with links when the package is missing. What he
   settled there holds here too; read that spec's decisions, also the list "Tried and dropped".
2. **The page knows nothing of how the agent works.** The agent is updated without an app release. No cards for its steps,
   lists or questions; the conversation is the app's own.
3. **Two things can be done,** as with Create and Improve: **build** a new app, or **change** one of his apps.
4. **His apps stand where Agent Builder has his agents:** the tab at the right, on the main page. An app there can be put into the
   field to say what should be different, and it can be opened.
5. **He sees where an app stands without asking,** because a feature takes one to five hours: what is being built now, and what is
   ready. One short line per app, no progress bar and no time left: AutoByteus doesn't know them.
6. **From "it's ready" to the app in one click.** When the App Builder writes that the app or a feature is there, he opens it from that
   message. No such link exists today.
7. **The Applications page leads here** for somebody who looks for an app that doesn't exist yet.

## Second part: what stands before the app

Today "Open" first shows a page with Model, Thinking and Folder, and he has to press Enter (`ApplicationLaunchSetupPanel`, approved
in `application-full-mode-exit-732` and `applications-page-774`). In the live test this was the one hurdle for somebody who doesn't
program. Proposed: when everything the app needs is set and usable, Open goes straight into the app; the page comes only when
something is missing. The settings stay easy to find, because he wants people to choose their own model. This changes the page for
all applications, so the user decides it. Show it as its own part, so that he can take the page without it.

## Facts for the design

| Data | There? |
| --- | --- |
| Apps: name, icon, description, running or not, installed from a folder | Yes |
| The app's Project, its Tasks in order, each with title and status (to do, in progress, done, cancelled) | Yes |
| Which Project belongs to which app | The App Builder links the Project to the app's folder, and AutoByteus runs the app from that folder. The page would need this link from the server; I will specify it |
| An app that is agreed but has no feature in work, or whose work stopped because AutoByteus was closed | The Task stays "in progress" while its team is stopped; whether a team is running is known |
| Percent done, time left, what the team is doing in plain words | No |
| Several App Builders | Possible by category, as with Agent Builder |

Task titles are written by the App Builder in the person's language.

## States to cover

First visit without any app; one app and many; a feature being built, all done, the work stopped; an app that can't be opened; a new
app being set up (about 90 seconds); no App Builder on this node; Node.js or git missing (the agent says so in the conversation);
another node; English and Chinese; narrow window and phone width.

## Also wanted

An avatar for the App Builder, as the other agents have.

## Not in this request

Removing the need for Node.js, npm and git (1082), publishing (1072), Windows (1074), changes to the agent's text.

## Result

An approved UI/UX specification with pictures and a runnable reference. Questions of product logic and about data come to me. I check
the finished design against the logic, Agent Builder and Applications before the user sees it.
