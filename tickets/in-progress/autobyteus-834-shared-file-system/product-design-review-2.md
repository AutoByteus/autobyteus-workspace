# Shared File System screens: review round 2 (2026-12-22)

For the Product Team, on `design/shared-file-system-834` @ `ffa639f4`. The founder left the approval to this review: the
screens checked against how the product and the code work. Layout, order and wording are good. Four gaps are left.

## Must change

- **D1. The path is `/Volumes/autobyteus-files/<name>`**, not `/Volumes/autobyteus-shared/<name>`, everywhere (page, setup
  step, macOS window, terminal, workspace menu). Reason: AutoByteus already has the folder `~/AutoByteus-Shared`, which
  agents and virtual computers call `autobyteus-shared` (Computer Engine, "Shared folders", on the same Extensions page).
  Two different places with one name would mislead agents. The AutoByteus NFS tool also mounts at the old path.
- **D2. macOS asks for permission itself** the first time an app uses an external disk, and may do so for a folder from
  another computer. The user can refuse. Add that state:
  - storage Mac, Share on BigDisk refused by macOS: say that macOS does not let AutoByteus use BigDisk and where to allow
    it (System Settings → Privacy & Security → Files and Folders → AutoByteus), with Try again;
  - storage Mac, permission taken away later while sharing: the same reason instead of "Connect BigDisk again";
  - connected Mac: the same for the shared folder.
  macOS's own question is not product UI; draw it like the password window if it helps the walk.
- **D3. Share and Connect can fail**, and today nothing can show it. Add one failed state each, in its own place (the row,
  the form), with the reason in one sentence and Try again; the typed fields stay. Reasons to draw:
  - Connect: this computer already uses a folder with the same name from another computer. (Two computers can share the
    same name when one was off while the other started.) Say which computer, and that disconnecting it frees the name;
  - Connect or Share: anything else ("It didn't work. View log has the details.").
- **D4. "Add it under Nodes" is not enough: the two computers must be paired.** A computer that is only in the Nodes list
  does not show its folder. Change the guidance to: "If that computer isn't paired with this one yet, pair them under Nodes
  first." Show it also when a list is there but the wanted computer is not in it, if you find a quiet way; not a must.

## Checked and right as drawn

One administrator step per computer, on Linux too (now proven: later mounts need no password). Several computers at once
(three clients proven on Linux). Several connected folders. Reconnecting by itself. Disconnect, Stop, Off and Remove with
agents at work: they get errors. The share's name at the same path on the storage computer. The workspace menu. "Not
reachable" for a computer seen before.

DC-005 to DC-009 are accepted in principle: all five are optional additions. I own their final form.

## Please keep

Everything else, the seeds included. New seeds for D2 and D3, and tell me their names. Check at 1440 and 390 px, English
and Chinese.
