# Applications Module - Frontend

Owners can replace a declared application secret from **Settings → Key
Vault → Others**. The update goes through application configuration, changes
only that field and takes effect on the next lookup. Other nodes do not get
these secrets through key sharing.

When the Applications window regains focus, the page reads the installed catalog and
(for an owner) its packages again, so a terminal install appears immediately. It does
not fetch the public list on focus. A failed read leaves existing cards under the error.

## Scope

Shows Applications as a first-class top-level module (always on since autobyteus-774: there is no switch), installs and manages the node's applications on the Applications page, launches the generic application shell without creating a platform-owned execution, hosts bundled application UIs inside the iframe surface, and lets each application backend own its own runtime orchestration.

## Main Files

- `pages/applications/index.vue`
- `pages/applications/[id].vue`
- `stores/applicationStore.ts`
- `stores/applicationsPageStore.ts`
- `stores/applicationListingStore.ts`
- `stores/applicationPackagesStore.ts`
- `stores/applicationHostStore.ts`
- `components/applications/ApplicationCard.vue`
- `components/applications/ApplicationAvailableCard.vue`
- `components/applications/ApplicationCardMenu.vue`
- `components/applications/ApplicationInfoDialog.vue`
- `components/applications/ApplicationInstallDialog.vue`
- `components/applications/ApplicationRemoveDialog.vue`
- `components/settings/ApplicationRunsCard.vue`
- `components/applications/ApplicationShell.vue`
- `components/applications/ApplicationSurface.vue`
- `components/applications/ApplicationIframeHost.vue`
- `components/applications/fullMode/ApplicationFullModeHost.vue`
- `components/applications/fullMode/ApplicationKeptPage.vue`
- `components/applications/fullMode/ApplicationControlsMenu.vue`
- `components/applications/fullMode/ApplicationFullScreenEscNote.vue`
- `components/applications/fullMode/ApplicationLinkConfirm.vue`
- `components/applications/fullMode/ApplicationStopDialog.vue`
- `components/applications/RunningApplicationRows.vue`
- `components/applications/ApplicationRunningChip.vue`
- `components/applications/ApplicationAgentActivityList.vue`
- `components/applications/ApplicationOwnedRunNotice.vue`
- `stores/runningApplicationsStore.ts`
- `services/runningApplications/runningApplicationsFeed.ts`
- `composables/useApplicationEntry.ts`
- `composables/useApplicationControls.ts`
- `stores/applicationLinksStore.ts`
- `utils/application/applicationExternalLinkOpener.ts`
- `utils/application/applicationFullScreen.ts`
- `composables/applications/useApplicationDictation.ts`
- `components/applications/ApplicationMicrophoneNotice.vue`
- `utils/userActivation.ts`
- `composables/applications/useApplicationAgentActivity.ts`
- `composables/applications/useApplicationRunOwner.ts`
- `components/applications/setup/ApplicationExecutionResourceSlotEditor.vue`
- `components/applications/setup/ApplicationAgentLaunchProfileEditor.vue`
- `components/applications/setup/ApplicationTeamLaunchProfileEditor.vue`
- `components/applications/setup/ApplicationFolderRow.vue`
- `components/applications/setup/ApplicationWorkspaceRootSelector.vue`
- `components/applications/setup/ApplicationConfigurationSection.vue`
- `components/applications/setup/ApplicationConfigurationFieldInput.vue`
- `components/applications/setup/ApplicationLaunchReadinessNotice.vue`
- `components/applications/setup/ApplicationLinksSection.vue`
- `utils/application/applicationLaunchReadinessNotice.ts`
- `composables/useApplicationConfiguration.ts`
- `utils/application/applicationRestClient.ts`
- `utils/application/applicationAssetUrl.ts`
- `utils/application/applicationHostTransport.ts`
- `utils/application/applicationLaunchDescriptor.ts`
- `utils/application/applicationLaunchProfile.ts`
- `utils/application/applicationRunSettings.ts`
- `utils/application/applicationSetupGate.ts`
- `utils/teamLaunchReadinessCore.ts`
- `docs/application-bundle-iframe-contract.md`
- `../../autobyteus-application-sdk-contracts/src/application-iframe-contract.ts`

## Always On (autobyteus-774)

Applications are always on: the navigation always shows Applications (the phone has its own entry since autobyteus-781, below), `/applications`
is never redirected, and `applicationStore` reads the catalog whenever it is asked. The per-node capability
(`applicationsCapabilityStore`, `middleware/feature-flags.global.ts`, the GraphQL `applicationsCapability` query and
`setApplicationsEnabled` mutation) is gone, and `ENABLE_APPLICATIONS` is a retired setting on the node.

- Settings › Server Settings › Basics keeps `ApplicationRunsCard.vue`: only the "Show application runs" switch, always
  usable. It writes the server setting `AUTOBYTEUS_SHOW_APPLICATION_RUNS` (off by default) and refreshes the run history,
  which the server filters (autobyteus-732, DEC-013).
- `applicationStore` clears cached catalog state when the bound node changes.

## Catalog Model

`applicationStore` owns the fetched application catalog and keeps the default catalog projection intentionally presentation-safe.

Each catalog entry carries only:

- stable application id and `localApplicationId` (its id inside the package)
- `projectFolder` when the source folder is known. App Builder matches this exact folder to a Project workspace
  and displays the application's name, not the Project name. Refused installations carry these identifiers too.
- the `packageId` of the package it came from (the Applications page joins an application with its install and its list entry by it; it is not rendered)
- name and description, in AutoByteus's language ([below](#names-in-autobyteuss-language-autobyteus-1001))
- transport-neutral `iconAssetPath`

The detail fetch extends that catalog record with `manifestName`, the name in the application's `application.json` (only
the page's start data uses it).

That split is intentional: internal bootstrap/package identifiers remain available for iframe bootstrap and diagnostics, but the normal catalog/setup path should not casually render them.

The generic host has no single bundle resource as launch-time runtime target, and the catalog does not list what a bundle contains: application backends decide if and when to use those resources.

The store also owns stale-response protection for node switches: late catalog or detail responses from the old bound node are discarded instead of repopulating stale application state after `bindingRevision` changes.

### Names in AutoByteus's language (autobyteus-1001)

An application's package may give its name and description in other languages (`translations`,
[`application.json`](../../autobyteus-server-ts/docs/modules/applications.md#applicationjson)). The node sends them with
the manifest's own texts; `applicationStore` keeps what it sent to itself and returns shown applications only:
`applications`, `unavailableApplications` and the detail records are computed from it and the window's language with
`applicationTextOf` (that language's text, else the manifest's, for each of the two). So every screen that reads the
store is translated, and a language switch changes all of them at once with no new read and no reload of an open
application page.

- **Inside the page**, the application chooses its own texts using [the language from the SDK](../../docs/custom-application-development.md#your-page-in-the-users-language). Its startup name remains the manifest name.
- **A name another record kept** (a run's owner, a folder of the run list, a computer's owner, the owner of an agent or a
  team, a Key Vault secret's owner) is shown through `applicationStore.nameOf(applicationId, recordedName)`: the shown
  name of an installed application, runnable or refused, else the recorded one. `utils/definitionOwnership.ts` and
  `utils/catalog/agentDefinitionOriginGroups.ts` take `nameOf` from their callers. The replace question uses
  `namesOfInstall`, as the cards do. Search in Agents and Agent Teams finds an application by either name.
- **Order:** lists of applications, the groups of the Agents page and the applications in Key Vault → Others are sorted
  by the shown name in AutoByteus's language.
- **When the list is read:** `ApplicationFullModeHost` reads it once the node sent its first running list, so these names
  are right without a visit to Applications, and again when a running or shown application is missing from it (installed
  in another window). A failed read is tried again at the next change of either.

`tests/e2e/app-pages/application-name-language-probe.mjs` (`pnpm test:e2e:application-name-language`) walks these names on
a built node in a real browser, and the phone case `MSP-1001-1` on a paired phone.

## Opening, Leaving And Stopping An Application (autobyteus-732, autobyteus-1083)

**Open** on an installed card, in App Builder's list or in a conversation uses `useApplicationOpening`. A running app
opens directly. Otherwise a read of the saved settings checks readiness without starting the app. If ready, the app
opens; if setup is incomplete or the read fails, its page at `/applications/:id` shows the reason. A reply for a node
the window has left opens nothing. **Settings** in the card's menu goes straight to that page.

In conversation Markdown, `[Open Name](/applications/<app-id>)` alone in a paragraph becomes a button. In a sentence
it remains a link. An exact catalog id wins; for a short id, prefer installations from a source folder. Multiple matches
open Applications, a removed app leaves plain text. If the installed version is refused, its page shows the name
and the card's reason, plus the node's diagnostic only for the owner. An open page follows a refusal or a repair;
on repair it reads the app's details again. The phone shows the same name and reason without the diagnostic.
**Try again** checks the latest list before reading setup.

The last step (`useApplicationEntry().enterApplication`) opens the app beside the navigation at
`/applications/:id?view=app`. The app's own page and its running row can also take that step. Browser Back and other
navigation leave the app without stopping it. **Stop** on the card, page or controls menu of a row or strip tile uses
`ApplicationStopDialog.vue`, which says how many working agents stop with it.

Ownership:

- `applicationHostStore` owns this window's **kept pages**: one launch per open application (`launches`,
  `keptApplicationIds`), the shown application, the screen to return to (`returnRoute`), Full screen for the current visit,
  what the shown application's controls opened (its side panel, a controls menu) and the Stop request. `enter(id, returnTo)` starts the app through `POST /rest/applications/:id/backend/ensure-ready` (the
  node operation that also clears the user's stop mark) unless the page is already kept; `attach(id)` keeps a new page for an
  app the node already runs; `reloadPage(id)` gives the page a new launch; `confirmStop()` calls
  `POST /rest/applications/:id/backend/stop` and closes the page, or keeps the dialog open with the failure ("Try again").
- `runningApplicationsStore` holds the node's running list from `/ws/applications/running`
  (`services/runningApplications/runningApplicationsFeed.ts`, a `NodeChangeFeed`): each running app's state
  (`STARTING`, `RUNNING`, `STOPPING`) and working-agent count, and the apps the user stopped. Every running mark reads it:
  the Applications strip dot and tooltip, the running rows under Applications, the card and page chips, the controls menu's
  count and the Stop dialog. The web never infers "running" from its own pages. A message closes the kept pages of the apps in
  `stoppedApplicationIds` only (a Stop in another window); a failed or crashed backend keeps its page, which shows
  "couldn't start" with Try again. The same feed carries `installedApplicationsRevision`. When the revision or node
  instance changes, a window that already read the catalog refreshes it, so terminal installs, replacements and
  removals reach the cards, App Builder list and message links without a page reload. While Applications is open
  in an owner's window, its page store also reads the packages and the node's in-memory listing, so card sources,
  actions and Available to install follow the same change.
- `ApplicationFullModeHost.vue` (mounted once in `layouts/default.vue`) draws every kept page and keeps the feed open while
  Applications are on (every window, the phone's runtime included since autobyteus-781). A kept page is never unmounted while kept:
  a hidden page is `invisible`, `inert` and `aria-hidden`, so its iframe and its state survive leaving. The route only
  chooses which page is shown. **A route alone never starts the app:** for `?view=app` without a kept page the host waits for the
  feed's first list, then attaches to a `RUNNING` app or replaces the route with the app's page, which offers Open. When
  the shown page closes (Stop here or elsewhere) the host returns to `returnRoute`.
- **Where kept pages live.** The kept pages live in the default layout's `<main>`, so they last only while that layout
  stays mounted: from the first desktop page until the window closes or the node changes. Every desktop page therefore
  renders in the default layout (SR-009). Only `pages/index.vue` (a first-load redirect) and `pages/mobile.vue` (the phone
  runtime) use `layout: false`; `layouts/__tests__/pageLayouts.spec.ts` fails for any other page off the default layout.
  A page that shows without the AutoByteus navigation declares `definePageMeta({ hostNavigation: false })`
  (`types/pageMeta.d.ts`): the layout hides its left panel, drawer and strip, as Full screen does, and the host stays
  mounted, hidden and inert. Settings is such a page, so going to Settings and back keeps an app's page and its state.
- **No AutoByteus row above an open application** (autobyteus-749): the application's page starts at the top of the
  main area, so its own header is the only one. Its controls are in the navigation: the shown application's running row
  (`RunningApplicationRows.vue`) carries one ⋯, and when the panel is collapsed or the window is narrow the strip shows
  the application's tile right under Applications. Both open `ApplicationControlsMenu.vue` (`row`, or `strip` with the
  application's name as its header). `useApplicationControls.ts` decides which items each state offers and runs them, so
  the two menus always agree: running offers Full screen │ Agent activity (with "N working") · Settings · Reload page │
  Stop application; starting offers Agent activity, Settings │ Stop; couldn't start offers Agent activity and Settings;
  stopping offers nothing (no ⋯, no tile). A running row's dot pulses while its agents work. Agent activity and Settings
  open in a side panel over the app (Esc closes it). The couldn't-start card offers Settings and Try again.
- **Full screen** is the screen's own full screen of AutoByteus's page (`utils/application/applicationFullScreen.ts`;
  `applicationHostStore.enterFullScreen()`); it hides the navigation
  (`appLayoutStore.hostShellPresentation = 'application_full_screen'`). Esc, the browser's own controls, leaving or Stop
  end it; only the document's own full screen counts (a video in the page going full screen is not Full screen). When it
  ends, focus returns to the visible ⋯ or strip tile (`data-full-screen-return`). The desktop app shows "Press Esc to exit
  full screen" for 3 s (`ApplicationFullScreenEscNote.vue`); a browser shows its own note.
- **Outside links** (autobyteus-749): the page cannot open a window itself (the sandbox stays unchanged). The SDK posts
  `autobyteus.application.ui.open-link` for a click on an outside `http(s)` link or `openExternalLink(url)`
  (`application-bundle-iframe-contract.md`). `ApplicationIframeHost.vue` accepts it only from its own page, for its own
  application and launch, and never logs the URL; `ApplicationSurface.vue` passes it on once the page is bootstrapped to
  `applicationLinksStore`, whose opener (`utils/application/applicationExternalLinkOpener.ts`) applies the Link Opening
  Rules:
  - Refused silently: another request is in hand (the box is open or a request is being decided); the application is not
    the one shown and running; a controls menu, side panel, the Stop question or the narrow drawer is open; not
    `http`/`https`; an address of AutoByteus or its node; no recent click or key press in the window
    (`navigator.userActivation.isActive`); within 3 s after a Cancel, or for the rest of the visit after two Cancels in a
    row (an Open resets the count; leaving the application ends the visit).
  - Otherwise the node's link trust decides (`GET /rest/applications/:id/link-settings`), and the checks run again. An
    application that asks gets AutoByteus's box (`ApplicationLinkConfirm.vue`): its name, the full address with the site in
    bold, "Don't ask again", Cancel and Open. Open and the Enter key do nothing for the box's first 500 ms; a held key is ignored;
    Esc cancels. A trusted application opens at once, one link per click.
  - Opening: the desktop app consumes the click (`window.open('about:blank')`, which main denies) and sends
    `application-page:open-url` to main, which checks the scheme again and opens the user's default browser. A browser
    (remote access) uses `window.open(url, '_blank', 'noopener,noreferrer')`.
  - The application's Settings (page and panel) ends with **Links** (`ApplicationLinksSection.vue`): "Ask before
    opening", on by default; "Don't ask again" turns it off. It applies at once and is kept on the node
    (`PUT /rest/applications/:id/link-settings`; owner only). The node forgets it when the application leaves the
    catalog: its package is removed, or an update or reload drops it (the catalog transition, next to its secrets).
- **App chat dictation** (autobyteus-39): the page's sandbox gives it no microphone. The SDK's chat panel asks with
  `autobyteus.application.ui.voice-input` (`application-bundle-iframe-contract.md`), and
  `useApplicationDictation` (one per page, in `ApplicationSurface.vue`) records with `voiceInputStore` as source
  `application-chat`, with this computer's or this phone's microphone and the same Voice Input settings, permission and
  messages as AutoByteus's own boxes. The page is told availability, busy, its dictation's phase and its words. It never
  sends a message.
  - To start: the application is shown and running (`runningApplicationsStore.isShownAndRunning`), its page is
    bootstrapped and still the wanted launch, nothing lies over it (`applicationHostStore.isPageCovered`, and no link
    question), the user has just clicked or pressed a key (`utils/userActivation.ts`), and no dictation runs in the
    window. Otherwise the page is told `ended` with no words. Outside links use three of these rules: shown and running,
    nothing over the page, and a recent click or key press.
  - While the microphone is on, the dictation is discarded when a controls menu, Settings, Agent activity, the Stop
    question, the link question or the narrow window's navigation opens over the page. While only the transcription runs,
    opening one of these changes nothing and the words still arrive.
  - At any time before the words arrive it is discarded when the user cancels, the chat shows another conversation or is
    closed or reduced, the app is left, reloaded or stopped, or the window changes node.
  - While the microphone is on, `ApplicationMicrophoneNotice.vue` says "Microphone on for <app>" with **Cancel**, outside
    the page: top centre over it on a wide window (under Full screen's Esc note), in the application bar on the phone.
    When space is short the app's name is cut, never Cancel.

The host launch does **not** create an agent run or team run. It only ensures the application backend is ready and gives
the page one `iframeLaunchId` for iframe bootstrap correlation. Saving settings after entry does not reload the page;
Reload page does.

## Pre-Entry Launch Setup Gate

`ApplicationShell.vue` is also the owner for the pre-entry gate shown on `/applications/:id`.

That gate:

- loads the application's launch view: per slot, the agent or team the app's package names, its package baseline and
  the saved run settings,
- lets the user save run settings and the folder before entry,
- keeps `Open` disabled while setup is loading, saving, dirty, missing required saved state, or while the package or a
  saved choice is not valid, with the plain reason under it (no agent runtime is asked, autobyteus-68), and
- only allows host launch after the setup panel reports `launch-ready`. A running application is opened as it is.

The application page (`ApplicationShell.vue`, DEC-012) shows only what users need: the app's tile, name and description,
its running chip, Open (and Stop while it runs), the plain reason Open is off, the agents the app started (Agent
activity, when there are any) and its sections: "Agents" for its agents and teams and "Settings" for its fields. It renders nothing
while its application is open (`?view=app`): the layout's host draws the app.

Studio consumes `ApplicationLaunchConfigurationService` through the host API
and shares one server-owned `ApplicationPlatformRuntime` across installed
applications. The browser does not traverse definitions or start agent/team
runs while loading setup; a run begins only when application business behavior
requests execution after entry.

`ApplicationLaunchSetupPanel.vue` owns the overall setup orchestration UI (autobyteus-774). It reads the launch view
with one `GET`, keeps one draft per slot (`buildDraftFromView`), saves a slot with `PUT { launchOverride }` and resets it
with `DELETE`. The section is named by its `aria-label` ("Agents"); it shows no heading of its own and no slot names.
Save and Cancel appear only with unsaved changes; Reset to defaults only when saved settings exist. While a part (an agent
card, or Settings) has unsaved changes, its Save/Cancel row stays at the bottom of the view (CSS sticky inside that part,
on the page and in the Settings panel). Why the application cannot run shows in one plain notice (below).

Above the first agent or team, below that notice, one sentence always says which conversations their settings reach
(autobyteus-86, autobyteus-98): new conversations start with the runtime, model and folder set here; saving another
runtime or model also switches the conversations already there, and an agent that is working is stopped and goes on with
the new one; a model picked in a chat is saved here too; existing conversations keep their folder. It shows once, whether or not the
application runs or anything is unsaved, and not when Settings lists no agent or team. The note "Changes apply to
<app>'s new work…" is for the application's own Settings only: it shows by their Save while the application runs.

A Save or Reset answers what happened to the conversations (`conversationSwitches`), and the entry says it after
"Saved." or "Defaults restored.": how many switched, how many switched but whose new runtime could not start, and how
many could not switch, each failure with its reason (`utils/application/applicationSaveMessage.ts`). A message that names
a failure is not shown in the success colour; the Save itself stands. What a switch does and what happens when it fails:
[the standard behavior](../../autobyteus-server-ts/docs/design/runtime_switch.md) and
[Application orchestration](../../autobyteus-server-ts/docs/modules/application_orchestration.md#a-save-reaches-the-conversations-already-there-autobyteus-98). The phone stays in Configure when there is something to say about
conversations, and leaving it then does what a Save does.

The agent or team is the one the app's package names (`slot.defaultExecutionResourceRef`); there is no chooser, no
"use another agent" and no preview. `ApplicationExecutionResourceSlotEditor.vue` shows its name with its initials, then:

- `ApplicationAgentLaunchProfileEditor.vue`: the run settings card (`RunSettingsCard`, Model and Thinking with the
  model's other settings; no Tool approval) and the folder row (`ApplicationFolderRow.vue`).
- `ApplicationTeamLaunchProfileEditor.vue`: the team's card, the folder row, and the members (`RunMembersSection`), each
  member on the same card. Its row shows the model, runtime, Thinking level (when on) and other active model settings.
  Reset is available for members with their own settings.
- `ApplicationWorkspaceRootSelector.vue` is the folder choice of both editors: "Default folder" (the application
  workspace folder, `applications/<app>/workspace`, taken from the slot's effective configuration where it is not set to a
  custom folder) or "Custom folder" (must exist on the node; "Use the default folder" goes back).

`utils/application/applicationRunSettings.ts` turns card edits into what a scope (the agent, the team or one member)
saves, read as the node's overlay reads it: a blank runtime and model and no `llmConfig` mean "the parent's". A Model
choice saves the runtime and model and starts from the model's defaults; a Thinking change saves the config with the
scope's runtime and model, so it stays with its model after an application update; Reset follows the parent again (for
Thinking or one setting, it takes the parent's value); a scope whose values equal its parent's follows it. A team model
change takes along the members that followed the team's previous model; a member on a model of its own keeps it. Only
members with a field of their own are saved. Editor writes are a sparse `launchOverride`, not a copied full profile. A
saved setup the node cannot read stays visible and cannot launch; the server does not repair or delete it. Reset deletes
only the saved setup, revealing the package baseline again.

### When an application cannot be opened (autobyteus-55, autobyteus-68)

Three things keep an application from opening: its package is not valid (it is quarantined), a saved choice of an agent
or team no longer works, or one of its required settings is missing. No agent runtime is asked (autobyteus-68): the
page, Settings, the phone's list, Save and Reset read what is on the node's disk. A runtime that cannot run the
application's agent (signed out, not installed, without its key, or no longer offering the model) is reported when the
agent starts or gets its message, in the application and in the agents area, as for every other agent (see
`../../autobyteus-server-ts/docs/modules/applications.md`). The page has no notice, sign-in button or "Check again" for
a runtime.

- **One notice** at the top of "Agents", on the page and in the Settings panel of an open application, when the node
  reads the agents' setup as not runnable: what is wrong, what it affects and, for a saved choice that no longer works,
  what to do (Reset to defaults, or choose again). `applicationLaunchReadinessNotice.ts` builds it from each readiness
  issue's `scope` and `code`, never from its server sentence: one line for each agent or team whose saved choice no
  longer works, and one general line when the issues are all of another kind. Visible text holds no application id,
  slot key, member address, issue code or server sentence. The notice has no button and no link.
- **Under Open:** `applicationSetupGate.ts` shows the notice's short reason ("Can't run yet: …") after its other
  reasons (loading, saving, unsaved changes, settings).
- **An agent or team the app's package names but the node cannot read** shows its name and no editor; the notice
  says why, and a saved setup the node cannot read offers Reset to defaults.

`tests/e2e/app-config/application-setup-without-default-runtime-probe.mjs`
(`pnpm test:e2e:application-setup-without-default-runtime`) drives the page in a real browser against a built server. The
node's half, what a saved setup actually launches (a changed team, a model's Thinking, an older saved choice, a signed-out
Antigravity or Grok), is
`autobyteus-server-ts/tests/e2e/applications/app-config/application-launch-settings.e2e.test.ts` (needs `pnpm -C autobyteus-server-ts build`).

### Required extensions (autobyteus-72)

An application may declare `requiredExtensions` in its `application.json`. `useApplicationRequiredExtensions` reads
`GET /rest/applications/:applicationId/required-extensions` when the notice appears and when its application changes;
`ApplicationRequiredExtensionsNotice.vue` shows the words `applicationRequiredExtensionsNotice.ts` builds, and renders
nothing while every one is `ready`.

- **Where:** first in the setup panel (the page before entry and the Settings panel of an open application) and first
  in the phone's Configure screen, outside the setup's own loading and error states.
- **What:** "<app> needs <extensions>", one sentence per extension that is not ready, "You can still use the rest of
  <app>." and **Check again** (absent when every one named is not available). A failed first read shows nothing (an older
  node); a failed Check again keeps the notice and says so.
- **Whose computer:** "this computer", or the node's name in another node's window and on the phone.
- **The way there:** a link to Settings → Extensions on that extension, or to updating AutoByteus
  (`utils/autobyteusUpdateLink.ts`) when it needs a newer one. The phone has no Settings, so it has the words only.
- It only informs: the launch configuration view, `applicationSetupGate.ts` and Open do not know about extensions.

### Application settings (autobyteus-37)

An application may declare its own configuration fields (`configurationFields[]` in `application.json`). The panel shows them in a
"Settings" section (`ApplicationConfigurationSection.vue` and `ApplicationConfigurationFieldInput.vue`), after the slots, in both
the pre-entry page and the in-app Settings panel (`presentation: 'page' | 'panel'`). An application with settings but no slots shows only
that section; an application with neither keeps the "no host-managed launch setup" empty state and an unchanged gate.

- `useApplicationConfiguration.ts` loads the value-free view from `GET /rest/applications/:id/configuration`, keeps one draft per field
  (text, number, boolean, choice, multi-choice, secret), turns edits into sparse `changes[]` (`SET_VALUE`, `SET_SECRET`, `CLEAR`), validates
  them with the shared `validateApplicationConfigurationValue` before saving (the server stays authoritative), saves with one `PUT`, and
  adopts the returned view. Its `gateInput` feeds `buildLaunchSetupGateState`.
- A secret is a password field whose placeholder says `Saved` or `Not set`; typing a new one saves it with the other settings on
  Save, and an optional saved secret can be removed (on Save). The typed value lives only in the field's draft, is sent only in the
  `PUT` body, and is dropped when the save succeeds or the user cancels. It is never prefilled, never kept in a store or in browser
  storage, and never returned by the server.
- Entry is blocked (reason shown) while the configuration loads or saves, while settings edits are unsaved, while the load or save failed,
  and while the saved configuration is not ready (a required field without a valid value, an invalid saved value after a package
  update, a required secret that is not set or cannot be read). Slot readiness is checked after these.
- `applicationRestClient.ts` holds the authorized JSON request helper that the panel and the composable share.

The launch-configuration editors do not expose a skill-access selector; runtime
skill exposure remains the configured skills on the selected agent definition,
or each selected team member's definition. The frontend draft helpers in
`applicationLaunchProfile.ts` and `applicationSetupGate.ts` keep the route gate
aligned with the kind-aware configuration contract.

Model choices in Agent and Team Launch Setup come from the backend's normalized
offered catalog. An inherited or saved exact Claude `default` is instead a
current-only value: the editors request its exact descriptor/schema from the
backend and do not add it to new choices or rewrite it to the recommended
sibling. The server's setup view resolves no model ID and asks no runtime
(autobyteus-68), so an existing valid saved override remains `VALID` and
`RUNNABLE` when `default` is filtered from new offers; whether the runtime still
takes the model, the agent's start says. `applicationLaunchProfile.ts`
unwraps reactive `llmConfig` before cloning sparse saved Agent, Team-default,
and member overrides into drafts; reopening a saved setup in a new page must
not pass a Vue Proxy to `structuredClone` or lose the saved selection/config.

## Runs An Application Started (autobyteus-732, DEC-013)

The runs an application starts are not in the user's run list unless "Show application runs" is on. They are listed in the
app's **Agent activity** (`applicationAgentActivity` GraphQL query, `useApplicationAgentActivity`, read again whenever the
running feed changes the app's state or working count), on its page and in the side panel its controls menu opens. A row opens the run in the
normal run view (`useApplicationAgentRunOpening`, the product's one run route).

Such a run carries its owner (`application { applicationId name }` on run history items, workspace groups and resume
payloads; `useApplicationRunOwner`, recorded by the hydration services so a run opened by link knows it too). Its view is
read-only: `ApplicationOwnedRunNotice.vue` replaces the message box (open the app, or go to its page when it is not
running), no "+" for a new run, its settings read-only; its row has no delete (Archive stays). An application's own folder
in the run list shows the app's tile and name, and offers no new run. All of them show the app's name of today
([Names in AutoByteus's language](#names-in-autobyteuss-language-autobyteus-1001)), not the one the run recorded.

Since autobyteus-80 an application's runs live on the node's one run machinery, so the view and the run-list row show
the run's real status and follow it live (working, idle, offline after it ended), for an agent run, a team run and its
members, as for any run; the view stays read-only as above. This holds also while the run list does not hold the run
("Show application runs" off): the list's refresh leaves an open run it does not hold alone, and the run's own stream
tells its state (autobyteus-69, `docs/agent_execution_architecture.md`). Its row still offers no delete, and the node refuses one
(`deleteStoredRun` answers `RUN_OWNED_BY_APPLICATION` with "This run belongs to <app>. Delete it in <app>, or remove
the application to delete its runs."). The application
deletes its own runs (`context.agentExecution.delete`, `docs/custom-application-development.md`); its Agent activity
then loses the row without reopening, because the running feed's `agentActivityRevision` changes the store's
`revisionOf` key that the open list refetches on.

The authoritative user journey is:

`Applications card or page -> Open -> the app beside the navigation (Full screen optional) -> leave and return as left -> Stop -> back to the screen used before opening the app`.

## Application Surface Ownership

`ApplicationSurface.vue` is the authoritative host launch owner once `applicationHostStore` returns a ready launch.

It owns:

- the immutable iframe launch descriptor for the current app + iframe bootstrap id
- ready timeout / retry / remount logic
- acceptance of the matching child ready signal
- delivery of the bootstrap envelope into the iframe
- the host-side reveal boundary, which still completes on bootstrap delivery

`ApplicationIframeHost.vue` is an internal bridge only. It renders the iframe, validates the raw ready message against the current iframe window/origin/application/iframe launch identity, and posts the language and the supplied bootstrap envelope to the iframe. It also sends language changes to the running page.

Inside the bundle, `startApplication(...)` from `@autobyteus/application-frontend-sdk` becomes the authoritative bundle-local startup owner. It owns:

- launch-hint parsing
- unsupported raw-entry behavior
- ready emission
- bootstrap payload validation
- local startup while runtime context is created
- startup failure containment until the business mount callback completes successfully

Direct/raw bundle entry without valid host launch context is intentionally unsupported by that startup boundary rather than left to app-authored placeholder UI.

## Iframe Bootstrap v4

Before it commits a launch, `ApplicationSurface` asks the node where the application's page lives: `GET /rest/applications/:applicationId/page` returns `{ pagePath, entryAssetPath }` (autobyteus-39). The host resolves `entryAssetPath` against the bound REST base, appends the versioned iframe launch hints, and loads it in a sandboxed iframe (`sandbox="allow-scripts allow-forms allow-modals"`, `allow="clipboard-write"`), so the page runs in an opaque origin. `ApplicationIframeHost` accepts the ready event only from the iframe's own window with origin `"null"`, only for the current `iframeLaunchId` while the launch waits for it, and posts the bootstrap once per launch with target origin `*`. The bootstrap transport is built from `pagePath` (`buildApplicationHostTransport`). Neither component logs the iframe src or the transport, which hold the page token. If the descriptor cannot be fetched, the surface shows its failure state with Retry. See the [iframe contract](application-bundle-iframe-contract.md#isolation-of-the-application-page) and the node's [application page rule](../../autobyteus-server-ts/docs/design/node_access_model.md#application-pages).

The [language message](application-bundle-iframe-contract.md#language-message) goes immediately before the bootstrap and at each language switch, not in the bootstrap payload or URL.

The shared contract definitions live in `@autobyteus/application-sdk-contracts`.

The v4 query contract uses:

- `autobyteusContractVersion=4`
- `autobyteusApplicationId`
- `autobyteusIframeLaunchId`
- `autobyteusHostOrigin`

The v4 bootstrap payload contains:

- `host.origin`
- `application { applicationId, localApplicationId, packageId, name }` (`name` is the manifest's own, in every language)
- top-level `iframeLaunchId`
- `requestContext { applicationId }`
- exact `transport` fields for backend request/response, backend notifications, optional custom backend WebSockets, and standard application-agent communication

The payload intentionally does **not** contain a platform-owned execution id, session id, app instance id, or prelaunched runtime summary. The iframe launch id identifies one page launch, not an execution on the node.

## Backend API Gateway And SDK Boundary

Bundled UIs should usually sit on top of `@autobyteus/application-frontend-sdk`, not on raw `postMessage` payloads alone.

The public author-facing surface is:

- `@autobyteus/application-sdk-contracts` for shared manifest, request-context, storage, `agentExecution`, `agentResources`, and `publishedArtifacts` capability types, plus execution-event types
- `@autobyteus/application-frontend-sdk` for framework-owned startup plus app UI query/command/GraphQL/notification helpers
- `@autobyteus/application-backend-sdk` for backend definition typing
- `application-bundle-iframe-contract.md` plus the shared `application-iframe-contract.ts` contract owner for the host bootstrap envelope itself

App UIs use `applicationClient.backend` for backend request/response and optional custom WebSockets, `applicationClient.notifications.subscribe(listener)` for one-way backend notifications, and `applicationClient.agentCommunication.connect(address)` for the separate standard direct connection to a bound agent/team target. Standard agent communication does not traverse the backend API gateway, application engine, or worker. All three capabilities derive their fixed desktop endpoints from the strict v4 bootstrap transport, which exposes no application authentication field.

## Ownership Boundary

The generic host owns:

- catalog fetch
- installs, updates and removals (owner window)
- app-backend ensure-ready
- iframe bootstrap delivery
- host launch retries

The application backend owns:

- business identifiers and pending launch requests
- when to start runs
- when to use each configured slot after the host saves its run settings
- how runtime outputs project into app-owned state

This separation is the core architectural change: the Applications page launches applications, not platform-owned application executions.

## The Applications Page (autobyteus-774)

`pages/applications/index.vue` is where the owner of a node installs, updates and removes applications; Settings →
Applications is gone (`/settings?section=applications` opens Settings' first section). There is no GitHub link field.
Server side: [`application_listing.md`](../../autobyteus-server-ts/docs/modules/application_listing.md).
`stores/applicationsPageStore.ts` joins the installed applications (`applicationStore`), the signed list
(`applicationListingStore`) and the installs (`applicationPackagesStore`) by package ID, and keeps what only the page
shows: Reload and Remove of a file or folder install in progress or failed, and the "Installed", "Replaced", "Reloaded"
mark of a card this window just changed.

- **Installed** (`ApplicationCard.vue`): Open, plus a running chip and Stop while running. The ⋯ menu
  (`ApplicationCardMenu.vue`) starts with **Settings** even in windows that cannot install. It opens upwards
  when there is too little space below. An owner window also shows the source of a folder or file install
  (a list application shows its version), **Update** to the list's version in the footer, Info for a list application
  (`ApplicationInfoDialog.vue`: Version and Publisher), Reload for a folder install and Remove…, the busy state
  (*Installing…*, *Updating…*, *Removing…*, *Reloading…*, or *Working…* when another window holds the application),
  the node's reason after a failure (and, after a failed update, that the installed version still works), and the lines
  for an update that needs a newer AutoByteus and an application no longer in a verified list.
- **Installed but unavailable** (`ApplicationUnavailableCard.vue`): a package the node refuses stays in Installed.
  Its grey card cannot launch. The info icon explains whether it was built for an older or newer AutoByteus or
  its files are damaged. The owner can see the node's diagnostic and use ⋯ → Remove… if the package is removable.
  The dialog names every affected app, including unavailable ones. Remove clears saved secrets, so **do not remove
  an app to update it**. A non-owner sees the reason and why only the owner can act, not a path, diagnostic,
  disabled button or menu.
  - A newer node requirement or a refused built-in app takes priority: **Update AutoByteus** opens Settings →
    Updates on an embedded node or Nodes for a remote node. The button includes the minimum when known.
  - A verified list can offer **Update {version}**. For damaged files, **Reinstall** is offered only for the same
    runnable listed version. Both replace in place, keeping app data, settings and vault entries. If no action is
    possible, the info icon explains why (list unavailable, no longer listed or no new version); there is no button.
  - **Reinstall** for a file opens the install dialog at its path field; enter the path of the compatible file and
    confirm Replace. For a folder, repair or update its contents first; Reinstall reloads that folder.
- **A running application is stopped before it is replaced** (autobyteus-87). Update, Reinstall, Reload and Replace
  stop it as Stop does, with its agents and teams, and it starts again when the user enters it. Its conversations are
  kept. See [`applications.md`](../../autobyteus-server-ts/docs/modules/applications.md#package-source-presentation).
- **Available** (`ApplicationAvailableCard.vue`, owner window): the list's applications this node has not
  installed, with version, publisher and description in the app's language (`applicationTextOf`, `utils/application/applicationText.ts`), and Install when compatible. An older listing says "Made for an older AutoByteus"
  with no Install or minimum. An app needing a newer node says "Needs AutoByteus {minimum}+" if the verified
  listing supplies a valid `minimumAutoByteus`, otherwise "Needs a newer AutoByteus". This optional label does
  not decide compatibility; the node checks `requires`. The list is fetched when the page opens. A
  list that cannot be reached or does not verify shows a line with **Try again**; the section also says when the list is
  empty or everything in it is installed. An install moves the card to Installed with "✓ Installed" and a filled Open.
- **Install from file or folder** (`ApplicationInstallDialog.vue`, the toolbar button of an owner window): one field
  takes an absolute path on the window's node, which the label names: a built application folder (used where it is and
  never changed) or an application's `.tar.gz` file. The node reads the path itself, so for a node on another machine or
  in a container the folder or file has to be there; the dialog has no file button and no Browse…. The node asks before it
  installs a file AutoByteus has not checked (Install or Cancel) and before it replaces what is installed (**Replace**):
  an application installed from a file, when a file of it is given, or a folder that is installed already, when it is
  chosen again. The question takes the field's place. It names the application, or the folder when the folder holds
  several. While one of them runs, the Replace
  question also says that replacing stops it and its agents and that it starts again when opened. `applicationPackagesStore` returns a question
  as the result of the import, not as an error. On success the dialog closes and the new card is marked; the node's
  reason for a refusal shows under the field, which keeps the path.
- **Remove** always asks (`ApplicationRemoveDialog.vue`): the secrets saved for the application are removed, its data is
  kept; a folder install says its folder is not changed, and a folder of several applications names them.
- **Owner only.** When the window's node still needs connecting, the page reads only the installed applications and shows
  the note naming the node with a link to Nodes; a node that refuses a request as not-owner (`utils/ownerRefusal.ts`
  recognises `NODE_ROUTE_NOT_PERMITTED`) gets the same note. Such a window shows no install, update, ⋯ or Available
  section, and sends no owner-only request.
- **State:** `applicationListingStore` (the list view, per-card pending action and failure reason; it polls the list once
  a second while a card is busy) and `applicationPackagesStore` (the node's installs; folder and file installs, reload,
  remove). Text: `localization/messages/{en,zh-CN}/applicationsPage.ts`.

`tests/e2e/app-catalog/application-listing-probe.mjs` (`pnpm test:e2e:application-listing`) walks the page in a real browser against a
built server and a signed loopback list: start with a retired `ENABLE_APPLICATIONS` line, Install, Update, Remove, a file
by its path (warning, Cancel, Replace, refusal), a folder by its path (Reload), Settings without an Applications section,
a phone credential, a window that needs connecting, zh-CN (page and install dialog), and a restart.

## Applications On The Phone (autobyteus-781)

A paired phone lists the node's installed applications, opens a runnable one full screen (on an iPad beside the run list), starts a
stopped one with the tap, reloads its page, follows its outside links through the phone's own browser after a question, and
configures it. The `applicationIframe` mobile gate is gone: the phone runtime no longer redirects Applications to an
unsupported notice, and `middleware/mobileFeatureGate.global.ts` sends the desktop's `/applications` address to the phone's
`?screen=applications`. Server side: [Node Access Model](../../autobyteus-server-ts/docs/design/node_access_model.md)
(NAS-72..NAS-76), [`applications.md`](../../autobyteus-server-ts/docs/modules/applications.md).

- **Screens** (`components/mobile/applications/`, in the phone's `MobilePairedShell`; `useMobileNavigation` screens
  `applications` and `app`): `MobileApplicationsScreen` (`?screen=applications`, opened by **Applications** in the run
  list's menu; one row per application with its icon, a "Running" chip, and "Not set up" for one whose saved setup or
  required settings keep it from opening;
  nothing to install, update, remove or stop). An unavailable app still counts as installed:
  `MobileUnavailableApplicationRow` shows only the name and reason, with no tap action, diagnostic, instruction,
  version or listing request. The empty state requires both lists to be empty. `MobileApplicationHost` (`?screen=app&app=<id>`, mounted once for the paired
  session and hidden while another screen shows, so its one kept page stays as it was left; ← "Applications" and ⋮ with
  Configure and Reload page), `MobileApplicationState` (the area's states: starting, not set up, couldn't start, couldn't
  open, "<node> restarted", "<app> was stopped"), `MobileApplicationLinkConfirm` (the question "Open <host> in your
  browser?", Cancel focused first) and `MobileApplicationConfigure` with `MobileApplicationSettingRow` (`&configure=1`).
- **It reuses the desktop's owners, with a second client kind.** The page is `ApplicationSurface` with
  `presentation: 'phone'` (the phone host draws the launch states itself); entering, the kept launch and the page reload are
  `applicationHostStore`; links are `applicationLinksStore`; the running list is `runningApplicationsStore`; the setup
  sequence is `composables/useApplicationLaunchSetup.ts`, extracted from `ApplicationLaunchSetupPanel.vue` (the desktop's
  panel and the phone's Configure both run it). The phone's own sequence is `composables/mobile/useMobileApplicationOpening.ts`:
  one kept page at a time, and an application that is not running is read for whether it can run, and started only when it can.
- **The page's address carries the phone's pass.** The descriptor `GET /rest/applications/:applicationId/page` gives a paired
  phone a `pagePath` with its phone page pass (`pp.<deviceId>.<mac>`) in the page token's place, because a page's iframe cannot
  send the phone's header; `applicationHostTransport.ts` treats the path as opaque. The page's three WebSockets and the
  running list open for the phone with the pass or its `access_token`. Revoking the phone, or turning Phone Access off,
  closes them at once.
- **Not set up** (AC-010, DEC-016, DEC-017): a saved choice that no longer works, or a missing required setting, shows
  the desktop's reason for it and Configure (no runtime is asked, so a signed-out runtime is not "Not set up",
  autobyteus-68); a missing key shows "Finish setting it up in AutoByteus on your computer." with Try again, because the phone never writes
  a key. Configure has one Save over every agent or team and the settings (the phone's run Settings pattern), the Folder row as
  New run, and key rows that show only "Saved", "Not set" or "Can't be saved right now". A save that would set or clear a key
  is refused by the node (`APPLICATION_SECRET_OWNER_ONLY`). Above the agents and teams it shows the desktop's sentence about
  new and existing conversations; its Save bar adds the new-work note only when a Settings field changed while the
  application runs (autobyteus-86).
- **Node restart and stop from the computer.** The running list's frame carries `nodeInstanceId`; a new value means the node
  restarted, and the phone closes its kept page (the old pass is dead) and shows "<node> restarted" with the application
  stopped; a Stop on the computer shows "<app> was stopped" and the list shows it not running; opening again starts a fresh
  page. The desktop ignores `nodeInstanceId` (FU-781-02).
- **Dictation** (autobyteus-39): an app's chat has the microphone when the node has Voice Input on and the phone app can
  record; the rules and the notice are App chat dictation's above. The notice stands in the application bar between ← (its
  "Applications" label is read but not drawn meanwhile) and ⋮; ⋮ and ← discard a recording.
- **Computers** (autobyteus-986): the page lists its application's computers and shows their screens, as in Studio. Take
  over, or a tap on the picture, opens the phone's desktop viewer over the application, which zooms, types and pastes; so
  does **Maximize** of the SDK's computer viewer (autobyteus-995), in View only
  ([An application's computer on the phone](./remote_access.md#an-applications-computer-on-the-phone)).
- **Stays on the computer:** installing, updating and removing applications, Stop, the backend Reload (the phone's Reload page
  loads the page again and leaves the backend running), link trust settings and keys.
- **Tests:** web specs next to the components; `tests/e2e/phone/mobile-applications-781-cases.mjs` (MSP-781-1..8, part of
  `pnpm test:e2e:mobile-shell`), `mobile-applications-789-cases.mjs` (MSP-789-1..2, and MSP-86-1: Configure's sentence about
  new and existing conversations) and `mobile-applications-39-cases.mjs` (MSP-39-1, dictation in an app's chat; the desktop
  journeys are `tests/e2e/app-pages/application-voice-input-probe.mjs`); the iOS UI test `ApplicationsRealNodeUITests` (gated on `AUTOBYTEUS_781_REAL_NODE_*`) runs the
  journey in the real app against a node started by a script. Its name ends in `RealNodeUITests`, so the release's simulator smoke
  (`autobyteus-ios/scripts/ios-simulator-smoke.sh`) leaves it out by that suffix; a new real-node iOS UI test class takes the same name ending.

## Package Refresh Behavior

`applicationPackagesStore` invalidates and reloads Applications, Agents, and Agent Teams together after an application-package import, install, update, reload or removal (the listing store asks it to after Install, Update and Remove) so bundle-owned apps and definitions refresh in the same session without a manual reload.

## Related Docs

- `application-bundle-iframe-contract.md`
- `agent_management.md`
- `agent_teams.md`
- `settings.md`
- `../../autobyteus-server-ts/docs/modules/applications.md`
- `../../autobyteus-server-ts/docs/modules/application_listing.md`
- `../../autobyteus-server-ts/docs/modules/application_backend_api_gateway.md`
- `../../autobyteus-server-ts/docs/modules/application_engine.md`
- `../../autobyteus-server-ts/docs/modules/application_storage.md`
- `../../autobyteus-application-sdk-contracts/README.md`
- `../../autobyteus-application-frontend-sdk/README.md`
- `../../autobyteus-application-backend-sdk/README.md`
