# Evidence index: autobyteus-801

Everything here is nonsecret: no key, token, or personal file. The catalog private key was never read.

## `phase-a/` (the publication, checked from the public URLs)

- `01-package-release.txt`: tag, *Release an extension* run 49585611780, assets, hashes, packed-vs-source comparison, local `npm test`.
- `02-catalog-entry.txt`: the added entry, `check-catalog`, gitleaks, the three unchanged entries.
- `03-catalog-release-and-verification.txt`: *Release the catalog* run 49586173619, signature checks with the repository key and the v1.5.17 built-in key, the tamper control, the entry comparison.
- `public-url-propagation.txt`: how long GitHub's edge served the old catalog (FU-801-04).
- `public-extensions-catalog.json` and `.sig`, `baseline-before-extensions-catalog.json` and `.sig`: the catalog files after and before.

## `phase-b/` (the Mac check, numbered in the order it ran)

| Files | What |
| --- | --- |
| `00` to `01` | baseline before (uptime, Docker Desktop VM pid, `~/.lima`, `~/.docker`), instance start |
| `02` | the card before Install (JSON and PNG): Result 1 |
| `03`, `04`, `24` | Install, state after it, per-phase durations |
| `05` to `07` | card and panels after Install, instance restart with a throwaway `HOME`, after the restart |
| `08` to `10` | first computer: Docker events, extension log, Lima boot lines, in-use proof; the Computers tab PNG |
| `11` to `13` | second and third computers, folder sharing |
| `14` to `16` | stop and start, engine stop after the last computer, warm start |
| `17`, `18` | Turn Off with a computer running, Turn On |
| `19` | macOS policy-log check (Gatekeeper, TCC, amfid) |
| `20`, `21` | Remove and what stayed |
| `22`, `23` | reinstall and the second first-computer timing |
| `25` | quit the app with a computer running |
| `26` | the isolated instance's log (nonsecret) |
| `27` | final cleanup check |
| `*-uptime-*.txt` | `uptime` at each heavy step (the founder's machine-load rule) |

## `tools/` (what drove the test)

- `ext-driver.mjs`: CDP driver for the Extensions card and computers panel (Node 22 `WebSocket`).
- `edocker.sh`: the engine's own Docker CLI under `env -i`, engine socket only (never Docker Desktop).
- `verify-catalog.mjs`, `add-entry.mjs`: Phase A catalog signature check and entry append (with a serialization round-trip check).
- `phases.mjs`: Install phase durations from the extension log.

The machine paths inside the files (`/private/tmp/ab801i`, `/tmp/autobyteus-801-scratch`) were the test's own and are deleted.
