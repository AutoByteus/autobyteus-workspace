## Antigravity: a run whose saved conversation is gone continues again

(For the release that includes this change. User-facing. No user action is needed, so there is no "What you need to do" section.)

- **A run whose saved Antigravity conversation is gone continues again in a fresh session.** This happens, for example, after the Antigravity CLI's history was cleared. With Antigravity CLI 1.5.22 such a run failed to start with a generic error instead. It now continues in a new session, as it did with earlier CLI versions, and you see the usual note that the earlier session was no longer available. This holds for a single agent and for a Team member.
- **When the Antigravity CLI refuses to start a run for another reason, the error carries the CLI's own reason** instead of a generic code.
