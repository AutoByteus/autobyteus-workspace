# Requirements Document — autobyteus-779

## Document Status

- Status: `Approved` (SR-008)
- Current solution revision ID: `SR-008`
- Package identifier: `autobyteus-779-vault-extension-analysis`
- Request / ticket: autobyteus-779 (investigation and recommendation; no code before the founder decides)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word of 2026-12-11
- Requirements owner: Solution Designer
- Date: 2026-12-11
- Approved by and reference: `User` (the founder), conversation 2026-12-11: "Yes, let's keep it in the scope of this ticket … it will make my job for updating the test vault so much easier"
- Exact approved requirements baseline / solution revision: SR-008 (UC-002 narrowed by DEC-005; otherwise as SR-006: REQ-003…REQ-005, UC-001…UC-007, DEC-001, DEC-003, DEC-004; REQ-001 dropped in SR-003, REQ-002 dropped in SR-006). SR-006 reference: founder 2026-12-11, after the SR-005 question was put to him twice: "Okay, then why do we need this environment variable? … If it's useful, then keep it. I mean, you're the solution designer. I trust you can have reasonable solution design."
- Behavior-defining supplements: [analysis-report.md](analysis-report.md) (SR-001)

## Problem And Desired Outcome

- Problem: the founder asked whether the product's vault (two tables in the node's database plus a key file)
  should become an extension, default or optional, so that tests reach it with one URL, because he "still has to
  configure the testing vault every time".
- Evidence-based restatement (investigation F-01, F-02): the repeated work is changing keys in the test vault
  (a key out of credits, a new kind of secret), done through a plain-text file and a command that first builds the
  server from a checkout. Where tests run is already solved (F-03).
- Desired outcome of this ticket: a plain-words answer with reasons, risks and size, and the founder's decision on
  what to do next.
- Desired outcome of the recommended next step (only if DEC-001 chooses it): the founder replaces or adds a test
  key in one step, without a plain-text file and without building a checkout, and every test environment uses it
  at its next start.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Operational | Founder: a test key runs out of credits or stops working | Replace the key once -> every worktree, isolated instance and test node uses the new key at its next start | Unknown key name: refused, value-free; vault missing: says how to create it | Changed (proposed) | Plain-text file + `pnpm test-vault setup --source … --replace`, run by an agent; the command builds the server first and fails in a stale checkout (S-07, S-08, S-10) | No plain-text file; no build; value never shown | Supported Normal Scenario (6 occurrences, F-01) |
| UC-002 | Operational | Founder or agent: a live check needs a new kind of secret (a GitHub token, a Claude login token) | A secret the product's Settings can write (a provider key not set before) -> saved through UC-005. A secret the product has no Settings screen for (`provider.anthropic.login-token`, `test.github.token`) -> the file import, as today, run by the Solution Designer | Same as UC-001 | Changed (narrowed in SR-008, DEC-005) | Same as UC-001 (S-05, S-11, S-33) | Test instance = the product's Settings; nothing else | Supported Normal Scenario |
| UC-003 | System | A live test, isolated instance, built test server or test Docker node starts with the test vault selected | Reads keys read-only from the one vault | Missing/unusable vault stops startup; Settings save refused | Passing through | TESTING.md §Test vault; 484 read-only mount (S-04, S-12) | Same as current, except the isolated-instance Settings path of UC-005 | Supported Normal Scenario |
| UC-004 | System | A test hits a provider refusal (no credits, invalid key) | The skip or failure names the test-vault key to replace and the command | — | Changed (proposed) | Classified refusals are reported as skips (TESTING.md "A missing key is never a pass"); the message does not say how to replace the key | Message names the secret ID and the one replace step, value-free | Supported Normal Scenario (S-09) |
| UC-005 | User | Founder in an isolated instance started for testing: Settings → API keys → Save | The key is saved into the test vault | Automated test servers and live suites stay read-only | Changed (proposed; autobyteus-330's direction) | Save refused with `SECRET_VAULT_READ_ONLY` (S-04) | Save allowed only for an isolated instance the founder started for testing | Supported Normal Scenario (founder 2026-10-30, S-08; confirmed 2026-12-11: "ask you … start a test instance using my test vault so that I can update … then I would just go front end and update") |
| UC-006 | System | Any node starts (desktop, Docker, standalone), online or offline | Vault opens before app-data migrations; provider keys usable at once | Vault health values as today | Passing through | S-01, S-02 | Same as current | Supported Normal Scenario |
| UC-007 | User | Owner saves or uses a provider key, MCP secret, application configuration secret or integration token on a node | As today | As today | Passing through | S-01 | Same as current | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence, Or What Would Settle It |
| --- | --- | --- | --- |
| The product vault installed as a default extension | Technically Possible but Unsupported | Breaks first start offline and start order, adds a delete-all-secrets Remove, no gain (F-04) | Founder chooses (b) in DEC-001 |
| An optional vault service reached by URL from tests and nodes | Unclear | No current need: all tests run on one Mac; cross-node key sharing exists as the provider relay (F-03, F-05) | Founder chooses (c), or tests start running on several machines |
| Tests relay model calls to the founder's own desktop node | Unclear | TESTING.md keeps tests away from the user's nodes; depends on Q-1 | Founder's answer to Q-1 and a rule change |
| Live provider tests in CI | Technically Possible but Unsupported | CI runs none today (S-15) | A future decision to run them |

## Scope Guardrail (Mandatory)

### In Scope

The analysis, and the smaller step built in this ticket (DEC-002): UC-001, UC-002, UC-004, UC-005, for the
**test vault only**. The file import (`pnpm test-vault setup --source`) is preserved unchanged (SR-003).

### Out Of Scope

- Any change to the product's vault (tables, key file, start order, Settings on a normal node).
- Root-key protection (autobyteus-310), `.env` loading (autobyteus-392), secret custody architecture (autobyteus-566).
- The extension contract and catalog.
- The provider relay.

### Non-Goals

- Sharing the test vault between machines.
- Checking a key's credit balance with a paid call.

### Preserved Behavior Boundary

UC-003 (read-only for automated tests), UC-006, UC-007. Invariant: no secret value is ever printed, logged,
stored in a test artifact or given to an agent.

### Prerequisites

None.

### Review Authority

As the template states: blocking findings cite a REQ/AC/UC ID; scope-changing proposals are Requirement Gaps.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | **Dropped in SR-003** (the Settings path of REQ-003 covers one-key changes; the file import stays for first setup and many keys). Was: the founder can replace or add one test-vault secret by its name with a hidden prompt; the value is never echoed, written to a file, logged or passed on a command line. | UC-001, UC-002 | Must | F-02: the plain-text file is the founder's complaint (2026-10-30) | N/A (terminal input without echo is standard) | Founder 2026-10-30; autobyteus-330 |
| REQ-002 | **Dropped in SR-006** (DEC-004). Was: the test-vault commands (`status`, `setup`, the new set/replace) run without building a checkout. | UC-001, UC-002 | Must | S-07: the build fails in stale checkouts (3 recorded times) | S-06: the installed app's bundled CLI ran `status` without a build | This analysis |
| REQ-003 | An isolated instance the founder started for testing can save keys into the test vault from the API-key Settings; automated test servers and live suites stay read-only. | UC-005, UC-003 | Should | Founder's own request (330) | Isolated instances already select the vault (S-04) | autobyteus-330 |
| REQ-004 | When a live test is refused by a provider for credits or an invalid key, its skip or failure message names the test-vault secret ID and the replace step, value-free. | UC-004 | Should | The founder learned of exhausted keys only through blocked validations (S-09) | N/A | This analysis |
| REQ-005 | Nothing in the product's vault, its start order or its stored data changes. | UC-006, UC-007 | Must | F-04, F-05 | N/A | This analysis |

## Acceptance Criteria

| AC ID | REQ | UC | Trigger | Observable Expected Outcome | Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 (dropped, SR-003) | REQ-001 | UC-001 | Replace a key with the hidden prompt in a throwaway vault | `status` shows it CONFIGURED; the value appears in no output, log, shell history or file | Unknown name refused, value-free | CLI test on a synthetic vault; scan for the fake value |
| AC-002 (dropped, SR-006) | REQ-002 | UC-001 | Run the commands with a stale checkout | They run; no build starts | — | Run from the installed app's CLI or prebuilt package |
| AC-003 | REQ-003 | UC-005, UC-003 | Save a key in an isolated instance started for testing; then start an automated test server on the same vault | Save succeeds; the test server's save is refused with `SECRET_VAULT_READ_ONLY` | — | Isolated-instance journey on a throwaway vault with fake keys |
| AC-004 | REQ-004 | UC-004 | A scripted provider refusal (credits, 401) | The message names the secret ID and the replace step | — | Unit test of the classifier message |
| AC-005 | REQ-005 | UC-006, UC-007 | Full deterministic suites | No change in product vault behavior | — | Existing suites |

## UI, Interaction, And Experience Requirements

- Applicable: `No` for this ticket. REQ-003 reuses the existing API-key Settings page; no new screen.

## Decisions

| ID | Decision | Owner | Status | Reasoning | Recommendation |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Which way to go: (a) nothing, (b) vault as a default extension, (c) optional vault service, or (d) only the smaller step (REQ-001…REQ-005) | Founder | `Needs user` | Scope, product direction and, for (b), a data move on every install that is hard to undo | **(d)**: it removes the six moments of F-01 at small cost; (b) gains nothing and breaks offline first start; (c) has no current need. Build (d) as autobyteus-330 extended with REQ-002 and REQ-004 |
| DEC-001 answer (SR-002) | Founder 2026-12-11, his words: the test keys are "the same API key from my production"; he wants to update keys in a UI, not a file, either by pointing tests at the production vault "like a database URL" or: "If for a test instance, I can update my test vault, that's also fine." So: no extension, no service; the smaller step, with a UI to update keys | Founder | Decided | — | — |
| DEC-003 | How the UI path works: (P) tests read the desktop app's own vault read-only (the selector points at `~/.autobyteus/server-data/db/production.db`), or (T) an isolated test instance saves keys into the test vault from Settings (REQ-003, 330) | Solution Designer, within the founder's direction (both acceptable to him) | Decided: **T** (founder informed) | P touches the live app database (875 MB, written every minute, WAL mode: a read-only reader needs a probe), puts test runs on the founder's real data against TESTING.md's rule, and still needs the test vault for test-only secrets (GitHub test token). T keeps production untouched and is the founder's own 330 request. Cost of T: a changed key is saved twice (app Settings, test-instance Settings) | T now; P stays an option if saving twice annoys him |
| DEC-004 | REQ-002 (the test-vault commands run without building a checkout): drop it, or keep it | Founder (changes an approved requirement) | Decided: **drop** (SR-006; founder delegated the judgement: "Okay, then why do we need this environment variable? … If it's useful, then keep it. I mean, you're the solution designer. I trust you can have reasonable solution design.") | The everyday key change now goes through a test instance's Settings, which the founder asks the Solution Designer to start, so he never runs the commands. `setup` needs Prisma and migrations (S-31): meeting REQ-002 would mean running the installed app's CLI, another version's code, on the vault (DESIGN rule 9). The stale-checkout failures (S-07) were in an outdated main checkout; agents run the commands in fresh worktrees | **Drop REQ-002** (and AC-002) |
| DEC-005 | UC-002 (a new kind of secret without a file): ARCH-REV-001 AR-001 found that the two secrets UC-002 names have no Settings screen: the Claude login token `provider.anthropic.login-token` and the GitHub test token `test.github.token` (S-33). (N) Narrow UC-002: secrets without a Settings card stay on the file import, which the Solution Designer runs for the founder. (S) Add scope: a small "test-vault secrets" panel, shown only in an editable test instance, for these IDs | Founder (scope) | Decided: **(N)**, founder: "whatever our real product supports, for, I mean, I think our test vault can support that … because basically I think the test vault and the real product use the same code" (2026-12-11, after DEC-005 was put to him; the rest: "we have to do it like the normal way") | New kinds of secret came 3 times in 7 weeks (GitHub ×2, Claude token ×1). Provider keys, the frequent case, are covered by Settings. (S) is a new UI surface (Product Design, plus a new GraphQL write for test-only IDs), roughly doubling the ticket. (N) keeps one file step for a rare event | **(N)**, and revisit if new kinds of secret become frequent |
| DEC-002 | Where (d) is built: in autobyteus-330 or in this ticket | Founder | Decided: **this ticket** (2026-12-11, "keep it in the scope of this ticket") | 330 already holds the founder's request and part of the direction | In autobyteus-330, so this ticket closes as an analysis |
