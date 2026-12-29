## What you need to do
- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **If you use AutoByteus on your phone:** update AutoByteus on the computer or Docker node your phone is paired with. The phone app itself needs no update for this.
- **If you build applications:** rebuild with application SDK 0.9.1, which needs this beta or later, to get the corrected message for a removed computer.

## What's New
- On a paired phone, a run's ⋮ menu now has **Computers**: the computers the agent made and the ones you keep. Watch one, switch to Control to use it, for example to sign in to a website, and go back to the conversation.
- You can start a stopped computer you keep from the phone. Creating, stopping, editing and deleting computers stay on the computer.
- The button on the card for a computer the agent created now reads **Open**, and it works on the phone too.
- Applications built with SDK 0.9.1: when a computer is removed while you watch it on your phone, the application now says it was removed.

## Known gaps
- A computer an agent made for one task is still removed after 30 minutes without use, also while it waits for you. A computer you keep is only stopped.
- If starting a computer fails after it has begun, it goes back to Stopped without saying why.
- Not tried on a physical phone or in the iPhone app.
