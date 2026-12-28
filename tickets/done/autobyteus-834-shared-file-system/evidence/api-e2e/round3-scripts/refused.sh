# A fresh refusal: ask again (tccutil), restart the app, press Connect, answer macOS "Do not Allow".
cd $HOME/.cache/e834-api
S() { ssh -F /dev/null -i ssh/id -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o BatchMode=yes -o ConnectTimeout=15 admin@$(cat ip-e834-n) "$1"; }
bash tools/restart.sh quit-only >/dev/null
S 'tccutil reset SystemPolicyNetworkVolumes com.autobyteus.app'
bash tools/restart.sh start-only
cat > tools/press-connect.mjs <<'JS'
import { attach, delay, sharePage } from './desk.mjs'
const d = await attach()
const f = await sharePage(d)
await f.locator('[data-act="connect"]').first().click()
await delay(4000)
await d.browser.close()
JS
node tools/press-connect.mjs
node --openssl-legacy-provider tools/vnc.mjs logs/tart-n.log shot shots/${1:-n}-question.png >/dev/null
node --openssl-legacy-provider tools/vnc.mjs logs/tart-n.log click 905 592 >/dev/null
sleep 5
node tools/d07.mjs ${1:-n}-refused | grep -E "projects|Not allowed|Connect|Disconnect" | head -4
S 'tail -2 ~/j/watch.log'
