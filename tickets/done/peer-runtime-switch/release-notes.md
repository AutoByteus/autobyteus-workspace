## Switch the runtime of a run another node delegated to you

### What's fixed

- **Runs delegated by another node can change their agent runtime.** When an agent on a paired node delegates work to an agent on your node, you can now stop that run, choose another agent runtime and model in its Settings, and save, just as for a run started on your node. Before, Save was refused with "This run cannot change its agent runtime."
- **The switch happens on the next message**, whether you send it or the delegating agent on the other node does. The run continues in the same chat: the earlier conversation stays, an "Agent runtime changed" row marks the switch, and the new runtime answers. The delegating node keeps messaging the run as before and receives its replies.
- **A smaller model for such a run** is now accepted as a hand-over to a fresh session that continues from the work journal, as for your own runs, instead of being refused because the model's context capacity "could not be verified".

### What's changed

- Runs that an application or a system feature owns still cannot change their agent runtime. The message now says so: "Only a started Agent run that no application or system feature owns can."
