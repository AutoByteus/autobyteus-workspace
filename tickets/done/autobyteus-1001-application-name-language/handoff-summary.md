# Handoff Summary: autobyteus-1001, An application's name in the user's language

## What is delivered

`application.json` may carry `translations` (name and description by language tag). The devkit and the node refuse a wrong
declaration, `release` copies it into the listing entry, and AutoByteus shows the application's name in its own language
on desktop and phone, changing it at once when the language is switched. An application's own page still gets the
manifest's name.

**Nothing looks different until an application declares translations.** This ticket adds none to any application.

## What an application must do

1. Add `translations` to `application.json`, for example `"translations": { "zh-CN": { "name": "…", "description": "…" } }`.
   AutoByteus's Chinese is exactly `zh-CN`.
2. Require an AutoByteus and an Application SDK that have the feature. Neither is released yet: it is the first AutoByteus
   release after `v1.5.22-beta.5` and the first Application SDK release after `0.9.1`. An older one refuses the package.

## Release

Not made (the user's word is needed). A release is available, in this order: an AutoByteus beta, then an Application SDK
release, then each application adds its texts and is released again (a listed one also updates its listing entry).
`release-notes.md` is ready.

## Integration

| Step | Commit |
| --- | --- |
| Reviewed and validated head | `e19e898e92`, rebuilt as `d4abed4f72` (same tree `beb268ce52`) |
| Base merged: `f547dadce7` (autobyteus-996, beta.5) | `2bbc8fdb31`; conflicts in the phone probe's case list (both kept) and `docs/design-cases.md` (this ticket's case is now 93) |
| Base merged: `7abdcc0a10` (SDK 0.9.1, 996 records) | `99dbf87a91`; no conflict |

The rerun results are in `evidence/DEL-02-integrated-checks.txt`.

## Commit IDs changed at delivery

Four unpushed commits of the architecture and code review carried the computer's host name as their author address. The
repository is public, so delivery rebuilt the 23 ticket commits before the first push, with the same trees and dates and
role addresses for those four (each message also gained a trailing blank line). Earlier reports cite the old IDs:

| Cited in earlier reports | On the branch now |
| --- | --- |
| `4366bc76a9` | `ad981db389` |
| `cb7e231503` | `fc7fd28f07` |
| `66bd842686` | `56caccd0bf` |
| `df4dd6b941` | `c33e358cc8` |
| `0dbf7a05df` | `e1d8198ded` |
| `86cc9c0b53` | `91ba7c2198` |
| `b817f8569e` | `891d730e7f` |
| `fa5ab5dd72` | `c0f5a45901` |
| `cbdb48faef` | `685f0e8884` |
| `1a9e1d8301` | `d4053adfaf` |
| `b0404a0b01` | `3c69ff3dbb` |
| `848deb4e13` | `0ca7ddd829` |
| `afb0fb37ef` | `c294477e65` |
| `47e49d576b` | `abf33961f9` |
| `e19e898e92` | `d4abed4f72` |

## Not tested

The Electron window itself, the real computer engine, a physical phone, and Windows or Linux. A window and a node on
different versions were not run.

## Where it is

Merged into `origin/personal` as `5cb1e0a5ed`. The ticket worktree and branches are removed. Not released.

## Follow-ups (`follow-ups.md`)

| ID | Short | Urgent | Sent |
| --- | --- | --- | --- |
| FU-001 | English words around the name in an agent's or team's owner line | No | With this result |
| FU-002 | The application listing probe fails at P08, also on the base | Yes | Already sent |
| FU-003 | Phone case MSP-986-9 fails after the earlier cases, also on the base | Yes | Already sent |
| FU-004 | The web typecheck is at its heap limit | No | With this result |
