# Extra checks before the v1.5.20 tag

Candidate: `origin/personal` at `d8efb41f67`, built from a fresh clone as an unsigned macOS arm64 package
with the version set to 1.5.20. Everything ran in isolated instances with made-up keys and data.
The user's running app, data, keys and accounts were not touched.

## X-1: an installation made with v1.5.19 upgrades with its data complete: **PASS**

**Old installation.** The published v1.5.19 macOS app (checksum matches its update file, signature valid),
started on a new data folder. It held provider keys (OpenAI, Anthropic, DeepSeek, Gemini, Qwen, one custom
provider), two search keys, the three settings the new migration touches (the Qwen address, the Vertex AI
Search serving setting, the old Claude sign-in mode), an agent definition, a team, two agent runs and one
team run with messages, a Project with a Task, and an application with saved values, a secret and a run.

**Upgrade.** The candidate started on the same data folder.

| Question | Result |
| --- | --- |
| Migration report | `20261220_label_saved_keys` succeeded: scanned 2, migrated 2, skipped 0, failed 0. 81 migrations, none failed. |
| Keys | Every saved built-in provider and search key is labelled **Default** and in use; the custom provider kept its own key (its old run sent it). The Qwen address and the Vertex AI Search serving setting moved with their keys; the chosen search service is unchanged. |
| Settings | Only the three migrated settings are gone. |
| Data compared before and after | Agent and team definitions, workspaces, the Project and its Task, applications and packages, run histories, the application's values and secret: the same. No data file disappeared and no database table lost a row. |
| Old runs | The agent runs and the team run from v1.5.19 took new messages, kept their history and sent the same made-up key to the model as before. The application's own run stays read-only from a chat, a rule v1.5.19 already had. |
| Second start | No migration ran again. The Key Vault was identical and the data the same. |

**One difference that is not caused by the upgrade.** After a restart, "last activity" of the runs that were
live when the app stopped moves to the restart time. The new build reopens those runs at start; the code
that does so is unchanged since v1.5.19, and it happened again on the second start.

The queries `getSearchConfig` and `qwenSetupStatus` no longer exist in the new build; their values are read
from the Key Vault now.

## X-2: an application's backend works in the packaged macOS app: **PASS** (31 of 31)

The packaged candidate, with the configuration probe application wrapped as autobyteus-49's probe did.
The server and the application's backend run on the app's own Electron Node (24.19.0, Electron 42.11.16),
with the message pipe on file descriptor 3.

- The application starts and its backend answers: query, notification, WebSocket frame, a call into
  AutoByteus, a 3.6 MB multi-byte answer and an answer right after unfinished output.
- An error in the backend reaches the caller and its stack is in the application's error log.
- It stops and starts again: by package reload, and by quitting and reopening the app twice. Its stop step
  finished every time and no worker was left behind.
- What it answered is in none of the log files (server, app, application, migration and process logs). The
  same search finds a line the application printed on purpose, so it was looking in the right places.

Log and script: `evidence/x2/`.

**A first attempt failed because of the test driver.** The driver started the app with a blocking call, so
its own scripted model could not answer while the reopened server was starting; the server had that model
host saved and did not start listening within 120 seconds. With a non-blocking start the whole journey
passed. What this shows about the product: a saved LM Studio host that accepts connections and never
answers can hold up startup. The model lookup has no time limit of its own, in code unchanged since
v1.5.19. Seen once, not tried on v1.5.19; recorded in `follow-ups.md`.

## Not tested

- Windows and Linux for both checks (the release workflows build them; none was run here).
- A signed and notarized build. The candidate was unsigned; signing happens in the release workflow.
- Upgrading from anything older than v1.5.19, and a Docker node's upgrade.
- Real provider accounts and keys.
