# Docs Sync Report: autobyteus-27

## Scope

- Ticket: autobyteus-27 / Mac -800, Computer Engine on Linux x64 hosts. Medium / High, reviewed route.
- Trigger: code reviewer CRR-009 Pass after API-REV-002.
- Bootstrap base reference: `origin/personal` (last integrated before validation: `0de9c32a7c`).
- Integrated base reference used for docs sync: `origin/personal` `5b7bc71aea`, ticket merge `f5f9e4695e`.
- Post-integration verification reference: [release-deployment-report.md](release-deployment-report.md#initial-delivery-integration-refresh).

## Why Docs Were Updated

- Summary: two module docs did not yet describe the SR-036/037 pairing behavior.
- Why this should live in long-lived project docs: they state who may learn why a pairing failed (a security boundary) and how computer creation retries.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | Pairing answer and error details changed | Updated | |
| `autobyteus-server-ts/docs/modules/computers.md` | Pairing retry; Linux engine behavior | Updated | Linux content was already written by implementation. |
| `autobyteus-server-ts/docs/modules/extensions.md` | Computer Engine package on Linux | No change | Already updated by implementation; matches. |
| `docs/design-cases.md` | Lessons from this ticket | No change | Already updated by implementation and review. |
| `autobyteus-extensions`: `README.md` | Package setup on Linux | No change | Already covers Linux x64 (E `b837020e3c`). |
| `DESIGN.md`, `TESTING.md`, `TEST-CATALOG.md`, `RELEASE.md` | Required review | No change | Nothing in them becomes false. Requirements also forbid editing DESIGN, TESTING and RELEASE without the founder's yes. `check:test-catalog` passes. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `remote_collaboration.md` | Behavior | `refusedCode` and `addresses` on `PEER_PAIRING_REFUSED`; per-address reasons only for a grant holder; the request-ID form keeps a fixed message | `peer-pairing.ts`, CR27-003 |
| `computers.md` | Behavior | Pairing retries `PAIR_ADDRESS_UNREACHABLE`: up to 3 attempts, 2 s apart, same grant | `computer-pairing.ts`, SR-036 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Who sees pairing failure reasons | `pair` needs no credential, so reasons go only to a grant holder | design-spec.md SR-037, code-review-report.md | `remote_collaboration.md` |
| Computer pairing retry | One miss by a new computer is tolerated; other refusals are not retried | design-spec.md SR-036 | `computers.md` |

## Removed / Replaced Components Recorded

None.

## DR-002: base `81bc988980`, merge `65525fdc41`

- Result: `No impact`. The DR-001 updates above stand.
- The new base brings other tickets' docs (native agent memory and pinned media, a `GLOSSARY.md` entry, a server module cleanup). It changes none of the pairing, computer or extension behavior, and no file was changed by both sides.
- The API-REV-003 round added tests and records only; no product behavior changed since DR-001.
- `GLOSSARY.md`, not listed in DR-001, was also checked: its Computer and Computer Engine entries name no host platform and stay accurate on Linux.

## DR-003: base `6e736a7a8a`, merge `a853e7a533`

- Result: `No impact`. The new base is two test files and the `1.5.17-beta.6` version bump.
- No product change in the ticket since DR-002; the records since then are decisions (DEC-040 to DEC-042) and evidence wording.

## Delivery Continuation

- Result: `Pass` for docs sync.
- Next delivery action: finalization, see [release-deployment-report.md](release-deployment-report.md#repository-finalization).
