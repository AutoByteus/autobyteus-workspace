#!/bin/bash
D=$(cat /tmp/98r10-D.txt); export D; source "$D/lib"; cd $W
bash $D/final.sh_body
ONLY=M12 WITHOUT_SEAM=1 OUT=IMP-06-M12-without-seam-test.log python3 $D/imp-mutations.py > $D/imp-m12.stdout 2>&1
run IMP-10-test-catalog iso pnpm check:test-catalog
run IMP-10-licensing iso python3 scripts/check_licensing.py
run IMP-10-artifact-hygiene iso python3 scripts/check_repository_artifact_hygiene.py
run IMP-09-server-typecheck iso pnpm -C autobyteus-server-ts typecheck
run IMP-09-web-typecheck iso pnpm -C autobyteus-web typecheck
touch $D/final2.done
