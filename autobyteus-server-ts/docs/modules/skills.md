# Skills

## Scope

The Skills module owns the one-skill-per-name catalog, skill-name validation at
import, GraphQL CRUD/file workflows, and configured runtime skill resolution for
agent definitions. It
does not own an agent-facing skill-tool boundary.

## Managed GitHub source lifecycle

`SkillSourceService` owns local registration and managed import/check/update/remove.
`SkillService` remains the catalog, content and name-validation authority.
GraphQL exposes `skillSources`, `skillSourceRegistryError`, local path mutations,
and `importGitHubSkillSource`, `checkGitHubSkillSourceUpdates`,
`updateGitHubSkillSource`, `removeGitHubSkillSource`. GitHub mutations use stable
source IDs, not client paths; results contain the current source rows and warnings.

`skill-sources/github/registry.json` selects one ACTIVE generation per source.
Prepared archives are off-catalog until synchronous current-name validation and
atomic registry publication. Updates exclude only their prior source during
validation. Metadata checks never download archives. Removal persists REMOVING
before owned file deletion and remains retryable on failure. Invalid registry
data is preserved and reported without disabling unrelated local skills.
Existing local settings and disabled-name storage require no migration.

GitHub transport lives in `integrations/github` and is shared with the agent
package installer: `SkillSourceService` builds one `GitHubRepositoryClient` with
`readNodeGitHubToken` and gives it to `GitHubSkillRepository`, whose `prepare`
downloads the commit through the client's `downloadArchive`. A private repository
(Skill sources and integration sources alike) imports and updates with this
node's GitHub connection through the client's access rule: without a token first,
the token only after GitHub answers "not visible"; failures name "connect GitHub",
"token rejected" or "no access" (see
[Agent Packages](agent_packages.md#private-github-repositories)). Skills use a separate patched tar extraction boundary:
effective paths and link graphs are validated before regular extraction;
internal links are deferred, privileged bits are discarded, and scripts are
never executed. Managed paths derive only from validated source/generation IDs.

The catalog assigns internal managed provenance. Runtime materializers re-resolve
the exact source ID/name and can transfer their own workspace link to the current
generation. Old occurrence holders remain valid release tokens; last-holder
cleanup uses the entry's current root. Codex, Claude and Grok/ACP consume the new
`{ materializedSkills, effectiveRequests }` preparation result. No run metadata
migration, active-context refresh or user-owned-link takeover is performed.
Transient skill file workspaces separately close/rebind when their root changes.

### Operational state and recovery

Storage is additive under `<app-data>/skill-sources/github/`: `registry.json`
references `<sourceId>/generations/<generationId>/repository`. Unpublished
candidates are not catalog sources. A same-revision Update keeps the installed
files (including local edits); a changed-revision Update replaces the entire
managed repository after confirmation. Retired-generation cleanup runs after
publication. A cleanup or file-view refresh warning therefore means the new
revision is committed, not that the update rolled back.

`REMOVING` is persisted before deletion and excludes that source from the
catalog. Correct the reported filesystem problem and use **Retry removal**;
restarting does not turn it back into an active source. Do not erase the
registry to dismiss an error: malformed/unsafe registry data is preserved and
reported, while unrelated local skills remain available. There is no backup or
undo promise for successful confirmed updates/removals. Use local-folder
sources for edits you intend to maintain independently.

The source owner serializes operations per repository in one process. Initial
mutation preparation cleans abandoned unregistered import directories before
new downloads begin; source operations clean retired generations. This is not
a background garbage collector or a multi-server/shared-data coordination
protocol. No conversion of local registrations, disabled names or run history
is required.

### Background checks and update notifications

While the node's Update checks setting is on, the
[update notifications](./update_notifications.md) pass runs the same
`checkGitHubSkillSourceUpdates([sourceId])` for each ACTIVE source not checked
within the skill sources' interval (default 30 minutes). A check and an update
read the default branch and its head commit through git (`ls-refs`, one
`github.com` request, no REST API quota); importing still reads the REST API
for the repository's identity. Any check that finds a newer
revision (also the check when Manage skill sources opens) becomes that source's
notification; Update from the notification shows the same confirmation and runs
`updateGitHubSkillSource`. With automatic updates for skill sources on (off by
default; turning it on is confirmed once, because local edits are replaced
without asking), the pass runs `updateGitHubSkillSource` itself; otherwise
nothing is downloaded or replaced without that confirmed Update.

- `listGitHubSourceUpdateStates()` projects every ACTIVE source's update facts
  (installed and latest known revision, default branch, last check time).
- `setGitHubSourceStateListener(listener)` sets the one listener told after an
  import, check, update or removal settled (success or failure); a listener
  error is logged and never fails the source action.
- A failed later check keeps `lastCheck.latestRevision`, so a known newer
  revision stays updatable in the dialog row and in the notification
  (`CHECK_FAILED` is shown as the last check's result).

### Integration sources (autobyteus-337)

The Integrations page imports and removes integrations as skill sources, through
two named extensions; `skills/` imports nothing from `credential-proxy/`:

- **The `requireIntegrationFolder` import option.**
  `addSkillSource(path, {requireIntegrationFolder: {reservedIds}})` and
  `importGitHubSkillSource(url, {requireIntegrationFolder: {reservedIds}})` refuse a
  source with no top-level folder holding both `SKILL.md` and `integration.json`
  (`IntegrationFolderRequirementError` `NO_INTEGRATION_FOLDER`), or with such a
  folder named like a reserved (already imported) integration ID
  (`RESERVED_INTEGRATION_FOLDER`). For GitHub the check runs on the prepared
  download, before inspection and publication, so nothing is published. Without the
  option (the Skills page) nothing changes. A repeated GitHub import returns its
  result with `alreadyImported: true`.
- **The source-change observer.** `setSourceChangeObserver(observer)` sets one
  observer, at composition (the credential proxy host sets the integration
  catalog). `removeSkillSource` and `removeGitHubSkillSource` await
  `observer.sourceRemoving(rootPath)` before anything changes;
  `updateGitHubSkillSource` (manual and automatic) awaits
  `observer.sourceChanging(oldRoot, newRoot)` after the prepared revision is
  inspected and before it is published. A rejection refuses the removal or update
  (an update records it as `lastUpdateError`). This is a notification before the
  change, not a function passed into it.
- `addSkillSource` and `removeSkillSource` are async (they await the observer and
  return `Promise<SkillSourceInfo[]>`); so are their GraphQL resolvers.
- `isSourceRegistered(sourceId)` answers, without a scan, whether a source is
  still registered (a local path in `AUTOBYTEUS_SKILLS_PATHS`, or an ACTIVE GitHub
  record): the proxy's per-call access check uses it.
- `SkillService.listCatalogSourcePaths()` gives the catalog's source order, which
  the integration catalog follows to keep one entry per integration ID, and
  `isSkillDisabled(name)` a cheap disabled check. The skills GraphQL `integrationId`
  field (set by the integration catalog) marks an integration's skill for the
  Skills page's "Integration" label.

See [Credential Proxy](./credential_proxy.md#integrations-and-their-sources).

Shared metadata/revision transport now lives in `src/integrations/github/`,
replacing the agent-package-specific `utils/github-repository-source.ts` owner.
The agent package importer consumes that shared transport but retains its own
package validation/extraction; the skill archive safety boundary does not
retroactively change agent-package extraction.

Reproducible source/API and real web-stack checks are documented in the root
[GitHub skill sources probe](../../../autobyteus-web/tests/e2e/skills/github-skill-sources-probe.mjs) header.

## TS Source

- `src/skills`
- `src/api/graphql/types/skills.ts`

## Main Service

- `src/skills/services/skill-service.ts`
- `src/skills/services/skill-catalog.ts`
- `src/skills/services/configured-agent-skill-resolver.ts`
- `src/skills/services/runtime-default-skill-folders.ts`

## Skills Catalog

The Skills module has one catalog: exactly one skill per name (D-19, REQ-022).
`SkillService.listInstalledSkillRecords()` scans every source in precedence
order and keeps the first copy of each name. The Skills page, `skillStore`, the
Chat `/` menu, `ALL_INSTALLED` agents and configured agents all use that copy.

Precedence (tier, then order within the tier):

1. AutoByteus's own skills folder (`config.getSkillsDir()`).
2. Definition-root bundles: the app data dir, then the agent package roots
   (`AUTOBYTEUS_AGENT_PACKAGE_ROOTS`) in order. Within a root: `agents/*` by
   name, then `agent-teams/*` by name (each team's shared skills, then its
   agents), then `agent-orgs/*` by name (each Org's org-owned agents by name,
   then its org-owned teams by name: the team's shared skills, then its local
   agents). The app data dir's Orgs live in `config.getAgentOrgsDir()`; a
   package root's in `<packageRoot>/agent-orgs`.
3. Added skill folders (`AUTOBYTEUS_SKILLS_PATHS`) that are not runtime default
   folders, in Settings order, followed by ACTIVE managed GitHub sources.
4. Runtime default folders, only if added: `$CODEX_HOME/skills` (default
   `~/.codex/skills`), `~/.claude/skills`, `~/.agents/skills`, `~/.grok/skills`.
   They are recognised by realpath (`runtime-default-skill-folders.ts`) and
   always come after tiers 1–3, whatever the Settings order.

Bundled layouts inside a definition root:

- shared agent private skill folders:
  `agents/<agent-id>/skills/<skill-name>/SKILL.md`
- team-local agent private skill folders:
  `agent-teams/<team-id>/agents/<agent-id>/skills/<skill-name>/SKILL.md`
- owning-team shared skills:
  `agent-teams/<team-id>/skills/<skill-name>/SKILL.md`
- Agent Org-owned agents (`agent_private`, the agent folder is the root):
  `agent-orgs/<org>/agents/<agent>/skills/<skill-name>/SKILL.md`
- Agent Org-owned teams: shared skills (`team_shared`) in
  `agent-orgs/<org>/agent-teams/<team>/skills/<skill-name>/SKILL.md`, and their
  local agents (`agent_private`, the team folder is the root) in
  `agent-orgs/<org>/agent-teams/<team>/agents/<agent>/skills/<skill-name>/SKILL.md`

Org-owned agent and team folders come from the exact owned-source correlation
(`correlateAgentOrgOwnedMembers` in
`agent-org-definition/providers/agent-org-owned-definition-correlation.ts`,
read synchronously for the catalog by `listAgentOrgOwnedDefinitionSourcesSync`
and asynchronously for the definition providers by
`listAgentOrgOwnedDefinitionSources`). A folder that no `org_local` member
correlates with is not scanned, and an Org has no org-level `skills/` folder.

An added skill folder is scanned both as a skills folder (including nested
`skills` folders; a nested link back to a scanned folder is skipped) and as a
definition root. A folder reached through two sources is one copy. Symlinked
skill folders and folders without a parsable `SKILL.md` are not catalog copies;
a folder is catalogued under the name its `SKILL.md` declares.

Each record (`src/skills/domain/installed-skill-record.ts`) carries the parsed
`Skill`, its `tier` and its `sourcePath`.

### Ignored copies (REQ-024)

A later copy of a name is ignored. `SkillService.listSkillNameIssues()` returns
`{ name, usedPath, ignoredPaths, kind }`: `conflict` when the ignored copies are
in tiers 1–3 (the user should fix them), `shadowed_runtime_default` when they
are in a runtime default folder (informational). The issues are logged whenever
they change, and the GraphQL `skillNameIssues` query feeds the Skills page
banner. Ignored copies are not addressable by name.

### Name-based operations (AR-013)

`SkillService.getSkill(name)` is `resolveCatalogRecord(name)?.skill`, the used
copy. GraphQL `skill(name)`, the file tree, `updateSkill`, `deleteSkill`,
enable/disable, file upload/read/delete and the skill file
workspace therefore always act on the used copy, never on an ignored one.
Edit and delete still depend on the filesystem permissions of that copy.

The administrative catalog is broader than any one agent's runtime configuration.
Listing or browsing a catalog skill does not grant an agent permission to use it.

### Import validation (REQ-023)

`SkillService.validateIncomingSkillNames(source)` checks an incoming source
against the installed copies; `assertNoIncomingSkillNameConflicts` throws
`SkillNameConflictError` on a conflict. A second copy of a name among tiers 1–3
is a conflict, including two copies inside the incoming source. A duplicate
against a runtime default folder is not an error: the tier 1–3 copy wins and a
notice is logged. The incoming source's own folders are not counted as existing
copies, so reloading or updating a package in place only conflicts with other
sources. Every caller validates before it commits, so a rejected operation
changes nothing:

- `SkillSourceService.addSkillSource`, before `AUTOBYTEUS_SKILLS_PATHS` is persisted;
- `SkillService.createSkill`, against tiers 1–3;
- `AgentPackageService.importAgentPackage`: a local path before it is
  registered; a GitHub download before it is recorded (a rejected download is
  deleted);
- `AgentPackageService.updateAgentPackage`: the staged revision is rolled back
  and the record and update status stay as they were;
- `AgentPackageService.reloadAgentPackage` (R-3): the previous registration is
  kept. Files already on disk stay; the catalog and the banner reflect them.

GraphQL surfaces the error as `Duplicate skill names: <names>` with
`extensions: { code: 'SKILL_NAME_CONFLICT', conflicts: [{ name, existingPath,
incomingPath }] }` (`src/api/graphql/errors/skill-name-conflict-graphql-error.ts`).

### Catalog Reload

The GraphQL `reloadSkillCatalog` mutation is the explicit user-command boundary
for refreshing the Skills page after files under already configured skill source
folders change on disk. It delegates to `SkillService.reloadSkillCatalog()`,
which performs a fresh catalog scan through the same `listSkills()` path and
returns refreshed `skills` plus refreshed `skillSources` metadata from
`getSkillSources()`. It does not rewrite a running native agent's launch-time
skill catalog; direct reads against an already advertised path can still
observe current file contents.

## Configured Agent Skill Resolution

`agent-config.json.skillNames` is an ordered list of logical skill names. Every
safe configured name resolves by name against the catalog
(`resolveCatalogRecord`), the same copy the Skills page and `ALL_INSTALLED`
agents use. An agent that ships its own copy of a name uses it only if that copy
is the catalog's (DEC-017); import validation keeps custom sources free of such
duplicates.

`SkillService.resolveConfiguredSkillBindingsForAgent(agentDefinition, run)` keeps
one ordered result for every safe configured name: a `resolved` binding carries
the catalog `Skill`, while an `unresolved` binding
preserves the validated logical name for runtime workspace reconciliation.
Consumers that need only available skills use the resolved-only
`resolveConfiguredSkillsForAgent(agentDefinition, run)` projection. Unsafe configured
names (absolute paths, path separators, empty names, `..` traversal) are skipped
with a warning. Missing configured skills remain non-blocking.

Every runtime, AGY included, uses these bindings.

**Extension skills.** The skills of an agent's ticked extensions are added to
these bindings, read-only and whatever the skill scope; a skill of the agent's
own with the same name wins. They come from the extension's package, not from the
catalog ([Extensions](./extensions.md#tools-and-skills-for-agents)). An
application's run gets only the computer engine's; every lookup of a run's skills
therefore takes the run's kind (`profileKindOf` of its config).

**Boundary: application-owned agents.** Agents with
`ownershipScope: 'application_owned'` are sandboxed bundles, not installed
skills. They resolve each configured name from their bundle first
(`sourceInfo.agentDirPath/skills/<name>`, then `sourceInfo.teamDirPath/skills/<name>`,
whose manifest name must match), then from the catalog.

### `ALL_INSTALLED` scope

When an agent definition has `skillScope: ALL_INSTALLED`,
`resolveConfiguredSkillBindingsForAgent` does not read `skillNames`.
It builds bindings from the enabled catalog records at run start, so a skill
bundled inside another agent package folder binds to that folder.

`SkillService.hasEffectiveSkills(agentDefinition, run)` answers whether the
definition would expose any skill under its scope (any non-empty configured name for
`CONFIGURED`; any enabled catalog record for `ALL_INSTALLED`). Runtime
factories use it instead of inspecting `skillNames` so that an
`ALL_INSTALLED` agent with an empty `skillNames` list still enables skill
support. For `ALL_INSTALLED`, disabled skills are excluded from both the
bindings and this check.

## Runtime Consumption

Runtime bootstraps consume the catalog-backed configured-skill results. Native AutoByteus uses the resolved `Skill[]`
projection. Codex and Claude use the complete ordered binding projection so
their provider workspace paths can be reconciled even when an optional skill no
longer has a source.

### Native AutoByteus

The server passes the exact resolved `Skill.rootPath` values to
`AgentConfig.skills`. Core registers those roots and the mandatory native prompt
processor advertises only the configured skill name, description, and absolute
`SKILL.md` path, plus shared rules to read the entry point before governed work
and to resolve relative references from its directory.

The server does not register a `Skills` agent-tool category. Configured skill
bodies, file trees, and rewritten links are not returned through dedicated
skill tools and are not inserted into newly bootstrapped native prompts.
Agents that must inspect skill files need an explicitly configured
general-purpose reader such as `read_file`; skill configuration alone does not
grant one. The same applies to shell or execution tools needed by a skill.

The direct-read boundary deliberately uses normal tool behavior:

- an absolute catalog path can be passed directly to `read_file`;
- a relative skill reference uses the directory containing `SKILL.md` as its
  explicit absolute base directory;
- updated file content can be observed by a later read in the same run;
- missing or inaccessible files surface the reader's normal error.

The retired `get_available_skills`, `get_skill_content`, and `load_skill` names
are not registered runtime tools. Persisted agent definitions that still contain
one of those names rely on the existing missing-tool warning/skip behavior; the
name remains inert and does not recreate a compatibility tool.

### Codex and Claude

Codex and Claude use one profile-driven `WorkspaceSkillMaterializer` policy,
with provider-specific roots at `.codex/skills/<sanitized-skill-name>` and
`.claude/skills/<sanitized-skill-name>`. A resolved link targets the exact
catalog `Skill.rootPath`; no source-tree copy is performed.

Codex first asks `skills/list` which skills the provider already discovers.
Codex also reads its own default folder and does not de-duplicate same-named
skills, so a name is `reconcile-discoverable` only when every enabled entry
Codex lists for it has the catalog copy's directory (the realpath of its
`SKILL.md` directory). Otherwise the chosen copy is exposed through the
workspace link, and a differing Codex copy is logged as `codex-runtime-duplicate`
(name, Codex paths, chosen path). A discoverable name does not bypass
reconciliation: a missing AutoByteus workspace path remains absent, while a
broken AutoByteus workspace symlink is repaired to the current resolved source.
Claude exposes every resolved binding through its conventional workspace path.
If provider discovery fails, Codex falls back to resolved workspace-link
exposure.

The shared path-state policy is deliberately narrow and non-destructive:

- a broken symlink is rechecked and only the link itself is unlinked; it is
  recreated when a valid current source exists, or removed and omitted when the
  safe configured name is unresolved;
- a missing or newly unavailable optional source is warned about and omitted;
- a same-source runtime link is reused, with path-keyed holder tracking and
  guarded cleanup after the final owner releases it;
- a live different-target symlink is a collision unless it is the materializer's
  own link for the same currently authorized managed source ID and exact skill
  name; only that managed-generation transition may retarget it. A user-owned
  file, directory or link is never overwritten (see the scope policy below, and
  [Old skill links](#old-skill-links) for what the user can do about a link that
  AutoByteus itself left behind); and
- batch failure rolls back links acquired by that invocation without replacing
  the original failure.

Warnings include the runtime, run, skill, path, relevant old/current target, and
repair/skip disposition. Claude and Codex continue to use their
provider-specific bootstrap paths; the native catalog-only processor does not
replace those paths.

### Workspace collision policy (`ALL_INSTALLED` versus configured)

The same materializer also serves ACP/Grok (`.grok/skills`). With one skill per
name, runs that share a workspace ask for the same source for a name and share
its link (one holder per acquisition; the link is removed once no holder
remains, and only while it still points at the entry's current source).
A confirmed managed-source update can change the physical root without changing
logical identity: the next acquisition revalidates the current catalog winner,
transfers the owned link and retains all existing occurrence holders. Either
release order is safe; an old holder cannot delete a link still held by a newer
run. A different source ID, unmanaged root change or different exact name is
still a source collision, not permission to overwrite a link.

This transfer does not hot-refresh old prompts or guarantee a snapshot of old
skill bytes. An older run reading the shared workspace path later may see the
new generation. The source owner does not enumerate or stop active runs.

Every call carries one `workspaceCollisionPolicy` for the run, which the
bootstrappers and factories (Codex, Claude, ACP/Grok, AGY) derive from
`SkillService.resolveSkillScope` through `workspaceCollisionPolicyForScope`.
The materializers never read `skillScope` themselves.

- **Rule 1 — a user-owned workspace entry** (a non-symlink, or a link the
  registry does not own): `prefer_workspace` (`ALL_INSTALLED`) leaves it in
  place, omits its own copy and logs `skipped-workspace-owned`; the runtime
  discovers the workspace skill natively. `fail` (configured) keeps the path
  collision error. AGY applies the same rule to
  `<workspace>/.agents/skills/<name>`; for `fail` it raises an
  `AgentCreationError` naming the skill (see `antigravity_cli_runtime.md`).

### Old skill links

A link AutoByteus made (an absolute path) can outlive its run or its package, for
example after a package moved from a local folder to GitHub. A later start that
needs the new copy is then refused. `OldWorkspaceSkillLinks`
(`agent-execution/backends/shared/old-workspace-skill-links.ts`, one per
process) decides what can be done:

- **Who uses a link.** `RunWorkspaceSkills` reports each run's entries: from the
  start of an acquisition; once it is done, the run counts as a user of whatever
  link stands there, also one Codex found itself or one an `ALL_INSTALLED` run
  was left with; and until the run's links are released.
- **In use.** A refusal about a copy that an agent reads names that agent and the
  old and new location, and says to stop it and send the message again.
- **Old links.** A refusal about an unused absolute link to another folder has
  the code `OLD_SKILL_LINKS` and names the old location, the new location and the
  skills. Its offer covers every unused link beside it from the same old location
  whose skill the new one has. `replaceOldSkillLinks(agentRunId)` checks them
  again and removes them (a changed link is left; when an agent uses one, none is
  removed); the next start links the new copy the ordinary way. The client names
  only the run. The offer lives in memory until the run's next start or the end
  of the server process.
- **Never offered.** A file, a folder and a relative link (the project's own)
  keep the ordinary collision error.
- **Package removal.** `removePackageSkillLinks` removes, in every saved
  workspace outside a shared folder and in the temporary workspace, in each
  runtime's skills folder, the unused links whose name and full target are
  exactly those AutoByteus makes for a skill of the removed package. It never
  fails the removal.

### Historical context

There is no run-level skill switch. The agent definition (`skillScope` /
`skillNames`) is the only authority for which skills a run has, and every
runtime always exposes those effective skills. The former run-level skill
access mode (`PRELOADED_ONLY` / `NONE`, and earlier `GLOBAL_DISCOVERY`)
is gone from launch inputs, GraphQL, SDK contracts and newly written run
history; a value in older run history is ignored on read.

Historical native working-context snapshots remain exact. A pre-change snapshot
may therefore retain historical embedded skill content; restore does not merge
or rewrite it to the new catalog/path-only shape. The new prompt contract applies
to newly bootstrapped native prompts.

## Supported Package Authoring Layouts

Shared/package-owned agents use the same canonical foldered layout for one skill
or many skills:

```text
agents/my-agent/
  agent.md
  agent-config.json        # { "skillNames": ["my-private-skill", "optional-second-skill"] }
  skills/
    my-private-skill/
      SKILL.md             # frontmatter name: my-private-skill
    optional-second-skill/
      SKILL.md             # frontmatter name: optional-second-skill
```

Team-local agents can use private member skills and owning-team shared skills:

```text
agent-teams/review-team/
  team.md
  team-config.json
  skills/
    shared-rubric/SKILL.md
  agents/reviewer/
    agent.md
    agent-config.json      # { "skillNames": ["private-tone", "shared-rubric"] }
    skills/
      private-tone/SKILL.md
```

Skill names must be unique across AutoByteus's skills folder, agent packages
and added skill folders: import validation rejects a duplicate, and the catalog
uses exactly one copy of a name if a duplicate appears outside the app.

## Skill Changes During Active Runs

Runtimes read skill files from disk, so an edit is visible to the next read.
What an agent already read into its conversation can be stale. When a folder
of a skill used by an active or resumable run changes, that run receives one
platform notice naming each changed skill package with its current folder and
listing exactly the files that changed, were added or were removed. Busy runs
get it like an agent message; idle or stopped runs
get it with their next input. A skill added to or removed from the agent's
definition (the agents page, a package file edit) while a run of it is going is
announced the same way: for an added skill the run's runtime also sets it up
(links it, as at run start) before the notice, so the agent can use it without a
restart; a removed skill is announced and nothing is unlinked. See
[Skill Update Notices](./skill_update_notices.md).

## Operational Limits

The catalog/path contract makes relevant instructions discoverable but does not
guarantee model compliance. LLM choice to read and follow a skill remains
stochastic. Deterministic coverage can verify resolution, prompt content,
explicit tool authorization, and direct file freshness, not compliance on every
model turn.
