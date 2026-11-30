# Investigation Notes

## Meta

- Package: `person-avatar-674`. Task autobyteus-674. The founder, 2026-11-30: "…for the user, they don't have an avatar. What if it is possible to also enable setting up an avatar for the user themselves?" Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/person-avatar-674`
- Branch: `codex/person-avatar-674`
- Base: `origin/personal` @ `0fdf69b620` (2026-11-30). Finalization target: `origin/personal`.
- Authorities read: the solution-designer skill and references, `DESIGN.md`, `TESTING.md`, autobyteus-669's design (`definition-avatar-address.ts`, `DefinitionAvatar`, `useAvatarObjectUrl`), and the 670 lesson (the demo coverage of a new GraphQL operation).
- All findings below are Read (code).

## What exists

- **The "You" row:** `components/conversation/UserMessage.vue:3-17`.
  - It already has `userAvatarUrl` and `userDisplayName` props: a plain `<img>` with an error fallback to a sky person icon (`:12-14`).
  - Nobody passes `userAvatarUrl`. The feeds pass `user-display-name="You"` (`AgentConversationFeed.vue:14`, `EventMonitorLatestRow.vue:4`).
  - Desktop and phone render the same feed: `AgentEventMonitor` → `AgentConversationFeed` is mounted by `AgentWorkspaceSurface`, `TeamWorkspaceSurface`, `AgentTeamEventMonitor` and the phone's `MobileRunTargetView`.
- **Which rows are the person's own:**
  - A row is `type: 'user'` only for the person's input. A live `MEMBER_INPUT_MESSAGE` with `input_origin: "inter_agent_delivery"` becomes an inter-agent segment of an AI message (`memberInputMessageHandler.ts:19`). Stored history separates `inter_agent_message` from `role: user` (`runProjectionConversation.ts:359-383`).
  - So in Team and Org runs, "You" rows are the person's own; other agents' messages are not "You".
  - **Edge:** a message another node's owner posts into a run on this node is `input_origin: "user_message"`, with the text heading `From the owner of node "<name>":` (`run-agent-access.ts:44-52`). No structured marker says it was not this node's person.
- **Remote (peer) runs:** the feed knows when the run is on another node (`AgentEventMonitor.vue:111-116`, `remoteRunFileNode(runId)`).
- **669's pieces to reuse:**
  - `components/common/DefinitionAvatar.vue` (agent, team or org fallback);
  - `composables/useAvatarObjectUrl.ts` (address resolution against the bound REST base; an authorized fetch to an object URL on the phone; a shared cache);
  - `definition-avatar-address.ts` `userAvatarInput` (`''` or null clears; a definition-avatar address is refused).
  - The user's agent pictures are uploaded through `POST /upload-file` (media storage `/rest/files/images/…`, owner and phone, a peer gets 403).
- **Settings:** the desktop has sections (`pages/settings.vue`); none is about the person. The phone has no Settings page.
- **No person or profile concept exists** on the node. Personal settings (`personal-settings-service.ts`) are differences from a definition, not the person's.
- **Privacy:** nothing that builds agent input or transcripts reads anything about the person (there is nothing to read). A new profile owner must stay out of those paths.
