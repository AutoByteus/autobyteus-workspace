# Docs sync · server-typecheck-frontend-sdk

## DR-002 · 2026-12-14 UTC · Docs synchronized, unchanged by finalization

DEC-005 authorizes finalization only. No product or document change and no base movement since DR-001: `origin/personal` was `b8485fcf1b` at every fetch up to the push. The merge `64f033a60d` carries the same tree as the ticket commit.

---

## DR-001 · 2026-12-14 UTC · Docs synchronized

## Scope

- Ticket: `server-typecheck-frontend-sdk`, urgent FU-001 of autobyteus-98 Rounds 2 to 4. Small / Low, direct route plus the user's standing review rule (DEC-004): ARCH-REV-001 Pass 10.0, [CRR-001](code-review-report.md) Pass 9.5/10, [API-REV-001](api-e2e-execution-coverage-report.md) Pass 95.2%.
- Base reference: `origin/personal` `b8485fcf1bd67ed3160addd48419ec5e629d9bc2`, equal to the merge-base. Ticket HEAD `53968d28bebda27e64d1a35f52284c753af8c6ae`.
- Verification reference: [DR-001 integration evidence](evidence/DR-001-integration.log), planned in [delivery-coverage-investigation.md](delivery-coverage-investigation.md).

## Why Docs Were Updated

The server type gate used to read the frontend SDK from its build output, so a clean tree failed the gate until someone built the SDK. The tests project now reads the SDK from its source. A reader who runs or changes the gate needs to know that; TESTING.md's "Server typecheck" row is where they look.

## Long-Lived Docs Reviewed

| Doc | Why reviewed | Result | Notes |
| --- | --- | --- | --- |
| `TESTING.md` line 41, "Server typecheck" row | The gate's own description | Updated by implementation (13bcadd85f), verified here | One sentence: "The tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build." It states what the gate reads without naming the config file, as the design asked. |
| `autobyteus-server-ts/tsconfig.tests.json` comment | The second text that describes the resolution (REQ-004) | Corrected by delivery (53968d28be) | See below. |
| `DESIGN.md` | Rules 5, 11 and 12 govern this change | No change | The design applied rule 5 (remove the dependency on a build output) and answered rule 12's obligations (what the gate reads, the fresh-start proof, whether the build-only release run applies: it does not, because no release path runs this gate). The architecture reviewer's wording suggestion for rule 12 is FU-001, owned by the Solution Designer, not made here. |
| `RELEASE.md` | Finalization and release rules | No change | Followed as is; blob `112ef4dea759` on the base and on HEAD. No release path runs the server typecheck, so nothing in it changes. |
| `TEST-CATALOG.md` | The catalog the base introduced | No change | No test file added, moved or removed; `pnpm check:test-catalog` passes (3,574 files, 65 groups). |
| `AGENTS.md`, server docs under `autobyteus-server-ts/docs/` | May tell readers to build the SDK before the typecheck | No change | Searched TESTING.md, DESIGN.md, RELEASE.md, AGENTS.md and the server docs for advice to build the frontend SDK before the server typecheck: none remains. `TESTING.md:41` is the only text that mentions the SDK in a typecheck context. |

## Docs Updated

| Doc | Type | What changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` line 41 | One sentence added to a table cell | The tests project reads the frontend SDK from source; no SDK build needed | REQ-004 |
| `autobyteus-server-ts/tsconfig.tests.json` comment | Comment corrected by delivery | Three lines replaced, see below | CR-001 |

### CR-001 resolved by delivery

The code review (CRR-001, Low, optional before merge, marked implementation-owned) found that the comment above `paths` said "the server does not depend on it or build it, and the one test that reaches it compiles it from source", and that neither reason is accurate: the server's integration prerequisites do build the SDK (only this gate's prepare does not), and four integration tests, not one, reach the SDK's source by relative path. Delivery fixed it as a documentation correction, using the reviewer's suggested wording unchanged, so the ticket does not need another implementation round for a few comment lines:

> The frontend SDK is the exception: the server does not depend on it and this gate's prepare does not build it (only the integration prerequisites do). The tests that reach it already compile its source, so its public entries resolve to src here and the gate needs no SDK build.

Facts checked before the edit: the server `package.json` has no frontend-SDK dependency; `scripts/integration-test-prerequisites.mjs` builds the SDK; `prepare:source` is `prepare:shared` (core, SDK contracts, backend SDK) plus `prisma generate`; four integration tests import the SDK source by relative path.

Why this is safe: the edit touches comment lines only (+3, -2). The parsed config (read with TypeScript 5.9.3) is identical before and after (hash `b61646ec70e24cbc`), so API/E2E's results hold by construction. Delivery also reran the real gate and the scope oracle on `53968d28be` (the two cases API/E2E named), and both pass. This is recorded openly in the handoff so the code reviewer and the implementation engineer know their item was closed by delivery, and the Solution Designer can see it.

## Durable Design / Runtime Knowledge Promoted

| Topic | What future readers need | Source artifact | Target doc |
| --- | --- | --- | --- |
| The server tests project reads the frontend SDK from source | The result of the gate does not depend on the SDK's build output; a stale or missing `dist` cannot give a false pass or a false fail | [design-spec.md](design-spec.md), API-02b, API-06 | TESTING.md line 41 |

## Latent Items Recorded, Not Docs Changes

- `/computer-screen` entry: its source imports `@novnc/novnc`, which has no type declarations here, so a server test that ever reached that entry would add a TS7016 (shown by the API-07 probe with a temporary file). No server test reaches it today, so the baseline is unaffected (848 in 275 files, unchanged).
- A new SDK entry added later without a `paths` line fails visibly only on a tree where the SDK `dist` is absent (design R1, accepted by the architecture review; API/E2E risk 1). The design spec records it; no document names a check for it.
- [FU-001](follow-ups.md) (DESIGN.md rule 12 wording: the build-only release run applies only where a release path executes the changed gate or build step) is a design-rule clarification the Solution Designer owns. Delivery did not edit DESIGN.md.

## Removed / Replaced Components Recorded

None. Nothing was removed; the tests project gained one `paths` block.

## No-Impact Decision

Not used: TESTING.md and one config comment changed.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize under DEC-005 (archive, `--no-ff` merge, push to `personal`, checkout update, cleanup). No release.
