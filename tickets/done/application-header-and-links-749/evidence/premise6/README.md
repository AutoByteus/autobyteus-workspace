# P6 — does the window's activation stay consumed after AutoByteus opens a link? (implementation, IR-001)

Why: the browser probe (`probe-browser-run2`, HL-04) read the window's activation about 150 ms after Open and found it
active again, although `window.open` had just run. Its clicks are Playwright's (CDP `Input.dispatchMouseEvent`).

Measured:

- Headless Chromium 145, CDP clicks (`/tmp` scratch, not kept; same as the probe): a mouse click whose handler calls
  `window.open` reads `isActive` true before and false right after; **5 ms later it is true again**, with no new input,
  and stays true. A key press (Enter) stays consumed.
- Electron 42.11.16 (Chromium 148), hidden window, no dock icon, input through `webContents.sendInputEvent` (the native
  input path, as A-02): `main.cjs`, output `drive.log`. A mouse click on a host button, a key press, and a click followed
  by the host's denied `window.open('about:blank')`: **false right after and still false 5 ms … 1 s later** in all three.

Conclusion: on the native input path the consumption holds (A-14 stands). The re-activation is an effect of CDP's
synthesized mouse input; A-14's own log shows it too (`hostActive: true` in the report 300 ms after consuming, a CDP
click). Probes that click through CDP must read consumption at the moment of the open, not afterwards; the browser probe
now records `before`/`after` around each `window.open` AutoByteus makes.

Run: `electron main.cjs --user-data-dir=<new temp folder>` with the worktree's `autobyteus-web/node_modules/.bin/electron`.
