## Fixes

- An agent that works inside an Org is described the same way in its memory catalog after its memory changes as when the server starts. Before, a memory update could rename the run in the agent's catalog to its agent definition's name instead of its Org role (for example "manager"), and the next start renamed it back. The Memory page reads the same entries, so it could list the run as a plain agent run instead of an Org member. A catalog written the other way is rewritten at the next start. Nothing needs to be done.

Checked on a built server with test data: the catalog files, in repeated runs. The Memory page was not driven; its part is read from the code.
