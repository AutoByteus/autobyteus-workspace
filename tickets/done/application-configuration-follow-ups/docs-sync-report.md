# Docs Sync Report — application-configuration-follow-ups (autobyteus-39), Round A

## Scope

- Ticket: `application-configuration-follow-ups` (Project Task `autobyteus-39`, Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`), **Round A** (REQ-001…REQ-007, AC-001…AC-008: isolate application pages from the node). Rounds B and C (REQ-008…REQ-011) are not built; the ticket stays open.
- Trigger: the code reviewer's `CRR-003` Pass (`api-e2e-test-review-report.md`) on `4b037fb427`, after `API-REV-001` Pass (95 %), `CRR-002` Pass and `ARCH-REV-001` Pass. `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed`.
- Bootstrap base reference: `origin/personal` @ `a337db18e7`.
- Integrated base reference used for docs sync: `origin/personal` @ `ccf47662c3` (150 commits newer), merged into the ticket branch as `84e2ff83e2`.
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh": on merge `84e2ff83e2` both typechecks are at their baselines, the server rebuilt, the unit, node-access, private-network and architecture suites (171 tests), the built-server E2E (21 tests), the web guards and `codegen:check`, the Electron specs (54) and the browser isolation probe pass; one web spec fails only on stale ignored build output (FU-005).

## Why Docs Were Updated

- Summary: Round A changes what an application author and an operator can rely on. An application page now runs in an opaque origin, has no browser storage or cookies, reaches the node only through its own page path and token, and sees a page path that changes with every node start. The ticket's implementation already wrote the contract into the author docs, the node access model, the gateway and applications module docs, the remote access doc and the glossary. Delivery audited each against the merged state and fixed three things: a scenario-ID collision with the base, one duplicated section, and one runnable recipe in the wrong document (details below).
- Why this should live in long-lived project docs: the isolation contract is what third-party authors build against (REQ-007), and the scenario table in `node_access_model.md` is what `tests/architecture/node-access-boundaries.test.ts` checks every test against, so a wrong or colliding ID is a failing contract, not a typo.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules | No change | Nothing in it mentions application pages, sandboxing or `Origin: null`; the design is recorded in the node access model and the module docs, where the project keeps node-security rules. |
| `TESTING.md` | Testing guideline; the ticket added two rules | Updated | The two ticket rules stay (an owned `Xvnc` display; attach CDP before the page creates its frames, read the credential from the window's own requests). Delivery removed the runnable `Xvnc` command line from the rule, because the file says the runnable virtual-display recipes live in `docs/isolated-app-instances.md#linux`; the rule now points there. |
| `RELEASE.md` | Release guide | No change | Read at `origin/personal` @ `ccf47662c3`, which already carries the autobyteus-661 rules. Every step this delivery needed was in it. |
| `docs/custom-application-development.md` | Author guide; REQ-007 | No change (kept as the single home) | Holds the full "Application page isolation" section the ticket added: opaque origin, no storage or cookies, no node API access, traffic only through the SDK transport, HTML the app renders acts as its page. Accurate against `API-10`, `API-11` and `API-20…API-24`. |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | Host/iframe contract | Updated | The section was a word-for-word copy of the author guide's. Delivery replaced it with what the host contract itself needs (sandbox on the iframe and the same policy from the node; ready accepted by the iframe's window; transport URLs under the page path), a link to the one full copy, and a sentence that the wire contract is unchanged. |
| `autobyteus-web/docs/applications.md` | Web host behavior | No change | The ticket's two edits match the code: `GET /rest/applications/:id/page` before launch, `{ pagePath, entryAssetPath }`, sandboxed iframe, ready accepted by window with origin `"null"`, no logging of the iframe src. |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Node security contract and scenario table | Updated | Merge conflict resolved with the base (details below): the ticket's four page scenarios are now NAS-56…NAS-59 because the base took NAS-47…NAS-55; NAS-18, the NA-8 page-token sentence and the "Application pages" status row are the ticket's; NAS-19/20/45/46 and NA-4/5/9/10 are the base's. |
| `autobyteus-server-ts/docs/modules/application_backend_api_gateway.md` | Gateway routes | No change | The four backend families are listed under `/rest/application-pages/:applicationId/:pageToken/backend/…`; `status`, `ensure-ready`, `reload` stay on `/rest/applications/:applicationId/backend/…` (owner routes). Matches `API-10c`/`API-10e`. |
| `autobyteus-server-ts/docs/modules/applications.md` | Server module doc | No change | `entryHtmlAssetPath` is gone from GraphQL; the page descriptor and the page-path assets are described; `/rest/application-bundles/…/assets/*` stays for icons with the same policy. Matches `API-10a`/`API-10e`. |
| `autobyteus-server-ts/docs/features/remote_access.md` | Origin rule and phone routes | No change | "application page routes" and `/ws/application-pages/…` are correct; the sentence that only page routes admit `Origin: null` matches `API-10c`. |
| `GLOSSARY.md` | Terms | No change | "Application page", "Application page path", "Application page token" match the implementation. The merge with the base's glossary changes was clean. |
| `docs/isolated-app-instances.md` | Where TESTING.md sends runnable Linux recipes | Updated | Gains "Without Xvfb: an owned `Xvnc` display", the command the ticket's API/E2E run used, next to the Xvfb recipe. |
| `autobyteus-application-frontend-sdk/tests/application-connections.test.mjs` | A search for the retired route shapes found sample URLs `…/rest/applications/app/backend`, `…/ws/applications/app/backend/routes` | No change | Sample input of a URL-derivation test; the SDK takes whatever bases the bootstrap supplies, so it asserts nothing about route shapes and misleads no reader. Not worth a Task. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Merge resolution, renumbering | Scenario rows NAS-47…NAS-50 (application pages) became NAS-56…NAS-59; the NA-8 sentence and the "Application pages (NAS-18, NAS-56…NAS-59)" status row follow. The base's NAS-47…NAS-55, NAS-19/20/45/46 and NA-4/5/9/10 were kept as the base has them (access-code and node-key wording). | The base (autobyteus-661) merged first and its tests name NAS-47…NAS-55; the architecture test requires every table ID to be named by a test, so two meanings for one ID would have broken it. |
| `autobyteus-server-ts/tests/unit/api/rest/application-pages.test.ts` | Labels only | The four scenario labels in the header and test names: NAS-47→56, 48→57, 49→58, 50→59. No assertion changed. | Same ID collision; the file is the only code that names these scenarios. |
| `autobyteus-web/docs/application-bundle-iframe-contract.md` | De-duplication | The 20-line section copied from the author guide became a short host-contract paragraph and a link to `docs/custom-application-development.md#application-page-isolation` | The code reviewer's note: one home and a link keep the two from drifting apart. |
| `TESTING.md` | Rule trimmed | The `Xvnc` bullet keeps the rule (own display, same identity, alive for the whole session, never another's display) and no longer holds the command | The file's own text puts runnable recipes in the isolated-instances doc. |
| `docs/isolated-app-instances.md` | Recipe added | "Without Xvfb: an owned `Xvnc` display" with the exercised command (`-geometry 1600x1100 -depth 24 -SecurityTypes None -interface 127.0.0.1 -rfbport <free> -nolisten tcp`), the wait for the display socket, the run of the whole probe under it and the stop of only the server started | Moved from `TESTING.md`; matches `/root/.autobyteus-e2e/a39/session.sh` as API/E2E ran it |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Why application pages are isolated and how | Opaque origin by iframe `sandbox` plus a CSP `sandbox` header on every page response; `Origin: null` admitted only on page route patterns (or the page-path prefix for preflights); an HMAC page token per application and process start, checked before any handler | `design-spec.md`, `investigation-notes.md`, `probes/` | `node_access_model.md` ("Application pages", NAS-18, NAS-56…NAS-59, NA-8), `application_backend_api_gateway.md`, `applications.md` |
| What an author can and cannot do | No browser storage or cookies; no node APIs; only the transport URLs; the page path changes on restart | `requirements-doc.md` REQ-007, DEC-003 | `docs/custom-application-development.md` (single full copy), linked from `application-bundle-iframe-contract.md` |
| Terms | Application page, page path, page token | `design-spec.md` | `GLOSSARY.md` |
| Real-Electron proof recipe | Own `Xvnc`, CDP attached before frames exist, the desktop's credential read from the window's own requests | `api-e2e-test-progress.md` | `TESTING.md` (rules), `docs/isolated-app-instances.md#linux` (command) |
| What stays unprotected | A page can still cause no-cors GET loads or navigations that carry the owner credential and no Origin; it cannot read the answers (as NAS-17). Electron's own stderr names a failed frame's URL | `follow-ups.md` FU-003, `design-spec.md` | `node_access_model.md` "Application pages: Left as accepted"; FU-003 in `follow-ups.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `/rest/applications/:id/backend/{queries,commands,graphql,routes/*}` and `/ws/applications/:id/backend/…`, `/ws/applications/:id/agent-communication/*` | The same families under `/rest/application-pages/:id/:pageToken/…` and `/ws/application-pages/:id/:pageToken/…` (a clean cut, no old route) | `application_backend_api_gateway.md`, `node_access_model.md` |
| GraphQL field `entryHtmlAssetPath` on the application catalog | `GET /rest/applications/:id/page` → `{ pagePath, entryAssetPath }` | `applications.md` (server and web) |
| A page with the node's own origin and full node access | A sandboxed page with origin `null`; page-path-only access | `node_access_model.md`, `custom-application-development.md` |
| Scenario IDs NAS-47…NAS-50 for application pages (in the ticket's own records) | NAS-56…NAS-59 | `node_access_model.md`; the ticket's own earlier documents keep the old numbers as history |

## No-Impact Decision

Not used: docs changed.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize onto `origin/personal` (no release), keep the ticket open for Rounds B and C.
- Notes: the ticket's own documents (`requirements-doc.md`, `design-spec.md`, the reports and the evidence) still say NAS-47…NAS-50 where they refer to the application-page scenarios. They are the record of what was designed and tested and are not rewritten; the renumbering is stated here, in `release-deployment-report.md` and in the merge commit message.

---

# Round B (REQ-008…REQ-010, AC-009…AC-013) — docs sync, `DR-003`

Round A's section above is unchanged. Round B was blocked once at the base integration (`DR-002`, a `Design Impact`), redesigned (SR-007, SR-008), re-implemented (IR-007) and re-validated (`API-REV-006`). This section is the docs sync of the delivered Round B, against the integrated state: merge `f3dc779d18` (implementation's, of `origin/personal` @ `76049d5fe1`) and delivery's merge `f69d920efd` (of `origin/personal` @ `8340b9069a`, ten test-only commits, no file in common with the ticket).

## Scope (Round B)

- Ticket: `application-configuration-follow-ups` (Project Task `autobyteus-39`), Round B: the standalone `autobyteus-app config` command through the devkit's engine boundary, the secrets of gone applications, the setup wording by kind, the bounded wait on application databases, the hidden-prompt editor. REQ-011 (later extensions) is closed by decision; nothing was built (`FU-006`).
- Trigger: the code reviewer's `CRR-013` (Not Applicable: `API-REV-006` changed no durable test) after `CRR-012` Pass and `API-REV-006` Pass (94 %). `task_size` `Medium`, `architectural_risk` `High`, route `Reviewed` (`ARCH-REV-006` Pass, 10.0).
- Bootstrap base reference: `origin/personal` @ `fb5ee68322` (the Round A finalization). Integrated base reference used for docs sync: `origin/personal` @ `8340b9069a`.

## Long-Lived Docs Reviewed (Round B)

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Rule 9's third exception is the frozen devkit-engine contract | No change (ticket-updated, audited) | The exception now names `configureStandaloneApplication` with its change list and result and points to the normative text. Matches the code's exports and `API-B20` S3 (the result holds only the frozen members). |
| `autobyteus-server-ts/docs/modules/applications.md` | Normative text of the frozen export, the gone-secrets rule, the standalone entry | No change (ticket-updated, audited) | The shapes equal the declared types in `standalone-application-configuration.ts` and the devkit's `engine-protocol.ts`; the unsupported-action line, the capability refusal, the reader rule and the secret path equal `API-B20`, `API-B21`, `API-B22`. |
| `autobyteus-application-devkit/README.md` | The command's reference | No change (ticket-updated, audited) | `config` is among the installation commands; refusal, 5 s wait and busy line, secret path, stdout discipline, `APP_ENV` and vault source, Node ≥ 22.16 only for a built server folder (an installed AutoByteus brings its own runtime: `API-B22` I7 waited 5.15 s). |
| `docs/custom-application-development.md` | Author guide | No change (ticket-updated, audited) | The standalone configuration section, the gone-application rule (reload, single-application reload, folder deleted, manifest missing; an invalid manifest keeps its secrets; a rolled-back transition removes nothing) match `API-29`, `API-31`, `API-B23` and the rollback cases. |
| `TESTING.md` | The devkit row | No change (ticket-updated, audited) | `test:engine-config` and its prepare step equal the devkit's `package.json` scripts. |
| `docs/design-cases.md` | Round B's lesson | No change (ticket-updated, audited) | Round B's case is Case 39 (the base took 37 and 38); its two citations in code, a comment and a test title, say 39. |
| `GLOSSARY.md` | Terms | No change (ticket-updated, audited) | "Gone application" and "Standalone data dir" (`.autobyteus/standalone-data` for `start`, `.autobyteus/dev/data` for `dev`) match the code. |
| `autobyteus-web/docs/applications.md` | The pre-entry gate and the setup panel (DEC-009) | **Updated** | The doc described the gate and the settings section but not the wording by kind that Round B added to the panel header, the card pill and the entry gate. Added "Setup wording follows what the application declares": the four kinds, the one owner (`applicationSetupHeader.ts`), what the shell takes from the panel, the neutral loading state, the message catalogs, the probe. |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Round A's scenarios; the base's | No change | Delivered in Round A; no scenario ID of Round B. |
| `RELEASE.md` | Release guide | No change | Read at `origin/personal` @ `8340b9069a`. |
| `autobyteus-server-ts/src/standalone-application-host/standalone-data-dir.ts` (a doc comment) | The comment `DR-002` found saying part 1 "sets `DATABASE_URL`", which autobyteus-623 removed | Fixed by implementation | `grep DATABASE_URL` finds nothing in the file now. |

## Docs Updated (Round B, by delivery)

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | New subsection | "Setup wording follows what the application declares (autobyteus-39)" under "Application settings" | REQ-010 and DEC-009 are user-visible behavior of a component family this doc owns; the code reviewer asked for the DEC-009 wording to be checked at sync. One sentence was corrected before commit: a slots-only application does change from the neutral loading wording to its own texts once loaded. |

## Durable Design / Runtime Knowledge Promoted (Round B)

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The frozen configure export | A third frozen export of the engine entry, its shapes, the reader rule, the engine rule for changes, value-free errors, the capability check and the secret's path | `design-spec.md` SR-007, SR-008; `design-review-report.md` ARCH-REV-005, ARCH-REV-006 | `DESIGN.md` rule 9, `applications.md` (server) |
| Gone applications | When secrets are removed (every committed transition, any kind), what is not gone, rollback | `requirements-doc.md` REQ-009 | author guide, `GLOSSARY.md`, server `applications.md` |
| Standalone configuration | The command, its data dirs, the vault and `APP_ENV` source, the 5 s wait and its Node floor | `requirements-doc.md` REQ-008; SR-006 | devkit README, author guide |
| Why a base refresh needed a redesign | A command designed against a package boundary the base was about to change; extracting shared steps without writing the sequence out | `delivery-base-integration-findings-round-b.md`; ARCH-REV-002 | `docs/design-cases.md` Case 39 |

## Removed / Replaced Components Recorded (Round B)

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The devkit importing `autobyteus-server-ts` for `config` (Round B's first design, `DR-002`) | `config` through the engine runner and the third frozen export `configureStandaloneApplication` | `DESIGN.md` rule 9, server `applications.md`, devkit README |
| "A package reload that drops a whole application does not remove its secrets" (Round A's known limit, `autobyteus-37` FU-004) | Secrets of gone applications are removed after every committed transition | author guide, server `applications.md`, `GLOSSARY.md` |
| "Standalone hosts have no way to enter configuration" | `autobyteus-app config` | author guide, devkit README |
| Round B's "Case 37" | Case 39 | `docs/design-cases.md` |

## Delivery Continuation (Round B)

- Result: `Pass`
- Next delivery action: finalize onto `origin/personal` (no release); archive the ticket (all rounds are delivered).
- Notes: the ticket's own earlier documents keep "Case 37" and "NAS-47…NAS-50" as history.
