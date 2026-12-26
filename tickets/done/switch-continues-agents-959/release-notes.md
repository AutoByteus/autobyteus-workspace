## What you need to do
- If you use a node on another computer or in Docker, update that node and your desktop app together: an older desktop app can no longer switch accounts on an updated node.

## Improvements
- Improved account switching: after you switch a runtime's account, or sign in again, agents that were working and agents that had stopped at the usage limit now continue by themselves. Each is told once what happened, so you no longer need to message them one by one.
- Idle agents are not woken, and an agent you stopped yourself stays stopped. A Team or Org you stopped with an earlier version was not remembered as stopped: if you use it again, its agent that had reached the usage limit may continue at your next account switch.
