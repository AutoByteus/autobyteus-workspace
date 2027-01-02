# Agent Packages

## Scope

Owns the server-side lifecycle for package roots that contribute shared agents,
team-local agents, agent teams, and agent orgs to the
[agent package definitions](./agent_package_definitions.md). This module is the authoritative
boundary for package source identity, import, removal, local reload, managed
GitHub update checks, managed GitHub update execution, the full reload of the
agent package definitions after each package mutation, and reporting each
package folder's auto-refresh state.

## TS Source

- `src/agent-packages`
- `src/api/graphql/types/agent-packages.ts`

## Main Services And Stores

- `src/agent-packages/services/agent-package-service.ts` (public boundary)
- `src/agent-packages/services/github-agent-package-updates.ts` (the GitHub
  check/update lifecycle, internal to the service)
- `src/agent-packages/stores/agent-package-root-settings-store.ts`
- `src/agent-packages/stores/agent-package-registry-store.ts`
- `src/agent-packages/installers/github-agent-package-installer.ts`
- `src/agent-packages/services/package-edit-capture.ts` (backup and capture of
  the user's edits before a GitHub update replaces the folder)

## What Makes A Package Root

A package root is a folder that holds at least one of `agents/`, `agent-teams/`,
`agent-orgs/` or `applications/` (`validatePackageRoot`,
`src/agent-packages/utils/package-root-summary.ts`). One rule decides it for a
local import, a GitHub install and update, and an
[evaluation instance](./evaluation_instances.md), so a package one of them takes
the others take too. The package list counts shared agents, team-local agents,
agent teams and applications, not Agent Orgs: a package that holds only Orgs is
imported and shows zeros there.

## Source Ownership Model

| Source kind | Ownership | Supported lifecycle |
| --- | --- | --- |
| `BUILT_IN` | Platform-owned default package root. | Listed for inventory only; not removable, reloadable, checkable, or user-updatable. |
| `LOCAL_PATH` | User-owned local folder linked into AutoByteus. | Import, remove, and explicit reload/rescan. Definition edits in the folder are also picked up automatically while the root is watched. AutoByteus validates and reads the folder but does not pull Git or mutate the source folder. |
| `GITHUB_REPOSITORY` | AutoByteus-managed installation copied from a GitHub repository archive (a public repository, or a private one through this node's GitHub connection). | Import, remove, update check, and explicit update through archive download/validation/replacement. No system `git` binary is required. The installed folder is watched like any other root. The node checks it in the background for [update notifications](./update_notifications.md) while the Update checks setting is on; nothing is downloaded or replaced without the user's Update, unless the user turned on automatic updates for agent packages (off by default; personal settings are kept, other local changes are replaced without asking, after a backup). |

## GitHub Update State

Managed GitHub package registry records persist source metadata:

- default branch
- installed revision
- latest checked revision
- latest checked time
- last update/check error
- update status

The update status values are:

- `NOT_CHECKED`: metadata exists but no update check has been run yet.
- `UNKNOWN`: an installed revision is missing, usually for a legacy managed
  GitHub record created before revision metadata was persisted. Such a package
  cannot be updated: an update first downloads the installed revision to keep
  the user's edits (see "Keeping The User's Edits At An Update"), so it stops
  with `UPDATE_FAILED`. Remove the package and import it again; personal
  settings survive that, because definition IDs come from folder names.
- `UP_TO_DATE`: installed revision matches the latest known default-branch
  revision.
- `UPDATE_AVAILABLE`: latest known default-branch revision differs from the
  installed revision.
- `CHECK_FAILED`: the last metadata refresh failed; the package remains usable
  with its previous files.
- `UPDATE_FAILED`: the last update attempt failed; the package remains usable
  with the prior package files and recorded metadata/error.
- `RELOAD_AVAILABLE`: local packages can be rescanned after external edits.
- `NOT_APPLICABLE`: built-in/platform-owned packages do not expose user
  lifecycle actions.

A known newer revision stays updatable: `updateInfo.canUpdate` is true whenever
the latest known revision differs from the installed one, also after a failed
later check (`CHECK_FAILED` keeps the latest known revision).

## Concurrency And Update Notifications

- Checks, updates and removals of one package run one at a time (per package
  id). Each check and update reads its record inside that lock and builds every
  write from it, so a background check never overwrites the installed revision
  an update just wrote.
- `listGitHubSourceUpdateStates()` projects every GitHub package's update facts
  (installed and latest known revision, default branch, last check time) for the
  [update notifications](./update_notifications.md).
- `setGitHubSourceStateListener(listener)` sets the one listener that is told
  after an import, removal, check or update settled (success or failure). A
  listener error is logged and never fails the package action.

## GraphQL Contract

`agentPackages` returns package inventory plus `updateInfo` for row actions and
copy. Mutations are thin adapters over `AgentPackageService`:

- `importAgentPackage(input)` links a local path or installs a GitHub
  repository archive (a public repository, or a private one through this
  node's GitHub connection).
- `removeAgentPackage(packageId)` removes a non-default package source, and the
  unused workspace links to its skills (see
  [Old skill links](./skills.md#old-skill-links)).
- `reloadAgentPackage(packageId)` validates and rescans a local package without
  mutating its folder.
- `checkAgentPackageUpdates(packageIds?)` refreshes managed GitHub
  default-branch metadata for all or selected GitHub packages. A check (and an
  update) reads the default branch and its head commit through git (`ls-refs`,
  one `github.com` request, no REST API quota); an import still reads the REST
  API for the repository's identity.
- `updateAgentPackage(packageId)` downloads, validates, and replaces a managed
  GitHub package with the latest default-branch archive.

Each `AgentPackage` row also carries `autoRefresh { state, message }`, the
package folder's watch state from `AgentPackageFolderWatcher`:

| State | Web label | Meaning |
| --- | --- | --- |
| `WATCHING` | Auto-refreshing | Definition edits in the folder are applied automatically |
| `FOLDER_MISSING` | Folder not found | The folder does not exist; its definitions stay in use from their last working version, and watching resumes when the folder reappears |
| `UNAVAILABLE` | Not auto-refreshing | Watching failed (for example an unreadable `agents`, `agent-teams` or `agent-orgs` folder, or a watch limit); `message` has the reason; Reload still works |

`autoRefresh` is `null` when no folder watcher runs (the standalone application host).

## Reload Invariant

Every successful package import, removal, local reload, or managed GitHub update
runs one full reload of the agent package definitions (`reloadAgentPackageDefinitions`,
covering agents, teams and orgs) before returning the latest package inventory.
The reload also re-syncs the folder watcher: new packages are watched, removed
ones are released, and a folder replaced in place by Update is re-armed. The
change is announced on `/ws/agent-package-definitions`, so loaded web lists update without a
separate client refresh. Frontend stores additionally refresh Applications,
Agents, and Agent Teams after a package mutation.

Outside package actions, changes to definition files in any registered package
folder are detected and applied automatically. Reload remains the manual
fallback for package folders that are not being watched. See
[Agent Package Definitions](./agent_package_definitions.md).

## Package Pictures

An agent, team or org of a package shows its picture when its definition folder
(beside `agent.md`, `team.md` or `org.md`) holds one `avatar.png`,
`avatar.jpg`, `avatar.jpeg` or `avatar.webp` (autobyteus-669). The rule is one,
for every kind (`readDefinitionAvatar` in
`src/agent-package-definitions/domain/definition-avatar-file.ts`):

- at most 1 MiB, a regular file (a symbolic link is refused), and its bytes are
  of the type its name says (PNG, JPEG or WebP signature). SVG and GIF are not
  read;
- more than one candidate, or any other fault, makes the picture invalid: the
  definition still loads, with no picture, and the node logs
  `DEFINITION_AVATAR_IGNORED` with the reason once per folder until the reason
  changes;
- the picture is read with the definition, never copied or stored; its
  SHA-256 is part of the definition's fingerprint, so replacing, adding or
  removing it reloads that definition and announces its list, like a changed
  definition file. A file is not read again while its identity is unchanged:
  its size, modification time, change time and inode, all from one `lstat`.
  Size and modification time alone are not enough: `tar` and other
  time-preserving tools replace a file with one of the same size and the same
  whole-second time, which would keep the old hash and so the old address
  version (autobyteus-669 CR-001); a replacement always changes the change time,
  which no tool can set, and normally the inode.

The node serves it at `GET /rest/definition-avatars/<kind>/<id>?v=<version>`
(`kind` is `agent`, `agent_team` or `agent_org`; `version` is the first 12 hex
digits of the hash), from `src/api/rest/definition-avatars.ts`. The route takes
no path from the request: it looks the definition up, checks the file again and
sends it with its type, `ETag`, `Cache-Control: no-cache` and `nosniff`; an
unknown kind or definition, or a picture no longer valid, is 404. Its access
class is the default owner rule with the phone allowed; a peer node is refused.
The address is node-relative: each client resolves it against its own node, and
the phone sends its credential in the `Authorization` header, never in the
address.

The address is the definition's `avatarUrl` when the user has no picture of
their own: the order is the user's picture, then the package's picture (the
package config's `avatarUrl` if set, else its folder picture), then the
client's fallback. See [Agent Definition](./agent_definition.md#avatar).

## Keeping The User's Edits At An Update

Tools, skills, avatar and default runtime/model of a package definition are
[personal settings](./personal_settings.md): they live outside the package
folder, so an update never touches them. Edits made inside the package files
(by hand, or by an older version of the app) are kept too: before a GitHub
update replaces the folder, `GitHubAgentPackageUpdates.updatePackage` calls
`PackageEditCapture.captureAndBackUp`, by click and by the automatic pass alike.

1. Download the installed revision (`installer.downloadRevision`, from
   codeload by commit, outside the API quota) into a temporary folder under
   `<app-data>/agent-packages/.staging`.
2. Read both trees with the agent package folder readers (the same IDs as the
   app) and compare the five settings of every definition readable on both
   sides.
3. Copy every file on disk that differs from the installed revision (or that
   the revision does not have) to
   `<app-data>/agent-packages/backups/<install key>/<UTC time>/<path in package>`;
   the latest 5 backups per package are kept.
4. Turn the differences into personal settings (`captureFromPackageEdits`): list
   differences are merged into the record; an avatar or runtime/model becomes
   personal unless the record already has one. One write, one announcement.
5. Remove the temporary folder, then stage and commit the update as before.

| Failure | Result |
| --- | --- |
| The installed revision cannot be downloaded, or is unknown | The update stops (`UPDATE_FAILED`); nothing is written |
| A definition cannot be read on either side (e.g. a JSON typo) | Not captured; warning `PACKAGE_EDIT_NOT_CAPTURED`; its changed files are backed up; the update goes on |
| The backup cannot be written | The update stops; the partial backup is removed |
| The personal settings file cannot be written | The update stops; the backup stays (counted in the 5) |
| Removing the temporary folder | Logged only |
| Staging, the skill-name check or the commit fail afterwards | As before; the captured settings and the backup stay. Effective values do not change (the edits are still in the files), and the next update captures the same result again |

Local folder packages are never updated by AutoByteus, so nothing is captured
for them: a file edit there is the package's own value.

## Package-Contained Configured Skills

When rolling out a package-dependent runtime change, install or select the
matching package revision before validating a newly created Agent run.
`AUTOBYTEUS_AGENT_PACKAGE_ROOTS` and imported local/managed package records
can expose different checkouts of the same definition. A root that exists is
not necessarily the root the selected definition came from: inspect its
reported source identity, remove or deprioritize stale duplicates, reload the
catalog when appropriate, and confirm the required skill files are in that
selected source. A configured skill is not proof that its content exists in the
selected package: AGY warns and omits absent or semantically invalid content
without blocking an otherwise healthy run. The AGY native-image and
missing-skill startup ticket did not change `autobyteus-agents` or promise a
bundled Codex workflow skill; a server update must not be described as
deploying package content.

Agent packages may carry skill content that is private to a package agent or
shared by members of a package team. These skills participate in two related
surfaces:

- the normal Skills catalog scans available package roots so users can browse
  and open bundled skill files through the existing Skills page, Skill Detail,
  and File Explorer flow;
- runtime bootstrap resolves configured skill names from the same catalog, one
  copy per name (see [Skills](./skills.md)).

Importing, updating or reloading a package validates its skill names first: a
name that already exists in AutoByteus's skills folder, another package or an
added skill folder is rejected with `SKILL_NAME_CONFLICT`, and nothing changes.
A duplicate only against a runtime default folder (e.g. `~/.codex/skills`) is
accepted; the package copy wins.

Supported package layouts:

- shared agent private skill layout:
  `agents/<agent-id>/skills/<skill-name>/SKILL.md`
- team-local agent private skill layout:
  `agent-teams/<team-id>/agents/<agent-id>/skills/<skill-name>/SKILL.md`
- owning-team shared skill for team-local members:
  `agent-teams/<team-id>/skills/<skill-name>/SKILL.md`

`agent-config.json.skillNames` stores the logical names. At runtime,
`SkillService.resolveConfiguredSkillBindingsForAgent(...)` resolves those names
from the current agent's source folder first, then from the owning team folder
for team-local agents, then from configured global skill directories as a
fallback. A contextual candidate's `SKILL.md` frontmatter `name` must match the
configured name, and unsafe path-like names are skipped. Safe unavailable names
remain unresolved bindings for provider workspace-path reconciliation; the
resolved-only projection remains available to native consumers.

The GraphQL `skills` catalog also scans available package definition roots and
returns bundled package skills as standalone catalog rows. Duplicate skill names
use first-seen catalog precedence: global skill directories are scanned before
package roots, and later package duplicates are skipped. Package authors should
choose unique logical skill names instead of relying on collision
disambiguation.

Runtime-specific consumers receive contextual bindings or their resolved-only
projection. Codex materializes imported package-private canonical skill roots
into `.codex/skills/<skillName>` symlinks that target the package source
directories under `skills/<skill-name>`; Claude uses the equivalent
`.claude/skills` root. Their shared materializer safely repairs broken runtime
links or removes a broken link when its optional source no longer resolves, but
never overwrites live different-target or non-symlink content. Native AutoByteus
receives the same exact resolved roots through `AgentConfig.skills`. Runtime
resolution does not use the package-wide catalog scan as its fallback,
preserving the owning agent/team context for package-contained skills.

## Private GitHub Repositories

Imports, update checks, updates and the edit capture's download all go through
one `GitHubRepositoryClient` (`src/integrations/github/`), which the package
service builds once with `readNodeGitHubToken` and gives to the installer and the
update owner. The client owns the **access rule**:

1. Each request (REST metadata, ls-refs head, codeload archive pinned to a
   commit) goes out without a token first, exactly as for a public repository.
2. Only when GitHub answers 401 or 404 does the client read this node's GitHub
   token from the vault (`integration.github.token`, the GitHub integration's
   own connection) and send the request again with it: `Authorization: Bearer`
   for `api.github.com` and `codeload.github.com`, `Basic x-access-token` for
   `github.com`. The header is computed for each redirect hop's own allowed host.
3. With the token, 401 means GitHub rejected it, and 403 or 404 means it can't
   read the repository. Without a token, the text says to connect GitHub.

| Case | Text (also stored as a failed check's `lastError`) |
| --- | --- |
| Not visible, no token | `GitHub repository not found, or it is private: <url>. To use a private repository, connect GitHub on this node.` |
| Token rejected | `GitHub rejected this node's GitHub token (expired or revoked). Reconnect GitHub on this node.` |
| No access | `GitHub repository not found, or this node's GitHub token can't read it: <url>. Give the token access to this repository with Contents: read.` |
| Vault unavailable | `GitHub repository not found, or it is private: <url>. This node's secret vault is unavailable, so its GitHub token can't be used.` |

A public repository never reads the token, so a rejected token can't break it.
The token is only ever a request header: never in a URL, log line, error,
record or response. The archive is written as `<staging>/download/repository.tar.gz`
(mode 0600) and extracted; no `.git` folder or git remote exists on disk. The
user connects GitHub from the **GitHub connection line** in the import box
(GraphQL `githubConnection`, `connectGitHub`, `disconnectGitHub`; see
[Credential Proxy](credential_proxy.md)).

Tests: `tests/unit/github-connection/github/github-access-rule.test.ts` (every case
above, the header per host, the archive), `github-request-credentials.test.ts`
(the header per redirect hop), `tests/e2e/github-connection/github-private-repository-graphql.e2e.test.ts`
(connect, a private import and check through GraphQL with a faked GitHub, and the
custody scan) and the gated live check
`tests/e2e/github-connection/github-private-repository-live.e2e.test.ts`
(`RUN_GITHUB_PRIVATE_REPOSITORY_E2E=1` with the test vault's `test.github.token`),
`tests/e2e/github-connection/github-private-repository-built-server.e2e.test.ts` (a built server against real
GitHub, and a private package's install, update and revocation against an emulated GitHub; the same gate)
and `tests/e2e/github-connection/github-private-repository-docker-node.e2e.test.ts` (a test-owned Docker node
with this worktree's server package: `RUN_GITHUB_PRIVATE_REPOSITORY_DOCKER_E2E=1` and
`GITHUB_PRIVATE_DOCKER_SERVER_PACKAGE=<folder>`).

## Failure And Rollback Rules

- Duplicate GitHub imports are rejected with guidance to use the existing row's
  update/check flow.
- A private GitHub repository imports and updates with this node's GitHub
  connection (see [Private repositories](#private-github-repositories)). Each
  failure names its case: GitHub not connected, the token rejected (expired or
  revoked: reconnect), or a repository the token can't read.
- GitHub update checks never modify package files. Check failures persist
  `CHECK_FAILED` metadata and preserve the previous package state, including the
  latest known revision.
- A check refused or answered by GitHub's rate limit fails like any other check
  (`GitHub rate limit reached; try again after HH:MM.`); see
  [update notifications](./update_notifications.md#github-rate-limits).
- GitHub updates first back up and capture the user's edits (see above), then
  stage the new archive materialization, validate package shape,
  update registry metadata, reload the agent package definitions, and then commit
  the replacement. If metadata fetch, staging, validation, registry write,
  reload, or replacement commit fails, the previous package
  record/files remain available and `UPDATE_FAILED` metadata records the error.

## Notes

- GitHub default-branch archives (public, or private through this node's GitHub
  connection) are the only managed remote update path in this module. Local Git pull/status execution is intentionally out of
  scope.
- Managed install paths are support/debug details. User-facing list rows should
  prefer repository identity for GitHub packages and the selected local path for
  local packages.
- Agent and team definition modules own definition parsing, identity, and
  edit-time invariants; the agent package definitions own the loaded
  definitions, folder watching and last working versions; Agent Packages owns
  package source lifecycle and triggers their full reload after package
  mutations.
