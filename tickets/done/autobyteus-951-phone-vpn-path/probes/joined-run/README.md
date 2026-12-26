# Joined run: program, extension, node, web page and the Android app

One test-owned node on this computer (its own data folder, loopback only), a test catalog with the extension packed
from its worktree, the VPN program built from its worktree, the web app in headless Chrome, and an Android emulator
with the real WireGuard app as the phone. The result of the implementation's run is `evidence/IMP-09-joined-run.txt`.

## Safe on a computer that has its own AutoByteus

- The node gets a made-up computer name ("Home Mac") and LAN address (`fake-host.mjs`).
- The program build asks no outside service for the internet address (step 1).
- Choose a UDP port nobody uses: the computer may run its owner's own AutoByteus VPN. Never stop a program by name.
- The program asks the router for nothing (no UPnP, no NAT-PMP). With the macOS firewall on, it may ask to allow
  incoming connections: that changes the owner's firewall rules, so ask him first or run in a container.

## Run

1. Program release folder: copy the program's source at the ticket's commit, set `address.Services` to
   `http://127.0.0.1:9` in `internal/vpn/address/address.go`, then
   `CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -X main.version=0.2.0" -o stage/autobyteus-vpn ./cmd/autobyteus-vpn`,
   pack it with a README.md and THIRD_PARTY_NOTICES.txt as `autobyteus-vpn-0.2.0-darwin-arm64.tar.gz` and write
   `SHA256SUMS` beside it.
2. Build the node (`pnpm -C autobyteus-server-ts build`) and the phone web page (`pnpm -C autobyteus-web
   build:mobile-web`); link it as `autobyteus-server-ts/mobile-web` -> `../autobyteus-web/dist-mobile/public`
   (remove the link afterwards).
3. `env -i HOME="$HOME" PATH="$PATH" TMPDIR="$TMPDIR" USER="$USER" node harness.mjs <worktree> <extensions worktree>
   <release folder> <run folder>`; wait for `<run folder>/ready.json`.
4. Emulator (`-read-only`), with the WireGuard app from https://download.wireguard.com/android-client/ and the app's
   debug APK. The VPN's address is `10.0.2.2` (this computer, seen from the emulator).
5. Drive the page with `step.sh` (`JOINED_RUN=<run folder>`), the phone with `ui.py`. `decode` (`swiftc -o decode
   decode.swift`) reads a code from a screenshot of it into an owner-only file without printing it; the WireGuard app
   imports that file, and `share.py` hands a text to AutoByteus as a scan would. Delete those files at once: they are
   keys and pairing links. Screenshot the page with the code masked.
   Force-stop the app before `share.py`: Android does not hand a second `am start` share to the open task.
6. Stop: create `<run folder>/steps/999-stop.js`.
