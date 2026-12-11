## What's New

- **One Applications page.** Everything about applications is now on the Applications page: the apps installed on your node, and the apps AutoByteus offers that you have not installed yet. Install, Update, Remove, Open and Info are all there. To install an app someone sent you, use **Install from file or folder** (a `.tar.gz` file, or a built folder on the node), the same way Skills offers its sources. Installing the same app again from a file asks whether to **Replace** it, and keeps its data and settings.
- **Applications is always on.** The Applications switch is gone from Server Settings, and Settings no longer has an Applications section. Applications show on every node and in every window. **Show application runs** stays in Server Settings.
- **Configure an app's agent or team like any other run.** An app's Configure panel now uses the same settings as a normal agent or team run: one Model menu that chooses the runtime and the model together, Thinking and the model's other options, the Folder, and, for a team, each member (follow the team or set your own, with Reset). Each agent or team appears once, by its own name. You can always change the runtime, the model and its settings; an app can no longer lock them.
- **Apps on Antigravity or Grok.** An app set to Antigravity or Grok can run when that runtime is signed in on the node; when it is signed out, the app tells you to sign in instead of saying the runtime is unavailable.

## Improvements

- Removing an app always asks first, says that its data is kept, and names what is removed (its saved secrets) and what is not (a folder install's folder).
- A window that does not control the node still shows and opens the installed apps, and says that installing, updating and removing are for the node's owner, naming the node and linking to Nodes.
- When an app update changes the app's team, your saved member settings follow it by themselves: a member that is still there keeps its own settings, one that is gone is dropped, and a new member follows the team. You no longer have to repair a saved team.
- An app's saved choice of another team (from an older version) goes back to the app's own team.
- A node with no applications still starts nothing for them and reads the list only when its owner opens the Applications page.
- The old link `/settings?section=applications` opens Settings' first section.

## For app developers

- Application SDK 0.2.0 (published after this beta): an agent or team entry in `application.json` is now `{ slotKey, defaultExecutionResourceRef }`. The SDK and devkit no longer offer `supportedLaunchConfig`, `required`, `allowedExecutionResourceSources`, `allowedExecutionResourceKinds`, `name` and `description` on that entry. Packages that still carry them keep installing; the node ignores them. The app always uses the agent or team it names.
