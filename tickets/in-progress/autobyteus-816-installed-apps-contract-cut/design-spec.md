# Design Spec: autobyteus-816

## Solution And Approval Basis

- Current solution revision ID: `SR-008h` (UI approved; popover minimum wording aligned). Earlier: `SR-008g` (a button only when it can act; otherwise none, the reason in the info icon; phone shows the reason). Earlier: `SR-008f` (a button with nothing to do is shown disabled; the reason is in the info icon). Earlier: `SR-008e` (the reason in an info icon by the name). Earlier: `SR-008d` (one button on every refused card, no text lines). Earlier: `SR-008c` ("Needs AutoByteus {minimum}+" from an optional listing field). Earlier: `SR-008b` (same card, greyed; the working card's own Update button; a line only when there is no button). Earlier: `SR-008a` (file and folder installs always Reinstall through their existing actions). Earlier: `SR-008` (DEC-013: three messages, two buttons; `availableVersion` and the card's Details withdrawn). Earlier: `SR-007f` (refused card subtitle follows the working card's rule). Earlier: `SR-007e` (labels say what is wrong, footers what to do; Details only on Broken). Earlier: `SR-007d` (Product Team styling approved; button "Update {version}" and bare version, as on working cards). Earlier: `SR-007c` (ARCH-REV-004 AR-004: stale texts replaced by Words-table references). Earlier: `SR-007` (DEC-011: version numbers in the words; Reinstall). Earlier: `SR-006` (DEC-010: words for an app with broken files). Earlier: `SR-005` (DEC-008: greyed card, bright Update); `SR-004` (SR-002: releases in scope; SR-003: ARCH-REV-001 AR-001..AR-003, L-1, L-2; SR-004: implementation DI-001, identifiers for non-owners and the phone's remedy line)
- Requirements: `requirements-doc.md` at SR-007c, approved within the direction (founder informed); releases on the founder's word (DEC-006). DEC-001 (contract policy) is the founder's and is not built in this round.
- Authorities read:
  - design-principles.md (path, Principles 3, 8, 10, 11, 16, 19; task size/risk);
  - AutoByteus DESIGN.md and `docs/design-cases.md` (Case 45: a port lives with its asker);
  - TESTING.md (module cycles, machine load, isolated nodes);
  - Proofline RELEASE.md, DESIGN.md, TESTING.md.
- Evidence: `investigation-notes.md` E-1..E-15.
- Workspaces:
  - AutoByteus `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-installed-apps-contract-cut`, branch `codex/autobyteus-816-installed-apps-contract-cut`, base `origin/personal` `fea66302fa`.
  - Proofline `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-proofline` (`main` `c61d41b`; the implementation creates `codex/autobyteus-816-contract-7`).

## Task Size And Architectural Risk

- `task_size`: **Medium**. Several files across the server (catalog diagnostics, one read), the web (Applications page card, phone row, store and query), and the Proofline repository (version and contract bump), all within existing owners.
- `architectural_risk`: **High** (a release is part of the ticket, DEC-006).
  - It adds a new GraphQL read contract and a new diagnostic field.
  - The founder's data rides on the existing update path over a refused package (U-1, proven by AC-002/003).
  - It ends in a release.
- Escalation trigger: return to design if:
  - the listing update over a refused package fails or loses data;
  - Proofline needs code changes beyond the SDK, contract and version bump;
  - the phone cannot read the new list.

## Data Contract

### A. The refusal kind on a catalog diagnostic (server, internal)

`ApplicationCatalogDiagnostic` (`application-bundles/domain/application-catalog-snapshot.ts`) gains two fields:

| Field | Type | Meaning | Set by |
| --- | --- | --- | --- |
| `refusal` | `"MADE_FOR_OLDER_AUTOBYTEUS" \| "NEEDS_NEWER_AUTOBYTEUS" \| "INVALID"` | Why the node refused the app | The manifest parser's typed error (below); any other failure is `INVALID` |
| `name` | `string \| null` | The manifest's `name` when `application.json` parses as JSON and has a non-empty string `name`, else null | The provider, at the refusal |

Refusal rule:
- `ApplicationManifestParseError` gains an optional `refusal`.
- The parser sets it only for a contract mismatch: `manifestVersion` and `ui.frontendSdkContractVersion` in `application-manifest.ts`, and the backend definition and bundle contract versions where `parseApplicationBackendManifest` checks them.
- Numeric compare of declared vs host: lower → `MADE_FOR_OLDER_AUTOBYTEUS`, higher → `NEEDS_NEWER_AUTOBYTEUS`.
- Anything else, or a non-numeric version, is `INVALID`.

### B. `UnavailableApplication` (GraphQL, new; read by the desktop page and the phone)

```graphql
type UnavailableApplication {
  applicationId: String!        # the canonical id the app would have
  packageId: String!
  name: String!                 # listing record name > manifest name > local application id
  installedVersion: String      # listing record's version; null for file, folder and built-in installs
  sourceKind: ApplicationPackageSourceKind!   # the existing GraphQL enum (api/graphql/types/application-packages.ts:38): BUILT_IN | LOCAL_PATH | LISTING | FILE
  removable: Boolean!           # the registry entry's isRemovable
  listingId: String             # LISTING only: the registry entry's `source`
  fileName: String              # FILE only: the registry entry's `source`
  refusal: ApplicationRefusal!  # MADE_FOR_OLDER_AUTOBYTEUS | NEEDS_NEWER_AUTOBYTEUS | INVALID
  detail: String                # the node's free-text message; owner requests only, else null
}
extend type Query { listUnavailableApplications: [UnavailableApplication!]! }
```

- Same access as `listApplications` (not owner-only), so the phone can read it. `detail` is null without the owner credential, through a non-throwing owner check beside `requireOwner` in `api/graphql/owner-access.ts`.
- **Identifiers and non-owners (SR-004, DI-001).** `applicationId` and `packageId` are exactly the identifiers `listApplications` already returns to every caller for runnable apps. For a `LOCAL_PATH` package, both embed the escaped folder path (`buildLocalApplicationPackageId`, `buildCanonicalApplicationId`), and today a non-owner receives them for every runnable folder app. This read gives refused apps the same identifiers, under the same access. It adds no new kind of exposure, and it introduces no second, display-only ID scheme: one identity per app, for the card, Remove, the listing join and the store (Principle 10). `detail` is owner-only because it is free text that can name more (file names, parse errors), not because the IDs are opaque. The earlier sentence that suggested no folder path reaches a non-owner was wrong and is withdrawn. Hiding package paths from non-owners for every app is a separate change to the existing identity contract: follow-up FU-003.
- Sorted by name.
- One entry per refused application (the catalog's diagnostics), joined with its package record.
- Validation against every flow:
  - UC-001/002 need name, version, source=LISTING, listingId and refusal; the desktop joins the owner-only listing view by `packageId` for Update. ✓
  - UC-003: the phone needs name, refusal and source. ✓
  - UC-004 needs source=FILE, fileName or LOCAL_PATH. ✓
  - UC-005 needs refusal=INVALID, plus detail for the owner. ✓
  - UC-006 needs `packageId` for Remove. ✓
- Persisted data: none changes. This is a read over the registry and the catalog scan.

## Use Cases And Production Paths

| UC | Path (target) |
| --- | --- |
| UC-001/002/004/005 | Page opens → `applicationStore.fetchApplications` (one query: `listApplications` + `listUnavailableApplications`) → Installed renders catalog cards and `ApplicationUnavailableCard`s together, by name. The card's remedy comes from `refusal`, `source` and the owner-only listing item with `installedPackageId === packageId` (already fetched by the page): `updateAvailable` → **Update <version>** → the page's existing update action → `updateListedApplication` → `updateListedPackage` (same package id) → catalog refresh → the app is now a normal card |
| UC-003 | Phone screen → same store fetch → runnable rows, then `MobileUnavailableApplicationRow`s (not buttons). The empty state shows only when both lists are empty |
| UC-006 | Card ⋯ → Remove… (owner window, `removable`) → `askRemove(target: RemovableApplication, pkg, listingItem)` where `RemovableApplication = { id: string; name: string; packageId: string }` (both `ApplicationCatalogEntry` and `UnavailableApplication` satisfy it). "Removed together" = names of catalog apps **and** unavailable apps with the same `packageId` (AR-003); the kind stays from the package item (`pkg.sourceKind`), with `folderMany` counted over both lists |
| UC-013 | Non-owner window: no listing view, so the card shows its label and the Words-table non-owner text; no Update, no Remove, `detail` null (AR-002) |
| UC-007/008 | No code change: `updateListedPackage` over the refused package; the transition keeps the invalid app's secrets (E-9), and Lead Radar's own migration runs at its first start |
| UC-009/010 | Proofline 0.3.0 package → install from file or listing → Update from the 0.2.2 listing record keeps the package id, so the configuration and vault secrets stay |
| UC-011 | Release notes of the next beta (delivery) |

Server spine for B (SR-003, AR-001): `ApplicationResolver.listUnavailableApplications` → `ApplicationBundleService.listUnavailableApplications()` → for each catalog diagnostic, the **registry snapshot entry** of its package (`packageRegistryService.getRegistrySnapshot()`, whose entries `mapPackageRecordEntry` / `mapBuiltInPackageEntry` already classify: `sourceKind`, `source` = listing id or file name or folder path, `displayName`, `isRemovable`), and for `LISTING` the record's `version` (`findPackageRecord`). Roots from `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` without a record are `LOCAL_PATH` there, never built-in. Superseded first draft: catalog snapshot diagnostics (existing cache) + `packageRegistryService.findPackageRecord(packageId)` per diagnostic (built-in roots have no record → `BUILT_IN`) → entries.

## Ownership Map

- **`application-manifest.ts` (parser).** Owns the refusal kind of a contract mismatch: it already decides the mismatch. `ApplicationManifestParseError` gets `refusal`. The backend-manifest parser does the same for its contract checks.
- **`FileApplicationBundleProvider`.** Owns the diagnostic: it adds `refusal` (from the typed error, else `INVALID`) and `name`, with a lenient JSON read in a small helper beside `createDiagnostic`.
- **`ApplicationBundleService.listUnavailableApplications()`.** Owns the join of diagnostics with the registry snapshot entries (the source classification stays the registry's, `mapPackageRecordEntry`; this service does not re-derive it). It already holds the catalog and the registry service. It decides `name`, `installedVersion` and `source`.
- **`ApplicationResolver` (GraphQL).** Owns the mapping and the owner-only `detail`.
- **Web `applicationStore`.** Holds `unavailableApplications` beside `applications`, from the same query.
- **Desktop `ApplicationUnavailableCard.vue` (new).** Owns the card: label, reason, remedy, the Update button (emits `update` with the listing item) and the ⋯ Remove. The page keeps the update and remove actions (existing owners).
- **Phone `MobileUnavailableApplicationRow.vue` (new).** Owns the row's label and remedy text.
- **Proofline.** `package.json` (version 0.3.0; SDK and devkit `^0.4.1`), `application.json` (`"7"`), CI's `AUTOBYTEUS_RELEASE` (beta.9 engine), and any devkit config change 0.4.1 requires (escalate if code changes beyond that).

## Dependency Rules

| From | To | Rule |
| --- | --- | --- |
| `application-bundles` service | `application-packages` registry service | Existing direction (it already reads the registry snapshot); no reverse import added |
| GraphQL `application.ts` | `owner-access.ts` | Allowed |
| Web card and row | `applicationStore`, `applicationListingStore` types | Allowed; no GraphQL in components |
| Lead Radar | — | No change |

`pnpm check:module-cycles --ticket` must show no new pair.

## Words (en; zh in the localization files, as the guard requires)

**SR-008 (DEC-013, the founder: "Just keep it short. Keep it simple … you either reinstall, you either update the application … Then you either update the software itself"): three messages, two buttons, nothing else.**

| Installed from | Refusal | Line (desktop and phone, amber) | Button (desktop, owner) | What the button does |
| --- | --- | --- | --- | --- |
| The app list | made for an older AutoByteus, a newer version listed | **Needs an update** | **Update {version}** | The existing listing update (keeps data) |
| The app list | made for an older AutoByteus, nothing newer listed (or the list unreachable) | **Needs an update** | — | — |
| The app list | broken, the same version listed | **Needs reinstall** | **Reinstall** | `reinstallListedApplication` (in place, keeps data) |
| The app list | broken, a newer version listed | **Needs an update** | **Update {version}** | The existing listing update |
| The app list | broken, not listed (or the list unreachable) | **Needs reinstall** | — | — |
| A file | made for an older AutoByteus, or broken | **Needs reinstall** | **Reinstall** | Opens the existing "Install from file" dialog on its file choice. The user picks the (newer) file, and the existing Replace confirmation installs it in place under the same package id (keeps data, E-19) |
| A folder | made for an older AutoByteus, or broken | **Needs reinstall** | **Reinstall** | The existing package reload (`applicationsPageStore.reload(packageId)`), which re-reads the folder after its owner rebuilt or fixed it. Same package id, keeps data |
| Any source, or built-in | made for a newer AutoByteus; any refused built-in app | **Needs a newer AutoByteus** | — | — |

**SR-008b (DEC-015, the founder: "When that application needs updates, you just show update version. Still the same button, but the card is grey. But that update is not grey … You can click that … It's the same UI … and it's the same like a reinstall"):**
- The refused card is the working card's layout, greyed: tile, name and subtitle (SR-007f), the footer divider, and the ⋯ menu (Remove when removable). It has no Open and no running state.
- **When the card has a button, it shows no line.** The button is the working card's own Update button, identical: `ApplicationCard.vue`'s classes `relative z-10 inline-flex items-center rounded-md border border-blue-200 bg-white px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500`, with the text "Update" and the version beside it. **Reinstall uses exactly the same button.** It is the only thing on the card that is not grey (white on the grey card).
- **When there is no button, the footer shows the one line** from the table ("Needs an update" / "Needs reinstall" / "Needs a newer AutoByteus") in the card's grey text. No amber and no warning icon, so it reads like the working card's own "needs newer" footer line.
- The busy and failure states are the working card's: "Updating…" / "Reinstalling…" with its spinner; the red box, then the button again.
- The phone row shows the name and the same one line (the phone has no buttons).
- "Needs a newer AutoByteus" is the page's existing wording (`applicationsPage.card.needsNewer` on the Available card); the refused card reuses that string and its zh-CN.
- Superseded: the filled blue `bg-blue-600` buttons (SR-005, SR-007d) and the amber label with its icon on cards that have a button.

**SR-008d (DEC-017, the founder: "The needs update should be changed to update version … since it needs reinstall, just put the reinstall button there"): every refused card has exactly one button and no text line. This rule supersedes the lines of SR-008 to SR-008c.**

| The app | Button (the working card's Update button style, outlined white) | Click |
| --- | --- | --- |
| From the list, a newer version this node runs is listed (old or broken) | **Update {version}** | The existing listing update |
| From the list, old, no newer version known (or the list unreachable) | **No button** (SR-008g) | There is no version to update to. The info icon's sentence adds "No new version yet." (暂无新版本。), or "Can't reach the app list." (无法连接应用列表。). When a newer version appears (the page's Refresh, or the page opening again), the button becomes **Update {version}** (SR-008f; the founder: "Why the updates don't have a version afterwards?") |
| From the list, broken, the same version listed | **Reinstall** | `reinstallListedApplication` |
| From the list, broken, not listed | **No button** (SR-008g) | The info icon's sentence adds "No longer listed." (已不在列表中。) |
| From a file (old or broken) | **Reinstall** | Opens the existing Install-from-file dialog (Replace keeps data) |
| From a folder (old or broken) | **Reinstall** | The existing folder reload |
| Needs a newer AutoByteus (any source), or a refused built-in app | **Update AutoByteus {minimum}+** when the listing names the minimum (SR-008c), else **Update AutoByteus** | Opens where AutoByteus updates itself: in the window of its own embedded node, Settings → Updates (`/settings`, section `updates`); in a remote-node window, the Nodes page |

- **Non-owner window:** no button and no ⋯ (SR-008g). The info icon's sentence adds "Only the node's owner can fix it." (仅节点所有者可处理。)
- **Busy and failure:** the working card's own states: "Updating…" / "Reinstalling…" with the spinner; a real failure shows the red box with the node's message, then the button again.
- **Phone (no buttons, no hover):** the row shows the name and the info icon's sentence as its one line (SR-008g): "Made for an older AutoByteus." / "Made for a newer AutoByteus." (or "Needs AutoByteus {minimum}+." when known) / "Its files are damaged." The phone cannot see the list, so it never promises an update. It does not open the app.
- **Dropped:** the card lines "Needs an update", "Needs reinstall", "Needs a newer AutoByteus" and "Needs AutoByteus {minimum}+". The minimum now sits on the button. The Available card's needs-newer line is unchanged by this ticket, except that it reads "Needs AutoByteus {minimum}+" where known (SR-008c).
- **Server:** no change beyond SR-007 and SR-008c. "Update" with nothing newer is decided in the web from the refreshed listing view (`updateAvailable`), so the node's "already up to date" or "needs a newer AutoByteus" refusals are never shown for a refused card.

**SR-008g (the founder: "when there's no version, then why there's still update button? What's the reason?"):** a refused card shows a button only when clicking it acts now for this viewer; otherwise it has no button, and the info icon says why. This supersedes SR-008f's disabled buttons and SR-008d's non-owner disabled button.

**SR-008f (superseded by SR-008g):** a button is enabled only when its click can act. An Update without a version, or a Reinstall of an app that is no longer listed, is shown disabled, and its reason is in the info icon. The 4-second note of SR-008d is dropped.

**SR-008e (DEC-018, the founder: "you can actually put that info … in three dots or … as an info next to the app name itself … that's how people typically show info"): the reason sits in an info icon next to the name.**
- A small info icon (`heroicons:information-circle`, slate-500, 16 px) sits right after the app's name on every refused card. It is a button with the aria-label "Why it can't open" (为何无法打开). Hover or focus shows a popover, and a click toggles it.
- The popover holds one plain sentence, plus the node's message for the owner:
  - made for an older AutoByteus: "Made for an older AutoByteus." (为旧版 AutoByteus 制作。)
  - made for a newer AutoByteus: "Needs AutoByteus {minimum}+." (需要 AutoByteus {minimum}+。; SR-008h: the same words as the Available card and the button) when the minimum is known, else "Made for a newer AutoByteus." (为新版 AutoByteus 制作。)
  - broken: "Its files are damaged." (文件已损坏。)
  - owner windows only: under the sentence, the node's message in small mono text (the former Details).
- The ⋯ menu keeps actions only (Remove…), as on working cards. The card body and footer stay as SR-008d: one button, no text line.
- The phone has no hover; its row line ("Update on your computer" …) is unchanged.

**SR-008c (DEC-016, the founder: "why don't you write needs … AutoByteus version+ … it's typical"): "Needs AutoByteus {minimum}+".**
- **Listing format (additive).** An entry may carry an optional `minimumAutoByteus`, an AutoByteus release such as `"1.5.16-beta.9"`, matching `^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$`.
  - `readApplicationListingEntry` reads it and keeps it only when it matches, else null. Old nodes already ignore unknown fields (E-17), so nothing breaks.
  - `ApplicationListingItem` and its GraphQL type gain `minimumAutoByteus: String` (nullable).
  - The format is documented in `docs/modules/application_listing.md`.
- **Words.** Where the minimum is known, the line is **"Needs AutoByteus {minimum}+"** (zh-CN "需要 AutoByteus {minimum}+"). Elsewhere it stays "Needs a newer AutoByteus" (`applicationsPage.card.needsNewer`).
  - Known on the desktop owner window, from the listing item: on the Available card of an app this node cannot run, and on a refused listing install that needs a newer AutoByteus.
  - Elsewhere (file and folder installs, built-in apps, the phone, non-owner windows): "Needs a newer AutoByteus".
- **The listing repository** (`AutoByteus/autobyteus-applications`). Its entries get `minimumAutoByteus` from the SDK compatibility table: SDK 0.4.1 means `1.5.16-beta.9`, which covers Lead Radar 1.2.0 and Proofline 0.3.0. Its `scripts/check-listing.mjs` checks the field's format when present. This is part of the listing PR for Proofline 0.3.0 (REQ-010).
- FU-004 is resolved for listing apps. File and folder installs keep the generic line, because an app's own files cannot carry the field without the same break.

SR-008a (the founder: "if it's … installed from a folder then just always reinstall … When user clicks reinstall it's just a corresponding logic and … trigger corresponding UI"): file and folder installs always offer Reinstall, and the button runs that source's own existing action. **The line always matches the button:** "Needs an update" goes with "Update {version}", "Needs reinstall" with "Reinstall". A line without a button means nothing can be done from here yet.

Rules:
1. A refused card has exactly one line: what the app needs. There is no second line, no Details, no source-specific instruction (no "folder", "file", "no new version yet", "can't check", "owner can fix this").
2. The button appears only when AutoByteus can do the action now (table above).
3. While the button's action runs, it becomes the busy line "Updating…" / "Reinstalling…" (a folder reload or file replace shows "Reinstalling…" too). A failure shows the red box with the node's message, then the button again.
4. In a non-owner window the card shows the line only: no button and no ⋯.
5. The subtitle follows the working card's rule (SR-007f): the version for a listing app, "From a folder", "From a file", or nothing for a non-owner.
6. The phone row shows the name and the same one line. It does not open.

zh-CN: 需要更新 / 需要重新安装 / 需要更新版本的 AutoByteus / 更新 {version} / 重新安装 / 正在更新… / 正在重新安装…

Dropped by SR-008: the labels "Made for older/newer AutoByteus" and "Broken"; every second line and footer text; Details on the card (the node's message stays in the node log, and in the red box when an action fails); the phone's "{version} available" and "… on your computer"; and the NEEDS_NEWER version texts from `appUpdateStore`.

The card shows the name and, under it, **the same subtitle rule as the working card** (`ApplicationCard.sourceLabel`, SR-007f): a listing app shows its installed version bare; a folder install shows "From a folder"; a file install shows "From a file"; a non-owner window shows no subtitle. One rule for both cards, so "Rebuild for this AutoByteus", "Fix its folder" and "Reinstall its file" sit under the words that explain them. It also shows and a neutral icon tile (the manifest's icon is not trusted when it was refused). It has no Open button and no running state.

## Removal / Decommission

Nothing is removed. The page watcher (`index.vue` ~206-211) that refetches when a listing item's package is not in the catalog counts unavailable packages as present, so it does not refetch needlessly.

## Change / Refactor Sequence

1. Server:
   - refusal kind (parser, provider, diagnostic type);
   - `listUnavailableApplications` (service);
   - GraphQL type and query, and the non-throwing owner check;
   - unit tests: each refusal kind, the name fallbacks, source mapping, `detail` for owner and non-owner.
2. Web:
   - query and codegen;
   - store;
   - desktop card in the Installed grid (counts toward "installed" for `showAvailable` and the empty states);
   - phone row and empty-state rule;
   - localization (en/zh);
   - component tests for every row of the Words table and for Remove.
3. Proofline (separate repository): bump, build, validate on the beta.9 engine, tests, secret scan, file-name checks. Prepare the release artifacts per RELEASE.md, but tag nothing.
4. API/E2E on isolated nodes:
   - Founder state: an isolated contract-6 node (beta.6 build) on a **test listing** (E-11) that lists Lead Radar 1.1.0 and Proofline 0.2.2 under their real listing ids. Install both from it, then create real 1.1.0 data (searches with leads and drafts by scripted providers, settings, a vault key from test data).
   - Switch the same data root to this ticket's build with a test listing that offers Lead Radar 1.2.0 (the published file) and Proofline 0.3.0 (the new file). Then:
     - AC-001/004/005/006 on desktop and phone;
     - AC-002 through the button;
     - AC-003 on a second copy of the same data root, through `updateListedApplication`;
     - AC-009 for Proofline.
   - Before and after: counts of searches, leads and drafts; settings; key present; one package record per app; one data folder.
   - Also AC-002/003 against **beta.9 unchanged** (the build on the founder's Mac) for the manual path the founder may use before the fix ships.

## Release Plan (DEC-006, SR-002)

The releases are part of this ticket. Each follows its repository's RELEASE.md and checks, then:
1. **AutoByteus beta** `v1.5.16-beta.N` (the next free after beta.9) from `personal` after the merge. The notes (REQ-011) say: "Apps made for an earlier AutoByteus now stay in your Applications list, marked "Update needed". Click Update when a newer version is listed (Lead Radar 1.2.0 is). Your app's data, settings and keys are kept." The SDK is not republished (no SDK source change), so the compatibility table is unchanged.
2. **Proofline 0.3.0**: `package.json` version committed on `main`, tag `v0.3.0`, `release.yml` builds `proofline-0.3.0.tar.gz` and `.sha256` on Linux (no AppleDouble). Verify the members are only `./applications/proofline/…` and `./README.md`.
3. **Listing** (after it is out, delivery adds one line to the beta's release notes: "Proofline 0.3.0 is now listed."): a PR on `AutoByteus/autobyteus-applications` sets `autobyteus/proofline` to 0.3.0, `packageUrl`, `sha256` and `requires` frontend 7. After it is merged, the maintainers' "Release the listing" signs it. Verify the signature and a fresh install plus a 0.2.2 → 0.3.0 update on an isolated node of the new beta (AC-013).
4. Order: the beta first, so the card exists when the listing offers 0.3.0. A node still on beta.9 sees Proofline 0.3.0 as an installable listing entry but its refused 0.2.2 has no card there. The founder's Lead Radar can also use the proven manual path (AC-003) on beta.9.

## Design Walk

| Use case | Result | Note |
| --- | --- | --- |
| UC-001 founder's Lead Radar | Pass | Card from B, Update from the listing view, same package id, data kept (E-8, E-10) |
| UC-002 Proofline before 0.3.0 is listed | Pass | `updateAvailable` false and `needsNewerAutoByteus` true on the 0.2.2 entry → Words-table state "MADE_FOR_OLDER, listing, no runnable version" |
| UC-003 phone | Pass | Non-owner read, `detail` null, rows shown |
| UC-004 file install | Pass | source FILE → file remedy; no listing join |
| UC-005 damaged package | Pass | INVALID; owner sees the message |
| UC-006 remove | Pass | Existing remove with `packageId` |
| UC-007/008 | Proof | API/E2E |
| UC-012 runnable apps | Pass | Catalog cards untouched; Available filter unchanged |
| Listing unreachable while a refused app is shown | Pass | Third Words row; no button |
| A refused app whose package also has a runnable app | Pass | Diagnostics are per application, so both show; Remove names both (AR-003) |
| Refused app in an env-root folder (no record) | Pass | `LOCAL_PATH` from the registry entry; folder remedy; Remove follows `removable` (AR-001; L-3) |
| Non-owner window | Pass | UC-013 (AR-002) |
| Update clicked twice | Pass | Pending state disables the button; the command service refuses a second action (busy) |

## Change Scope

- **AutoByteus:**
  - server: `application-bundles` (manifest parser, backend-manifest parser contract checks, provider, snapshot type, bundle service), `api/graphql/types/application.ts`, `api/graphql/owner-access.ts`;
  - web: `graphql/queries/applicationQueries.ts` + generated, `stores/applicationStore.ts`, `pages/applications/index.vue`, new `components/applications/ApplicationUnavailableCard.vue`, `components/mobile/applications/MobileApplicationsScreen.vue`, new `components/mobile/applications/MobileUnavailableApplicationRow.vue`, localization files;
  - tests for each.
- **Proofline:** `package.json`, `package-lock.json`, `application.json`, `.github/workflows/ci.yml` (engine release), README's version lines if any, and its ticket folder.
- **Left alone:** the listing service and the install/update rules; Lead Radar; the contract versions (DEC-001); other apps.
- **Follow-ups:** none yet.

## Review Response (ARCH-REV-001)

| Finding | Answer | Where |
| --- | --- | --- |
| AR-001 source from record presence | Source, listing id, file name and removability come from the registry snapshot entry (`mapPackageRecordEntry` decides them); the version from the LISTING record; the existing `ApplicationPackageSourceKind` enum is reused; Words rows for BUILT_IN and a folder without a record | Data Contract B; server spine; Ownership; Words |
| AR-002 non-owner window | UC-013: label + the Words-table non-owner text; no Update, no Remove, no detail | Paths; Words; requirements UC-013, AC-007 |
| AR-003 Remove over refused apps | Input `RemovableApplication = { id, name, packageId }`; "removed together" counts catalog and unavailable apps of the package; `folderMany` over both | Paths UC-006; requirements REQ-006, AC-007 |
| L-1 | Status, REQ-010, AC-010 and the basis line now agree with DEC-006 / REQ-012 / AC-013 | requirements; design basis |
| L-2 | The beta notes no longer claim Proofline 0.3.0; delivery adds the line after the listing step | Release Plan |
| Suggestions | Update pending state taken (Words). A package that yields neither an app nor a diagnostic (no `applications/` folder) stays as today: follow-up FU-001. Reading version fields before shape checks belongs to DEC-001 | Words; follow-ups.md |

## SR-007: Version Numbers And Reinstall (DEC-011)

**(Withdrawn by SR-008: nothing shows it, so it is not built.)** ~~Data Contract B gains one field:~~ `availableVersion: String`, nullable, the same access as the other fields.
- It is set for `LISTING` rows when the listing's in-memory copy (`SignedList.current()`, no network) is verified and holds the entry, which runs here, with a version higher than `installedVersion`. Otherwise null.
- Owner: `ApplicationListingService` gains `availableVersionOf(listingId, installedVersion): string | null`, the same rule as `itemOfEntry`'s `updateAvailable`, one place.
- The resolver composes it: `ApplicationResolver.listUnavailableApplications` maps each row with the listing service. The API layer composes two services, so `application-bundles` does not import `application-packages/listing` (no new folder edge; check `pnpm check:module-cycles --ticket`).
- It is public data from the signed listing, so non-owners may see it.

**Reinstall (listing apps):**
- `ApplicationListingService.reinstall(listingId)`: `requireRunnableEntry` (fetches and verifies), then the record must exist with `compareReleaseVersions(entry.version, record.version) === 0`. Otherwise it refuses: `APPLICATION_PACKAGE_REFUSED` "Use Update" when the listed version is higher; "{name} {version} is no longer listed." when it is lower or gone. Then `commands.updateListedPackage(entry)`, the existing in-place replace that keeps the package id, data, setup, configuration and secrets (E-18, E-19). It never removes the app.
- GraphQL mutation `reinstallListedApplication(listingId: String!)`, beside `updateListedApplication`, with the same owner-only guard and the same return (the listing view).
- Web: `applicationsPageStore.reinstall(listingId)` mirrors `update`. The card offers Reinstall for INVALID when the listing item has `version === installedVersion` and `!needsNewerAutoByteus`. Its pending and failure states are the same as Update's ("Reinstalling…", red box).
- The server allows Reinstall for any installed listing app at the listed version; the page offers it only on a broken card.
- `itemOfEntry.updateAvailable` is derived from `availableVersionOf`, so both use one rule. The card compares the versions it gets from the server for equality only; the ordering stays with the server's `compareReleaseVersions`.

**NEEDS_NEWER versions:** only the desktop window of its own embedded node (`windowNodeContextStore.isEmbeddedWindow`) knows the offered version (`appUpdateStore.availableVersion`). Remote-node windows and the phone keep the generic words. The exact minimum per app needs an optional listing field (`minimumAutoByteus`): follow-up FU-004.

**Tests:**
- Listing service unit: `availableVersionOf`; `reinstall` with equal, higher, lower and missing versions; an unverified listing.
- Resolver: `availableVersion` for owner and non-owner.
- Integration: a damaged listing install with a vault key → reinstall → same package id, same vault entry, the app is runnable.
- Components: the new Words rows.
- API/E2E: AC-014..AC-016 on an isolated node.

Classification of this delta: Medium / High (a new owner mutation over the data-keeping update path) → architecture review.

## Visual State Of A Refused App (SR-005, DEC-008)

**Final styling (SR-007d): the Product Team's UI spec** `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/refused-app-look-816/tickets/done/refused-app-look-816/ui-ux-spec.md` (design repository `autobyteus-web-design`, branch `design/refused-app-look-816`, commit `05859a8a`), with its visual references VIS-001..VIS-018. It replaces the interim class list below. Main points:
- the card is `bg-slate-100`, so it reads as a grey card and not a hole in the slate-50 page;
- the tile is `!bg-slate-200 !text-slate-500`;
- name, version, Details and remedy are `text-slate-600`, at least 4.5:1;
- the Details message box is `bg-white`; the footer divider is `border-slate-200`; the spinner is `border-slate-300`;
- the phone name is `text-slate-600`;
- the Reinstall button uses exactly the Update button's classes.
Reviewed by the Solution Designer against the Words table, the states and UC-013 on the founder's delegation ("if it's good then it's automatically approved"), 2026-12-13. Two text alignments with the working card came out of the review: the button says **Update {version}** (the working card's own "Update 1.3.0"), and the version shows bare, without "Version". The interim list below is history.

The founder's idea: grey the card, keep Update bright. A refused app's card must read as "cannot be opened now" at a glance, so that Update is plainly the thing to click.

Desktop `ApplicationUnavailableCard.vue`:
- **Card surface:** `bg-slate-50` (light grey) instead of `bg-white`, with the same border and no shadow (`shadow-none`), so it sits back from the runnable white cards.
- **Icon tile:** greyed, with `grayscale opacity-60`, as the phone row's icon already is.
- **Name:** `text-slate-500` instead of `text-slate-900`. **Version:** `text-slate-400` is too faint on slate-50, so it stays `text-slate-500`.
- **The label line** (the Words-table label, amber icon and text) keeps full colour: it must stay readable.
- **Update {version}:** unchanged, full `bg-blue-600`. It is the only coloured control on the card. Its pending state ("Updating…") is unchanged.
- The text remedy (no version out, folder, file, built-in, non-owner), the error box, Details and the ⋯ Remove menu are unchanged.
- **Never put opacity on the whole card.** It would dim the Update button and the reason with it, and drop text below 4.5:1 contrast.

Phone `MobileUnavailableApplicationRow.vue`: the icon is already `opacity-60`; add `grayscale`. The name becomes `text-slate-500`, the amber reason stays, and the remedy stays `text-slate-500`. The row still does not open.

Behavior, words, data and tests of behavior are unchanged. Specs that assert classes, and the reference screenshots of the card and the phone row, are updated.

Classification of this delta: Small / Low (styling of two components, no contract), so it goes to implementation directly. The package as a whole keeps its passed architecture review (ARCH-REV-003).

## Design Impact Response (IR-001 DI-001)

| Point | Answer |
| --- | --- |
| Non-owner refused folder rows carry the folder path in `packageId` and `applicationId` | Kept, by decision: the same identifiers as `listApplications` gives runnable apps today, under the same access. No second ID scheme. The earlier wording is withdrawn (Data Contract B, "Identifiers and non-owners"). The existing exposure is FU-003 |
| ARCH-REV-002 L-3: Remove for a folder without a record | Remove follows `removable` everywhere. The registry entry marks this folder removable, so the card offers Remove…; the Words row and the Design Walk row are corrected |
| Phone "no runnable version" cell vs AC-005 | Superseded by SR-007b: the phone lines are the Words table's |

## Guidance For Implementation

- Keep the update path untouched; the card only calls the page's existing update.
- Do not show contract numbers in the main line; `detail` carries them for the owner.
- Proofline: no feature, claim, sample or eval change. Keys only from the test vault, nothing printed.
- Run `pnpm check:module-cycles --ticket` on the clean commit. Run one heavy suite at a time.
