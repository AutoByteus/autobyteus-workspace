## What you need to do

- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **Update AutoByteus on your computer and on every node together.** Until both have this version, a window may not be able to read that node's applications.
- **If you use AutoByteus on your phone:** update AutoByteus on the computer or Docker node your phone is paired with. The phone app itself needs no update for this.
- **If you use applications:** a conversation with an application's agent that you began before this update on Claude Code, Antigravity, Grok Build or DeepSeek Harness can go on saving knowledge to your node's shared folders (on Claude Code, until it shortens the conversation's history). Start a new conversation so that what the agent learns stays with the application.
- **Do not install an older version over upgraded data.** Going back from this version is not supported: an older version does not show the application runs that move to their application's folder. Contact support if you need to go back.

## What's New

- **Fast downloads in mainland China.** There, installers downloaded from autobyteus.com come from AutoByteus's own download server, and the Windows app gets its Linux system from that server when that is faster than GitHub. Everywhere else everything comes from GitHub and that server is never contacted.
- **Agents can ask you to do something.** In a chat, an agent can ask you a question, ask you to review a file or ask for another action. A raised hand leads you to the request, on the desktop and on a paired phone. Answer in the card or just write in the chat.
- **Agents can test agents.** Give an agent the tools **start_evaluation_instance** and **stop_evaluation_instance**, and it can start a temporary second copy of AutoByteus on your computer, try an agent or team there and remove it again. You sign in nowhere and enter no key again.
- **Agents can switch accounts.** Give an agent the tools **list_available_agent_runtimes** and **switch_agent_runtime_account**, and it can tell you what every account of a runtime has left and when it resets, and switch when you ask or agree. It sees each account's email address, which stays in that conversation's history on your computer and reaches the model the agent uses.
- **Computers on your phone.** In an application, you see the computer its agent works on and can take over, for example to sign in or type a code. On a paired phone, a run's ⋮ menu has **Computers** for the computers the agent made and the ones you keep.
- **Applications in your language.** An application can give its name and description in other languages, and applications rebuilt with the new SDK can show their startup screen, agent chat and computer viewer in English or Simplified Chinese.
- **A ready-made computer viewer** that applications can use, with Take over, Give back and Maximize.

## Improvements

- Applications open at once. AutoByteus no longer asks the agent runtime whether it is ready before it opens an application; if an agent cannot run, it says so when you use it, with where to fix it.
- Changing an application's runtime or model in **Configure** now also reaches the conversations you already have there, and they keep their history. A model you pick in an application's chat is saved in Configure.
- Each application keeps its agents' memory in its own folder. The memory your applications already have moves there at the first start; nothing is deleted.
- Pictures an agent puts in its answer by file path now show on your phone, in a browser window and in a desktop window connected to another node.
- On the phone you can pinch to zoom and move the picture with two fingers while you control a computer, press and hold to right-click, and the keyboard no longer covers what you are typing into.
- Model settings are easier to read: a settings line shows the model, the runtime and the thinking level in use.
- An agent that has worked before is told where the record of its earlier runs is, so it can look things up there.
- A download of the Windows app's Linux system that breaks or stands still now goes on by itself where it stopped, also after Try again and after you restart the app.
- AutoByteus no longer carries the data upgrades for versions before 1.5.14. **Settings → Migrations** lists only the ones that still apply.

## Fixes

- Windows installations and Docker nodes stuck on an older server can update automatically again, without reinstalling Linux or replacing the container. If a future version cannot run on your PC, Windows says why and lets you continue with the previous one.
- An agent that delegated work can now see why a worker stopped, for example at a usage limit.
- A chat you had opened but not yet written in starts like a new one after a restart or a model change.
- When AutoByteus refuses to save an Agent Team or AgentOrg, it leaves no new folder behind, and names the file when one is broken or missing.
- When Codex is not installed you read one plain sentence, and a Codex program that stops as soon as it starts no longer shuts down AutoByteus's server.
- Two server settings, the Model Router's time limit and visibility on your own private network, now have descriptions in English and Chinese.

## For application developers

- Application SDK 0.11.0 has the translated controls and needs AutoByteus 1.5.22 or a 1.5.22 beta from beta.8 on. Add `translations` to `application.json` only when your application requires an AutoByteus and an SDK that have it; older ones refuse the package.
- 0.10.0 removed `ApplicationLaunchIssueCause` and the launch issue's `cause` field. If you create mock objects, add `language` to `ApplicationBootstrappedContext` and `setTexts` to `AgentChatHandle`.
- `requireRunnable` now checks only what is saved. Whether a runtime can run your agent is reported by the start or the first message.
- An application built with an SDK before 0.8.0 shows its computer on the phone and takes taps, but cannot be typed into from the phone.

## Good to know

- In mainland China the download server has a new release a few hours after it is published. Until then downloads come from GitHub.
- The download server holds installers and the Windows app's Linux system. Updates made from inside the app still come from GitHub.
- A test copy that an agent starts keeps AutoByteus's own data apart, but it is not a locked box: a tested agent works on your computer with your rights.
- A computer an agent made for one task is still removed after 30 minutes without use, also while it waits for you.
