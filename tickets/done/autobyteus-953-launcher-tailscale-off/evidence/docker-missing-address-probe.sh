#!/bin/bash
# autobyteus-953: what Docker says when a published address is not this computer's (192.0.2.10 is documentation space),
# and whether an old container can be kept and restored. Own names only, no volumes, no launcher labels.
IMG=autobyteus/autobyteus-server:beta; P=48953; OLD=abx953-old; NEW=abx953-new
cleanup(){ docker rm -f -v $OLD $NEW $OLD-kept >/dev/null 2>&1; }
trap cleanup EXIT; cleanup
t(){ perl -MTime::HiRes=time -e 'printf "%.2f\n", time'; }
echo "## A run on a missing address"; s=$(t)
docker run -d --pull never --name $NEW --entrypoint sleep -p 127.0.0.1:$P:8000 -p 192.0.2.10:$P:8000 $IMG 600 2>&1; echo "exit=$? secs=$(echo "$(t)-$s"|bc)"
docker inspect --format 'left behind: {{.State.Status}} err={{.State.Error}}' $NEW
echo "## B start of a container published on a missing address"
docker start $NEW 2>&1; echo "exit=$?"; docker rm -f -v $NEW >/dev/null
echo "## C taken port, for comparison"
docker run -d --pull never --name $OLD --entrypoint sleep -p 127.0.0.1:$P:8000 $IMG 600 >/dev/null; echo "old exit=$?"
docker run -d --pull never --name $NEW --entrypoint sleep -p 127.0.0.1:$P:8000 $IMG 600 2>&1; echo "exit=$?"; docker rm -f -v $NEW >/dev/null
echo "## D keep and restore: stop, rename, failed run, rename back, start"; s=$(t)
docker stop -t 2 $OLD >/dev/null; docker rename $OLD $OLD-kept
docker run -d --pull never --name $NEW --entrypoint sleep -p 127.0.0.1:$P:8000 -p 192.0.2.10:$P:8000 $IMG 600 >/dev/null 2>&1; echo "new exit=$?"
docker rm -f -v $NEW >/dev/null; docker rename $OLD-kept $OLD; docker start $OLD; echo "restore exit=$? secs=$(echo "$(t)-$s"|bc)"
