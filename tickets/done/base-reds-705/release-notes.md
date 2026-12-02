## Fixes

- **Removing a setting puts your `.env` file back exactly as it was.** When the app adds a setting to your server's `.env` file and the setting is later removed (from Server Settings, or when the app drops a setting it has retired), the file is restored byte for byte: the line ending that adding the setting introduced goes with it. The setting's own line is the only line that changes: your other settings, comments, blank lines, `export` lines, quoted values and their line endings (Unix or Windows) stay exactly as you wrote them.

## Improvements

- **A new setting follows your file's style.** A setting the app adds to a `.env` file that ends with a line ending is written with its own line ending, so the file still ends the way it did. A file that does not end with one gets a line ending before the new line, as before.

## Good to know

- Checked on a built server through the settings API (set and remove a setting on `.env` files with and without a final line ending, Unix and Windows endings, with comments, an `export` line, a quoted value and a blank line). The Server Settings page itself was not driven by this check.
- If the last line of your `.env` file was `ENABLE_REMOTE_COLLABORATION=…` and it had no line ending, the start-up clean-up of that setting in version 1.5.15-beta.7 removed the line but kept the line ending before it, so your file now ends with a line ending it did not have. That is the only effect of that clean-up on the file; nothing needs fixing, and it is not changed here.
