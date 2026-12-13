# Design Spec: autobyteus-816

## Solution And Approval Basis

- Current solution revision ID: `SR-009a` (ARCH-REV-006: AR-005 direction of a listed entry; L-5). `SR-009` is one consolidated design for everything in this ticket. It replaces the SR-001…SR-008i amendments; their history is in `solution-revision-record.md`, and the last amended text is kept in git at `c4c91874cd`.
- Founder's direction for SR-009 (2026-12-13): "The UI change are in these tickets … We should use correct UI … Do proper design and send to architecture review … It's not for follow up ticket … We need to implement correctly in this ticket."
- Requirements: `requirements-doc.md` at SR-009a. They are approved within the direction, with the founder informed. The UI was approved through `ui-consistency-checklist.md` on the founder's standing word: "if everything is consistent, then it's approved automatically".
- UI authority: the Product Team's approved package `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/refused-app-look-816/`, at `autobyteus-web-design` `personal` @ `d2386979`. It contains:
  - `ui-ux-spec.md`: exact classes, states (a)–(h) and (e1)–(e5), contrast;
  - `visual-references/VIS-001…029`: VIS-002 is the grid, VIS-021 the phone, VIS-022 the Available card, VIS-023…029 the popovers and Settings → Updates;
  - the reference components `components/applications/ApplicationUnavailableCard.vue` and `components/mobile/applications/MobileUnavailableApplicationRow.vue`.
  This spec owns the behavior and the contracts. The UI package owns the look. Where the two differ, this spec wins on behavior, the UI package wins on styling, and the difference is a design question back to the Solution Designer.
- Authorities read:
  - design-principles.md;
  - AutoByteus DESIGN.md and `docs/design-cases.md` (Case 45);
  - TESTING.md;
  - Proofline RELEASE.md, DESIGN.md and TESTING.md;
  - the listing repository's `scripts/check-listing.mjs`.
- Evidence: `investigation-notes.md` E-1..E-19.
- Workspaces:
  - AutoByteus `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-installed-apps-contract-cut`, branch `codex/autobyteus-816-installed-apps-contract-cut`, base `origin/personal` `fea66302fa`.
  - Proofline `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-proofline`, branch `codex/autobyteus-816-contract-7`.
  - Listing repository `AutoByteus/autobyteus-applications`: a PR at release time.

## Task Size And Architectural Risk

- `task_size`: **Medium**. The changes are spread across the server (diagnostics, one read, the listing reader, one mutation), the web (one card, one phone row, the store, the page) and two other repositories (Proofline, the listing). All stay within existing owners.
- `architectural_risk`: **High**, for four reasons:
  - it adds a new GraphQL read and a new owner mutation;
  - Reinstall rides the data-keeping update path;
  - it adds an optional field to the signed listing format;
  - it ends in releases.
- Escalation trigger. Return to design if any of these happens:
  - an update, reinstall or reload over a refused package loses data, settings or keys;
  - the listing checker or signer refuses the new field;
  - Proofline needs code changes beyond the version and contract bump.

## Data Contracts

### A. Refusal kind on a catalog diagnostic (server, internal)

`ApplicationCatalogDiagnostic` (`application-bundles/domain/application-catalog-snapshot.ts`) gains:

| Field | Type | Meaning |
| --- | --- | --- |
| `refusal` | `"MADE_FOR_OLDER_AUTOBYTEUS" \| "NEEDS_NEWER_AUTOBYTEUS" \| "INVALID"` | Why the node refused the app |
| `name` | `string \| null` | The manifest's `name`, when `application.json` parses as JSON and has a non-empty string `name` |

- `ApplicationManifestParseError` gains an optional `refusal`. The parser sets it only for a contract mismatch: `manifestVersion` and `ui.frontendSdkContractVersion`, and the backend definition and bundle contract checks in `parseApplicationBackendManifest`.
- It compares numbers: declared below the host's is `MADE_FOR_OLDER_AUTOBYTEUS`; above is `NEEDS_NEWER_AUTOBYTEUS`.
- Anything else, including a non-numeric version, is `INVALID`.

### B. `UnavailableApplication` (GraphQL read; desktop and phone)

```graphql
enum ApplicationRefusal { MADE_FOR_OLDER_AUTOBYTEUS NEEDS_NEWER_AUTOBYTEUS INVALID }
type UnavailableApplication {
  applicationId: String!        # the canonical id the app would have
  packageId: String!
  name: String!                 # listing record name > manifest name > local application id
  installedVersion: String      # the LISTING record's version; null for file, folder and built-in
  sourceKind: ApplicationPackageSourceKind!   # existing enum: BUILT_IN | LOCAL_PATH | LISTING | FILE
  removable: Boolean!           # the registry entry's isRemovable
  listingId: String             # LISTING only
  fileName: String              # FILE only
  refusal: ApplicationRefusal!
  detail: String                # the node's message; owner requests only, else null
}
extend type Query { listUnavailableApplications: [UnavailableApplication!]! }
```

- Access is the same as `listApplications`, so the phone can read it. `detail` is null without the owner credential, through a non-throwing owner check beside `requireOwner` (`api/graphql/owner-access.ts`).
- The identifiers are exactly those `listApplications` already gives every caller: one identity per app, and no new exposure (DI-001). The existing path-in-ID exposure is FU-003.
- The list has one entry per refused application, sorted by name. Nothing persisted changes.
- There is **no `availableVersion` field.** Nothing shows it: the desktop reads versions from the owner-only listing view, and the phone shows no version.
- The server builds it as follows. `ApplicationResolver.listUnavailableApplications` calls `ApplicationBundleService.listUnavailableApplications()`. For each catalog diagnostic, that service takes the registry snapshot entry of its package (`getRegistrySnapshot()`: `sourceKind`, `source`, `displayName`, `isRemovable`, already classified by `mapPackageRecordEntry` / `mapBuiltInPackageEntry`), plus the record's `version` for `LISTING` (`findPackageRecord`). A root from `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` without a record is `LOCAL_PATH`.

### C. Listing entry: optional `minimumAutoByteus` (signed listing format, additive)

- An entry may carry `minimumAutoByteus`, the oldest AutoByteus release that runs it, for example `"1.5.16-beta.9"`. It must match `^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$`.
- `readApplicationListingEntry` keeps the value when it matches, and otherwise reads null without refusing the entry. Older nodes already ignore unknown fields (E-17), so the change is backward compatible.
- `ApplicationListingItem` and its GraphQL type (`api/graphql/types/application-listing.ts`) gain `minimumAutoByteus: String` (nullable). It is the entry's value **only when the entry needs a newer AutoByteus** (C2); otherwise null, and also null for records the listing no longer holds.
- `docs/modules/application_listing.md` documents the field.
- The listing repository:
  - its entries carry the field, filled from the SDK compatibility table (SDK 0.4.1 → `1.5.16-beta.9`, for Lead Radar 1.2.0 and Proofline 0.3.0);
  - `scripts/check-listing.mjs` checks the field's format when present.
  Both are part of the listing PR (Release Plan).

### C2. Which way a listed entry differs from this node (AR-005)

`application-listing-entry.ts` decides the direction, beside `isRunnableHere`, from `SUPPORTED_REQUIREMENTS`. It does not import the bundle-side refusal helper: the existing `application-bundles` ↔ `application-packages` pair must not grow.

```ts
export type ListingRunnability = "RUNNABLE" | "NEEDS_NEWER_AUTOBYTEUS" | "MADE_FOR_OLDER_AUTOBYTEUS";
export const runnabilityHere = (entry: ApplicationListingEntry): ListingRunnability
export const isRunnableHere = (entry) => runnabilityHere(entry) === "RUNNABLE";
```

For each required key, compared with the supported value:
- equal → fine;
- the key is unknown here → newer;
- both are whole numbers (`^\d+$`) and the required one is higher → newer, lower → older;
- any other difference (a non-numeric value; the listing checker refuses those) → newer, which is today's meaning.

Result: any "newer" → `NEEDS_NEWER_AUTOBYTEUS`; otherwise any "older" → `MADE_FOR_OLDER_AUTOBYTEUS`; otherwise `RUNNABLE`. This is Contract A's numeric rule, applied to the listing's own keys.

`ApplicationListingItem` and its GraphQL type:
- `needsNewerAutoByteus: Boolean!` is now true **only** for `NEEDS_NEWER_AUTOBYTEUS` (it was `!runnable`);
- a new `madeForOlderAutoByteus: Boolean!` is true for `MADE_FOR_OLDER_AUTOBYTEUS`;
- an item is runnable here when both are false. The web reads runnability as exactly that, never as `!needsNewerAutoByteus` alone.

`requireRunnableEntry` (install, update, reinstall) refuses an older entry with `APPLICATION_PACKAGE_REFUSED` "{name} {version} was made for an older AutoByteus.". A newer entry keeps today's `APPLICATION_NEEDS_NEWER_AUTOBYTEUS`. The UI offers neither entry a button.

### D. Reinstall from the listing (owner mutation)

- `ApplicationListingService.reinstall(listingId)`:
  1. `requireRunnableEntry` (fetch and verify);
  2. the record must exist, and `compareReleaseVersions(entry.version, record.version) === 0`;
  3. `commands.updateListedPackage(entry)`, the existing in-place replace. It keeps the package id, data, setup, configuration and secrets: an invalid app is not "gone" (E-18, E-19; ARCH-REV-005).
  It never removes the app. Refusals:
  - `APPLICATION_PACKAGE_REFUSED` "Use Update" when the listed version is higher;
  - "{name} {version} is no longer listed." when it is lower or gone.
- GraphQL `reinstallListedApplication(listingId: String!)` sits beside `updateListedApplication`, with the same owner-only guard and the same return (the listing view).
- `itemOfEntry.updateAvailable` and the reinstall check share one version rule in the listing service.

## The Refused Card (desktop): behavior

The card is the working card's layout, greyed. Styling comes from the UI package, which also supplies the info icon, the popover and the button classes. The card shows:
- the tile;
- the name, followed by an **info icon**;
- the subtitle, by the working card's own rule (`ApplicationCard.sourceLabel`): the bare version for a listing app, "From a folder", "From a file", or nothing in a non-owner window;
- the divider;
- the footer, holding **at most one button**;
- the ⋯ menu, which holds Remove… only (when `removable`) and is absent for non-owners.

The card has no text lines, no Details and no disabled buttons. One decision function in the card decides the button:

| # | Viewer / app | Button | Click | Info popover (sentence 1 / sentence 2) |
| --- | --- | --- | --- | --- |
| 1 | Non-owner window, any app | none | — | reason / "Only the node's owner can fix it." |
| 2 | `NEEDS_NEWER_AUTOBYTEUS` (any source), or any refused `BUILT_IN` app | **Update AutoByteus {minimum}+** when the listing item has `minimumAutoByteus`, else **Update AutoByteus** | Embedded window (`windowNodeContextStore.isEmbeddedWindow`): navigate to Settings, section `updates`. Remote-node window: the Nodes page | reason / — |
| 3 | `LISTING`, the listing item has `updateAvailable` | **Update {item.version}** | The page's existing `update(listingId)` | reason / — |
| 4 | `LISTING`, `INVALID`, the item is runnable here (`!needsNewerAutoByteus && !madeForOlderAutoByteus`) and `item.version === installedVersion` | **Reinstall** | `applicationsPageStore.reinstall(listingId)` → `reinstallListedApplication` | reason / — |
| 5 | `LISTING`, the listing is not verified or unreachable | none | — | reason / "Can't reach the app list." |
| 6 | `LISTING`, the verified listing does not hold the app | none | — | reason / "No longer listed." |
| 7 | `LISTING`, any other case (nothing newer runnable here) | none | — | reason / "No new version yet." |
| 8 | `FILE` (old or broken) | **Reinstall** | Opens the existing Install-from-file dialog on its file choice. Choosing the file and confirming Replace installs it in place under `application-file:<id>`, which keeps data and keys (E-19) | reason / — |
| 9 | `LOCAL_PATH` (old or broken) | **Reinstall** | The existing `applicationsPageStore.reload(packageId)`; its failure shows the red box | reason / — |

- **Reason (sentence 1):**
  - `MADE_FOR_OLDER_AUTOBYTEUS`: "Made for an older AutoByteus."
  - `NEEDS_NEWER_AUTOBYTEUS`: "Needs AutoByteus {minimum}+." when the minimum is known, else "Made for a newer AutoByteus."
  - `INVALID`: "Its files are damaged."
- **The owner's popover** also shows `detail` (the node's message) below a hairline.
- The rows are checked in order, and the first match wins. The rule behind the table: **a button appears only when its click acts now for this viewer.**
- **Busy:** a running Update, Reinstall or reload replaces the button with the working card's busy line, "Updating…" / "Reinstalling…".
- **Failure:** the working card's red box with the node's message, then the button again.
- **The button** is the working card's own Update button, in the same classes. Reinstall uses the same button. The Update AutoByteus button is the same button too.
- **Remove:** `askRemove(target: RemovableApplication = { id, name, packageId }, pkg, listingItem)`. "Removed together" counts catalog apps **and** unavailable apps of the same package (AR-003).
- **⋯ trigger contrast** (in this ticket, at the founder's word): on every Applications card, working and refused, the ⋯ dots become `text-slate-500` (3:1 or more), and the refused card's ⋯ hover background is `hover:bg-slate-200`.

## The Phone Row

- The row shows the name, plus the reason sentence. Without a listing view, a newer-AutoByteus app reads "Made for a newer AutoByteus."
- There is no version offer and no instruction, and the row does not open the app.
- The empty state shows only when no app is installed at all.
- Styling comes from the UI package (VIS-021).

## The Available Card

- An Available item that needs a newer AutoByteus (`needsNewerAutoByteus`) reads "Needs AutoByteus {minimum}+" when the item has `minimumAutoByteus`. Otherwise it keeps today's "Needs a newer AutoByteus".
- An Available item made for an older AutoByteus (`madeForOlderAutoByteus`) reads **"Made for an older AutoByteus"** in the same place, also with no Install button. Its title is "{name} was made for an older AutoByteus.". These are the refused card's own reason words, so a listed app and an installed app say the same thing (AR-005; in this ticket at the founder's word, not a follow-up).
- The working card's "update needs a newer AutoByteus" line (`ApplicationCard.updateNeedsNewer`) follows the corrected `needsNewerAutoByteus`, so an older listed version shows no such line.
- These are the only changes to working or Available cards apart from the ⋯ contrast.

## Words (en / zh-CN)

| Key purpose | en | zh-CN |
| --- | --- | --- |
| Update button | Update {version} (the working card's existing key) | existing |
| Reinstall button | Reinstall | 重新安装 |
| Update AutoByteus button | Update AutoByteus / Update AutoByteus {minimum}+ | 更新 AutoByteus / 更新 AutoByteus {minimum}+ |
| Busy | Updating… / Reinstalling… | 正在更新… / 正在重新安装… |
| Info aria-label | Why it can't open | 为何无法打开 |
| Reasons | Made for an older AutoByteus. / Made for a newer AutoByteus. / Needs AutoByteus {minimum}+. / Its files are damaged. | 为旧版 AutoByteus 制作。/ 为新版 AutoByteus 制作。/ 需要 AutoByteus {minimum}+。/ 文件已损坏。 |
| No-button reasons | Only the node's owner can fix it. / Can't reach the app list. / No longer listed. / No new version yet. | 仅节点所有者可处理。/ 无法连接应用列表。/ 已不在列表中。/ 暂无新版本。 |
| Available card | Needs AutoByteus {minimum}+ / Made for an older AutoByteus (title: "{name} was made for an older AutoByteus.") | 需要 AutoByteus {minimum}+ / 为旧版 AutoByteus 制作（标题：“{name} 为旧版 AutoByteus 制作。”） |

The UI package's keys `applicationsPage.unavailable.why` and `applicationsPage.unavailable.reason.*` are the model. Words from the earlier rounds that are no longer used are removed from the localization files ("Needs an update", "Broken", "Details", the "… on your computer" lines and the remedy texts).

## Use Cases And Production Paths

| UC | Path |
| --- | --- |
| UC-001 | Page opens → `applicationStore.fetchApplications` (`listApplications` + `listUnavailableApplications`) → Installed renders catalog cards and refused cards together, by name → row 3 → **Update 1.2.0** → `updateListedApplication` → `updateListedPackage` (same package id) → the catalog refreshes → a normal card |
| UC-002 | Row 7: no button; the popover says "Made for an older AutoByteus. No new version yet." Once 0.3.0 is listed, row 3 |
| UC-003 | Phone screen → the same store → runnable rows, then refused rows (name + reason) |
| UC-004 | Rows 8 and 9 |
| UC-005 | `INVALID` → rows 4/6/8/9; `NEEDS_NEWER` → row 2 |
| UC-006 | ⋯ → Remove… (owner, `removable`) |
| UC-007/008 | No code change: `updateListedPackage` over the refused package keeps the invalid app's secrets (E-9). Lead Radar's own migration runs at its first start. The manual GraphQL path is the same |
| UC-009/010 | Proofline 0.3.0 → install from a file or the listing; the 0.2.2 listing record → row 3 → the same package id, so the configuration and vault secrets stay |
| UC-013 | Row 1 |
| UC-014 | Row 4 → `reinstallListedApplication` |
| UC-011 | Release notes (Release Plan) |

## Ownership Map

- **`application-manifest.ts` / backend-manifest parser:** the refusal kind of a contract mismatch.
- **`FileApplicationBundleProvider`:** the diagnostic's `refusal` and `name`, through a lenient read beside `createDiagnostic`.
- **`ApplicationBundleService.listUnavailableApplications()`:** the join of diagnostics with registry snapshot entries.
- **`ApplicationListingService`:** listing policy. It owns `minimumAutoByteus` on items, the shared version rule, and `reinstall`.
- **`readApplicationListingEntry`:** the lenient read of `minimumAutoByteus`.
- **`runnabilityHere` (`application-listing-entry.ts`):** which way a listed entry differs from this node (C2).
- **GraphQL resolvers:** mapping, the owner-only `detail`, and the owner-only `reinstallListedApplication`.
- **Web `applicationStore`:** `unavailableApplications` beside `applications`, from one query.
- **Web `applicationsPageStore`:** the actions it already owns (`update`, `reload`, `remove`, install dialog), plus `reinstall(listingId)`.
- **`ApplicationUnavailableCard.vue`:** the decision table above and the info popover. It emits actions; the page performs them. It has no GraphQL.
- **`MobileUnavailableApplicationRow.vue`:** name + reason.
- **Proofline:** `package.json` (0.3.0; SDK and devkit `^0.4.1`), `application.json` (`"7"`), the CI engine release.
- **Listing repository:** entries and `check-listing.mjs`.

## Dependency Rules

| From | To | Rule |
| --- | --- | --- |
| `application-bundles` service | `application-packages` registry | Existing direction; no reverse import |
| `application-bundles` | `application-packages/listing` | **Not allowed.** Listing data reaches the card through the web's listing view, not through B |
| GraphQL types | `owner-access.ts`, the listing service | Allowed (the API layer composes; no domain port is needed, Case 45) |
| Web card and row | `applicationStore`, `applicationListingStore`, `windowNodeContextStore`, router | Allowed; no GraphQL in components |

`pnpm check:module-cycles --ticket` must show no new pair, and strict mode at delivery.

## Removal / Decommission

- The interim UI is removed: the amber label line, Details, remedy texts, the filled blue buttons and their localization keys.
- Nothing on the server is removed. The page watcher that refetches when a listing item's package is missing from the catalog counts unavailable packages as present.

## Change Sequence And Tests

1. **Server.**
   - A and B: parser, provider, snapshot type, service, resolver, non-throwing owner check.
   - C: reader, item, GraphQL field, docs.
   - D: `reinstall`, mutation, shared version rule.
   - Unit tests: each refusal kind; name fallbacks; source mapping; `detail` for owner and non-owner; `minimumAutoByteus` valid, malformed and absent; `runnabilityHere` for equal, unknown key, higher, lower, mixed higher and lower, and non-numeric values; **a new node with an old listed entry carrying `minimumAutoByteus` → `madeForOlderAutoByteus`, no minimum on the item, install refused as older**; `reinstall` with equal, higher, lower and missing versions and an unverified listing.
   - Integration: a damaged listing install with a vault key → reinstall → same package id, same vault entry, runnable.
2. **Web.**
   - Query and codegen; store; the card (decision table, popover, ⋯ contrast); the phone row; the Available card's minimum; localization en and zh-CN, with old keys removed.
   - Component tests: every row of the decision table for owner and non-owner; busy and failure; Remove's "together"; the phone row; the Available card with and without the minimum, and made for an older AutoByteus; the refused card's row 4 not offered for an older item.
   - `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`.
3. **Proofline:** bump, build, validate on the engine, tests, secret scan (done: IMP-10/16/17; reuse).
4. **API/E2E on isolated nodes** (requirements AC-001…AC-018, `ui-consistency-checklist.md`):
   - the founder's state through a test listing: Update keeps data, including the manual path on beta.9;
   - Proofline 0.2.2 → 0.3.0;
   - a damaged listing app → Reinstall keeps data and keys;
   - a refused folder app fixed on disk → Reinstall (reload) keeps data;
   - a refused file app → Reinstall → the dialog → Replace keeps data;
   - a test listing with `minimumAutoByteus` → the Available card and Update AutoByteus button, which opens Settings → Updates;
   - phone rows;
   - the non-owner window.

## Release Plan (DEC-006)

Each step follows its repository's RELEASE.md checks:
1. **AutoByteus beta** `v1.5.16-beta.N` (the next free number after beta.9) from `personal`, after the merge. The notes (REQ-011) say: "Apps made for an earlier AutoByteus now stay in your Applications list, greyed. Click their Update button when a newer version is out (Lead Radar 1.2.0 is); a damaged app gets Reinstall. Your app's data, settings and keys are kept." The SDK is not republished.
2. **Proofline 0.3.0:** tag `v0.3.0`, and `release.yml` builds `proofline-0.3.0.tar.gz` plus `.sha256`. Check the archive members.
3. **Listing PR** on `AutoByteus/autobyteus-applications`:
   - `autobyteus/proofline` 0.3.0 (`packageUrl`, `sha256`, `requires` frontend 7);
   - `minimumAutoByteus: "1.5.16-beta.9"` on Proofline and Lead Radar;
   - `check-listing.mjs` checks the field.
   After the merge, the maintainers' "Release the listing" signs it. Delivery adds "Proofline 0.3.0 is now listed." to the beta's notes. Then verify (AC-013) on an isolated node of the new beta.
4. **Order:** the beta first, so the card exists when the listing offers 0.3.0.

## Design Walk

| Case | Result |
| --- | --- |
| Founder's Lead Radar 1.1.0 | Row 3 → Update 1.2.0, data kept |
| Founder's Proofline 0.2.2 before the listing PR | Row 7 → no button; "No new version yet." |
| The same after the listing PR | Row 3 → Update 0.3.0 |
| Damaged listing app at the listed version | Row 4 → Reinstall, keys kept |
| Damaged listing app, newer version listed | Row 3 → Update {version} |
| Listing unreachable | Row 5, no button |
| App that needs a newer AutoByteus, from the list with a minimum | Row 2 → "Update AutoByteus 1.5.17+" → Settings → Updates |
| The same from a file | Row 2 → "Update AutoByteus" |
| Folder or file app, old or broken | Rows 9 / 8 |
| Non-owner window | Row 1 |
| A refused app beside a runnable app of the same package | Both show; Remove names both |
| Update clicked twice | Busy line replaces the button; the command service refuses a second action |
| Phone, any refused app | Name + reason, not tappable |
| Old node, new listing field | Ignored (E-17) |
| New node (the next contract cut), old listed entry carrying `minimumAutoByteus` | C2 → `MADE_FOR_OLDER_AUTOBYTEUS`: no minimum on the item. Available card "Made for an older AutoByteus", no button. An installed refused app of it → row 7, "Made for an older AutoByteus. No new version yet." Never "Needs AutoByteus {old}+" (AR-005) |

## Change Scope

- **AutoByteus server:**
  - `application-bundles` (manifest parsers, provider, snapshot type, bundle service);
  - `application-packages/listing` (entry reader and `runnabilityHere`, service);
  - `api/graphql/types/application.ts`, `application-listing.ts`, `owner-access.ts`;
  - `docs/modules/application_listing.md`;
  - tests.
- **AutoByteus web:**
  - queries and generated types;
  - `stores/applicationStore.ts`, `stores/applicationsPageStore.ts`;
  - `pages/applications/index.vue`;
  - `components/applications/ApplicationUnavailableCard.vue`, `ApplicationCard.vue` (⋯ contrast), `ApplicationAvailableCard.vue` (minimum; made for older);
  - the ⋯ menu trigger component;
  - `components/mobile/applications/MobileApplicationsScreen.vue`, `MobileUnavailableApplicationRow.vue`;
  - localization en and zh-CN;
  - tests.
- **Proofline:** version, contract, lockfile, CI engine.
- **Listing repository:** entries, `check-listing.mjs` (in the release PR).
- **Left alone:**
  - the install and update rules;
  - Lead Radar;
  - the contract versions (DEC-001);
  - the package identity scheme (FU-003);
  - a package that yields no app at all (FU-001).

## Guidance For Implementation

- The UI package's reference components are the styling model. Port their classes, not their fixture logic.
- The decision table is one function, tested by table.
- Never remove an app to reinstall it.
- Use no GraphQL in components.
- Run one heavy run at a time, under the founder's load rule.
