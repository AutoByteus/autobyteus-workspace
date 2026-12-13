# 792 · API-REV-006 · Desktop / WSL gate failure

- [Desktop 49124166445, job 151112487998](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112487998)
  · `cee95ba020991b3bfdf30cbb7c6ac8a8d9979f64`, build-only, attempt 1.
- Job “Build and verify Windows Linux archive”, step “Build the release
  image, export it for WSL and check the rejoined archive”. Selected raw
  job log lines via `gh api repos/AutoByteus/autobyteus-workspace/actions/jobs/151112487998/logs`
  (2026-12-13 UTC; line 1586 excerpted through the error, not suggestions):

```text
1585 15:02:36.2056144Z WSL desktop programs: copyq, dbus, disable_screensaver, fcitx, tigervnc, xfce
1586 15:02:42.1637756Z [400:400:1213/150242.162513:ERROR:content/browser/zygote_host/zygote_host_impl_linux.cc:130] No usable sandbox!
1591 15:03:27.0691131Z AbortError: The operation was aborted
1600 15:03:27.0694461Z   code: 'ABORT_ERR',
1601 15:03:27.0694724Z   [cause]: DOMException [TimeoutError]: The operation was aborted due to timeout
1608 15:03:27.0696284Z Node.js v22.23.5
1609 15:03:42.1047640Z ##[error]Process completed with exit code 1.
```

**Ours: archive-check environment / Chromium launch incompatibility.**
The exact program list passed. In the network-isolated imported-image check,
`autobyteus-server-ts/docker/wsl/check-archive.sh:59–70` requires the desktop
socket, XFCE session, health and starter PID before invoking
`check-sign-in.mjs:25–32`. Chromium reported the sandbox error on launch,
then the 45-second wait for the local rendered page expired. No successful
page observation or post-open listener inventory. No evidence that this
would clear on a runner retry, or that WSL itself fails the same way.
The log does not establish a specific missing package or host restriction.

No WSL upload; **no matched pair**. No same-commit retry, no substitution
of previous images, no guard bypass. Route to API/E2E per Recovery to
reproduce or document the environment limit and route the fix. Preserve
the browser sandbox and listener assertions. Require a fresh successful
Desktop check on the corrected commit before the paired PC test.
