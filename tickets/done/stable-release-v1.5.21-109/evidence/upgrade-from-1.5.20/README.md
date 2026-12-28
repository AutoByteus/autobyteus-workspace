# Upgrade check: v1.5.20 data to the v1.5.21 candidate

Result: **PASS**.

## How

- Old: the published image `autobyteus/autobyteus-server:1.5.20` (`sha256:eb8eefc95f0d…`).
- New: the published image `autobyteus/autobyteus-server:1.5.21-beta.17` (`sha256:a66914e69a31…`). It has the
  product code that v1.5.21 tags: the commits after that beta's tag change ticket documents only, and the
  v1.5.21 release commit adds the version number, the notes and the migration list.
- Test data only, made through the old node's own API: made-up keys, a scripted model on loopback that is also
  listed as an LM Studio host, and no network at all (`docker run --network none`).
- Both images ran one after the other on the same three volumes (data, workspace, home).
- Scripts: `scripts/`. `node-up.sh` starts a version.

## Data made with v1.5.20

Keys in Key Vault (two for OpenAI, the second in use), a custom provider, three agents (one with computer
tools ticked), a team, a Project with a Task, an application with saved values, a secret and a run, five
single-agent conversations (one of them changed model in between), and a team run.

## Result

| What | Result |
| --- | --- |
| Schema migration `20261223120000_token_usage_runtime_models` | applied (`migrations.txt`) |
| App data migrations | 82 recorded, all succeeded; the new one is `20261223_token_usage_earlier_usage_rows` |
| What the node shows: settings, keys, agents, team, Project and Task, application with values and secret | same (`comparison-upgrade.txt`) |
| Conversations | all there; every old message kept (`comparison-upgrade.txt`) |
| Database rows and files | no row or file lost (`data-upgrade.txt`) |
| Token usage | 7 run records, 7 earlier-usage rows, figures equal (`usage-check.txt`) |
| Old conversations take a new message, with their history and saved keys | yes, all five, the team lead and the application run (`model-requests-after-upgrade.txt`) |
| Selected OpenAI key | still the second one |
| Second start | no migration; stored data unchanged but two application timestamps (`data-second-start.txt`, `comparison-second-start.txt`) |

## Differences seen, all expected

- `lastActivityAt` of the runs changes at each restart.
- The history of the conversation that changed model shows one more "system instructions" entry: the candidate
  records the instructions of the new session when it restores the run at its first start.
- `__autobyteus_storage_meta` and the application run lookup get a new timestamp when the application starts.
- **Computer tools:** the agent with `create_computer` and `list_computers` ticked keeps both names and still
  runs, but without them: the node has 32 tools instead of 37 and logs "not found in registry. Skipping." This
  is what the release notes' "What you need to do" says.
- The only startup error is that the extensions catalog cannot be reached, because the check has no network.

## Not covered

- The desktop app's own upgrade (its settings and node list). Its code under `autobyteus-web/electron` is
  unchanged since v1.5.20.
- An installed Computer Engine 1.0.0 updated to 2.0.0 (checked separately, autobyteus-105, Linux x86_64).
- macOS, Windows, WSL and arm64.
- Going back to v1.5.20 on upgraded data.
