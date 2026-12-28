# A fresh "Don't Allow": quit, let macOS forget its answer (tccutil), start, press Connect, click "Don't Allow" in
# macOS's own window. Usage: r4-refuse.sh <shot name>
cd $HOME/.cache/e834-api; source tools/r4.sh
bash tools/restart.sh quit-only >/dev/null
S e834-n 'tccutil reset SystemPolicyNetworkVolumes com.autobyteus.app' >/dev/null
bash tools/restart.sh start-only
node tools/press-connect.mjs
vnc shot shots/$1-question.png; cp shots/$1-question.png $E/$1-question.png
mark dont-allow-click; vnc click 905 592; sleep 5
page $1-refused
