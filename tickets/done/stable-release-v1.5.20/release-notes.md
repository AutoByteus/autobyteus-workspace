## What you need to do

- **Update the app, the phone app and every server node together.** Team settings, shared keys, the Agent Runtimes page and the new gateway addresses need matching versions.
- **Docker: recreate your containers with the new image.** Run `autobyteus-docker upgrade --all`; your home, data and Chromium volumes are kept. A node pinned to an older version needs `--tag latest`. The `latest-zh` image was not published for this version. Without the launcher, recreate each container with the new image and the same volumes. The in-place `autobyteus-docker update` cannot apply this version. Your Grok sign-in stays; Grok 1.x is gone.
- **Sign in to the runtimes you use.** Claude, Codex, Grok and Antigravity now run on their own sign-in, not on an API key. Open **Settings → Agent Runtimes** on each node, unless it uses a provider relay. This includes you if you ran Claude on an API key before. If you have only an API key, use the **AutoByteus** runtime instead. DeepSeek Harness still uses its DeepSeek key. If your Antigravity account does not offer a conversation's previous model, choose an available one before continuing.
- **Check Settings → Key Vault before starting new runs.** Key Vault replaces API Keys. Your saved provider and search keys become **Default** and stay selected.
- **Do not install an older version over upgraded data.** Older versions do not understand the new key choices or the moved endpoint settings. Contact support if you need to go back.
- **Voice Input:** on the computer that transcribes, open **Settings → Extensions → Voice Input → Update** and install **2.0.2**. Updating AutoByteus or the phone app alone does not update it. If your node uses **Other server**, update Voice Input on that node and on the computer running **Built-in**. Keep the computer online, wait for **Ready**, then try a short phrase.
- **To use one node's MCP tools from another over https,** update both nodes, and add the gateway in **one direction only**. Two nodes that add each other's gateway pass calls back and forth, fail, and can leave thousands of connections open until you restart both.
- **Developers who run provider tests from source:** use a test sharing node's HTTPS address and private access file instead of the former test folder.

## What's new since v1.5.19

- **Several accounts per runtime.** Keep several Claude, Codex, Grok and Antigravity accounts on one node, sign in from **Settings → Agent Runtimes** and switch yourself; AutoByteus never switches on its own. Switching stops that runtime's agents at once. Each continues at your next message in a new session that starts from its work journal, and your chats stay complete. Several Antigravity accounts are offered on macOS only.
- **Switch accounts from your phone.** Choose **Accounts** in the run list's menu. The phone names the node and says how many running agents will stop. After a usage limit or an ended sign-in, switch and press **Continue**. Adding and removing accounts stays on the computer.
- **Key Vault.** Name your keys, choose one for new runs and keep application, MCP and integration secrets under **Others**. You can share keys with nodes you trust; sharing is off unless you turn it on. An access key gives a node **all** shared keyrings, and revoking it stops new reads, not runs that already have a key.
- **Grok 2.x** for agents and teams, with AutoByteus tools. You can continue conversations from Grok 1.x. **Settings → Agent Runtimes** shows which Grok channel is up to date and offers a switch. The Token Meter counts Grok 2.x usage by turn. New Docker nodes include Grok 2.x.
- **Dictate in application chats,** on the computer and the phone. Nothing is sent by dictation, and the application gets only your words, never the microphone or the audio. An application gets the microphone once it is rebuilt with the new application SDK and installed again.
- **Agents can keep computers.** Ask for "a marketing computer" and use it later from any conversation. It keeps its files and sign-ins until you delete it. Agents with the `stop_computer` tool can stop one. Up to 8 computers can stay (it was 4); 4 run at once.
- **Use a node's MCP tools from your other nodes** over https, from **MCP Servers → MCP Gateway**. The address carries the node's certificate fingerprint, so there is no certificate to set up.
- **Stop or change one Team member.** On the computer, a member's **Settings** stops that member without stopping its Team. On the phone, tap a member in the Team's **Settings** to change its runtime and model. New opt-in agent tools let the agent that delegated work check a run's status and saved settings and change them.
- **Memory search in two groups:** lessons and rules from memory notes, and past runs. Any agent on a node can now find parts of other agents' memory notes, and what it finds goes to its model provider. With auto-approve off, a Claude agent asks before it opens another agent's note.

## Improvements and fixes

- **Application logs:** AutoByteus no longer copies what an application shows you into that application's log. Older logs keep what they hold; you can delete an application's old log file. Long answers with characters such as ü, é or 日 arrive undamaged, and an answer is no longer lost after text printed without ending the line.
- **Claude** shows your account's email again when the node also holds an Anthropic API key.
- **Long conversations:** AutoByteus keeps a valid summary when it makes room, even if it is longer than planned. If compaction fails and the agent can continue, the conversation says it kept the full history and when it will try again.
- **Dictation:** Built-in now checks for speech instead of rejecting recordings by volume, handles longer takes and repeats fewer words. On Android, a take of only digital silence counts as interrupted and is not uploaded.
- **Model Router:** changing its runtime or model keeps the same conversation. Turn routing on first, then choose a model; you can now save the first model on a new node.
- **Runtimes:** **Use previous version** is gone; if a new version fails its start check, the node keeps using the working copy. A failed turn's card names the account your agents use now. A stopped Claude command reads as interrupted, not refused.
- **Computers and phone:** stopping a computer closes its browser first, so a fresh sign-in is kept. The phone's Settings menu follows your App font size.

## Limitations

- The new way application backends send their answers was checked on Linux and macOS, not on Windows.
- Android dictation was tested with synthesized audio, not with a phone's microphone in a room.
- Not confirmed live: Antigravity through a provider relay, and the real GitHub connection.
- A sign-in made inside a computer in the last half minute before you quit AutoByteus, or restart, turn off or update the Computer Engine, can still be lost. Open browser tabs do not come back after a computer is stopped and started.
