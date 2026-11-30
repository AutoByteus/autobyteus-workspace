## Your own picture beside your messages

(For the release that includes this change. User-facing. No user action is needed, so there is no "What you need to do" section.)

- **Set your picture in Settings → Profile.** The new first section of Settings shows your picture with **Upload picture** (**Change picture** once one is set) and **Remove picture**. PNG, JPEG and WebP are accepted; another type is refused before it is uploaded. Without a picture, the person icon you see today stays.
- **It shows beside your own messages ("You") everywhere on that node.** On the desktop: in agent runs, Team members, Org members and stored runs, round, in the slot of the old icon. On the phone: in the same conversations, at the phone's smaller size. The phone reads the picture from your node with its own credential, never in the address, and shows the icon if it cannot load it.
- **The picture belongs to the node.** Each node keeps its own, set once on each of your nodes. A run that another node runs, seen from here, shows the icon, because this node cannot vouch for that node's picture.
- **The picture stays private.** It is for display only: it is never sent to a model provider, an agent, a run's transcript or a work journal. It is served only to you and your paired phone; another node cannot read it.

### Good to know

- The phone has no Profile section: set the picture on the desktop of the node, and the phone shows it.
- A message that another node's owner posts into one of your runs, and the first message of a task an agent delegates to another agent, are stored as ordinary messages and show as "You" with your picture, as they showed the "You" label before. A later change may mark who really sent them.
- Another window of the desktop app shows a changed picture after its next page load.
