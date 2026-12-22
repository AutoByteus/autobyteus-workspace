# Design Review Report: Agents stop computers and create ones that stay (autobyteus-910)

**Latest: round 4, ARCH-REV-004, `Fail` (9.6), Design Impact.** This round reviews DS-005 only: a phone must not change Key Vault secrets through GraphQL. The approach is right, but the list of operations misses the Skills page's own ways to do the same (AR-006), and REQ-009 says more than the list does (AR-007). Everything passed in ARCH-REV-003 stands; only DS-005 waits.

## Review Round Meta

- Requirements: `requirements-doc.md` (SR-008, Approved). Investigation: `investigation-notes.md`. Solution record: `solution-revision-record.md`. Design: `design-spec.md` (SR-008). Supplements: none. Also read: `follow-ups.md`, `handoff-design.md`, `autobyteus-server-ts/docs/design/node_access_model.md`.
- Relevant solution revisions: SR-008. SR-005 to SR-007 (test repairs, four text-size classes) were read as context and not reviewed, as asked. Review record: `architecture-review-revision-record.md`, `ARCH-REV-004`. Prior round: ARCH-REV-003 (Pass).
- Trigger: a design addition after the pass, from `/solution_designer`.
- Evidence basis: commit `f59157d6a0`. Code was read; no request was sent to a node and no test was run. Paths below are under `autobyteus-server-ts/src/` unless noted.

## Prior Findings

| Finding | Status | Checked |
| --- | --- | --- |
| AR-001 to AR-004 | Resolved in SR-003 and SR-004 | Their design text is unchanged |
| AR-005 | Resolved in the code | The new method is `remaining` (`computers/computer-kept.ts` l.135); the design text still says `current` |

## Routing Classification Review

Medium / High: confirmed. DS-005 changes what a client kind may do.

## The Three Questions

**1. Is the list complete? No.** Two operations are missing for certain, and two need a decision: AR-006. How it was checked: every operation in `api/graphql/types`, and from the other side every place that saves or removes a vault secret, followed back to GraphQL.

| Who writes or removes a secret | Reached from GraphQL by | In the list |
| --- | --- | --- |
| `LlmProviderService` | `createCustomProvider`, `replaceCustomProviderKey`, `deleteCustomProvider` | Yes |
| `McpServerSecretFields` | configure, delete, import, move; preview reads a kept secret | Yes |
| `IntegrationConnectionService` | connect and disconnect, of an integration and of GitHub | Yes |
| `IntegrationConnectionService`, through the skill-source observer | `removeIntegrationSource` | Yes |
| The same observer | `removeSkillSource`, `removeGitHubSkillSource`, `updateGitHubSkillSource`, `updateIntegrationSource` | **No** |
| Application configuration | REST only; a phone's secret changes are refused there | Not needed |
| A data migration | `runAppDataMigration` repeats the node's own pending step; the caller gives no value | Not needed |

The reading of `previewMcpServerTools` is right: a kept value stays the saved secret's reference and is used with the draft's own URL. For a stdio server it would go to the draft's own command.

**2. Is the boundary right? Yes, with two notes.** Leaving runtime sign-ins, server settings and node files out is consistent with NA-7 and autobyteus-782. "Sources" can't be left out as a whole, because removing one removes its token (AR-006). `saveGeminiVertexProject` and `useGeminiMode` write settings, no secret.

**3. Does a phone screen use one? No.** I followed the code from `pages/mobile.vue` and `app.vue`, including components, stores and composables that Nuxt adds by name (827 files, static reading). Of the thirteen, only `stores/llmProviderConfig.ts` holds any, and no phone component calls those three. The four of AR-006 are reached only through the notification center, which `app.vue` doesn't show on a phone. So adding them breaks no phone screen.

## Use Cases And Behavior Basis

Basis: `Needs Correction` for UC-012 (AR-007). UC-001 to UC-011: unchanged, `Confirmed`.

## Data Contract And Persisted Data

No new shape: the refusal and its code exist. `Not Affected`. Pass.

## Structure Verdicts

| Check | Verdict |
| --- | --- |
| Spine DS-005 | Pass |
| Boundaries and ownership | Pass. The existing `requireOwner` in the resolver is the pattern of extensions, packages and pairing. No second check in the services is right: the node's automatic updates call them without a client |
| Placement in the method | Pass. It must be outside `try`: several MCP methods turn every error into `success: false` or a plain error, which would lose the code |
| Dependency graph | Pass. Each resolver imports `../owner-access.js`, as others do |
| Interfaces, shared structures, file mapping, removal | Pass; `skills.ts` joins the files with AR-006 |

## Design Walk Verdict

`Fail`, for AR-006.

## Material Premise Validation

### MP-4 — a phone's credential removes a saved token through the Skills operations

- Contract: UC-012, REQ-009, NAS-86. Basis: `Contract`.
- Path: a phone's credential sends `removeSkillSource` or `removeGitHubSkillSource` to `/graphql`. `SkillSourceService` calls `sourceRemoving`, and `IntegrationCatalog` disconnects each connected integration of that source, which removes its token from the vault.
- Evidence: `api/graphql/types/skills.ts` l.330-335 and its last method; `skills/services/skill-source-service.ts` l.141, l.243; `credential-proxy/integration-catalog.ts` l.225, l.241. The existing test "disconnects a removed source's integrations first, from the Skills page or the Integrations page" shows the removal from both.
- Consequence: after DS-005 as written, `removeIntegrationSource` is refused, and the same source and token can still be removed by the other operation.
- Reachability: `Reachable`, by the same direct request as the probe that found the gap.

## Findings

### AR-006 — Medium — category 11: the list misses the Skills operations that remove the same tokens

- Design Impact. Within Approved Scope. Changes approved behavior: No. Protects UC-012, REQ-009, AC-014. Premise MP-4.
- Problem: DS-005 lists `removeIntegrationSource` because "removing a source removes its connections". `removeSkillSource` and `removeGitHubSkillSource` do exactly that too.
- Also undecided: `updateGitHubSkillSource` and `updateIntegrationSource` remove the token of an integration that the new version no longer has (`sourceChanging`, l.231).
- Required update:
  1. Add `removeSkillSource` and `removeGitHubSkillSource`, and `skills.ts` to the change scope and AC-014.
  2. For the two updates: add them too, which is the simpler rule, or say why they stay open.
- Proportionate: the same one line in two to four more methods. No phone screen uses them.

### AR-007 — Medium — category 1: REQ-009 forbids more than DS-005 does

- Requirement wording. Within Approved Scope. Changes approved behavior: No, it states what DEC-014 decided. Protects UC-012, REQ-009, AC-014.
- Problem: REQ-009 and UC-012 say that only the owner "changes, removes or **uses**" a secret through GraphQL. A phone uses saved keys all the time: its New run and run settings screens load model catalogs with them (`ensureProviderModelCatalog`, `reloadProviderModelCatalog`), and starting an agent does too. Read literally, REQ-009 would break the phone's own screens, which AC-014 protects.
- `testIntegration` and `discoverAndRegisterMcpServerTools` also use a saved secret. DS-005 names them neither in its list nor under "Not in the list", so the two documents give different answers.
- Required update: say in UC-012 and REQ-009 what is meant, for example "changes or removes a secret, or has it sent to an address the request itself names". Then add the two operations, and the model catalogs, to "Not in the list": they use a key only with the service it is saved for.
- Proportionate: one phrase in two rows and one sentence in DS-005.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 8 | AR-007 (Medium) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 8 | AR-006 (Medium) |

Overall: 9.6 / 10. Two categories are below 9.5.

## Review Decision

`Fail`, for DS-005 only. The parts passed in ARCH-REV-003 may go on.

## Classification

`Design Impact`.

## Recommended Recipient

`/solution_designer`.

## Residual Risks

- A phone's credential can still change server settings and read files of the node's data folder. Both stay with their own work (NA-7's later revision, autobyteus-782), so DS-005 closes the direct ways to change a secret, not every way to reach one.
- The probe ran four of the operations. For the others the gap is read from the code; AC-014's tests over HTTP will show it.
- From round 3, still open: the "Open computer" button of the create card in a browser, and AC-001's run on the real Computer Engine.

## Latest Authoritative Result

- Review Decision: `Fail` (ARCH-REV-004, SR-008 at `f59157d6a0`), Design Impact, DS-005 only.
- Material-Premise Gate: `Pass` (MP-4 reachable).
- Score: overall 9.6. Category 1 = 8 (AR-007); 11 = 8 (AR-006); all others 10.
