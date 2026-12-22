# Design Review Report: Agents stop computers and create ones that stay (autobyteus-910)

> Note by the Solution Designer, at the reviewer's request, 2026-12-22: DS-005 has left this ticket on Ryan's word (SR-011, DEC-014) and must not be built here. The valid review for autobyteus-910 is **ARCH-REV-003**; ARCH-REV-004 and ARCH-REV-005 cover only DS-005 and belong to FU-910-06.

**Latest: round 5, ARCH-REV-005, `Pass` (9.95).** This round reviews DS-005 only: through GraphQL, a phone must not change stored secrets or decide where one is sent. AR-006 and AR-007 are resolved, and SR-010 closes the server settings, the Gemini setup and Memory Sync. One Low, AR-008, about wording. Everything passed in ARCH-REV-003 stands, so the whole design may be built.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-010, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-010). Supplements: none. Also read: `follow-ups.md`, `handoff-design.md`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Relevant solution revisions: SR-008 to SR-010. SR-005 to SR-007 (test repairs, four text-size classes) were not reviewed, as asked. Review record: `architecture-review-revision-record.md`, `ARCH-REV-005`. Prior round: ARCH-REV-004 (Fail, DS-005 only).
- Trigger: DS-005 revised, from `/solution_designer`. SR-009 got no result of its own: the Solution Designer asked to wait for SR-010.
- Evidence basis: commit `07674a5a8a`. Code was read; no request was sent to a node and no test was run. Paths below are under `autobyteus-server-ts/src/` unless noted.

## Prior Findings

| Finding | Status | Checked |
| --- | --- | --- |
| AR-001 to AR-005 | Resolved | The design text now says `remaining`, as the code does |
| AR-006 | Resolved | The four source operations are in the list; `skills.ts` is in the change scope |
| AR-007 | Resolved | UC-012 and REQ-009 name the forbidden acts, and "Not in the list" gives the reason for what stays open |

Correction of round 4: that report called leaving out the server settings right. It was wrong. It had followed who saves and removes a secret, not who decides where one is sent. The implementation engineer's probe showed the gap.

## Routing Classification Review

Medium / High: confirmed. DS-005 changes what a client kind may do.

## DS-005: What Was Checked

Three directions: every GraphQL operation; every place that saves or removes a secret; and, new in this round, every place that reads a secret to send it, with the source of its address.

| Where the address comes from | Who can change it through GraphQL | Covered |
| --- | --- | --- |
| The node's environment (`ANTHROPIC_BASE_URL` and others) | `updateServerSetting`, `deleteServerSetting` | Yes |
| Gemini on Vertex: the location. `@google/genai` 2.24.0 builds the host as `https://<location>-aiplatform.googleapis.com/` (read in its code) | `saveGeminiVertexProject`, server settings | Yes |
| A custom provider's saved address | `createCustomProvider`, with its own key | Yes |
| An MCP server's saved address or command | configure, import; preview's draft | Yes |
| Memory Sync's hub address | `updateMemorySyncSourceConfig` | Yes |
| Fixed in the code: OpenAI, search, GitHub, integrations | Nobody | Not needed |
| Qwen's address | Saved with the key, through the owner-only Key Vault routes | Not needed |

- **Other ways to write a setting.** Dedicated operations stay open to a phone (model routing, update checks, the embedding model, adding a source or a package). Each writes fixed setting names, none of them an address of a secret.
- **The phone's screens.** I followed `pages/mobile.vue` and `app.vue`, including what Nuxt adds by name (826 files, static reading). Of the ten new operations only the two Gemini ones appear, in `stores/llmProviderConfig.ts`, and nothing the phone reaches calls them. So none of the twenty-seven is used by a phone screen.
- **The node itself.** Automatic updates, sync and pairing call the services, not the resolvers. They are unaffected.
- **Known limits.** Files a phone can write (FU-910-05) and read (autobyteus-782), and agents a phone starts, are stated in the design and go into the access document. That is the right place for them.

## Use Cases And Behavior Basis

Basis: `Confirmed`, UC-001 to UC-012.

## Data Contract And Persisted Data

No new shape: the refusal and its code exist. `Not Affected`. Pass.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spine DS-005; DS-001 to DS-004 as in round 3 | Pass |
| Boundaries and ownership | Pass. One helper, `requireOwner`, in six resolvers; no second check in the services. Whole operations, not a list of setting names, is right: `AppConfig.set` writes almost any name into the environment |
| Dependency graph | Pass. Each resolver imports `../owner-access.js`, as others do |
| Interfaces, shared structures, file mapping, removal | Pass |

## Design Walk Verdict

`Pass`. Walked as a phone in one request and in two (set the address, then start an agent), as the owner, and as the node itself.

## Material Premise Validation

### MP-5 — a phone redirects a saved key with a setting

- Contract: UC-012, REQ-009. Basis: `Contract`. Reachability: `Reachable`; proved by the implementation engineer on a built node of the base (`investigation-notes.md`, SR-010).
- Handled by the design, with a test that repeats the probe. MP-1 to MP-4 are handled as before.

## Findings

### AR-008 — Low — category 1: wording and one table

- Within Approved Scope. Changes approved behavior: No. Blocks implementation: No.
- REQ-009 says that only the owner "changes the server settings". The dedicated operations above also write settings and stay open. The list in DS-005 decides what is built, so this is wording only, for example "changes server settings through the general settings operations".
- In the DS-005 table an empty line cuts off the last three rows (server settings, Gemini, Memory Sync), so they don't show as part of the table. They belong to the list.
- Required update: correct both with the next commit of these documents.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-008 (Low) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 9.95 / 10. Every category is at 9.5 or higher.

## Review Decision

`Pass`.

## Classification

N/A.

## Recommended Recipient

`/implementation_engineer`.

## Residual Risks

- Until FU-910-05 and autobyteus-782 are done, a phone's credential can still reach the node's own files, and with them a server's saved address. DS-005 closes the GraphQL operations, not that way.
- A phone may save an application's non-secret configuration (autobyteus-781, over REST). If an application keeps an address there and sends a secret to it, that is the same kind of gap. Not examined; outside DS-005.
- Most of the twenty-seven are read from the code. AC-014's tests over HTTP bring the proof.
- From round 3: the "Open computer" button of the create card leads, in a browser, to a tab without the computer; AC-001 needs its run on the real Computer Engine, from a test-owned node.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-005, SR-010 at `07674a5a8a`).
- Material-Premise Gate: `Pass` (MP-5 proved).
- Score: overall 9.95. Category 1 = 9.5 (AR-008, Low); all others 10.
