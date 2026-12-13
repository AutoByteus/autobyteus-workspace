# TESTING.md text: the test catalog as the map for the impact investigation

Approved with the requirements at SR-008 (autobyteus-823; SR-008 added the `node-test` and `ios` keys, SR-009 the two Android keys, DEC-015; SR-010 keys case modules and package files by their runner, DEC-016). It **adds to** TESTING.md as it stands
on `personal` since `de78c96233` ("require complete impact analysis before selecting tests", the
founder's impact-based testing, autobyteus-820 DEC-010). It changes none of that commit's rules:
"Choosing the path" steps 1–4 and "**Expand only for a stated reason.**" stay the one procedure and
the one whole-suite rule. The catalog is how steps 2 and 3 find and record the tests. Wording may
be tightened; the rules may not change.

## 1. In "Choosing the path", after step 4 (new sub-section)

### Using the test catalog

Every test belongs to one group of the [test catalog](TEST-CATALOG.md). A group is one product
feature; its folders hold only its tests. `others` holds the checks that read the whole code base;
it runs on every ticket. The catalog is the map for steps 2 and 3 above:

- **Step 2, find the tests.** Read the ticket's requirements and design, then the catalog. Pick
  every group whose feature the change touches, and every group that the catalog's "Changes that
  reach other features" names for this kind of change. Then search all tests, gated files
  included, for every name the change removes or renames (a setting key, GraphQL field, route,
  error code, status, test ID, exported function or class, constructor option) and every changed
  owner (a service added to or removed from a shared services object, a required input).
  Every test the search finds is a candidate, whatever its group.
- **Step 3, record the decisions.** The groups not picked are the unaffected areas, each with its
  one-line reason. For the picked groups' tests and the search's hits, decide keep, update, add,
  replace or remove as step 3 says; a new test goes into its group's folder.
  `pnpm test-catalog:files <group>…` prints the picked groups' exact files with the layer key of
  each (see [Test layers](#test-layers)); run the selected ones with that layer's command.
- **Where the record goes.** The implementation engineer writes it in the implementation handoff's
  "Test Impact Plan" before changing code. The API/E2E engineer picks the groups again on its own
  and records them in its coverage investigation's "Independent Group Pick" before it reads the
  handoff's plan, then works from the union. The code reviewer compares the picked groups with the
  diff: a test the ticket changed outside them means the plan or the catalog was wrong; fix the
  plan, and correct the catalog in the same ticket.

**What this can miss.** The catalog and the search find the tests a change reaches through a
feature or a name. They do not find a failure caused by the environment, a failure already on the
base, or a link no name or feature shows (shared data, timing, configuration): step 4's gap check
and "Expand only for a stated reason" stay for those. In a blind replay of 41 past tickets, two
independent picks found about 94% of the tests those tickets had to change, and the search most of
the rest (autobyteus-823).

### Keeping the catalog true

The implementation engineer and the API/E2E engineer are the librarians of every test they add,
change or move; the code reviewer checks their work.

- A new test goes into its group's folder, with a name that says what it proves. A test that
  proves another group's feature moves to that group's folder.
- A new feature gets a new group in the same ticket: a folder and a catalog entry (title, what it
  proves, when it is needed, where its code lives, its folders).
- A folder line covers a folder whose tests are all one group; lines never nest. A test file in a
  folder no line covers is refused, so a librarian adds the test to a group's folder or adds a line.
- When a group's description no longer matches what its tests prove, correct it in the ticket
  that noticed.

## 2. In "Test layers", a column or note: the layer key of each command

The keys `pnpm test-catalog:files` prints, each with its command (the table owns the command; the
list of keys is the one in `scripts/test-catalog/catalog.mjs` `layerOf`, in the same order):
`node-test` (any `*.node-test.mjs`; `node --test <file>`), `server-real-release` (gated; `pnpm -C autobyteus-server-ts test:voice-input-real-release`),
`server-release-record` (release only: `pnpm -C autobyteus-server-ts migrations:record-released`
writes the released migration order, RELEASE.md; a ticket does not run it),
`server-starter` (`pnpm -C autobyteus-server-ts test:starter`), `server-e2e` (`pnpm test:e2e`, or
one file under `env -i`), `server-integration` (`test:integration`), `server-unit` (`test:unit`, or
one file with `vitest run`), `web-electron` (`test:electron`), `web-phone-case`
(a case module the phone probe imports: `test:e2e:mobile-shell --cases=<ids>`),
`web-probe-case:<probe> <arguments>` (a case module another probe imports: `node <probe>
<arguments>`, the arguments the module declares in its `// test-catalog-run:` line because a probe
may run a module only behind a flag), `web-probe` (`node <file>`), `web-linux-install`
(`go test ./...` in `autobyteus-web/linux-install`), `web-nuxt` (`test:nuxt <file> --run`),
`harness:<name>` (`pnpm test:<name>`), `scripts-python` (`python3 -m unittest <file>`),
`scripts-node` (`node --test <file>`), `android-unit` (in `autobyteus-android`:
`./gradlew :app:testDebugUnitTest --tests <class>`, with `ANDROID_HOME` set), `android-device` (in
`autobyteus-android`, on a running emulator or a connected device: `./gradlew
:app:connectedDebugAndroidTest`), `ios` (macOS + Xcode, after the build steps in
`autobyteus-ios/README.md`: `xcodebuild -project autobyteus-ios/AutoByteusMobile.xcodeproj -scheme
AutoByteusMobile -destination '<simulator>' -only-testing:<target> test`, where `<target>` is the
file's first folder under `autobyteus-ios/`), `devkit-template` (`pnpm application-sdk:verify-packed --installed-pnpm-only`, which creates a
starter from the packed template and runs its `test`), `package:<dir>` (`pnpm -C <dir> test`, which
also compiles a package's `*.type-test.ts` files), `package-script:<dir>#<script>` (a file that a
package script other than `test` names: `pnpm -C <dir> <script>`). A key's command runs every file
listed under it.

## 3. In "Cheap gates and whole suites", the cheap gates

Add `pnpm check:test-catalog` (seconds): it fails when a test file is in no group's folder, or a
catalog line is wrong (unknown group, a file instead of a folder, a missing or empty folder, a
repeat, a line inside another line's folder).
