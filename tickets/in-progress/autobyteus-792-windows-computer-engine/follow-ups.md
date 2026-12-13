# Follow-ups — autobyteus-792

| ID | What | Where / evidence | Why outside this ticket | Suggested Task | Urgent | Sent |
| --- | --- | --- | --- | --- | --- | --- |
| FU-792-01 | Replacing AutoByteus's Linux base on Windows while keeping its data, for when the node image's system level moves (the starter's in-place updates cover only server packages) | design-spec B.5; `docker/system-level.json`; starter `check-system-level` | Not needed for the first Windows release; base changes are rare | Design and build a base swap for the Windows AutoByteus Linux (export the data folder, import the new base, restore) | No | — |
| FU-792-02 | An import of native-Windows AutoByteus data (1.5.8 and before) into Your AutoByteus, if users ask | DEC-013 | The founder chose no automatic move | Offer an import of `%USERPROFILE%\\.autobyteus\\server-data` | No | — |
| FU-792-03 | Measure 9p over drvfs (a shared Windows folder seen by a computer's virtual machine inside WSL) once the Linux engine (800) lands | design-spec B.13 | Needs 800's build | Measure and, if slow, tune the Linux engine's share on WSL | No | — |
| FU-792-04 | A "Share this folder" action from the Windows folder picker's refusal (today it says to share the folder first, in Shared folders) | design-spec B.9, B.12; DEC-017 | A convenience beyond the approved Shared folders flow | Add "Share it" to the refusal, running the Shared folders Add with that folder | No | — |
| FU-792-05 | A reset of Your AutoByteus's data on Windows (the native Reset server data is not offered there) | DEC-017; `ServerLoading.vue` l.145 | Deleting the node's agents and data is hard to undo, and nobody asked for it | Design a "Reset Your AutoByteus" (unregister and import again, with a clear warning), if users ask | No | — |
