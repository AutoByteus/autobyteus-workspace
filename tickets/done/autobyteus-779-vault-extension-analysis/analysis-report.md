# Should the secret vault be an extension? (autobyteus-779)

Analysis for the founder, 2026-12-11. Investigation only: nothing is built, no key was read, no user data was
changed. The evidence, with sources, is in [investigation-notes.md](investigation-notes.md).

## The answer in short

**No to moving the product's vault into an extension, and not now to a vault service. Yes to a smaller step that
removes the actual pain.**

- The test vault already works as "one place" for tests on this Mac: every worktree, every isolated instance and
  every test Docker node reads the same `~/.autobyteus-test/vault`. Where the tests run was never the problem.
- What you had to do again and again was **change the keys in it**: about six times in seven weeks (a key ran out
  of credits, a key expired, a new kind of secret was needed). Each time it took a plain-text file, an agent, and a
  command that first builds the server from your checkout, which often fails because the checkout is stale (it
  failed again today when I tried it).
- A vault service at a URL would not remove any of those six moments. A key that runs out must still be replaced,
  just in a different place. It would add a program to install, run and secure, and it would send secrets over the
  network.
- The smaller step fixes those moments directly: replace or add a key with one command or in an isolated
  instance's Settings, with no plain-text file and no build. That is mostly autobyteus-330, which already exists.

## What actually happened (why you kept configuring it)

| Date | What you had to do | Why |
| --- | --- | --- |
| 2026-10-20 | First setup from a secrets file | The test vault was new |
| 2026-10-25 | Top up or replace the Anthropic key | Its credits ran out; a validation was blocked |
| 2026-10-26, 10-30 | Add two GitHub tokens (files in `~/.autobyteus-test/secrets`) | New live checks needed a new kind of secret |
| 2026-10-30 | Replace the OpenAI key (a temporary file, then `setup --replace`) | No credits; this is when you asked for autobyteus-330 |
| 2026-11-09 | Replace the Vertex Express key (a file in `~/secrets`, then `pnpm install`, then `setup --replace`) | Old key no longer worked; the build in your checkout failed first |
| 2026-11-26 | Asked to add a Claude login token | A new relay check; the vault still lacks it today |

Not the cause: a new machine, a new worktree, an isolated instance, a Docker node or a changed root key. The vault
files show it: the root key is from 2026-10-20 and was never changed; the database last changed on 2026-11-09.

Today the test vault holds 10 secrets (Anthropic, DeepSeek, GLM, Gemini AI Studio, Vertex Express, Grok, Kimi,
OpenAI, SerpApi, the GitHub test token); 7 are missing (Claude login token, LM Studio, MiniMax, Mistral, Qwen,
Serper, Vertex AI search). I read only the names, never a value.

## The three options compared

| | (a) As today | (b) Vault as a default extension | (c) Optional vault service (URL) |
| --- | --- | --- | --- |
| What you gain | Nothing new | Nothing you would notice: same keys, same place on the same machine | One place for keys used on several machines |
| Is that gain real for you today? | — | No | No: all tests run on this Mac, which already has one place. Your nodes can already share one node's keys through the provider relay, without copying them |
| Key ran out | Replace it in the test vault | Same | Replace it in the service: same number of times |
| A new install, offline | Works; keys saved at once | **Breaks**: extensions are downloaded from the signed catalog on GitHub after the node starts; with no internet there is no vault | Works only if the service is reachable |
| Node start | Vault opens before anything else | Must change: today the vault opens before the data migrations, extensions start only after the node listens. A vault extension would have to be built into the app, so it would not be an extension any more | Every start waits for the service |
| Service down | — | No key for any agent, no Settings save | Same, for every node using it |
| Security | Encrypted, key file beside it | Same: an extension runs inside the node's own process as the same user | Secrets leave the machine; a URL credential must be kept on each machine, where a same-user agent can read it |
| Removing it | — | Today Remove deletes the extension's folder: **it would delete every secret** | Data stays on the service |
| Existing users | — | Every install moves its keys once; going back to an older version loses them unless both are kept | Optional; nothing moves |
| Size | — | Very large and risky: new extension role, new start order, a data move on every install, every vault user re-tested | Large: a new program and release, sign-in between nodes and service, network security, outage rules |

## Your seven questions

**1. Gain and cost.** (a) costs nothing and keeps the pain. (b) gains nothing and is the most expensive and risky.
(c) gains only when keys are used on several machines; today they are not.

**2. Tests: one URL instead of the file setup?** A URL plus a credential would replace the one-time setup on a
*new machine*. It would not replace the moments you actually had: a key ran out or a new kind of key was needed.
Today: you configure once per machine, and again each time a key changes. After a service: you set it up once,
give each test environment its URL and credential, and still change each key when it runs out.
- Worktrees and isolated instances: already share the vault on this Mac (no change needed).
- Docker test nodes: already work with a read-only mount (proved in autobyteus-484); computers use the host's keys
  through the relay (autobyteus-767).
- CI: runs no live tests today, so there is nothing to configure.

**3. Security.** A service must decide who may read it (each node signs in with its own key), protect the URL (only
on your private network, never public), and accept that secrets travel to whoever asks. If it is down, a node
can be built to still start, but no agent can use an API key (subscription logins of Claude and Codex still work, local models
still work). autobyteus-310 (agent shell reads the root key) gets **no better** with (b), and only moves with (c):
the credential to the service sits on the same machine, so an agent shell could ask the service for every secret.
310's own direction (Keychain, or a separate user for agent shells) is the real fix. autobyteus-392 (`.env` keys
reach agents) is unrelated; you already removed those keys. In every option a secret is never printed, logged or
sent to an agent; the relay is the one design where the secret never even leaves the vault's machine.

**4. First start and offline.** Provider keys are needed at once, and local models must work offline. An extension
that must be downloaded first breaks a new offline install. This alone rules out (b) as designed today.

**5. Existing users.** (b) would move every install's secrets out of the database once; going back to an older app
would lose them unless the table is kept beside the extension. (a) and the smaller step move nothing.

**6. Phone, remote nodes, application settings, Claude/Codex.**
- Phone: keeps only its own node credential, no provider keys: no change in any option.
- Remote and Docker nodes: each has its own vault today; to share keys across nodes, the provider relay already
  does it without copying secrets.
- Applications' configuration secrets (autobyteus-37): they live in the same vault (`app-config.*` entries) and
  would move with it in (b); no gain.
- Claude/Codex: subscription logins live in their own homes (`~/.claude`, `~/.codex`), outside the vault, in every
  option. Claude's API-key mode and the relay's login token use the vault and keep working as today.

**7. The smallest first step.** Make changing a test-vault key painless, without touching the product's vault:
1. **No plain-text file.** `pnpm test-vault set <key name>` asks for the key with a hidden prompt; or, as
   autobyteus-330 proposed, an isolated instance started for testing may save keys into the test vault from the
   normal Settings page (automated tests stay read-only).
2. **No build first.** The command runs from the installed app's own copy of the tool, so a stale checkout cannot
   break it (it broke on 2026-11-09, 2026-11-12 and again today).
3. **Clear message when a key stops working.** A test that hits "no credits" or "invalid key" says which key in the
   test vault to replace and the one command that does it.

Size: small to medium, one ticket (330 extended with points 2 and 3), a few days. Nothing in the product's vault
changes.

## A question for you

Are the keys in the test vault the same keys as on your desktop node? If they are, and you would accept tests
spending your desktop node's keys, then "one place" could later be your desktop node itself, through the provider
relay. Tests would then never hold a copy of the keys. I do not recommend it now: TESTING.md keeps tests away from
your own nodes, and the smaller step already removes the work.

## What I need you to decide

- **DEC-001:** which way to go. My recommendation: **only the smaller step** (extend autobyteus-330 with "no
  build" and "clear message", then build it); no vault extension, no vault service.
- Alternatives: (b) a default vault extension; (c) an optional vault service; or nothing.
