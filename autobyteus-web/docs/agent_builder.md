# Agent Builder

The Agent Builder is one page, `/agent-builder`, on which the user creates a new agent or team, or has one he has
evaluated and improved, by talking to a **builder**: an agent or team of the node with the category `agent-builder`.
Its field is New chat's. A conversation started there is an ordinary Agent run or Team run that the server
[records as started on this page](../../autobyteus-server-ts/docs/modules/agent_builder.md).

The menu item is desktop only (feature `agentBuilder` in `utils/mobileFeatureGates.ts`). The phone has no such page and
lists these conversations with the other runs.

## Page

`pages/agent-builder.vue` mounts `WorkspaceToolShell start-surface` with `components/builder/BuilderMain.vue`, which
holds **Create** and **Improve** in two sentences, the title, the field (`RunDraftComposer`) and sample sentences. The
page is the only writer of `builderPageStore` (`closed`, `missing`, `ready`), which the right side reads.

- **Builders.** Own and package definitions of the top level with that category. Under the title stands "by <name>".
  With several, the title has a menu; AutoByteus's own (`agent-package-creator-team`) stands first. The choice is
  remembered in `autobyteus.agentBuilder.builder`.
- **No builder.** In the field's place: "Agent Builder needs the AutoByteus agent package." with a link to the package
  and **Add it in Settings**, which opens Settings → Agent Packages with the address filled in
  (`?section=agent-packages&source=`). The page installs nothing. The tools beside it are then New chat's.
  `BuilderPackage.vue` and [New chat](./chat.md#ready-made-agents-and-agent-teams) share the repository address
  and Settings route from `utils/agentPackages/autobyteusAgentPackage.ts`, but not the visibility rule.
  Agent Builder checks for a builder, not a package: an older import can lack a builder, and another package can provide one.

## The field

`stores/agentBuilderStore.ts` owns the page's one draft, a `RunDraft` edited by the rules of
`stores/runDraftEditing.ts` (see [Chat — New Chat Draft](./chat.md#new-chat-draft)). It lives as long as the app: what
was typed is there on coming back, and a reload starts empty. The draft is addressed to the builder and there is no `@`
menu.

- **Model.** The last one used here (`autobyteus.agentBuilder.lastModel`), else the builder's own default, else New
  chat's last one, else the default runtime's first.
- **Workspace and approval.** The temp workspace and Auto-approve at first. After a send, the next draft keeps the
  folder, Project and approval, and a Team's member settings.
- **Subject.** An agent or team to improve stands in the field as a chip. It is put there by a click on its row in the
  Builder tab or by dragging the row anywhere onto the page; × takes it out. With a subject the field can be sent empty.
- **Sample sentences** (`utils/builder/builderIdeas.ts`). Without a subject they say what to create, with one what to
  improve about it. Four show; **More** shows the others. A click writes the sentence into the field below the user's
  own words and never sends. While it is unchanged, another click replaces it and a change of subject takes it out.

## Sending

`composables/builder/agentBuilderComposerTarget.ts` launches through `services/chat/chatLaunchService.ts`, as New chat
does, and names no collaborator.

- **First message** (`utils/builder/builderOrder.ts`). Without a subject, the user's words. With one, a fixed order in
  the user's language ("<name>: evaluate this agent, and improve it where you find a reason. Keep a new version only if
  I say yes.") and, when he wrote something, " This comes first:" with his words below.
- **Record and title.** `DraftLaunchDeps.builderStart` reaches the run stores in the run config, which send
  `builderPage: AGENT_BUILDER` and tell `builderRunsStore` before the run is listed. With a subject the run's title is
  its name; without one the title is chosen as for every run.

## The right side

While the page is open and has a builder, the right tools have one more tab, **Builder**, first and staying in sight
while the others scroll. It lists all agents and teams of the top level but the Daily Assistant (`BuilderList.vue`):
**Agents** and **Agent Teams** (the last one used is remembered), with a search over names and descriptions that offers
the other list when only it has a match.

The page's tools are open at first and keep their own choice (`autobyteus.agentBuilder.toolsOpen`,
`useStartSurfaceTools('builder')`). Each visit opens on the Builder tab, and leaving gives the rest of the app its panel
and tab back (`composables/builder/useBuilderSide.ts`); opening or closing the panel by hand counts in both places.
Files and Terminal use the field's workspace. In a narrow window the list is in the drawer: a click closes it, and a
drag moves it out of the way.

## Conversations

A conversation of the Agent Builder is listed below the **Agent Builder** menu item (`BuilderWorkRows.vue`) and not in
Workspaces or Runs. A Project it was started under still lists it. A normal chat with a builder is an ordinary run.

- `builderRunsStore` says which runs these are (from every history read, and from the run stores at a start),
  `topLevelRunSources` splits the runs into the ordinary ones and these, and `useBuilderRunListStore('agentBuilder')` builds the rows
  from the history `runHistoryStore` holds.
- **Which rows show.** Always those that work or wait for the user. On the page or in one of the conversations, also
  the newest five and the open one, and all after **Earlier**. Elsewhere, also those of the last day.
- **A row** has a state dot, the title, the raised hand where it waits, its age and a bin. A Team's row has an arrow
  that shows its members. **Delete** asks first; a live run is stopped before it is deleted (the button reads "Stop and
  delete" while it works), and the open one is left for the page. There is no archive here.
- **Menu.** The menu item is lit on the page. In an open conversation its row is marked, the collapsed strip lights the
  Agent Builder icon, and Workspaces is not lit.
- **Run view.** **+** goes to the page. Where the node has no builder any more, the package notice stands in place of
  the composer (`AgentEventMonitor.vue`).

## App Builder

On desktop `/app-builder` uses the same page frame and draft rules with its own builder
(category `app-builder`), tools choice, model and conversations. With no such definition the
page links to the agent package; with only the older Agent Builder team it offers an update.
The phone has neither builder page. Their conversations are ordinary runs there.

The page shows **Create**. With apps in the list it also shows **Improve**: drop an app
into the field and describe what to add or change.

- **Apps.** While the page is open, `builtAppsStore` keeps the Project feed and open conversations'
  run states, even with the panel closed. It matches installed apps, including refused ones, by
  exact project folder to a Project workspace. A click or drop chooses one app. The chip follows
  its name and goes away on removal. Refused apps are grey and have no Open.
- **State.** No line until Tasks are known. A live assignment or working builder means Building;
  next come refusal, Stopped (an open part), Ready (past work) and New (no Tasks). The live
  part's title comes first, then an in-progress part, then the lowest Task key.
- **Send.** Read Tasks again. The open part with a root and highest numeric key identifies
  the sender. If it is still in history and is an App Builder agent, send there, even if it
  began in New chat. A read failure is not an empty list: keep the draft. `sendDraftToRun`
  opens without selection, sends from the page's upload owner without using the run's draft,
  then navigates. Otherwise start a run with `builderPage: APP_BUILDER`. With an app, only the
  first request prefixes its name. Both carry a final `[App]` note with name and exact folder
  for the builder; the chat hides it.
- **Work.** A click on a builder agent's row opens its own conversation and unfolds its delegated
  work. On the open conversation it just toggles the rows; the arrow always toggles only.
  The choice lasts across pages and parts in this window. Folding hides the rows immediately;
  finishing a part still fades it out. Row and heading include child
  activity but the composer still controls the agent alone. Delete stops the parent first,
  then its live direct children, leaves the conversation and deletes it, not the Project or app.
- **Open.** Conversation Markdown links to `/applications/<id>` use the full id first, else
  the manifest id (folder candidates first). An ambiguous link opens Applications; a missing
  target becomes text. A link alone is a button. It and Open on the tab or a card enter a
  running or ready app directly; otherwise its settings open. The readiness check starts nothing.

## Tests

- `stores/__tests__/agent-builder/`: the page's draft, which runs belong to the page, the rows
- `composables/__tests__/agent-builder/agentBuilderComposerTarget.spec.ts`
- `components/builder/__tests__/`
- `components/layout/__tests__/WorkspaceToolShell.agentBuilder.spec.ts`
- `tests/e2e/agent-builder/agent-builder-page-probe.mjs` (`pnpm test:e2e:agent-builder`): the page in a browser against
  a built server, with scripted models
