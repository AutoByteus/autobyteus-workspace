# Product Design Request: the hint on New chat for a user without the AutoByteus agent package

- Result: `Product Design Requested`, purpose `New Request`, SR-002
- Package: `autobyteus-1068-chat-package-hint` (Task autobyteus-1068)
- Requested by: the user, 2027-01-01, in the Solution Designer's conversation

## The user's words

- "in the chat page we can also have this kind of UI, because when the user didn't install our GitHub [package] we can give the user this kind of UI, so they can just click and then in the setting they can just import. There's one user, he asked me: do you have default agents or agent teams? But then I have to tell them to watch the video. Why don't we put this kind of UI in the chat page as well, because that's the first UI." ("This kind of UI" is the Agent Builder page's line: his photo is attached.)
- On the words: not "needs"; rather that the user has not imported it yet, and to import it in Settings.
- On seeing my sentence: "Is there a link there? Is there a link? Or maybe you can just dedicate to the product team. Ask the product team to design the UI."

## What the design must answer

How New chat, the first page a new user sees, tells him that ready-made agents and agent teams exist, that he has not imported them yet, and that he can go to the import from here. Words (English and Chinese), place, look, and whether it can be closed are open. He asked twice whether there is a link, so the way to the import has to be obvious at a glance.

## Who sees it, and when

| Use case | What happens |
| --- | --- |
| UC-001 | A user without the package opens New chat and sees the hint. One way leads to the import: Settings → Agent Packages opens with the address already filled in, and he presses Import Package himself. Another way shows him what the package is, on GitHub |
| UC-002 | After the import he returns to New chat and the hint is gone, without a reload |
| UC-003 | A user who has the package, in whatever version or as a local folder, never sees it |
| UC-004 | It comes or goes while the page is open when the package is removed or imported in another window |

The page also has these states, in which the hint must fit: another agent or a team is chosen (a team has its members line under the field), a message is being started ("Starting …" under the field), a long text in the field, a narrow window, the tools open on the right.

## Settled

- New chat itself installs nothing. The user decided this for the Agent Builder: "it installs our agent package and then the user doesn't know what has been installed, then they feel scared".
- Writing and sending a message stays possible and undisturbed: the hint is no condition for chatting.
- The Agent Builder's own line stays as it is unless he asks.
- The phone is out of scope: it does not show this page.
- Both links and the appearing and disappearing are proved feasible in a prototype on a real node (`investigation-notes.md`, INV-07).

## My first version, not normative

One grey line under the field: "You haven't imported the ready-made AutoByteus agents and agent teams yet. Import them in Settings." Pictures: `evidence/hint-1440x900.png`, `hint-390x780.png`, `hint-zh-CN.png`; where the second link leads: `settings-opened-from-hint.png`. Replace it freely.

## Result expected

The approved design with its specification and reference pictures, so that it can be built. Requirements and reasoning so far: `requirements-doc.md`.

## Route

Delegated on 2027-01-01 to `/product_team`, as the user asked: team run `product_team_934393bc09ee45d081dfb3bf398cf817`, coordinator `product_ui_ux_designer_59a5f315f74b4b2db69cf6e678485482`. Implementation is paused.
