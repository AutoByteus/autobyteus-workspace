# Shared File System screens: review round 1 (2026-12-22)

For the Product Team, on `design/shared-file-system-834` @ `0354240e`. The founder agreed to send this.
Screenshots: `/Users/normy/.cache/sfs834-review/` (taken before the baseline update unless the name starts with `v2-`).

## A. Decided by the founder

- **A1. No extra click to share.** The Folder and Name fields and the Share button are on the page from the start. The
  "Share a folder…" button and the form's Cancel go away. This replaces your D1 (form opened from a button).
- **A2. Two matching headings:** "Shared from other computers" (was "Shares on your nodes") and "Shared from this
  computer". The second stays the same before and after sharing (today it becomes "Sharing projects"; the share's name
  then needs its own place in the details).
- **A3. Empty list:** "No other computer shares a folder yet.", with your guidance line below it.

Page as he saw it: Shared from other computers (rows with Connect), then Shared from this computer (Folder with
Browse…, Name, Share). Name stays filled in from the folder and can be changed. Same meaning in zh-CN.

## B. Must fix

- **B1.** On a Mac the disk button fills in `//`, which is refused (`a3-chip.png`). The system disk's button should not
  lead to a refusal: leave it out, or fill in a folder the user may share.
- **B2.** Add the founder's real case: a Mac with a big external disk, `/Volumes/BigDisk` (4 TB). Its disk button is
  shown and a folder on it can be shared. Today a folder there is refused.
- **B3.** The shared disk is unplugged or not mounted. Show it on the storage computer (what is wrong, what to do, that
  it goes on by itself when the disk is back) and on the connected computers. The folder is never created on the system
  disk in place of a missing disk: a path under a disk that is not there is refused with that reason.
- **B4.** Off and then On: the open page stays on "shared-file-system is turned off on this node." while the card says
  Connected (`n-off-on.png`).
- **B5.** Switching Off: warn first that agents working in the folders get errors, as Remove does. While Off, no red
  raw id in the page (`m-off.png`), and the workspace menu does not offer the share.
- **B6.** The storage computer's own workspace menu lists the folder it shares, at the same
  `/Volumes/autobyteus-shared/<name>` path. Today: nothing (`m-storage.png`).
- **B7.** When the storage computer stops sharing, a computer that was connected says so ("linux-box stopped sharing
  projects.") until the user dismisses it. Today the row vanishes.
- **B8.** Copy and Copy path say "Copied" only when it was copied; otherwise say it was not, with the text selectable.

## C. Cleaner

- **C1.** Browse… beside Folder, only in the window of the computer itself; elsewhere the path is typed. The app has a
  folder window already; the call from the extension page is mine to design.
- **C2.** "this Mac" / "this computer" instead of "Embedded Node" in the page's own sentences when it is the window's
  own computer; the node's name otherwise.
- **C3.** When not reachable, the card line and the row say the same sentence twice: say it once in full.
- **C4.** Right after Connect the card line contradicts the row for up to 4 s.
- **C5.** The card's status line is English in zh-CN. Show it in Chinese; the mechanism is mine to design.
- **C6.** At 390 px a folder path breaks inside a word (your finding).

Kept: names use lowercase letters, digits, - and _ only. A folder "Big Disk" should be suggested as `big-disk`.

## Answers

Q4 is closed by the baseline (853). Q1, Q2, Q3 and Q5 go to the founder with the next version; keep them as drawn.

## Not verified

Windows (not available there; please check your seed shows it). Tapping inside the extension page on a real phone.
