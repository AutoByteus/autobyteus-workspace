# API-V01 to V06: the virtual desktop

The scripts that drove the QEMU/KVM Ubuntu 26.04 machine. They expect the machine's data under `/var/tmp/ab60-vm-round2`
and reach only that machine, through QEMU's monitor socket and SSH on 127.0.0.1.

- Set up: `vm-start.sh`, `login.sh`, `guest-setup.sh`, `catalog.mjs`, `install-managed.sh`; `ssh.sh`.
- Drive: `vm.py` (screen, keyboard, mouse), `watch.py` (samples the screen for GNOME's permission window), `act.sh` (one
  message to the agent), `open-run.sh`.
- Restarts: `cycle.sh`, `relaunch.sh` (from the app's own scope), `relogin.sh`, `lock-mid-turn.sh`; `grants.sh` prints the
  app id each stored permission belongs to and the node server's scope.

## Round 3

- The install is the app's own: open the downloaded AppImage from Files, accept its window, type the Ubuntu password. No
  `install-managed.sh`. It needs the AppImage built with a loopback test origin (`../API-V05-test-origin-build-only.diff`,
  `../API-V05-build.sh.txt`, `../API-V05-build-newer-version.sh.txt`), `github.com` pointed at 127.0.0.1 in the guest's
  `/etc/hosts`, and the signed release record served on 127.0.0.1:18889.
- Update (API-V05): put the newer AppImage and `beta-linux.yml` into the origin's `updates/`, then in the app turn on
  "Receive beta updates", Check, Download, "Install & Restart".
- `act.sh` sends into whatever window is in front: bring AutoByteus forward and look first. It now says whether the node
  received the message. `runlog.sh`/`runlog.py` print the conversations from the node's records; `unlock.sh` unlocks;
  `removed-state.sh` prints what Remove must leave behind; `p09.py` counts looks without a picture (runs in the guest).
- The machine was left powered off. The Codex login link was removed: to run agents again, first
  `ln ~/.codex/auth.json /var/tmp/ab60-vm-round2/codex-login/auth.json`, and remove that link afterwards.

## Round 4

- The same machine. Setup was the released 1.5.21-beta.5 installed by its own installer, then the merged build put in
  place of the managed install's AppImage (`install -m 0555 -o abdesk-1000 -g abdesk-1000`, app not running).
- `catalog-r4.mjs <published dir> <fresh extensions clone> <published catalog.json> <out>`: the throwaway signed catalog.
  Its public key goes in both `~/.config/systemd/user/org.gnome.Shell@ubuntu.service.d/` and
  `~/.config/systemd/user.conf.d/`: an app opened from Files takes the second.
- `fs-standin-autobyteus-file-server.py.txt`: stand-in for the unreleased file server (API-V09), served as a
  `.tar.gz` with `SHA256SUMS` and named by `AUTOBYTEUS_FILE_SERVER_PROGRAM_URL`.
- `../API-V-round4-build.sh.txt`: the build of the merged commit with build-only trust.
- Codex writes token-like strings into `~/.codex/logs_*.sqlite` inside the machine: shred those files after agent runs,
  and keep the machine's folder `0700`.
