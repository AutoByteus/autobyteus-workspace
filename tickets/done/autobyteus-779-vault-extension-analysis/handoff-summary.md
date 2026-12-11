# Handoff Summary — autobyteus-779

## Ticket

- Ticket: `autobyteus-779-vault-extension-analysis` (Project Task `autobyteus-779`, from the founder's request of 2026-12-11: why the test vault keeps needing configuration, and should it be an extension)
- Route: `Medium` / `High`, reviewed route (architecture review ARCH-REV-001…003 Pass; code review CRR-001 Pass 9.95/10; API/E2E API-REV-001 Pass 96%; test-code review CRR-002 Pass)
- Solution revisions SR-001…SR-009 (requirements at SR-008, design at SR-009); implementation `IR-002`; delivery `DR-001`

## What Changed (final integrated state)

The analysis answered the founder: **no** to a vault extension, **not now** to a vault service, **yes** to a smaller step. The step built here:

- **An editable test instance.** `pnpm isolated-app start --edit-test-vault` (with `AUTOBYTEUS_TEST_VAULT` set) starts an isolated instance whose Settings → API keys, web-search key and custom providers save into the selected test vault. Every worktree, live suite and isolated instance reads the new key at its next start. This replaces "write a plain-text file, ask an agent, run `pnpm test-vault setup`" for a key that ran out of credits or was replaced.
- **Everything else stays read-only.** Automated test servers, live suites and instances started without the option refuse saves with `SECRET_VAULT_READ_ONLY`. In an editable instance, MCP, application-configuration and integration secrets, and batch writes, are also refused. Secrets with no Settings screen (the Claude login token, the GitHub test token) still go through `pnpm test-vault setup`.
- **The setting comes from the launch only.** The launcher puts `AUTOBYTEUS_EDIT_TEST_VAULT=true` in the server's launch environment. A new import-free intake (`secret-management/test-vault/test-vault-edit-intake.ts`, imported second by `app.ts`) takes and deletes it before `AppConfig` copies the data folder's `.env`, so a `.env` line never turns editing on and no program the node starts inherits it (DI-001, SR-009; design case 46).
- **Refusal reasons name the fix.** A live test refused for credentials or credits now says which test-vault key to replace and how (`replace test-vault key provider.deepseek.api-key (…)`).
- **Launcher and shell.** `start` takes `--edit-test-vault`; `restart` keeps it; an app build whose `isolated-launch.json` states a contract below 2 is refused (`APP_TEST_VAULT_EDIT_UNSUPPORTED`); the packaged marker is now contract 2; Electron forwards both names to the embedded server.
- **Unchanged:** the product's own vault and its behavior (AC-005); automated servers never edit; a server on the real `~/.autobyteus/server-data` ignores the selector and the edit setting.
- Code: 40 files outside `tickets/` (`f527ea0a18..b79d5db619`, +1381 −92): server, autobyteus-ts (two error codes and comments), test-support, the web launcher scripts and Electron main, five docs, and tests including the new E2E `autobyteus-server-ts/tests/e2e/secret-management/test-vault-editing.e2e.test.ts` (TVE-01…TVE-06).

## Integration And Checks

- Base: `origin/personal` had advanced two commits (`5fb7eccc55`, docs only: `autobyteus-ts/docs/agent_memory_design.md`). Merged into the ticket branch as `93b189c39f`, no conflict. The rerun plan found nothing to rerun (no cheap gate, own test or incoming test can reach a Markdown file); the secret gate, artifact hygiene and licensing checks passed on the integrated state. Details: [release-deployment-report.md](release-deployment-report.md).
- Validated state: API/E2E `Pass` (API-REV-001), final confidence 96%, every critical criterion directly proven, no category under 95%; test-code review `Pass`. The tested code (`985c2c1340`) is unchanged by the later commits, which are tickets and one test file.
- Delivery verified from the evidence: the critical files were opened per criterion (release/deployment report, Verification table); no user check was needed.

## Docs Synced

Upstream (the ticket's own commits): `TESTING.md` Test vault, `docs/isolated-app-instances.md`, `autobyteus-web/docs/electron_packaging.md`, `autobyteus-server-ts/docs/modules/secret_management.md`. Delivery: `secret_management.md` (the intake replaces "only `server-runtime.ts` reads it", CR-001), `TESTING.md` ("No test sets it" corrected), and `docs/design-cases.md` Case 46 (the Solution Designer's, committed here). `DESIGN.md` and `RELEASE.md`: no change. See [docs-sync-report.md](docs-sync-report.md).

## Release

No release: the user did not ask for one and `RELEASE.md` makes none the default. The change ships with the next release. No `release-notes.md`: the change is test tooling, with no product behavior a user sees. A release is available on request.

## Residual Risks And What Was Not Tested

- **R-1 (accepted by the design, not a `DEC-*`):** a Docker test node reads the vault through a read-only bind mount; a read during a write may fail, and a torn read marks that node's vault `CORRUPT` until it restarts. It needs a concurrent writer at that moment.
- Not directly proven: the real desktop data folder ignoring the edit setting (TESTING.md forbids running on `~/.autobyteus`; unit-proven); GitHub-integration and application-configuration refusals proven through the shared store guard, not through their own UI paths; signing and notarization of the packaged build (the release's own); macOS arm64 only.
- Observations, not findings: O-1 (a read-only instance shows only a generic transient toast on a refused key save, pre-existing UI) and O-2 (an isolated instance's terminal inherits the test-vault location, a path, pre-existing).
- Known base failure: FU-001 (the LM Studio tool-call integration test fails with the base commit too; the Solution Designer sent it as urgent). It is not this ticket's.
- No `DEC-*` was accepted as unverified risk. DEC-005 narrowed UC-002 (secrets without a Settings screen stay on the file import); that is scope, not an untested part.

## Where Things Are

- Ticket folder (archived): `tickets/done/autobyteus-779-vault-extension-analysis/`
- Execution report: `api-e2e-execution-coverage-report.md`; evidence in `evidence/api-e2e/` (API-*) and `evidence/implementation/` (IMP-*)
- Follow-ups: `follow-ups.md` (FU-001, sent)
- The user's own editable isolated instance `iso-49342-a541` (their real `~/.autobyteus-test/vault`, running from API/E2E's clone `/private/tmp/a779/repo`) belongs to the user. Delivery did not stop it and the clone stays until the user stops the instance.
