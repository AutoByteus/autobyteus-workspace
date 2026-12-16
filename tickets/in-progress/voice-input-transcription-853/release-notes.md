# Voice Input 2.0

You can dictate on a phone connected to a desktop or a server, including a Docker node. Your words go into the draft for editing, not straight to an agent. The node owner chooses where recordings are transcribed.

## What you need to do

- Update AutoByteus, then open **Settings → Extensions** on the node your phone connects to. **Install** or **Update** Voice Input to **2.0.0**. Updating from 1.0 keeps your language, on/off setting and downloaded model. It selects **Built-in** with sharing off.
- For a new installation, choose **Built-in** to transcribe on that computer (one download of up to 1.8 GB), or **Other server** to enter a compatible server address, key and model as needed. Linux ARM64 uses **Other server**. To use another computer's Built-in server, enable sharing there first and copy the address and key. Use HTTPS or an encrypted private network.
- **Before dictating**, check where the recording goes. **Other server** sends it to the selected server, whose operator's terms apply. If someone else runs your node, ask them which provider they chose. A desktop window always uses this computer's own node for its microphone, even when viewing another node.
