# Docs Sync Report — autobyteus-779

## Scope

- Ticket: `autobyteus-779-vault-extension-analysis` (Project Task `autobyteus-779`); `task_size` `Medium`, `architectural_risk` `High`, reviewed route (architecture review ARCH-REV-001…003, code review CRR-001, API/E2E API-REV-001, test-code review CRR-002)
- Trigger: `/code_reviewer` handoff after the test-code review `Pass` (CRR-002), carrying CR-001 (Low, docs) and the stale TESTING.md sentence for delivery's doc sync
- Bootstrap base reference: `origin/personal` `f527ea0a18`
- Integrated base reference used for docs sync: `origin/personal` `5fb7eccc55`, merged into the ticket branch as `93b189c39f` (before any delivery edit)
- Post-integration verification reference: the base brought in one Markdown file; no check could be reached, so none reran (rerun plan in [release-deployment-report.md](release-deployment-report.md)). The secret gate, artifact hygiene and licensing checks ran on the integrated state and passed.

## Why Docs Were Updated

- Summary: the ticket lets an isolated test instance started with `--edit-test-vault` save provider keys into the shared test vault, and it takes the edit setting from the launch environment through a launch intake (SR-009). Two sentences in long-lived docs were left behind by the final code: `secret_management.md` still said only `server-runtime.ts` reads the setting from the process environment, and TESTING.md still said no test sets it. Both are corrected.
- Why this should live in long-lived project docs: a later reader of the vault's module doc must find who reads the setting, when, and why a `.env` line cannot turn editing on (DI-001); a later test author must know that exactly one E2E file sets the setting and why.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project design rules (read before design, checked in docs sync) | No change | the change follows its rules; no rule is added or contradicted |
| `docs/design-cases.md` | the Solution Designer's design cases (SR-009 recorded "Case 46 added") | Updated (committed with this delivery) | Case 46 (DI-001, a setting "read from the environment only" that startup had already filled from the `.env`) sat uncommitted in the ticket worktree. Base `origin/personal` did not touch the file; its last case is 45, so 46 stands |
| `TESTING.md` | testing guideline; the ticket added the Test vault rule for the editable instance, and the new E2E changes one sentence of it | Updated | "No test sets it" replaced (below) |
| `RELEASE.md` | release guide | No change | it names no test-vault or isolated-launch step (`grep` for `edit-test-vault`, `isolatedLaunchContract`, `isolated-launch.json` finds nothing in it), and nothing it says became untrue. The packaged marker is now contract 2; API/E2E built it from a fresh clone with the macOS ARM64 job's steps (API-02) |
| `autobyteus-server-ts/docs/modules/secret_management.md` | the vault's module doc; CR-001 | Updated | "Editable test instance" bullet (below) |
| `docs/isolated-app-instances.md` | the launcher's docs | No change (updated by the ticket) | `--edit-test-vault` usage, `restart`, `USAGE_ERROR`, `APP_TEST_VAULT_EDIT_UNSUPPORTED` row; checked against the code (CRR-001) and the journey (API-05 J1, J9, J12) |
| `autobyteus-web/docs/electron_packaging.md` | packaged baseline environment and marker contract | No change (updated by the ticket) | contract 2 and the forwarded `AUTOBYTEUS_EDIT_TEST_VAULT` already described; consistent with the code |
| `autobyteus-ts` docs | two error codes and a comment changed in autobyteus-ts | No change | the two new error codes are named in `secret_management.md`; no autobyteus-ts doc names them |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/secret_management.md` ("Editable test instance") | Correction (CR-001) | The sentence "only `server-runtime.ts` reads it, from the process environment (never a data folder's `.env`)" became: the launcher puts the value in the node's launch environment; `test-vault/test-vault-edit-intake.ts`, imported second by `app.ts`, takes it when the process loads, before `AppConfig` copies the data folder's `.env` into `process.env`, and deletes it, so a `.env` line never turns editing on and no program the node starts inherits it; `server-runtime.ts` passes `launchTestVaultEditSetting()` to the source selection | the code is the SR-009 intake design; the old sentence described the first design that DI-001 disproved |
| `TESTING.md` (Test vault, "Except an editable test instance") | Correction | "No test sets it: test setups and built test servers drop the setting." became: test setups and built test servers drop an inherited value; only `autobyteus-server-ts/tests/e2e/secret-management/test-vault-editing.e2e.test.ts` sets it, for servers it starts itself on a throwaway vault | the new E2E (a924b02400) sets the setting; the sentence was literally false (CRR-002 note, as the code reviewer suggested) |
| `docs/design-cases.md` | Added (Solution Designer's content, committed here) | Case 46 | SR-009 recorded the case as added; it was never committed |

Docs the ticket's own commits already brought in line with the code (reviewed, no further change): `TESTING.md` (Test vault rule, selector, commands), `docs/isolated-app-instances.md`, `autobyteus-web/docs/electron_packaging.md`, `autobyteus-server-ts/docs/modules/secret_management.md` (read-only and editable vault sections).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The editable test vault | what an editable instance saves (known provider and search IDs), what stays refused (MCP, application configuration, integration secrets, batch writes), that the vault is shared across worktrees, and the one accepted risk (a Docker node reading during a write) | design-spec.md, analysis-report.md | `secret_management.md` (Editable test instance), `TESTING.md` (Test vault) |
| A setting that must come only from whoever launched the process | take it with an import-free launch intake before configuration loads; precedent `node-access/launch-credential-intake.ts`; why reading `process.env` later is wrong | solution-revision-record.md SR-009, implementation-handoff.md DI-001 | `docs/design-cases.md` Case 46, `secret_management.md` |
| The launcher option and its contract | `--edit-test-vault` needs `AUTOBYTEUS_TEST_VAULT`, is kept by `restart`, and needs an app build with isolated-launch contract 2 | implementation-handoff.md | `docs/isolated-app-instances.md`, `electron_packaging.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `server-runtime.ts` reading the edit setting from `process.env` (SR-008 design) | the launch intake `test-vault-edit-intake.ts` (SR-009) | `secret_management.md` (Editable test instance), `docs/design-cases.md` Case 46 |
| "No test sets the edit setting" (TESTING.md) | one E2E file sets it for servers it starts on a throwaway vault | `TESTING.md` Test vault |
| REQ-001 (hidden-prompt key replace) and REQ-002 (commands without building a checkout), both dropped in SR-003/SR-006 | nothing built; the everyday key change goes through an editable test instance's Settings | `TESTING.md` Test vault, `docs/isolated-app-instances.md` |

## Follow-ups

- FU-001 (the LM Studio tool-call integration test fails on the base commit; the Solution Designer sent it as urgent): unchanged, recorded in [follow-ups.md](follow-ups.md). No new follow-up from docs sync.
- API/E2E's observation O-1 (a read-only instance's provider-key save shows only a generic transient toast, pre-existing UI) and O-2 (an isolated instance's terminal inherits the test-vault location, a path, pre-existing) are observations, not findings; the Solution Designer decides whether either becomes a Task.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from the evidence (recorded in the release/deployment report), archive the ticket, commit, merge, push.
- Notes: none.
