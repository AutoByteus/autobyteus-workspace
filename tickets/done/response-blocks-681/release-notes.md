## An agent's response stays one block when you open a run that is still working

(For the release that includes this change. User-facing. **No action is needed to upgrade: nothing stored is changed.**)

- **One response, one block.** When you open a Team or Org member while it is working, its answer no longer breaks into one row per tool call, each with the agent's picture. A turn that reads 130 files with a line of text between batches shows as one block with one picture, as it does after a reload. This holds on the desktop and on the phone, for a single agent, a Team member and an Org member.
- **The turn stays in the same block as it continues.** A run you open in the middle of a turn keeps adding the rest of that turn to the block already on screen, instead of starting a second block.
- **Your own message is no longer shown after the answer it started.** Opening a run mid-turn could show "You: …" below the output that message caused, and then a second block. It is no longer put there; the stored history keeps it, and a reload shows it in its place.
- **Approvals are kept.** A tool call that is waiting for your approval in a Team member you just opened sits in the same block with Approve and Deny, and the turn carries on in that block after you approve.
- **What did not change.** The Activity panel still lists every tool call, including the older ones that no longer appear as rows in the conversation. Notices (such as "New task"), your picture and "You" rows, and the owner of another node render as before.
