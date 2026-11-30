# Implementation Handoff — person-avatar-674 (autobyteus-674)

## Upstream Package

Paths are relative to the ticket folder `<worktree>/tickets/in-progress/person-avatar-674`.

- **Requirements:** `requirements-doc.md`, approved, SR-001 (REQ-001…006, AC-001…005, DEC-001…006).
- **Investigation:** `investigation-notes.md`.
- **Design:** `design-spec.md`, SR-001 (S-1, S-2, W-1…W-5, D-1).
- **Solution history:** `solution-revision-record.md`.
- **Follow-ups:** `follow-ups.md` (FU-001, the Solution Designer's; unchanged).
- **Where:** worktree `<worktree>`, branch `codex/person-avatar-674`, base `origin/personal` @ `0fdf69b620`, design
  commit `d4188881bb`.

## Summary

**Implementation Complete, IR-001.** Ready for API/E2E. This is not runtime acceptance or delivery.

The person's own picture now shows beside their messages ("You") on this node, on the desktop and the phone. It is set
in Settings → Profile. Without a picture, today's sky person icon shows; it also shows when the picture cannot be
loaded, and for a run another node runs. The picture's address never reaches an agent.

Commits on `codex/person-avatar-674`:

| Commit | What |
| --- | --- |
| `3ed8a6c847` | Server S-1, S-2; web W-1…W-5; docs D-1; unit, architecture, picture-access, web specs and the built-server E2E |
| (IR-001 tail) | the probe script, a localization-runtime fix and a zh-CN case in `ProfileSettings.spec.ts`, this handoff, the revision record and the evidence |

## Routing

- `task_size`: Medium; `architectural_risk`: Low. Both are unchanged from the design.
- Next: `/api_e2e_engineer`.
- No Design Impact. Neither escalation trigger fired:
  - No path that builds agent input, prompts, traces or journals needs the person's data. Only the GraphQL resolver
    imports `person-profile/`, and a boundary spec asserts that. PA-E2E-002 finds the address in no model request,
    stream frame or memory file.
  - The feed can tell a peer run. `AgentEventMonitor` already has `effectiveRunId`, and `remoteRunFileNode(runId)`
    (the run tree's `peerRunOf`) gives the node name. It is the same decision 471 uses for a remote run's files.

## What Was Built (by design item)

| Item | Where | Notes |
| --- | --- | --- |
| S-1 | `autobyteus-server-ts/src/person-profile/person-profile-store.ts`, `person-profile-service.ts` | `<app data>/person-profile.json` `{avatarUrl?}`. The write is atomic (`writeAtomicJsonSync`) and the read tolerant (an unreadable or malformed file is no picture, with a warning). Nothing is written before the first save. `setAvatar` goes through 669's `userAvatarInput` |
| S-2 | `src/api/graphql/types/person-profile.ts`, registered in `schema.ts` | `personProfile: PersonProfile!`, `setPersonAvatar(avatarUrl: String): PersonProfile!`. The node-access GraphQL default applies |
| Upload and serving | unchanged | `/rest/upload-file` returns `/rest/files/images/<uuid>.<ext>`, and `/rest/files/*` serves it. The owner and the phone may read it; a peer gets 403 |
| W-1 | `components/common/PersonAvatar.vue` | `useAvatarObjectUrl` (669). The fallback is the sky SVG moved out of `UserMessage`. `role="img"`, `aria-label` "You". A late `<img>` error of a replaced picture changes nothing |
| W-2 | `stores/personProfileStore.ts`, `graphql/queries/personProfileQueries.ts`, `graphql/mutations/personProfileMutations.ts` | One `personProfile` read per page on first use, plus this window's own save. A failed read leaves the icon |
| W-3 | `UserMessage.vue`, `EventMonitorLatestRow.vue`, `AgentConversationFeed.vue`, `AgentEventMonitor.vue` | `AgentEventMonitor` computes `userAvatarUrl = remoteRunFileNode(effectiveRunId) ? null : store.avatarUrl` and passes it as a prop through the feed and the latest row to `UserMessage`. `UserMessage` keeps its `conv-avatar` wrapper classes on `PersonAvatar`, so the phone's 22 px rule still applies |
| W-4 | `pages/settings.vue`, `components/settings/profile/ProfileSettings.vue`, `localization/messages/{en,zh-CN}/settings.ts` | A "Profile" section, first in the menu, reachable with `?section=profile`. Preview, Upload/Change (PNG, JPEG, WebP; another type is refused before uploading), Remove (saves null) |
| W-5 | `demo/graphql/operations.ts`, `demo/graphql/index.ts`, `unreachable-operations.json` | `GetPersonProfile` is answered with `avatarUrl: null`. `SetPersonAvatar` is listed as unreachable with the reason `settings` (one line, in order) |
| D-1 | `autobyteus-server-ts/docs/modules/person_profile.md` (+ README row), `autobyteus-web/docs/settings.md` (Settings: Profile), `autobyteus-web/docs/agent_management.md` (Avatars → The person's picture) | Where the picture lives, per node, the defaults, privacy |

## Deviations And Implementation Choices

- **Settings' default section is still API Keys.** "First in the list" is the menu order. Landing on Profile would
  change where every existing Settings link opens. `?section=profile` opens Profile.
- **The store's read runs inside a promise chain.** A client that cannot read yet (no bound node, a test double)
  becomes a failed read, so the page still renders. Every run view mounts `AgentEventMonitor`, so a synchronous throw
  there would break every conversation.
- **The Settings section reads the profile again when it opens** (`store.reload()`), so it shows what the node keeps
  now. The conversation rows keep the design's once per page.
- **Messages are labelled per picture,** not reused from `agentOrgs.avatar.*`. The texts are "Upload picture",
  "Change picture", "Remove picture", the formats line, "Saving your picture…", the type refusal, and "Your picture could not be saved. Please try
  again.". Both locales have them.
- **AC-003 is proven by a spec, not the probe.** A rendered peer run needs a second node. The spec mounts the real run
  view, feed, rows, `UserMessage`, avatar and store; only the run tree's peer decision is doubled. It also asserts that
  no picture is fetched for a peer run.

## Validation

| Evidence | Result |
| --- | --- |
| `evidence/implementation/IMP-001-built-server-e2e.md` | PA-E2E-001 round trip and restart; PA-E2E-002 privacy scan (0 hits). The peer 403 comes from the picture-access spec |
| `evidence/implementation/IMP-002-red-on-base.md` | The new specs are red on base; the picture-access spec characterizes the unchanged gate |
| `evidence/implementation/IMP-003-checks.md` | Both typechecks at baseline; server unit and integration, web nuxt; electron (one unrelated timing case, green alone); guards, audit, codegen, contract-dist, the demo build (267 operations) |
| `evidence/implementation/IMP-004-probe.md` | 7 of 7: Settings → Profile, the agent run, Team member and stored run on the desktop (36 px), the phone (22 px, `Authorization` header only), a broken address, Remove |

New tests:
- server:
  - `tests/unit/person-profile/person-profile-service.test.ts`;
  - `tests/architecture/person-profile-boundaries.test.ts`;
  - `tests/unit/api/rest/person-picture-access.test.ts`;
  - `tests/e2e/person-profile/person-avatar-built-server.e2e.test.ts`;
- web:
  - `components/common/__tests__/PersonAvatar.spec.ts`;
  - `stores/__tests__/personProfileStore.spec.ts`;
  - `components/settings/profile/__tests__/ProfileSettings.spec.ts` (round trip, Change, Remove, refusals, zh-CN);
  - `components/workspace/agent/__tests__/AgentEventMonitor.personAvatar.spec.ts` (AC-003);
  - a Profile case in `pages/__tests__/settings.spec.ts`;
- probe: `autobyteus-web/tests/e2e/person-avatar-probe.mjs`.

## Notes For API/E2E

- Build first: `pnpm -C autobyteus-server-ts build`, then `pnpm -C autobyteus-web build:mobile-web` (for the probe's
  phone).
- The E2E has no gate apart from `dist/app.js` and needs no keys (LM Studio is emulated).
- The probe's phone console shows 401s for `/favicon.ico` only (see IMP-004). This is a base condition.
- FU-001 (a peer owner's message shows this node's picture and "You") is the Solution Designer's known follow-up,
  outside this ticket.
