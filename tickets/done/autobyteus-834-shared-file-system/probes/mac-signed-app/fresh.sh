# fresh.sh [reset]: end every copy of the app in my VM, optionally forget macOS's answer, start one copy.
cd $HOME/.cache/sd834
[ "$1" = reset ] && R='tccutil reset SystemPolicyNetworkVolumes com.autobyteus.app >/dev/null;'
tools/ssh.sh n "pkill -9 -f AutoByteus.app/Contents; sleep 2; $R bash ~/j/app.sh >/dev/null; sleep 14; pgrep -f 'MacOS/AutoByteus\$|MacOS/AutoByteus --remote' | wc -l"
