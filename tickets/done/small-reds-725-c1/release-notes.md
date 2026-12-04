## Delegated agents and Teams: one clear rule for when they shut down when idle

(For the beta that soaks this change; not for the stable unless the founder says so (autobyteus-725 DEC-C5). User-facing in a small way. No user action is needed, so there is no "What you need to do" section.)

- **A delegated agent or a delegated Team that finished its work still shuts down one grace period (10 minutes by default; the setting is `AUTOBYTEUS_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS`) after it went quiet or its last background task ended.** The grace period and the guards are unchanged: a run that is working, waiting for your approval, or holding a running background task is never shut down, and the next message restores it with its conversation.
- **A Team that was not quiet when its timer fired now gets one more grace period** instead of waiting for a later signal. A quiet Team is no longer left running because one quiet signal was missed (this was the suspected cause of a remote delegated Team that stayed up in load-sensitive tests).
- **A delegated agent may shut down a little earlier than before in one case:** where an event that changed nothing (a notice, a second "idle") used to restart its countdown while it sat idle, the countdown now runs from the moment it went quiet.
