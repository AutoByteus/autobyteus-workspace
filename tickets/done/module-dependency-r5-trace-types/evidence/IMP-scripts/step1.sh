set -u
D=/tmp/98r5-imp-zKEmTVFz
. $D/lib
export D
cd $W
CW=$W
loadcheck
run IMP-01-inventory-before sh $D/inventory.sh || true
run IMP-02-prepare-source iso pnpm -C autobyteus-server-ts prepare:source || true
run IMP-03-journal-before iso env D=$D OUT=$D/journal-before.md sh $D/probe-run.sh || true
echo STEP1-DONE
