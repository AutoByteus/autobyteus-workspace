# Helpers inside a test VM (macOS or Linux). ~/p holds the prototype; ~/disk is the shared folder; $M is where it is mounted.
export PATH=$HOME/p:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin DEPS=$HOME/p/nm
cd ~/p; M=/Volumes/autobyteus-files/projects; PORT=47834
now() { perl -MTime::HiRes=time -e 'printf "%.2f", time'; }
took() { local a=$(now); "$@"; local r=$?; echo "   [$(perl -e "printf '%.2f', $(now)-$a") s, exit $r]"; }
bg() { local log=$1; shift; nohup "$@" >> $log 2>&1 < /dev/null & }
files() { pkill -f "[f]iles-mac|[o]wn-" ; mkdir -p ~/disk; bg files.log ~/p/own-$1 ~/disk ~/p/s.sock $2; sleep 0.5; }
storage() { bg storage.log node node.mjs storage $PORT ~/p/s.sock; sleep 0.7; }
storage_stop() { pkill -f 'node.mjs storage'; }
client() { pkill -f 'node.mjs client'; bg client.log node node.mjs client $PORT; sleep 1.2; DOOR=$(perl -ne '/"port":(\d+)/ and print $1' door.json); TOKEN=$(perl -ne '/"token":"([^"]+)/ and print $1' door.json); }
door() { DOOR=$(perl -ne '/"port":(\d+)/ and print $1' door.json); TOKEN=$(perl -ne '/"token":"([^"]+)/ and print $1' door.json); }
MACOPTS=${MACOPTS:-vers=3,tcp,noresvport,locallocks,soft,intr,timeo=100,retrans=2,actimeo=3,dumbtimer}
mount_mac() { /sbin/mount_nfs -o $MACOPTS,port=$DOOR,mountport=$DOOR "127.0.0.1:/${1:-$TOKEN}" "${2:-$M}"; }
