# Follow-Ups

| ID | Problem | Evidence | Suggested Task | Sent |
| --- | --- | --- | --- | --- |
| FU-1049-01 | The next Windows release must carry this fix and its release text; until then, updating an older version to 1.5.22 deletes the data of people whose program is in `X:\AutoByteus` | `evidence/control/`, IN-1 to IN-3 | Not a new Task: whoever prepares the next release reads REQ-012. Recommend releasing soon; needs the user's word | |
| FU-1049-02 | A translated text shows a value wrong when the value holds `$$`, `$&`, a dollar with a backtick or a dollar with a quote, such as a folder name with `$$` in the first-start size line. Not urgent; older than this ticket, which adds one more such text | `autobyteus-web/localization/runtime/localizationRuntime.ts`: `interpolateMessage` passes values to `replaceAll` as replacement patterns; a value `D:\my$$apps` comes out as `D:\my$apps` | Small Task: pass a function as the replacement, with a test | |
