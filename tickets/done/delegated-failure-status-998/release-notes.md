## What you need to do
- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.

## Fixes
- An agent that delegated work can now see why a worker stopped. When a worker's last turn failed, for example at a usage limit, its status stays "stopped" (or "error") and now comes with the runtime's own message as the reason, also after a restart. A worker that stopped normally has none.

## Known gaps
- The delegating agent sees the reason when it checks the status; it is not told on its own.
- Checked with scripted runtimes, not against a real provider's usage limit.
