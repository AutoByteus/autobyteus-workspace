# Handoff — autobyteus-779, SR-006: Architecture Design Complete

- Package: `autobyteus-779-vault-extension-analysis`, SR-006
- Classification: `Architecture Design Complete`. task_size `Medium`, architectural_risk `High` (see design-spec.md §Task Size And Architectural Risk).
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder. Task autobyteus-779 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis`, branch `codex/autobyteus-779-vault-extension-analysis`, base `origin/personal` `f527ea0a18787db8846d74e06645336b7b282f02`. Finalization target: `personal`. The ticket documents are uncommitted.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis/tickets/in-progress/autobyteus-779-vault-extension-analysis/`

## Original request and how it became this scope

The founder first asked whether the private vault should become an extension or a service reached by URL. The analysis (SR-001, [analysis-report.md](analysis-report.md), result [handoff.md](handoff.md)) recommended neither: build a smaller step for the test vault instead. Through SR-002…SR-006 he decided the following:

- **The keys:** the test keys are his production keys, and he wants to update them in a UI, not a file.
- **How (DEC-003 = T):** a test instance he asks the Solution Designer to start saves keys into the test vault from Settings → API keys.
- **What stays:** the file import (`pnpm test-vault setup --source`) is unchanged, and automated tests stay read-only.
- **Where it is built:** in this ticket (DEC-002).
- **Dropped:** REQ-001 (hidden-prompt CLI, SR-003) and REQ-002 ("commands need no build", SR-006, DEC-004).

## Approval basis

- Requirements: Approved, baseline SR-006, by the founder (references in requirements-doc.md Document Status and DEC-004).
- Design: an architecture review Pass counts as design approval (founder rule). The founder has seen the data contract and confirmed the new launch setting ("If it's useful, then keep it").

## What the design does (design-spec.md)

1. `pnpm isolated-app start --edit-test-vault`, with `AUTOBYTEUS_TEST_VAULT` set, launches an instance whose server opens the test vault editable.
   - The launch is refused without a selector, and refused for apps with `isolatedLaunchContract` < 2.
   - The choice is stored in the instance record, so `restart` replays it.
2. `AUTOBYTEUS_EDIT_TEST_VAULT=true` is set only by the launcher and forwarded by name through Electron to the server.
   - The server reads it from `process.env` only. Harnesses drop it; the name deliberately avoids the `AUTOBYTEUS_TEST_` test-knob prefix.
3. `selectSecretVaultSource` returns `{ kind: "test", directory, access: "editable" }`. `openEditableTestVault` reuses the verified read-only open and adds one read-write `node:sqlite` connection.
   - `EditableTestVaultStore` upserts and deletes only `isKnownSecretId` IDs.
   - Every other write, and batch, keeps `SECRET_VAULT_READ_ONLY`.
4. `liveUnavailableReason`: credential and credit refusals name the test-vault secret ID(s) and both replace steps.
5. Docs: TESTING.md §Test vault (the read-only rule gets its one exception), `secret_management.md` §Test Vault, `docs/isolated-app-instances.md`.

## Evidence

- investigation-notes.md: S-19…S-31.
- Prototype P-1 ([prototype/](prototype/)): writing while other processes hold read-only connections works on synthetic data with the real DDL.

## Open risks

- Saves wait while another worktree's reader is mid-statement (bounded by `busy_timeout`).
- A person could set the setting by hand on a non-real data folder; this is documented and accepted.
- Before a release carries contract 2, editable instances need a worktree build.

## Constraints

- Real keys only through the test vault rules; never read `.env` or environment keys.
- Validation uses a **throwaway** test vault with fake keys, never `~/.autobyteus-test/vault`.
- No value is ever printed or logged.
- No release without the founder's word. Machine load: one heavy run at a time.

## Documents

- [requirements-doc.md](requirements-doc.md)
- [investigation-notes.md](investigation-notes.md)
- [design-spec.md](design-spec.md)
- [solution-revision-record.md](solution-revision-record.md)
- [analysis-report.md](analysis-report.md)
- [prototype/](prototype/)

## Route

The route is recorded below after `get_handoff_rules`.

## Round 2 (SR-007, SR-008), after ARCH-REV-001

- AR-001: the founder decided DEC-005 = (N). UC-002 is narrowed to what the product's Settings writes; the rest stays on the file import.
- AR-002…AR-004: fixed in design-spec.md (SR-007).
- Requirements: Approved, SR-008.
- Route: Architecture Design Complete (Medium / High) → `/architecture_reviewer`.

## Round 3 (SR-009), after IR-001 DI-001

- DI-001 (data-folder `.env` turns editing on) is fixed in the design by option A: a launch intake module, imported second in `app.ts`, captures and deletes `AUTOBYTEUS_EDIT_TEST_VAULT` before `AppConfig` loads the `.env`.
- Intended behavior unchanged; no new user decision.
- Implementation commits so far: db13ef5bdf (code), 34faf39327 (docs), 2816a4f7e2 (ticket) on the ticket branch.
- Route: `/architecture_reviewer` (High risk; design revision).
- Also: `docs/design-cases.md` Case 46 (this design mistake) was added by the Solution Designer and is uncommitted in the worktree; commit it with the ticket.
