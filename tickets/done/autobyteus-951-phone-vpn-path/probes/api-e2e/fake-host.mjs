// Preloaded into the test node: it says a made-up computer name and LAN address, so this computer's own appear nowhere.
import cp from 'node:child_process';
import os from 'node:os';
import util from 'node:util';
import { syncBuiltinESMExports } from 'node:module';

const realExecFile = cp.execFile;
const answer = { stdout: `${process.env.FAKE_COMPUTER_NAME || 'Home Mac'}\n`, stderr: '' };
const asksName = (file) => file === '/usr/sbin/scutil';
function execFile(file, ...rest) {
  if (!asksName(file)) return realExecFile.call(this, file, ...rest);
  process.nextTick(rest.at(-1), null, answer.stdout, answer.stderr);
  return undefined;
}
execFile[util.promisify.custom] = (file, ...rest) =>
  (asksName(file) ? Promise.resolve(answer) : realExecFile[util.promisify.custom](file, ...rest));
cp.execFile = execFile;

os.hostname = () => 'home-mac.local';
const realInterfaces = os.networkInterfaces;
os.networkInterfaces = () => ({
  lo0: realInterfaces.call(os).lo0,
  en0: [{ address: '192.168.1.20', netmask: '255.255.255.0', family: 'IPv4', mac: '02:00:00:00:00:01', internal: false, cidr: '192.168.1.20/24' }],
});
syncBuiltinESMExports();
