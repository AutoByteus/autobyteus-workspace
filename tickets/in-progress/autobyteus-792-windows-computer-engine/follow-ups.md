# Follow-ups — autobyteus-792

| ID | What | Where / evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-792-01 | Replacing AutoByteus's Linux base on Windows while keeping its data, for when the node image's system level moves (the starter's in-place updates cover only server packages) | design-spec B.5; `docker/system-level.json`; starter `check-system-level` | Not needed for the first Windows release; base changes are rare | Design and build a base swap for the Windows AutoByteus Linux (export the data folder, import the new base, restore) | No | — |
| FU-792-02 | An import of native-Windows AutoByteus data (1.5.8 and before) into Your AutoByteus, if users ask | DEC-013 | The founder chose no automatic move | Offer an import of `%USERPROFILE%\\.autobyteus\\server-data` | No | — |
| FU-792-03 | Measure 9p over drvfs (a shared Windows folder seen by a computer's virtual machine inside WSL) once the Linux engine (800) lands | design-spec B.13 | Needs 800's build | Measure and, if slow, tune the Linux engine's share on WSL | No | — |
