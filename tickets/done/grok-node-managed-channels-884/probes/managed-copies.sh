# 884: the design's node install step by step in our image: install into staging, keep one file, run agents in one home that already holds a sign-in file. No account.
# docker run --rm --entrypoint bash -v <probes>:/s:ro -v <downloaded installers>:/in:ro <image> /s/managed-copies.sh links | "<version>:<case> ..."
store=/tmp/store/grok; H=/tmp/home; mkdir -p $H/.grok; echo '{"marker":"sign-in"}' > $H/.grok/auth.json; printf '[ui]\nmarker = "mine"\n' > $H/.grok/config.toml
base=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
inst() { s=/in/install.sh; case $1 in 2.*) s=/in/unified_install.sh;; esac; mkdir -p $2/.tmp; env -i HOME=$2 GROK_HOME=$2/.grok GROK_BIN_DIR=$2/.grok/bin TMPDIR=$2/.tmp PATH=$3 bash $s $1 </dev/null >/tmp/out 2>&1; echo "install $1 exit $?: $(grep -v '^ ' /tmp/out | tail -1 | cut -c1-120)"; }
if [ "$1" = links ]; then
 echo "# the 1.x script with the server's PATH: links outside its folder"; inst 1.0.116 /tmp/a $base; ls -l /usr/local/bin | grep '/tmp/a'; rm -f /usr/local/bin/{grok,agent,gork}
 echo "# the same with its own bin first on PATH"; inst 1.0.116 /tmp/b /tmp/b/.grok/bin:$base; echo "links outside: $(ls -l /usr/local/bin | grep -c '/tmp/b')"; exit; fi
sum() { (cd $H/.grok && sha256sum auth.json config.toml | cut -c1-12 | tr '\n' ' '); }
echo "sign-in and settings before: $(sum)"
for part in $1; do v=${part%%:*}; c=${part#*:}
 if [ ! -e $store/$v/grok ]; then D=/tmp/staging/$v; inst $v $D $D/.grok/bin:$base; mkdir -p $store/$v; mv "$(readlink -f $D/.grok/bin/grok)" $store/$v/grok; rm -rf $D; echo "kept: $(du -h $store/$v/grok | cut -f1); links outside: $(ls -l /usr/local/bin | grep -c staging); in /tmp: $(ls /tmp | tr '\n' ' ')"; fi
 echo "== $v $c"; env -i PATH=$(dirname $(command -v node)):/usr/bin:/bin HOME=$H TMPDIR=/tmp XAI_API_KEY=fake-key node /s/turn-ends-and-compaction.mjs $store/$v/grok $c 2>&1 | cut -c1-900; echo "sign-in and settings: $(sum)"
done
du -sh $H/.grok/* | sort -h | tail -2; ls -A $H; ls -l $store/*
