# Design Spec: extensions say which environment they need (autobyteus-94)

## Solution And Approval Basis

- Current solution revision: `SR-003` (after architecture review ARCH-REV-001)
- Approved requirements: SR-003, by the Solution Designer within the direction, user informed (2026-12-26). Supplement: `screens/card-states.png`
- User approval of the design: Not required
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (findings F-1 to F-14)
- Authorities read (2026-12-26): `references/design-principles.md`; the project's `DESIGN.md` (rules 1, 8, 9, 11, 12, 13); `autobyteus-extensions/DESIGN.md`
- Conflicts between project and general principles: none

## Current-State Read

`extension.json` says which `<os>-<cpu>` an extension runs on, and whether it needs the computer itself. The catalog
entry is the same description plus the package's address (F-1). `unavailableReason(entry, host)` is the one rule for
"can it run here" (F-2); its `host` knows the platform and whether the node runs in a container. The card shows a
reason and no Install button for `notAvailableHere`. The kind of desktop is known to nobody but Desktop Control's own
server part, which runs only once installed.

## Task Size And Architectural Risk

- Task size: `Medium`. Server: one new domain file, one new fact reader, seven files with small changes. Web: one new
  function, the card, types, texts. Extensions repository: the checks, one description, documents.
- Architectural risk: `High`. A field is added to the extension contract, which is frozen across versions once released
  (`DESIGN.md` rule 9), and the node's GraphQL list grows. Everything else is bounded: no data, no security boundary, no
  new owner of an existing decision.
- Escalation trigger: a second kind of requirement, a new contract version, or a change to what an installed extension does.

## Data Contract

### 1. `extension.json` and the catalog entry: `requires`

Desktop Control declares:

```json
"requires": {
  "desktop": [
    { "name": "GNOME", "session": "wayland", "minVersion": "48" }
  ]
}
```

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `requires` | Optional. What the computer must have beyond `platforms`. A key other than `desktop`, or a value that is not an object: this AutoByteus does not know what is needed | Extension author | The availability rule |
| `requires.desktop` | Linux only: the desktops it works on, at least one; one that fits is enough. On another system (macOS) it says nothing. The Windows app's node is a Linux node, so it holds there | " | " |
| `name` | Required. The desktop's name as it stands in `XDG_CURRENT_DESKTOP`: `GNOME`, `KDE` | " | " and the card |
| `session` | Optional: `wayland` or `x11`. Absent: any | " | " |
| `minVersion` | Optional: numbers with dots, compared number by number (`48` is met by 48.0 and 50.1). Absent: any | " | " |

A desktop with another key, or a value outside this table, is a form this AutoByteus does not know: it fits nothing.

No contract version: an AutoByteus without the field behaves as before (F-3), and `requires` is read at every
`contractVersion` (DEC-006). What to declare as a requirement: what the user cannot fix with an instruction. A missing
package or a setting stays the extension's own check, which names it (written into `extensions.md`).

### 2. The user's desktop (in memory, not stored)

`UserDesktop = { name: string; version: string | null; session: string | null } | null`: the desktop of the user signed in
on the node's computer, in which the node was started. It is not the **node desktop** (`GLOSSARY.md:265`, the virtual one
in a Docker node) and not the **desktop session** (`GLOSSARY.md:635`, Desktop Control's open session with the portal).

- `null`: not Linux, or `XDG_CURRENT_DESKTOP` is empty: AutoByteus sees no desktop (a server, SSH, the Windows app's node).
- `name`, `version`: `GNOME` and its version when the desktop calls itself GNOME and GNOME Shell answers its version;
  otherwise the first name in `XDG_CURRENT_DESKTOP`, without a version. Other desktops' versions are read when an
  extension needs one (autobyteus-77).
- `session`: `XDG_SESSION_TYPE`.

### 3. GraphQL (`extensions`)

| Field | Meaning | Read by |
| --- | --- | --- |
| `ExtensionItemGql.notAvailableReason` | one more value: `desktop` | Card |
| `ExtensionItemGql.requiredDesktops: [ExtensionDesktopGql!]!` | `{ name, session, minVersion }`, from the installed package, else the catalog entry; empty when it names none | Card |
| `ExtensionListGql.userDesktop: UserDesktopGql` (nullable) | `{ name, version, session }` | Card |

App and node are one release for this API (rule 9): no optional handling in the web app.

### Example per case

| Case | `userDesktop` | `notAvailableReason` |
| --- | --- | --- |
| Fits | `{ "name": "GNOME", "version": "50.1", "session": "wayland" }` | `null` |
| Another desktop | `{ "name": "KDE", "version": null, "session": "wayland" }` | `desktop` |
| Too old | `{ "name": "GNOME", "version": "46.0", "session": "wayland" }` | `desktop` |
| No desktop | `null` | `desktop` |
| The Windows app's node (`linux-x64`, not a container) | `null` | `desktop` |
| In Docker | `null` | `container` |
| `"requires": { "desktop": […], "memoryGb": 8 }` | any | `newerAutoByteus` |
| `"desktop": [GNOME…, { "name": "KDE", "plasma": 6 }]` | KDE / GNOME 50.1 | `newerAutoByteus` / `null` |

### Validation

Run through the real `ExtensionManager` with test-signed catalogs: list, Install and the refusals in 15 cases, plus the
released code with the new entry, plus the reader with the real GNOME 50.1 and 46.0 (`evidence/prototype-results.md`).
Changes it caused: the reader names a desktop GNOME only when GNOME Shell answers; an unknown key beside `desktop`
always means "Needs a newer AutoByteus"; an empty list is an unknown form.

| UC | Step | Reads | Served |
| --- | --- | --- | --- |
| 001-004, 012 | List, Install | Entry `requires`; the user's desktop | Yes |
| 005 | List | `needsThisComputer`, container | Yes, earlier in the rule |
| 006 | Update offer, Update | New entry's `requires` | Yes |
| 007 | Older reader | Known fields | Yes (run) |
| 008 | List | Unknown key or form | Yes |
| 009 | Pack, check | `requires` in both files | Yes |

## Persisted Data

Decision: `Not Affected`. `state.json` does not change. An installed package's `extension.json` without `requires`
reads as "needs nothing".

## Use Cases And Production Paths

| UC | Status | Target path | Spine |
| --- | --- | --- | --- |
| 001-005, 008, 011, 012 | see requirements | Page opens → list → card | DS-001 |
| 002-004, 006, 012 (refusal) | Changed | Install / Update request → rule → refusal | DS-002 |
| 006 (offer) | Changed | List → Update offer of the installed one | DS-001 |
| 007 | Passing through | Older code; nothing to build | - |
| 009 | Changed | Author's checks | DS-003 |
| 010 | Passing through | `notAvailableHere` reaches `extensionKit.ts:20` and `application-required-extension-service.ts:17` as today | DS-001 |

## Spines

- **DS-001 (primary): the list.** `ExtensionCard ← extensionsStore ← GraphQL extensions ← ExtensionManager.list → host() → itemOf → unavailableReason(entry, host)`. Governing owner: `ExtensionManager`. In call order: page → GraphQL → `list` → `host()`, once → for each entry the rule with that host → item with reason and `requiredDesktops`; the list's `userDesktop` is the same host's → the card composes the sentence in the app's language.
- **DS-002 (primary): Install and Update.** `Card or caller → GraphQL mutation → ExtensionManager.install/update → verifiedEntry → host() → unavailableReason → EXTENSION_NOT_AVAILABLE with notAvailableText`, or the installer as today. Governing owner: `ExtensionManager`.
- **DS-003 (primary): the author's checks.** `pack.mjs / check-catalog.mjs → checkDescription → canonicalDescription (package = entry) → packed, listed or refused`. Governing owner: `scripts/lib/extension-package.mjs`.
- **DS-004 (bounded local, attached to DS-001 and DS-002 at `ExtensionManager.host()`): reading the desktop.** `names in XDG_CURRENT_DESKTOP → none: null → GNOME among them: known version, else gnome-shell --version (5 s limit) → UserDesktop`. A version once read is kept for the life of the process. A read that is running is shared by every request that comes meanwhile; a failed one is dropped, so the next request reads again.

## Ownership Map

**`domain/extension-requirements.ts` (new)**
- Decides: which forms of `requires` are known; whether a desktop fits; how versions compare; the English words of the refusal.
- Holds, creates, starts, publishes: none. Used by: DS-001, DS-002 through the availability rule and the description reader.
- Does not own: the order of reasons (`extension-availability.ts`), the node's facts, the card's text (web).

**`services/user-desktop.ts` (new)**
- Decides: what the user's desktop is called, and when GNOME's version is read. Holds: the version once read, or the read that is running.
- Starts: `gnome-shell --version`, at most 5 s. Publishes: none. Used by: DS-004. Does not own: what fits.

**`domain/extension-availability.ts` (modified)**
- Now: order contract → container → platform. After: contract → container → platform → a requirement this AutoByteus
  does not know (`newerAutoByteus`) → desktop (`desktop`, or `newerAutoByteus` when an unknown form is named and no
  known one fits). `ExtensionHost` gains `userDesktop: UserDesktop | null`. `notAvailableText` takes the host instead of the platform.

**`services/extension-manager.ts` (modified)**
- Now: `host()` from two values given at construction. After: `host()` is asynchronous and asks `readUserDesktop`. `list`, `item` and `verifiedEntry` call it
  once each and pass the host on: `itemOf(id, entry, states, host)`, `updateOf(installed, entry, host)`, which stays
  synchronous. The list's `userDesktop` is that host's. `roleUnavailableHere` stays synchronous: it needs only `runsInContainer`.

**`ExtensionCard.vue` (modified)**: shows the sentence for the reason `desktop`; in the Windows app's own window its second half is "This computer runs Windows."; the pill is today's "Not available on this computer".

**`scripts/lib/extension-package.mjs` (modified, extensions repository)**: `requires` in `DESCRIPTION_FIELDS`; strict check of its form.

## Ownership Overlap Check

| Item | Owners | Verdict | Reason |
| --- | --- | --- | --- |
| Can this extension run here? | `extension-availability.ts:25` | One owner | The list, the Update offer and the refusal keep calling it |
| Is it GNOME on Wayland? | New rule; Desktop Control `index.mjs:644` | Separate | The rule reads the catalog entry before Install. The part checks the session it is about to use, with the exact portal interfaces, also after Install, in another session, and on an older AutoByteus without the rule. A higher portal version changes only the part; a wording of the entry changes only the entry. Supporting KDE changes both, which the extensions README will say |
| Form of `requires` | Node's reader (tolerant); `checkDescription` (strict) | Separate, as for every field | The reader must accept what comes later; the check must refuse a typing error now |
| The sentence | Server refusal (English); card (app's language) | Separate, as for the other reasons | `extension-availability.ts:35`, `extensions.ts` texts: the refusal reaches callers without a language |

| The words | `GLOSSARY.md`: node desktop, desktop session; the new "user's desktop" | One word each | The type, the file, GraphQL and the glossary say "user's desktop"; the contract's `requires.desktop` stays |

Search for existing holders: `XDG_`, `gnome-shell`, `os-release`, "desktop session" in both sources: none (F-10).

## Interfaces

```ts
// domain/extension-requirements.ts
export type DesktopRequirement = Readonly<{ name: string; session: "wayland" | "x11" | null; minVersion: string | null }>;
export type UserDesktop = Readonly<{ name: string; version: string | null; session: string | null }>;
/** `unknownDesktop`: a desktop is named in a form this AutoByteus does not know; `unknown`: something else is needed that it does not know. */
export type ExtensionRequirements = Readonly<{ desktops: readonly DesktopRequirement[]; unknownDesktop: boolean; unknown: boolean }>;
export const readRequirements: (value: unknown) => ExtensionRequirements | null;      // null: the field is absent
export const unmetRequirement: (requires: ExtensionRequirements, host: { platform: string; userDesktop: UserDesktop | null }) => "newerAutoByteus" | "desktop" | null;
export const desktopRequirementText: (requires: ExtensionRequirements, userDesktop: UserDesktop | null) => string;

// services/user-desktop.ts
export const userDesktopReader: (platform: string, env: NodeJS.ProcessEnv, gnomeShellVersion?: () => Promise<string | null>) => () => Promise<UserDesktop | null>;
```

`composeExtensions` and `ExtensionManagerDependencies` take `readUserDesktop: () => Promise<UserDesktop | null>`,
**required** (Principle 13): a forgotten one must not read as "no desktop". `composeNodeExtensions` gives
`userDesktopReader(thisPlatform(), process.env)`. The tests' calls of `composeExtensions` pass one; the shared test
helper gives `async () => null`.

Refusal text: `Desktop Control works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.`

## Dependencies

| From | To | Used by | |
| --- | --- | --- | --- |
| `extension-description.ts` | `extension-requirements.ts` | Reading, comparing | Allowed |
| `extension-availability.ts` | `extension-requirements.ts` | DS-001, DS-002 | Allowed |
| `extension-item.ts` | `extension-requirements.ts` (types) | DS-001 | Allowed |
| `extension-manager.ts` | `UserDesktop` type from `extension-requirements.ts`; the reader passed in | DS-004 | Allowed |
| `services/user-desktop.ts` | `extension-requirements.ts` (type) | DS-004 | Allowed |
| `extensions-composition.ts` | `services/user-desktop.ts` | Construction | Allowed |
| `extensions-composition.ts` | `extension-requirements.ts` (type `UserDesktop`) | The type of its input `readUserDesktop` | Allowed |
| `domain/*` | `services/*`, `process.env`, `child_process` | - | Forbidden |
| Web card | A rule of its own whether a desktop fits | - | Forbidden: it reads the reason |

## Change Inventory

AutoByteus (`autobyteus-server-ts/`):

| File | Change |
| --- | --- |
| `src/extensions/domain/extension-requirements.ts` | Add |
| `src/extensions/services/user-desktop.ts` | Add |
| `src/extensions/domain/extension-description.ts` | Modify: `requires` in the type, the reader and `describesSameExtension` |
| `src/extensions/domain/extension-availability.ts` | Modify: as above |
| `src/extensions/domain/extension-item.ts` | Modify: reason `desktop`, `requiredDesktops`, list `userDesktop` |
| `src/extensions/services/extension-manager.ts` | Modify: `readUserDesktop`; the host read once per request and passed on. It must not grow: 536 lines already |
| `src/compositions/extensions-composition.ts` | Modify: pass the reader |
| `src/api/graphql/types/extensions.ts` | Modify: contract 3 |
| `docker/wsl/check-archive.sh` | Modify: its entry gets `requires: null`, its host `userDesktop: null`; and a second check: an entry that needs GNOME (read with `readExtensionCatalogEntry`) gives `desktop` for this node (AC-013). No type check sees this script, and it runs only in the release build |
| `docs/modules/extensions.md` | Modify: part 1 (field, what belongs in it, why no version), the GraphQL row |
| `src/computers/computer-engine-role.ts:41`, `src/application-platform/required-extensions/…:17` | Keep: the Computer Engine names no desktop; every other reason is already `notAvailable` |
| Tests | `extension-requirements.test.ts` and `user-desktop.test.ts` new (the reads counted with a stand-in that takes 30 ms: several entries and requests at once start one program; a failed read is tried again); availability, manager and signed-catalog tests extended |

AutoByteus (`autobyteus-web/`):

| File | Change |
| --- | --- |
| `utils/extensionDesktopText.ts` | Add: composes the sentence from the required desktops, the user's desktop, whether this is the Windows app's own window, and the texts |
| `components/settings/extensions/ExtensionCard.vue` | Modify: props `userDesktop` and `onWindows`; the reason `desktop` |
| `components/settings/ExtensionsManager.vue` | Modify: passes the list's `userDesktop` and its `windowNode.isWindowsOwnWindow` to both card lists; the fallback item gets `requiredDesktops: []` |
| `types/extensions.ts`, `graphql/queries/extensionsQueries.ts`, `generated/graphql.ts` | Modify (the last by codegen) |
| `localization/messages/{en,zh-CN}/extensions.ts` | Modify: the texts in the requirements |
| `docs/settings.md` | Modify: one line on the card |
| `utils/extensionKit.ts` | Keep |

Repository root: `GLOSSARY.md`, Modify: beside Desktop Control, "**User's desktop:** the desktop of the user signed in on
the node's computer, in which the node was started: its name, version and session type (`UserDesktop`). A node on a
server, started over SSH or in the Windows app has none. Not the **node desktop**, not a **desktop session**."

`autobyteus-extensions` (own worktree `../autobyteus-worktrees/autobyteus-94-extension-environment-extensions`, branch
`codex/autobyteus-94-extension-environment` off `origin/main`):

| File | Change |
| --- | --- |
| `scripts/lib/extension-package.mjs` | Modify: `requires` in `DESCRIPTION_FIELDS` and `checkDescription` (only `desktop`; not empty; only the three keys; their forms) |
| `tests/pack-and-catalog.test.mjs` | Modify: right and wrong forms; package and entry differing only in `requires` |
| `desktop-control/extension.json` | Modify: `requires`, version `2.0.1`. `contractVersion` stays 8. Server part, page, skill: Keep |
| `README.md` | Modify: Desktop Control's row and section, the release order for 2.0.1; what the part checks and what is declared change together |
| `catalog.json` | Modify only after the package is released (delivery) |

Removal: nothing is replaced. No dead code found in the touched files. Compatibility paths: none.

## Web Text

Texts are parts, so that every combination reads right: `{{name}} {{version}} or newer`, `{{desktop}} with {{session}}`,
several joined by `Intl.ListFormat(locale, { type: 'disjunction' })`, then `Works on {{desktops}}.` and one of `This
computer runs {{desktop}}.`, `This computer runs Windows.` (no desktop seen, the Windows app's own window) or
`AutoByteus does not see a desktop here.` Chinese puts the session first: `使用 {{session}}
的 {{desktop}}`. Sessions are shown as `Wayland` and `X11`; another value of `XDG_SESSION_TYPE` is left out.

## Task Design Health Assessment

- Posture: `Feature`. Design issue found: No. Root cause classification: `No Design Issue Found`. Refactor now: No.
- Why: one rule with a typed `host` already owns the decision; it gets one more fact. A new file holds the requirement
  because `extension-description.ts` reads fields and should not also compare versions.
- Triggers fired: Data contract (3; validated), Several kinds (1: desktops, no desktop, container, macOS, the Windows app's node, each run),
  Ownership overlap (10; table above), Derived data (14: `describesSameExtension` and `canonicalDescription` compare the field).
- Deviations: none. Alternatives rejected: a new contract version (DEC-006); values in `platforms` such as
  `linux-x64-gnome` (older readers would refuse Desktop Control everywhere, and versions do not fit in); an extension's
  own check program run before Install (runs downloaded code to decide whether it may be installed); declaring the
  portal's version (true, but no user can act on it).

## Change Scope

- In scope: UC-002, 003, 004, 006, 008, 009, 012 and the files above.
- Left alone: `platforms`, `needsThisComputer`, `needsHostNetwork`; what an installed extension shows; Desktop Control's
  behavior; `SUPPORTED_CONTRACT_VERSIONS`.
- Follow-ups: none.

## Change Sequence

1. Server domain, reader, manager, GraphQL, with tests. 2. Codegen, web, texts, tests. 3. Documents. 4. The extensions
repository's checks and Desktop Control 2.0.1. 5. Validation with a test-signed catalog holding the 2.0.1 package.
6. Before merging: fetch `origin/personal`, keep the Mac's contract changes. 7. Release: AutoByteus beta → package
`desktop-control-v2.0.1` → catalog.

## Tradeoffs And Risks

- Fedora 41 with updates (GNOME 47) is refused although it would work (DEC-002). It can be allowed later by a new entry.
- A node started over SSH on a GNOME computer says that AutoByteus sees no desktop. That is right: Desktop Control could not work from there either.
- `gnome-shell --version` could stop working in a later GNOME: Desktop Control would be refused there. It has answered in this form in 46 and 50.

## Design Walk

| Walk | Result | What changed |
| --- | --- | --- |
| UC-001 to 005, 008, 011 through DS-001 | Fixed | The prototype named Budgie "GNOME"; the reader now asks GNOME Shell |
| UC-002 to 004 through DS-002 | Pass | - |
| UC-012 through DS-001, DS-002 | Fixed (AR-001) | First walked as "Windows = as today"; the Windows app's node is `linux-x64` without desktop variables and reaches the desktop rule |
| QR-001 through DS-001, DS-004 | Fixed (AR-003) | The host was asked for each entry, 7 programs at once; now once per request, and a running read is shared |
| Callers of the rule, scripts included | Fixed (AR-004) | `git grep` over `.sh`, `.mjs` and `.cjs` too: `check-archive.sh` is the only one outside TypeScript |
| UC-006 | Pass | Installed: `itemOf` does not ask the rule except for the Update; `updateOf` gives `none` |
| UC-007 | Pass | Run with the released code |
| UC-009 | Fixed | `canonicalDescription` ignores unknown fields, so `requires` joins `DESCRIPTION_FIELDS` |
| UC-010 | Pass | Both readers treat a new reason as "not available" |
| Dependencies | Pass | Each is used by a spine step; `domain/` reads no environment |
| Overlap check | Pass | One pass, nothing unresolved |

## Guidance For Implementation And Validation

- `evidence/prototype/*.txt` is a sketch from before the review: it reads the desktop for each entry and uses the old name. Write the target from this spec.
- Rule 12 applies: the web gate reads generated GraphQL types; run codegen through its own script.
- Validate on a built server with the test catalog tools (`TESTING.md`, "A node that reads a signed list"). An isolated
  instance has no `XDG_*` desktop variables: set `XDG_CURRENT_DESKTOP` and `XDG_SESSION_TYPE` in `extraEnvironment`.
- For the real GNOME: run the built server in the `desktop-control-live` container (GNOME 50) and in an Ubuntu 24.04
  container with `gnome-shell` installed (GNOME 46). The Windows node's facts: `/.dockerenv` deleted, no `XDG_*`. Delete `/.dockerenv` in those test containers first, otherwise the
  answer is `container`.
- Never run Desktop Control's program or its test helpers on the user's desktop, and leave his node on port 29695 alone.
