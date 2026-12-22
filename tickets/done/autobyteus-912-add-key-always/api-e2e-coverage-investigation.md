# API/E2E Coverage Investigation — autobyteus-912: "Add key" is always there

## Investigation Meta

Paths are under this ticket folder unless absolute.

- Requirements Doc: `requirements-doc.md` (SR-004, Approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `founder-minimax-no-button.png`, `solution-handoff.md`, `follow-ups.md`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `N/A — not applicable`
- Code Review Revision Record: `N/A — not applicable`
- Delivery Revision Record: `N/A`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md` (created after the result)
- Current API/E2E Revision ID: `N/A` until the first result (`API-REV-001`)
- Current Investigation Round: 1
- Trigger: `/implementation_engineer`, IR-001, direct low-risk route
- Prior Investigation Reviewed: `N/A`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

Wherever keys can be added on Settings → Key Vault → API keys, "Add key" is always shown and each click adds one more
independent row. A provider without a key shows one "Default" row without Cancel. Saving one row leaves the others as
they are (also when "Default" is not the one saved). Remove no longer closes open rows. No button for a connected
node's vault, Ollama, Gemini's Vertex project or a custom provider. View state only: one component
(`VaultKeyList.vue`), no store, API or stored-data change.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006.
- Real-use scenarios added from investigating the implemented behavior:
  - UC-003: the first key of a Gemini mode or a web-search service is saved while another row is open. That save also
    makes the node choose the mode/service, and the page reads the choice again (`keyVaultStore.saveKey`). The other
    row must survive that re-read. Not covered by the implementer's checks.
  - UC-003: two open rows carry the same name; the second Save is refused under that row only.
  - UC-003: a Qwen key is tried at its address before it is saved (a slow save with other rows open).
  - UC-006: the user connects to another node's vault from the Sharing tab, finds no button, the other node stops
    answering, then disconnects and the button and "Default" row are back.
  - Preserved: leaving the provider, mode or page drops unsaved rows.
- Scenarios that fit no listed use case: `None`
- Scenarios rejected as `Technically Possible but Unsupported/Contrived`: a re-read of the node's choice that fails
  right after a successful save (not tested).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | requirements, design | Button and "Default" row for a provider, a Gemini mode and a search service without a key |
| UC-002 | Changed | requirements, design | Several clicks, focus, typed text kept |
| UC-003 | Changed | requirements, design | Save one of several rows, any order, every kind of list |
| UC-004 | Changed | requirements, design | Cancel only its row; last row of a keyless provider has none |
| UC-005 | Changed | requirements, design | Remove keeps rows; "Default" appears when the last key goes and no row is open |
| UC-006 | Passing through | requirements | No button in the four places, in a real browser |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | — | — | — | — |
| API / transport / contract | No | — | — | — | — |
| Frontend component / state | Yes | `VaultKeyList.vue`: list of open rows | `KeyVault.spec.ts` (mocked transport, stubbed teleport) | Real teleport into the header; real re-read after a first Gemini/search save | Browser with a real server |
| Browser integration / user journey | Yes | Settings → Key Vault → API keys | `provider-api-key-save-probe.mjs` (one built-in provider) | Gemini, web search, connected node, custom provider | Browser with real server(s) |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | Yes | Same page in the desktop window | The two above (dev server) | The packaged renderer build in the real app | Isolated desktop instance |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No | — | — | — | — |
| Worker / queue / distributed coordination | No (passing through: two nodes for the connected state) | — | component test with a mocked connected page | Real connected page from a second node | Browser with two real nodes |
| External integration | No | — | — | — | — |

The phone (`/mobile`) has no Key Vault page, so it needs no phone case.

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-912-add-key-always`, branch
  `codex/autobyteus-912-add-key-always`, HEAD `6e405c901c` (the handoff named `1de8aae859`; the two commits since are
  documents only). Code under test equals `d59a3a0e22` outside `tickets/`.
- `origin/personal` is `c0dde70420`, one documents-only commit (autobyteus-512) past the base `29e970cd9c`; no overlap,
  nothing to rerun. Integration is delivery's.
- Project type: pnpm monorepo; Nuxt 3 web/Electron renderer, Node server.
- Testing guideline: `TESTING.md`; catalog `TEST-CATALOG.md`.
- Conflicting instructions: `TESTING.md` rule 9 says to fix every failure hit; the founder's word of 2026-12-22
  (SR-004, `ticket-scope.md`) makes base failures follow-ups. I follow SR-004.
- Changed build-input paths: `None` (the four files are a component, a component comment, a spec and a browser probe;
  no new workspace-package import). No fresh-start build case.
- Secrets needed: `N/A` (all keys are made up; no model, agent or test vault).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, gates, probes, safety | web `test:nuxt <file> --run --maxWorkers=2`; probe owns its stack; never touch the user's app or data; isolated instance for the desktop app; `check:module-cycles --ticket` on a clean commit |
| `TEST-CATALOG.md` | group pick | `pnpm test-catalog:files`, `pnpm check:test-catalog` |
| `autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs` | probe credential | `attachToProbeProcess`, `attachToBrowserContext`, `withNodeCredential` |
| `docs/isolated-app-instances.md` | desktop instance | `pnpm --silent isolated-app start --build`, `stop <id>` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Node A, node B (built server) | `autobyteus-server-ts` | `node dist/app.js --host 127.0.0.1 --port <free> --data-dir <temp>` | own database vault each; `AUTOBYTEUS_TEST_VAULT` unset | `GET /rest/health` | SIGTERM; temp root removed |
| Web page | `autobyteus-web` | `pnpm exec nuxt dev --dotenv <empty file> --port <free>` | `BACKEND_NODE_BASE_URL` = node A | `GET /settings?section=vault` | SIGTERM |
| Fake OpenAI-compatible endpoint | probe process | local `http.createServer` answering `/v1/models` | for Qwen and the custom provider | — | closed with the probe |
| Browser | — | installed Google Chrome, headless, mock keychain | scratch `HOME` | — | `browser.close()` |
| Isolated desktop app | worktree or a throwaway clone | `isolated-app start --build` | one heavy run at a time | the reported ports | `isolated-app stop <id>`; `list` shows none |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Saved keys | `POST /rest/vault/keyrings/<id>/keys` or the UI | made-up values only | temp data roots removed |
| Access key for node B | `PUT /rest/vault/sharing`, `POST /rest/vault/sharing/access-keys` | never written to evidence | revoked with the data root |

## Persisted Data Transition Coverage Basis

`Not Affected` (design spec, "Data"; handoff agrees). Nothing stored or exchanged changes.

## Independent Group Pick

Order deviation: I had read the whole implementation handoff, its Test Impact Plan included, before writing this pick.
The pick below is made from the catalog, the diff and my own search of all tests for the removed and renamed names
(`vault-add`, `vault-form-add`, `vault-label-input`, `VaultKeyList`, `VaultKeyNewRow`, `settings.vault.*`, "Add key").

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `settings` | `components/settings/vault/` is a Settings page; `KeyVault.spec.ts` | — |
| `llm-providers` | provider API keys; `provider-api-key-save-probe.mjs` drives the rows | Behavior removed or replaced |
| `others` | every ticket | — |

Considered and not picked: `node-access` and `remote-collaboration` (the connected state passes through; no server or
node code changes; I prove it with a two-node browser case instead). The search also hit links to the page in
`ApplicationLaunchReadinessNotice.spec.ts`, `applicationLaunchReadinessNotice.spec.ts`, `AgentRuntimesManager.spec.ts`
and `secret-vault-lifecycle.test.ts`; none drives the rows.

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `settings` | Both | Reuse the implementer's runs (IMP-04, IMP-05); extend and run `KeyVault.spec.ts` |
| `llm-providers` | Both | Reuse IMP-04 and IMP-09 |
| `others` | Both | Reuse IMP-04, IMP-06, IMP-07; run the cheap gates on my commit |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Criteria | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/components/settings/__tests__/settings/KeyVault.spec.ts` (20 cases) | Key Vault page behavior, 8 new cases for the open rows | AC-001 to AC-006 | Still Valid | read; IMP-02 red, IMP-03 green | Add two cases for gaps (1) and (2) below |
| `autobyteus-web/tests/e2e/llm-providers/provider-api-key-save-probe.mjs` | Anthropic keys end to end, several rows | AC-001 to AC-005 | Still Valid | read; IMP-09 | Reuse |
| other web and server tests of the three groups | unrelated to the rows | preserved | Still Valid | IMP-04 to IMP-07 | Reuse |

No test asserts the old behavior any more (hidden button, one open row): searched as above.

Gaps: (1) other open rows across the re-read after a first Gemini/search key; (2) a refusal under its own row only;
(3) open rows dropped on connect and the "Default" row back after disconnect. No component case for (3): going to the Sharing tab unmounts the list, so it would only prove a first mount; E2E-06 proves it.

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to UC-006, AC-001 to AC-006 | component | Durable | `KeyVault.spec.ts` with two new cases; mutation check of each new case | narrowest proof; guards the gaps |
| API-02 | AC-001 to AC-005 | component, red before the change | Reused | IMP-02 | ran on the base component |
| API-03 | preserved | web groups | Reused | IMP-04, IMP-05 | same web tree as HEAD |
| API-04 | preserved | server `others` | Reused | IMP-06 | no server file differs |
| API-05 | preserved | scripts, core, cross-package | Reused | IMP-07 | inputs unchanged |
| API-06 | — | typechecks | Temporary Probe | `pnpm -C autobyteus-web typecheck` (server: reuse IMP-08) | I change a test file |
| API-07 | AC-001 to AC-005 | real server + browser, one provider | Reused | IMP-09 | same code; I do not change the probe |
| E2E-01 | UC-001, UC-002; AC-001, AC-002 | browser, 3 widths x en/zh-CN, MiniMax, Gemini mode, web search | Temporary Probe | button place against the same list with a key; two clicks; focus; typed text | a layout matrix, not a standing regression |
| E2E-02 | UC-003; AC-003 | browser + real server: MiniMax, Gemini AI Studio, Gemini Vertex Express, Serper, Qwen | Temporary Probe | second row first, delayed re-read, server state, save "Default" second | the logic is guarded by API-01 |
| E2E-03 | UC-003, UC-004; AC-004 | browser + real server | Temporary Probe | Cancel, same-name refusal, keyboard, leave provider/mode/reload, resize | real user order |
| E2E-04 | UC-005; AC-005 | browser + real server | Temporary Probe | Remove with rows; last key with and without rows | real remove |
| E2E-05 | UC-006; AC-006 | browser + real server | Temporary Probe | Ollama, Vertex project, custom provider, New Provider draft | |
| E2E-06 | UC-006; AC-006 | browser, two real nodes | Temporary Probe | connect node A to node B from Sharing, check every list, stop B, disconnect | the implementer did not run this |
| E2E-07 | preserved | browser | Temporary Probe | resize a typed row across 768 and 1024 px, on this commit and on the base components | added after E2E-03 saw rows dropped on a resize |
| DESK-01 | UC-001 to UC-003 | isolated desktop instance of this commit | Journey | MiniMax: button, two clicks, save second first | the founder uses the desktop app |
| API-08 | — | repository gates | Temporary Probe | web guards, `check:test-catalog`, licensing, hygiene, `check:module-cycles --ticket` on my commit | project gates |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-01 | `components/settings/__tests__/settings/KeyVault.spec.ts` | A change to the page's re-read or connection handling could drop typed rows without any present test failing |

## Durable Coverage To Update

`None`

## Durable Coverage To Remove

`None`

## Desktop Application Validation Plan

- Desktop framework: Electron around the Nuxt renderer.
- Instructions used: `TESTING.md`, `docs/isolated-app-instances.md`.
- Web-equivalent behavior: the whole change. Shell-specific behavior: none.
- Approach: browser cases carry the proof; DESK-01 checks the packaged renderer in an isolated instance.
- How it avoids the running application: `isolated-app` uses its own data folder and ports; only the instance it
  starts is stopped.

## Live Environment And Fixture Plan

- Startup: node B, node A, fake endpoint, `nuxt dev`, Chrome.
- Readiness: health and page fetch.
- Evidence: a result JSON per probe with DOM and REST observations, screenshots at the key states, server and web
  logs' error lines.
- Cleanup: all processes and temp roots the probe created.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Test keys and LM Studio lists | same component, no own logic for rows | negligible | No | — |
| Windows and Linux desktop builds | renderer-only change with no platform code | negligible | No | — |

## Ambiguities Or Reroute Triggers

`None`

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: —
