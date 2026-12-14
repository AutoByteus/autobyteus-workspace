# Round 11 · Docs sync · autobyteus-98 (autobyteus-106)

## DR-002 · 2026-12-14 UTC · Docs synchronized, unchanged by finalization

DEC-005 authorizes finalization only. No product or document change and no base movement since DR-001: `origin/personal` was `f8e276e709` at every fetch up to the push. The merge `2ad3fbc71b` carries the same tree as the ticket commit `5782b1d652`. No long-lived document changed in this round.

---

## DR-001 · 2026-12-14 UTC · Docs synchronized (no long-lived document changes)

## Scope

- Ticket: autobyteus-106, Task 98 Round 11, `module-dependency-r11-node-visibility-settings` (the server's node visibility stops importing the settings service). Small / Low, direct route plus the user's standing review rule (DEC-004): architecture review [ARCH-REV-001](design-review-report.md) Pass 10.0, code review [CRR-001](code-review-report.md) Pass 10/10 with no findings, validation [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.7%.
- Trigger: API/E2E result for the validated product commit `7e539c2497a35d77621f97bcebb1eb90098c54c0` (the code review's commit; its product tree equals the implementer's `e846f0ec03`), reports in `c2c44185eb` and `f2a903e441` (documents only): the ticket head `f2a903e44151381e12c3c173e44a07a84fd984a7`.
- Bootstrap base: `origin/personal` `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2`. Latest base fetched at the start of this delivery (21:42 UTC): `f8e276e709439c885f872b2fcf18a45f722b85bb` (the merge of ticket `anthropic-thinking-prefix-binding`), which API/E2E had also reported.
- Integration: merge of the base into the ticket branch, merge commit `2328c984d2264145ce30852b7c7c8978bda1f3d8` (parents `f2a903e441` and `f8e276e709`), clean, no conflict. Post-integration verification, planned before any check in [delivery-coverage-investigation.md](delivery-coverage-investigation.md): [DR-001 integration evidence](evidence/DR-001-integration.log).

## Why Docs Were Reviewed

`autobyteus-server-ts/src/private-network/node-visibility.ts` no longer imports `ServerSettingsService` from `../services/server-settings-service.js`. `NodeVisibility`'s `settings` input is now a local type that lists the two calls the class makes, `getBooleanSetting(key: string): boolean | null` and `setBooleanSetting(key: string, enabled: boolean): void`; the settings service still satisfies it, and the composition that builds `NodeVisibility` (`private-network-composition.ts:142`) and the settings service are unchanged. Behavior, keys, stored values and the GraphQL contract are unchanged: the full server build's 2,378 `.js` files are byte-identical to the base's emit and only `node-visibility.d.ts` differs (API-09b). The change removes the reciprocal pair `private-network <-> services` at depths 1, 2 and 3. The design (SR-002) said no long-lived document needs a change; delivery checked that against the integrated tree.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/private_network.md` | Names `NodeVisibility` (row `:30`) and the GraphQL `nodeVisibility` / `setNodeVisibility` (row `:59`) | No change | Both rows describe the two owner switches, their off-by-default state, the stored key names and the `LOCAL_NETWORK_NOT_ALLOWED` refusal. None of that moved (the J1 to J11 journey over a built server and PN-03 over two real servers prove it, API-11 and API-10). The document does not describe the type of the settings input. |
| `GLOSSARY.md` (entry "Visible on my private network / Visible on my local network", `:90`-`:94`) | Names the two stored keys `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE` | No change | Still true. The base's own ticket added a "Pinned media" entry in the Memory section and changed the "Memory" entry on the integrated base; that is another ticket's text and not related to this change. Blob `875afa5f2c7a` on the merge. |
| Every `*.md` outside `tickets/` (`git grep` over `private-network <-> services`, the cycle pair, `ServerSettingsService` next to visibility or private-network terms, and the module-cycle totals 91 / 226 / 260) | Find any document that states the removed dependency or the old pair counts | No change | No long-lived document names the pair or the totals. The module-cycle tool prints its counts at run time and no guide pins them. |
| `DESIGN.md` | Folder and dependency rules | No change | The change applies the rule the module-cycle check guards (a feature folder and a service folder do not depend on each other); no folder rule is added or changed. Blob `d142f0abb7b7`, the same as on the old base. |
| `TEST-CATALOG.md` | The ticket adds four test cases, no test file | No change | `autobyteus-server-ts/tests/unit/private-network/node-info.test.ts` already sits in a folder the catalog covers; `pnpm check:test-catalog` passes on the merge (3,614 files, 65 groups; the base's own ticket added the other files). Blob `511d94380e05`. |
| `TESTING.md` | Rerun by impact; both typechecks; the module-cycle gate; `test:integration:prepare` | No change | Followed as written. The ticket's reports record no command that stopped working: API/E2E's three sandbox stumbles (a capability variant, a missing `test:integration:prepare` that TESTING.md already names at `:40`, `:70` and `:469`, offline corepack) were its own setup, not guide errors. Blob `298591eb8d7f`. |
| `RELEASE.md` | Finalization and release rules | No change | Followed as is: no release, publish, version change or tag (DEC-001, DEC-005, Task 106). Blob `5c1795228add`. |

## Docs Updated

None.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| `NodeVisibility` states the settings it uses | The class asks its caller for a type that lists only the two calls it makes (the settings service satisfies it), so `private-network/` does not import `services/`. The two stored key names stay exported from `node-visibility.ts`, and the settings service (`server-settings-service.ts:12`) imports them from there, so the only direction left is `services` to `private-network`. The change removes `private-network <-> services` at depths 1, 2 and 3 (server `src` goes from 83/673/77 to 83/672/76, from 306/1944/114 to 306/1943/113 and from 397/2485/134 to 397/2484/133 modules, edges and reciprocal pairs; repository totals 91 / 226 / 260 to 90 / 225 / 259) | [design-spec.md](design-spec.md) (DEC-002), [investigation-notes.md](investigation-notes.md) | None: the source, its folder layout and the guarded module-cycle check carry it; no guide rule is added |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `import type { ServerSettingsService } from "../services/server-settings-service.js"` and the `settings: ServerSettingsService` input of `NodeVisibility` | A local `VisibilitySettings` type (`getBooleanSetting`, `setBooleanSetting`) in `node-visibility.ts`; the composition passes the same settings service | The source (`node-visibility.ts:16-19`) and the built `dist/private-network/node-visibility.d.ts` (the only emitted file that differs from the base, API-09b) |

## No-Impact Decision

Used. No long-lived document needs a change, because none describes the type of `NodeVisibility`'s settings input, the removed import or the module-cycle pair, and the documents that name `NodeVisibility` and its two keys describe behavior and stored values that did not move.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize under DEC-005 (archive, `--no-ff` merge, push to `personal`, checkout update, cleanup). No release, publish, version change or tag. No SDK dry run: the ticket touches no SDK package, so RELEASE.md's dry run and the SDK workflow's path filter do not apply.
- Notes: two follow-ups in [follow-ups.md](follow-ups.md), neither a docs matter: FU-001 (the two NAS-08 resolver tests fail in any container on the base too; Task autobyteus-16 covers it) and FU-002 (the two stored key names are pinned by no durable test; not urgent).
