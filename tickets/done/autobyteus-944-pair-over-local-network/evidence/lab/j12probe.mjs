// J-12 probe: the built server's LocalNetworkBrowser, a new one per trial (no answer kept from an earlier trial), asked
// as often as the page asks (5 looks of 1 s). args: <B's address> <trials>. Run inside computer a's namespace.
import { LocalNetworkBrowser } from "/home/labuser/w/repo/autobyteus-server-ts/dist/private-network/local-network-browser.js";
const [wanted, trials] = [process.argv[2], Number(process.argv[3])];
const firstAt = [];
for (let trial = 0; trial < trials; trial += 1) {
  const browser = new LocalNetworkBrowser();
  let at = 0;
  for (let look = 1; look <= 5 && !at; look += 1) if ((await browser.found()).some((node) => node.address === `http://${wanted}:29695`)) at = look;
  firstAt.push(at);
  browser.close();
}
const by = (n) => firstAt.filter((at) => at && at <= n).length;
console.log(`trials ${trials}: listed within look 1: ${by(1)}, 2: ${by(2)}, 3: ${by(3)}, 4: ${by(4)}, 5: ${by(5)}; never: ${firstAt.filter((at) => !at).length}`);
process.exit(0);
