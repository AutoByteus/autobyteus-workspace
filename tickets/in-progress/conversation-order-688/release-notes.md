## A direct agent-to-agent message keeps its sender after a reload, and the run list uses the server's time

- When an agent's message reaches another agent directly (for example from a helper or an application's agent, rather than through a Team), the receiving run's history now shows who sent it ("From <agent>") after you reload or reopen the run, instead of showing it as your own message. Messages stored before this change stay as they were.
- While a run is working, its place in the run list now follows the time the server recorded for its latest event, not the clock of the device that is looking at it.
- No action is needed.
