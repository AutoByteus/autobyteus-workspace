# Docs Sync Report · autobyteus-151 `e2e-test-setup-hygiene`

## Scope

- Ticket: autobyteus-151, e2e and unit test setup hygiene
- Trigger: API/E2E Pass, API-REV-001
- Bootstrap base reference: `85b4d80282`; the branch is on `5167648835`
- Integrated base reference used for docs sync: `origin/personal` `5167648835` (the branch is current)
- Post-integration verification reference: [DEL-01-integration.log](evidence/DEL-01-integration.log)

## Why Docs Were Updated

- Summary: no long-lived document was updated.
- Why: nothing they say became wrong. The new testing rule is a rule-file wording change that the approved requirements leave out of this ticket and send, as a proposal, to the Project Task Manager for the user's yes.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | Describes test isolation, the node credential attachment and the test vault | `Needs follow-up` | Its statements stay true: the credential attachment is unchanged in behaviour, and gated suites still use `initializeLiveServerVault()`. It does not yet describe the outside-request guard or the ordinary-computer setup; the proposed text is in [follow-ups.md](follow-ups.md) |
| `DESIGN.md` | Design rules | `No change` | Test code only; no production owner or convention changes |
| `RELEASE.md` | Release guide | `No change` | Nothing that is built or released changes |
| `TEST-CATALOG.md` | Test groups | `No change` | The new unit test's folder is in a group; catalog check passed |

A search of every `*.md` outside ticket folders for the changed names (`user-install-node-facts`, `openFixtureKeyrings`, `openOwnVault`, `initializeLiveServerVault`, `owner-credential-attachment`, `outside-request`) finds only the two `TESTING.md` statements above.

## Proposed rule, narrowed

The proposed text said an ungated e2e process "reaches only this computer". The guard covers only the global `fetch` of the test process (FU-013; API-02 shows `undici`, `node:http` and a started process are not refused). Delivery narrowed the proposal in `follow-ups.md` to say so. It is not applied.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `tests/helpers/user-install-node-facts.ts` and the per-suite pins | `tests/setup/user-install-node.mjs`, loaded by `vitest.config.ts` | The file's header comment; proposed `TESTING.md` text |
| Per-suite vault setup and `initializeTestKeyrings` | `openOwnVault` / `openFixtureKeyrings` in `tests/e2e/helpers/test-keyrings.ts` | The helpers' comments |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and finalize into `personal`.
