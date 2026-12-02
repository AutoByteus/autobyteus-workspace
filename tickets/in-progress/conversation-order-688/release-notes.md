## Conversations show the same rows in the same order however you open them

- A conversation now shows the same rows in the same order whether you watch it live, reload the app, open it on your phone, open a Team or Organization member while the Team runs, or open it in the middle of a turn. Before, each way fitted partial copies of the history together differently, so a member's long reading turn, a hand-over notice or a message from another agent could show in the wrong place or not at all.
- Scrolling up reads the earlier turns into the same conversation, in order, notices included (such as a delegated run's "New task"). The "back to latest" arrow stays.
- A message you send while an agent is working waits in a tray under the conversation until the agent takes it, instead of appearing among the rows and splitting the turn.
- A runtime or model switch shows its marker in a running run's view, a Team member's text that is still streaming stays when you open that member, and a Claude `Bash` call shows the same terminal card as a Codex command, live and after a reload.
- A direct message from one agent to another keeps its sender after a reload ("From <agent>"). Messages stored before this change stay as they were.
- A run's place in the run list follows the time the server recorded for its latest event, not the clock of the device that is looking at it.
- A tab an agent opens in the browser panel moves the panel only when that agent is the one you are looking at.

### Upgrading

- Update the desktop app and every server node you connect to together. This release changes how they talk to each other, and an older app against a newer node (or the reverse) does not work. Your saved runs are not changed.
