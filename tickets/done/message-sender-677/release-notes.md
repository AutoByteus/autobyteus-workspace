## A delegated task is no longer "You", and another node's owner is named

(For the release that includes this change. User-facing. **This release converts stored runs once, at its first start, and does not support rolling back to an earlier version: see "Upgrading" below.**)

- **A delegated task shows as "New task".** When an agent delegates a task to another agent, a Team or an Org member, the delegated run's first row is now a "New task" notice (also in Chinese), live and after you reopen the run, on the desktop and the phone. It was a "You" row with your own picture beside text you did not write. The agent still reads exactly the same task text.
- **Another node's owner is named.** A message that the owner of another node posts into a run on your node shows as "Owner of node <name>" with the default person icon, never as "You" and never with your picture, live, while it is queued, and after a reload. (A run you view from the other node is unchanged.)
- **"You" and your picture are only for what you wrote.** Your picture (Settings → Profile) shows beside your own messages and nowhere else.
- **Runs you already have are fixed too.** The first start of this release converts their stored delegation tasks and other-node messages, so old runs read back the same way: a "You" row that was really a delegated task becomes a "New task" notice.

### Upgrading

- **Do nothing.** The conversion runs once, by itself, at the first start of this release. Before it rewrites a run's file it keeps a copy, checks the rewritten file, and then removes the copy, so no backup folder is left. If one file cannot be rewritten (for example, its folder is read-only), it is restored byte for byte and tried again at the next start; the other runs are converted and the app starts and works as usual. A damaged file is left alone and named in the log. On a synthetic data folder the size of a large installation (about 7,500 trace files, 8.6 GB) the first conversion took about 22 seconds.
- **Rolling back to an earlier version is not supported.** The conversion rewrites your stored runs, and no earlier version was checked against the converted files. If you need to go back to an earlier version, contact support instead of installing it.

### Good to know

- On a long run's earlier pages (the event monitor's browse view) notices are not shown, so a delegated task's notice is not shown there either; before this release that row showed as "You". It shows everywhere else. A follow-up is recorded.
