## Fixes

- Editing, adding or removing an MCP server no longer drops other settings you added to `mcps.json`, or fields of a server the app does not know. The app now changes only that server's entry: your other top-level keys, the other servers' entries, and the file's indentation and line endings stay as you wrote them. The same holds when you import servers and when you move MCP secrets to the vault. A save that changes nothing writes nothing, and a file that is not valid JSON, or that lists a server twice, is left untouched with the reason given.

Checked on a built server with test data, through the same calls the Settings page makes. The Settings page itself was not driven.
