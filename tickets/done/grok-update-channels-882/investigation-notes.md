# Investigation Notes

## Investigation Meta

- Package identifier: `grok-update-channels-882`
- Request / ticket: Task autobyteus-882, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-update-channels-882`
- Repository mode: `Git`; branch `codex/autobyteus-882-grok-update-channels`
- Resolved base: `origin/personal` @ `d206c7f151` (fetched 2026-12-20, no newer commit)
- Finalization target: `origin/personal`
- Bootstrap result: done; blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (2026-12-20): `references/requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`,
  `project-documents.md`, `handoff.md`; design gate: `references/design-principles.md`, root `DESIGN.md`
- Investigation status: complete

## Initial Request And Clarifications

- Original request: the Task's description (problem, start points, constraints). Its one comment: same team and runtime
  choices, no new launch.
- User-supplied facts: the page showed "Up to date" while Grok was "reportedly on 1.x"; the earlier version and channel
  were unknown. `grok update --channel unified` in the terminal switched to 2.0.25; after that the page shows 2.0.25,
  "Up to date". The two screenshots are private and are neither copied nor quoted here.
- Constraints: no touching the founder's tools, accounts, settings or sessions; no paid calls; no release or deployment;
  no silent channel switch; keep deliberate channel choices.

## Cause

**"Up to date" was right for the channel and left the channel out.** Grok 1.x on its default `stable` channel answers
`grok update --check --json` with its newest *stable* version and `"channel":"stable"`. AutoByteus reads the version
and drops the channel (`grok-agent-runtime-strategy.ts:22-32`), so the page says "Up to date" without saying for what.
Grok 2.x is published only on another channel, `unified`. Neither `grok update --check` nor `grok update` mentions it on
`stable`. The vendor now gives `unified` to new installs, so a user who installed earlier never learns of it.

| Possible cause | Verdict | How it was established |
| --- | --- | --- |
| Normal per-channel behavior, told without its channel | **The cause** | `Reproduced`: the probe below, with a fresh stable install |
| Stale or failed check | Ruled out | The vendor answers live; a failed check shows "Check failed", not "Up to date" (`agent-runtime-status-service.ts:329-333`). The founder's `version.json` shows a check on 2026-12-20, stable 1.0.116 |
| AutoByteus checks another binary than the terminal | Ruled out for this computer | Read-only: `grok` on PATH is one install (`~/.local/bin/grok` → `~/.grok/bin/grok`). Runs, checks and updates share `grokBuildCommand()` (`grok-build-launch-profile.ts:40`). The running server's environment was not inspected |
| A genuinely missed update on the own channel | Ruled out | 1.0.116 was the newest stable version that day (public feed) |

The earlier version was most likely 1.0.116: it is the last 1.x download in `~/.grok/downloads` and the vendor's own
record of the switch names it. This is an inference from files, not something seen on screen.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-20 | Web | docs.grok.com/build/whats-new | 2.x is on the opt-in `unified` channel. Switch: `grok update --channel unified`. Back: `grok update --legacy-stable`. An organization-managed team needs its admin first. Settings, sessions and sign-in stay |
| 2026-12-20 | Web | docs.grok.com/build/overview (docs.x.ai redirects to it) | The install command for new users is already the unified script |
| 2026-12-20 | Web | Public version files | `x.ai/cli/stable` 1.0.116; `/alpha` 1.0.117; `/enterprise` 1.0.100; `x.ai/cli/unified/latest` 2.0.25. The vendor's own unified config names `https://x.ai/cli/unified` as its source, `auth = "anonymous"` |
| 2026-12-20 | Web | npm `@xai-official/grok` | `latest` 1.0.116, `alpha` 1.0.117; no 2.x |
| 2026-12-20 | Code | `src/runtime-management/agent-runtimes/**`, `agent-runtime-installs/**`, GraphQL type, page row | See Technical Facts |

## Runtime And Probe Findings

All under `env -i`, in throwaway homes, with no credential. Reproduction: `probes/grok-channels-probe.sh` (under a
minute); its output: `evidence/grok-channels-probe-20261220.txt`.

| Scenario | Observation | Established |
| --- | --- | --- |
| 1.x on stable, check | `latestVersion` 1.0.116, `updateAvailable` false, `channel` "stable", exit 0 | `Reproduced` |
| 1.x on alpha, or pinned with `GROK_UPDATE_CHANNEL` | The answer names that channel (`alpha`, `enterprise`) and its version | `Reproduced` |
| 1.x JSON on stdout | Only the JSON; other text goes to stderr | `Reproduced` |
| 2.x on unified, check | `latestVersion` 2.0.25, exit 0, **no `channel` field** | `Reproduced` |
| `grok update --check --channel unified` | Refused: "--channel unified takes no --check". Grok cannot check another channel; the public version file can | `Reproduced` |
| Offline | 1.x: exit 0 with `error` text; 2.x: exit 1. Both already become "Check failed" | `Reproduced` |
| 1.x signed out, `grok update --channel unified` | Refused, nothing changed: "…sign in with `grok login` and try again" | `Reproduced` |
| 2.x, `grok update --legacy-stable` | Back on 1.0.116, also signed out | `Reproduced` |
| 1.x signed in, `grok update --channel unified` | Downloads and switches | Founder's own terminal; not repeated here (needs an account) |
| AutoByteus's commands on 2.x | `--version`, `models` ("You are not authenticated."), `login --oauth`, `agent --no-leader stdio` `initialize` answer as on 1.x | `Reproduced`, signed out only |

- Temporary diagnostics: none in the source. The throwaway homes under `/tmp/ab882` were removed.

## Technical Facts

| Place | Today | Meaning for the change |
| --- | --- | --- |
| `agent-runtime-strategy.ts:30` | `readLatestVersion(executable): Promise<string>` | The answer has no room for a channel |
| `grok-agent-runtime-strategy.ts:22-32` | Reads `latestVersion` and `error` only | The channel is lost here |
| `agent-runtime-installer.ts:31`, `user-installs.ts:21-23`, `agent-runtime-node-installs.ts:120-122` | Port `readNewestVersion` returning a string; user installs ask the strategy, node installs ask npm | Same return shape for both |
| `agent-runtime-status-service.ts:220-229` and `325-333` | The same "compare and set the state" written twice, page check and background check | A new fact would have to be written in both |
| `agent-runtimes.ts:39-43, 132` | `AgentRuntimeUpdates { state latestVersion }` | Where the page gets update facts |
| `AgentRuntimeRow.vue:33-35` | `UP_TO_DATE` → "Up to date" | Where the text misleads |
| `AgentRuntimeRow.vue:67` | Precedent for "do this in a terminal", with a form for another node's computer | Same pattern |
| `agent-runtime-status-service.ts:234-250` | `listUpdateStates()` feeds notifications and automatic updates from version and state only | Unchanged, so another channel can never notify or update |
| `agent-runtime-status-service.ts` | 491 lines; the project keeps files under 500 | Merge the two copies instead of adding lines |
| `DESIGN.md` rule 10 | The node's GraphQL is one release with the app, a clean cut | No compatibility path needed |

### The same defect in the other runtimes?

| Runtime | Newest version from | Same defect? |
| --- | --- | --- |
| Claude | The channel in the user's Claude settings, else `latest` | No. The default is the newest channel; `stable` applies only to a user who set it |
| Codex | GitHub's latest release | No. Only prereleases are newer |
| Antigravity | The vendor's one manifest | No channels |
| DeepSeek Harness | npm `latest` | No. It is the channel the vendor gives everyone |
| Grok on a node that installs its own runtimes (server image) | npm | The status is right for what the node can install. npm has no 2.x, so there is no supported way there: follow-up FU-001 |

## Structural And Payload Surfaces

- Structural: one internal port's return type, one optional part of a GraphQL view type, one page row.
- Payload: two locale files, tests, three documents, the glossary.
- Confirmed absent: stored data, migration, security boundary, deployment, new owner.

## Persisted Data And State Facts

None. Update facts live in memory and are read again by each check.

## Assumptions, Unknowns And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| R-1 | Risk | The vendor may move or rename the channel or its public version file. The page then shows the channel without the note | Accepted: no wrong statement results |
| U-1 | Unknown | A signed-in agent run on Grok 2.x was not tested: it uses an account and quota | Limitation; FU-002 |
| U-2 | Unknown | Which accounts or organizations the vendor lets switch. Its own command answers that | Accepted; the note links to the vendor's page |

## Supplemental Artifacts

| Path | Purpose | Status |
| --- | --- | --- |
| `probes/grok-channels-probe.sh` | Reproduces the cause with real Grok installs | Current |
| `evidence/grok-channels-probe-20261220.txt` | Its output | Current |

## Architecture Investigation Findings

- The scripted Grok CLI in the tests already answers `"channel":"stable"`
  (`tests/fixtures/agent-runtimes-fake-cli.mjs:277`). Once the channel is used, every test that checks this fake asks
  for the public unified version, and both fetch stubs pass unknown URLs to the real network
  (`tests/e2e/helpers/agent-runtimes-e2e-harness.ts`, `autobyteus-web/tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs`).
  Both stubs need a Grok source.
- `readLatestVersion` has five implementations and one caller (`user-installs.ts:22`); `readNewestVersion` has two
  implementations and two callers (both in the status service).
- No other reader uses the page's `updates` object: notifications and Model Routing's "Agent runtimes now" read other data.
- The "Update checks" card and `update_notifications.md` already name xAI as contacted for Grok, so the extra read
  needs no new disclosure.
