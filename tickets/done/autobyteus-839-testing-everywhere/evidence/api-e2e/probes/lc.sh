#!/bin/bash
# limactl with everything kept inside the scratch folder.
V=/private/tmp/api839.6Qy2FV/vm
exec env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin HOME="$V/home" LIMA_HOME="$V/lh" TMPDIR=/private/tmp TERM=dumb "$V/lima/bin/limactl" "$@"
