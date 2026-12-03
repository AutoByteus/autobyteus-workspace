# Implementation handoff: autobyteus-725 Round B (small-reds-725-round-b)

- Ticket: autobyteus-725, Round B. Classification kept: **Medium / Low, direct route**. Test code and test support only; no product change.
- Worktree `autobyteus-worktrees/small-reds-725-round-b`, branch `codex/small-reds-725-round-b`: one commit on `origin/personal` (see "Refresh").
- Revision record: [implementation-revision-record.md](implementation-revision-record.md) (IR-001). Follow-ups: [follow-ups.md](follow-ups.md) (FU-001 product, FU-002 stale test; both urgent per ticket-scope).
- Evidence: `evidence/` (B1, B2, B3, setup, proposals). Each log starts with a header line giving the date, the load, the env additions and the command, and ends with the exit code.

## Scope

- **Test code only.** `git diff origin/personal -- '*/src/**' scripts/public` is empty. Product scripts are unchanged; `generate-desktop-signing-key.mjs`'s realpath check is correct.
- **Rule files unchanged** (`TESTING.md`, `RELEASE.md`, `DESIGN.md`). The TMPDIR wording is a proposal: `evidence/proposals/tmpdir-command-wording.md`.
- **B2c is out** (SR-002 / DEC-B3) and becomes product follow-up **FU-001** (urgent: a product feature silently degrades). The smoke file is unchanged.

## Result summary

| Item | Cause | Fix | Evidence |
|---|---|---|---|
| B1 lifecycle suite | Sampled run status only on raw `SEGMENT_CONTENT` frames, but the stream sends content as `SEGMENT_CONTENT_BATCH` (461 SR-087) | Samples each batch's items through `agentStreamFramesOf` | Live Claude **4/4** (both CLIs, idle and loaded), load 36 |
| B1 other readers | Same cause in 15 more server e2e files | Each socket handler reads a batch as its items. The Org reader also reads `agent_presentation_batch` | Typecheck at baseline. All 16 files load (90 gated skips). Native background transport 9/9 |
| B2a | macOS `TMPDIR` `/var/…` links to `/private/var/…`; the product compares real paths | `realpathSync(mkdtempSync(…))` and `os.path.realpath(tempfile.mkdtemp(…))` at fixture creation | node 27 red, then **84/84**; Python 2 red, then **24/24**; with the default and with a resolved TMPDIR |
| B2b | — | Answer: beta.8 ran neither file locally; CI ran the Node tests on Linux only, where they pass; no workflow runs the Python test | `evidence/B2/IMP-B2b-beta8-pretag-answer.md` |
| B3a | Is `gemini-3.8-flash` still offered? | **No change needed:** offered on AI Studio (listed) and on Vertex Express (`countTokens` ok; a made-up name gets 404) | `evidence/B3/IMP-B3a-0{1,2,3}-*.log` |
| B3b | Probes read `AGY_E2E_TOOL_MODEL`, preferred retired `gemini-3.8-flash-low`, else `models[0]` | One shared module `test-support/live-e2e/agy-live-model.mjs` (default, `AGY_E2E_MODEL`, catalog query, preflight), read by the server helper and the three probes | Helper unit 7/7. **Retired-model probe run fails at the preflight**, naming the offered models |
| B3b base red | The probes wrote `server-data/.env` before creating `server-data`, then pre-migrated with no `DATABASE_URL` (left by 623 CR-003) | Create the folder and drop the pre-migrate; the server migrates its own database, as the other probes do | Before: ENOENT before the preflight (`IMP-B3b-02-…-base-red-…`). After: reaches the preflight (`IMP-B3b-03`) |

## B1: same-cause `SEGMENT_CONTENT` readers (the list)

Content leaves `/ws/agent/<id>` and `/ws/agent-team/<id>` only as `SEGMENT_CONTENT_BATCH`. The sequenced scheduler puts every content frame into a pending batch. `/ws/agent-org` sends ROOT_EXECUTION_EVENTs whose event kind is `agent_presentation_batch`. A test that reads the wire for `type === "SEGMENT_CONTENT"` without unpacking sees no content.

**Fixed (16 files, server e2e):**
- `/ws/agent`: `claude-self-started-turn-lifecycle` (the sampler; `textOfTurn` already used the unpacking harness), `agent-runtime-graphql`, `available-agent-runtimes-live-agents`, `codex-runtime-exit-resend`, `codex-single-agent-history-title`, `live-skill-definition-changes`, `skill-update-notice-live` (×2), `token-meter-tps-live` (evidence text only), `autobyteus-background-task-live` and `-transport` (timeline evidence only).
- `/ws/agent-team`: `all-runtime-send-message-matrix`, `autobyteus-team-runtime-graphql` (×3), `mixed-team-runtime-graphql`, `claude-team-inter-agent-roundtrip` (the shared capture), `codex-team-inter-agent-roundtrip` (the reasoning/text reader).
- `agy-runtime-stop-recovery-live`: four agent/Team handlers plus the Org handler (an `agent_presentation_batch` becomes one `agent_presentation` event per item).

**Not same-cause:**
- In-process event readers: server unit tests on converters, projectors and handlers; `integration/agent-team-execution/team-agent-segment-admission`; and the web `codex-turn-lifecycle-native-to-live-projection` integration, which maps each event itself with no cadence.
- Synthetic producers: web `stop-generation-wire.spec.ts` and `background-agent-renderer-contention.page.vue`.
- Already unpacking: about 30 files through `agentStreamFramesOf`, `contentTextOf`, an explicit batch branch or `events()`, plus the Claude and native harnesses. Examples: `remote-delegation-two-server`, `org-container-live`, `usage-limit-switch-built-server`, `team-busy-member-mid-turn-delivery`, `chat-socket-content-cadence`, the AGY transports.

**Grok order case (695 FU-002): not run: Grok usage.** One attempt at 20:22 got `ACP_PROMPT_FAILED` 429 `subscription:free-usage-exhausted` on the first turn (`evidence/B1/IMP-B1-02-grok-order-not-run-usage-429.log`). I did not wait for quota.

## B3: the shared live AGY model

- `test-support/live-e2e/agy-live-model.mjs` (with `.d.mts`) holds `AGY_LIVE_MODEL` (`AGY_E2E_MODEL` or `gemini-4-hydrogen-medium`), the catalog query, `agyModelsOfCatalog` and `pickOfferedAgyModel`. The preflight fails, never skips, with "Run `agy models` and set AGY_E2E_MODEL to an offered model."
- `autobyteus-server-ts/tests/e2e/helpers/agy-live-model.ts` imports and re-exports it. Its API is unchanged, so its 25 importing files are unchanged. Its unit test passes 7/7, including the override re-read after `resetModules`.
- The three probes call `pickOfferedAgyModel(agyModelsOfCatalog(await gql(base, AGY_MODEL_CATALOG_QUERY, …)))` against their own server. `AGY_E2E_TOOL_MODEL`, `gemini-3.8-flash-low` and the `models[0]` / `slugs[0]` / `xs[0]` picks are gone.
- **AC-B3b run:** `RUN_AGY_E2E=1 AGY_E2E_MODEL=gemini-3.8-flash-low node autobyteus-web/tests/e2e/agy-process-restart-focus-continuation-probe.mjs`. It fails at the preflight with "The live AGY model 'gemini-3.8-flash-low' is not offered by the installed agy (offered: gemini-4-carbon-high, …)". The server read its catalog from the host `agy models` (host login). No AGY turn ran, so nothing was added to the user's agy conversation history.
- **Not run:** the three probes past the preflight with the default model. That needs real AGY turns (14- and 18-member Orgs), on the host agy login and in its history. The other two probes share the same preflight and start code (`node --check` ok).
- **B3a:** `gemini-3.8-flash` is still offered, so the three native suites keep their constants. The list is recorded (AI Studio: 53 Gemini models, `gemini-3.8-flash` listed). Vertex Express keys can't list models (401), so I checked with a free `countTokens` call.

## Checks run here

| Check | Result | Log |
|---|---|---|
| `pnpm install --frozen-lockfile`, server prebuild, server build | exit 0 | `evidence/setup/IMP-B-0{0,1,3}-*.log` |
| Server typecheck | PASS: 0 production errors; tests 965 in 296 = baseline (per-file gate) | `evidence/setup/IMP-B-02-server-typecheck.log` |
| Live Claude lifecycle suite | 4/4 | `evidence/B1/IMP-B1-01-…` |
| Changed server e2e files, no gates | 16 files load, 90 gated skips | `evidence/B1/IMP-B1-03-…` |
| Native background task transport (scripted model, no credentials) | 9/9 | `evidence/B1/IMP-B1-04-…` |
| Release-script tests, default and resolved TMPDIR | node 84/84 ×2, Python 24/24 ×2 (27 and 2 red before) | `evidence/B2/IMP-B2a-0{1..4}-*.log` |
| AGY helper unit | 7/7 | `evidence/B3/IMP-B3b-01-…` |
| Retired-model probe | fails at the preflight (as required) | `evidence/B3/IMP-B3b-03-…` |
| Skill-update notice live, Claude only (extra check of a fixed B1 reader) | 2/2 red, **not B1's cause**: base red 3 below. Both fail on the notice wording before any content read | `evidence/B1/IMP-B1-05-…-base-red-notice-wording.log` |
| Server typecheck after the refresh | PASS at baseline | `evidence/setup/IMP-B-99-…` |

Web typecheck was not run: the web changes are `.mjs` probes, which it doesn't cover; `node --check` ok.

## New base reds (the one list)

1. **The three web AGY probes failed before their first server start** (`server-data/.env` written before `server-data` existed, and a pre-migrate with no `DATABASE_URL`), left by autobyteus-623 CR-003. Fixed here in test code (B3b).
2. **FU-001 (product, urgent):** the Windows launcher's `Get-HostLocalNetworkAddress` silently gives `127.0.0.1` when `Get-NetIPConfiguration` throws. That throw also makes the Windows smoke step `launcher-access-code-smoke.ps1:112` red. Not fixed here.
3. **FU-002: `skill-update-notice-live.e2e.test.ts` expects the old notice wording.**
   - Its L200 and L341 expect "has been updated (<dir>).\n\nChanged files:\n- SKILL.md (changed)\n".
   - The product puts the path and file names in backticks (inline code) since autobyteus-320 item 4 (`f9c1a8d5e3`, `skill-update-notice-builder.ts:52`), so both Claude cases fail. Live run: 2/2 red.
   - It's a stale test expectation, not B1's cause, and the lines are unchanged by this round. Not fixed here: outside Round B's items.
   - The fix is test-only: expect the inline-code form.

No other red was seen in any run here.

## What could not run, and what the founder must renew

- The Grok order case: Grok free usage exhausted (429).
- Not needed this round: the vault's **OpenAI key** and **GitHub token**, expired per the Task. The founder must renew both for the suites that use them (OpenAI-model native suites, the GitHub credential checks). Nothing in Round B depended on them.
- The B2c Windows proof is out with FU-001.

## Refresh

- Work done on `bade199959`. At commit time `origin/personal` was at `5838dae16b` (autobyteus-workspace-11, runtime-switch delegated restore). The commit was rebased onto it cleanly, with no file shared with mine.
- Meeting point:
  - Server typecheck at baseline after the rebase.
  - The upstream's new `runtime-switch-native-built-server.e2e.test.ts` reads no content frames, so it isn't a B1 reader.
  - The upstream's `TESTING.md` change leaves the lines the TMPDIR proposal cites (L45, L337) in place.
- Runs before the refresh ran on the work tree based on `bade199959`. Their headers don't record the commit.

## Clean-up and state at routing

- Deleted by exact name: `/tmp/impl-725b/` (guard runner, the two model-check scripts, temp HOME `home-bgt`). Copies of the scripts are in `evidence/`.
- The suites and the probe removed their own temp folders (checked).
- No background task or process of mine is running.
- Not committed, left in the worktree: `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/`, build output of the server build.
