# Can an npm/image install use Grok's own updater? Real Grok, no account, throwaway HOME per step.
run() { local h=$1; shift; env -i HOME=$h TMPDIR=/tmp PATH=/usr/local/bin:/usr/bin:/bin "$@"; }
where() { echo "   plain 'grok' runs : $(run $1 sh -c 'readlink -f $(command -v grok); grok --version' | tr '\n' ' ')"
 echo "   grok's own folder : $(ls -l $1/.grok/bin 2>/dev/null | awk 'NR>1{print $9,$10,$11}' | tr '\n' ';')"
 echo "   npm global        : $(run $1 npm ls -g --depth 0 2>/dev/null | grep -o '@xai.*')"; }
case $1 in
stable) H=/tmp/u1; mkdir -p $H; echo "# as shipped"; where $H
 echo "# grok update --check --json"; run $H grok update --check --json 2>&1 | tail -3
 echo "# grok update"; run $H grok update </dev/null 2>&1 | tail -8; echo "   exit ${PIPESTATUS[0]}"; where $H
 echo "# config"; cat $H/.grok/config.toml 2>/dev/null | head ;;
storelike) # like the managed store: npm prefix folder, started through a launcher with a fixed path
 H=/tmp/u2; mkdir -p $H /tmp/store/1.0.112 /tmp/store/bin
 run $H GROK_HOME=/tmp/gh npm install --prefix /tmp/store/1.0.112 --no-fund --no-audit --loglevel=error --ignore-scripts=false --include=optional @xai-official/grok@1.0.112 2>&1 | tail -3
 F=/tmp/store/1.0.112/node_modules/@xai-official/grok/bin/grok-native
 printf '#!/bin/sh\nexport GROK_DISABLE_AUTOUPDATER=1\nexec %s "$@"\n' $F > /tmp/store/bin/grok; chmod +x /tmp/store/bin/grok
 L=/tmp/store/bin/grok; echo "# launcher before: $(run $H $L --version)"
 echo "# check"; run $H $L update --check --json 2>&1 | tail -3
 echo "# update through launcher"; run $H $L update </dev/null 2>&1 | tail -8; echo "   exit ${PIPESTATUS[0]}"
 echo "# launcher after : $(run $H $L --version)"; where $H ;;
unified) H=/tmp/u3; mkdir -p $H; echo "# switch, signed out"; run $H grok update --channel unified </dev/null 2>&1 | tail -4; echo "   exit ${PIPESTATUS[0]}"; where $H
 echo "# switch, invented API key"; run $H XAI_API_KEY=fake-key grok update --channel unified </dev/null 2>&1 | tail -4; where $H ;;
esac
