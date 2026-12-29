## What's New
- Changing an application's runtime or model in **Configure** now reaches the conversations you already have there. They switch when you save and keep their history. Before, only new conversations used the new choice.

## Improvements
- An agent that is working when you save is stopped, switched and told to go on. A command it had running in the background is stopped too, and the agent is told to check it.
- A model you pick in an application's chat is now saved in Configure, so your other conversations with that agent or team member switch to it as well.
- After a save, Configure says how many conversations switched, and why any did not. If the new runtime can't start, the conversation keeps your saved choice and tries again with your next message. If a conversation can't switch, it stays on its old model until you pick one in its chat.

## Fixes
- A chat you had opened but not yet written in now starts like a new one after a restart or a model change. It could fail to start, or show a line about a lost session.
- An application's chat now follows the conversation's model also after its last answer failed.

## Good to know
- Applications need no change. In one not yet rebuilt with the newest application SDK, after you pick a model in a single agent's chat, that chat may show the agent's later work only after your next message or a reload.

## Known gap
- Codex was not checked with a real account for this beta: the account had no usage left.
