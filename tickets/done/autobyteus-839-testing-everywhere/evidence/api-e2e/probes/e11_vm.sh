#!/bin/bash
# E-11, E-12: boot the throwaway VM, copy the Proofline branch and the guest script in, run it.
S=/private/tmp/api839.6Qy2FV
T=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-839-testing-everywhere/tickets/in-progress/autobyteus-839-testing-everywhere
P="$T/api-e2e-test-progress.md"
E="$T/evidence/api-e2e/E-11-proofline-linux.txt"
LC="$S/scripts/lc.sh"
"$S/scripts/progress-row.sh" "$P" E-11 Started "" "Lima VM pl839; guest script guest_proofline.sh (also E-12)"
git -C "$S/work/pl" bundle create "$S/vm/pl.bundle" HEAD > /dev/null 2>&1 || exit 1
"$LC" start --tty=false --name pl839 "$S/scripts/lx.yaml" > "$S/logs/vm-start.log" 2>&1 || { tail -5 "$S/logs/vm-start.log"; exit 1; }
"$LC" copy "$S/vm/pl.bundle" pl839:/tmp/pl.bundle && "$LC" copy "$S/scripts/guest_proofline.sh" pl839:/tmp/guest_proofline.sh || exit 1
{
  echo "# E-11 (and E-12) Proofline on Linux — throwaway Lima VM, no mounts — $(date -u '+%Y-%m-%d %H:%M:%S') UTC"
  "$LC" shell --workdir /tmp pl839 bash /tmp/guest_proofline.sh 2>&1
} > "$E"
cat "$E"
