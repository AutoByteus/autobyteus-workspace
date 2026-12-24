# API-V01 to V06: the virtual desktop

The scripts that drove the QEMU/KVM Ubuntu 26.04 machine. They expect the machine's data under `/var/tmp/ab60-vm-round2`
and reach only that machine, through QEMU's monitor socket and SSH on 127.0.0.1.

- Set up: `vm-start.sh`, `login.sh`, `guest-setup.sh`, `catalog.mjs`, `install-managed.sh`; `ssh.sh`.
- Drive: `vm.py` (screen, keyboard, mouse), `watch.py` (samples the screen for GNOME's permission window), `act.sh` (one
  message to the agent), `open-run.sh`.
- Restarts: `cycle.sh`, `relaunch.sh` (from the app's own scope), `relogin.sh`, `lock-mid-turn.sh`; `grants.sh` prints the
  app id each stored permission belongs to and the node server's scope.
