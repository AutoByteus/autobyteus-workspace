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
