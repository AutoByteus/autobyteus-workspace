# Solution Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| SR-002 | Implementation confirms SIR-002 as a product defect (2026-12-02) | SR-001 | The fix makes append and removal exact inverses (deviation accepted); reported urgent to the PM | `solution-revision-record.md` |
| SR-001 | Task autobyteus-705 from `/project_task_manager` (2026-12-02) | N/A | Three regression suspects; one likely product defect (SIR-002: a `.env` removal that is not the inverse of the add); designed Medium / Low, direct, with a Design Impact stop for larger product fixes | all |

### SR-002 — SIR-002 confirmed as a product defect; the fix covers append and removal (accepted)

- **Confirmed by implementation:** the red spec `tests/unit/config/environment-assignment-lines.test.ts` fails 5 of 13 on the base `f63dbee98d`. Adding a setting and then removing it changes the user's `.env` bytes when the file has no final newline (`\n`, `\r\n`, and a one-line file).
- **Why it showed now:** the writer dates from 2026-08. 623's `a28445e787` removed the probe's `DB_TYPE`/`DATABASE_URL` lines, so SIR-002's retired key became the file's last line. The probe bisect is to confirm this.
- **Deviation accepted:** a removal-only fix cannot be the exact inverse, because `upsert` gives the same bytes for `A=1` and `A=1\n`. So the append follows the file's convention: a file that ends with a line ending gets the new line with one, and a file without one gets an ending before it, as today. The removal of a last line with no ending also takes back the ending before it. Add-then-remove is now byte-identical both ways. Same owner, small.
- Reported to the PM at once as an urgent product defect (2026-12-02).

### SR-002 addendum: the PM's two checks (2026-12-02)

**(1) Other writers of user-owned files in the data folder (code read):**
- **Fixed by 705 (one shared helper, `environment-assignment-lines.ts`):**
  - `AppConfig` set (`updateEnvironmentAssignmentFile`, `replaceEnvironmentAssignmentFileDurably`, `app-config.ts:472, 491`);
  - `AppConfig` remove and the retired-settings cleanup (`removeEnvironmentAssignmentFromFile`, `app-config.ts:508, 538`);
  - the speech-model migration (`config/migrations/retired-speech-model-selection.ts:25`).

  The settings page writes through `AppConfig`.
- **Same pattern, its own code, not changed here:** autobyteus-661's sealed migration `peers-to-node-keys` (`withoutSwitch`, `peers-to-node-keys-migration.ts:64–68`) drops `ENABLE_REMOTE_COLLABORATION` lines. If that line is the file's last and has no ending, the previous line's ending stays. It is released (v1.5.15-beta.7) and sealed (the Data Migration Guideline), so it is recorded, not changed. → follow-up.
- **Other user-owned files the app rewrites, to check:** `mcps.json` (`mcp-server-management/providers/file-provider.ts`) and `remote-collaboration/peers.json` (the same migration). Whether they keep bytes they did not change was not read here. → the same follow-up.

**(2) "The writer never touches a line it did not add":** precisely, the writer changes only the line or lines of the **key it sets or removes**; every other line (other keys, comments, blank lines, `export` prefixes, quoting, line endings) stays byte-identical. Setting a key the user already wrote replaces that line's value in place, by design (the settings page changes the user's value). A spec proves it (AC-004 below).

### SR-002 addendum 2: `mcps.json` and `peers.json` read (the PM's request, 2026-12-02)

- **`mcps.json` can change bytes it did not add.** `mcp-server-management/providers/file-provider.ts` `create` / `update` / `deleteByServerId` (lines about 170–210) rewrite the whole file through `updateJsonFile` (`persistence/file/store-utils.ts:10`, `JSON.stringify(value, null, 2) + "\n"`), and each updater returns only `{ mcpServers }`. So:
  - a **top-level key other than `mcpServers` that the user added is dropped**;
  - every other server's entry is re-serialized (indentation and spacing normalized; key order kept, as JSON.stringify keeps insertion order);
  - an updated server's entry is replaced as a whole by `toStandardEntry`, which keeps only the fields it knows.

  → part of the ONE follow-up, not fixed in 705.
- **`peers.json`** (`remote-collaboration/settings/peer-directory.ts` → its store) is written only by the app, from its own records, and is not a file the user edits. A rewrite reflects the app's own data, so it needs no follow-up.
- **The sealed, released `peers-to-node-keys` migration stays as released** (the PM). Its one-time effect is a trailing line ending on a `.env` that had none: recorded in the follow-up and in the release notes line.
