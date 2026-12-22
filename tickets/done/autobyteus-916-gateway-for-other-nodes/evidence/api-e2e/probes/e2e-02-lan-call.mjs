// E2E-02 (AC-002, UC-002): the Linux node on the same local network takes the desktop node's copied configuration,
// and its agent calls a tool of the desktop node. The VM captures its own traffic to the Mac meanwhile.
// Env: AB916_INSTANCE, AB916_TART_DIR, AB916_WORK (a private temp folder), AB916_MAC_IP.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DISCOVER_MCP, IMPORT_MCP, echoServerSource, log } from './lib.mjs';
import { attach, copyFor, desktopApi, fillToken, inVm, openSettingsGateway, probes, vmJourney } from './desktop.mjs';

const macIp = process.env.AB916_MAC_IP;
const work = process.env.AB916_WORK;
const { browser, page, info } = await attach();
const api = await desktopApi(page, info);

const echo = path.join(work, 'echo.mjs');
fs.writeFileSync(echo, echoServerSource);
const imported = (await api.gql(IMPORT_MCP, { j: JSON.stringify({ mcpServers: { ab916mac: { command: process.execPath, args: [echo, 'ab916_mac_echo'] } } }) })).importMcpServerConfigs;
log('desktop node, echo server:', imported.message, imported.failures);
const found = (await api.gql(DISCOVER_MCP, { s: 'ab916mac' })).discoverAndRegisterMcpServerTools;
log('desktop node, discovered:', found.discoveredTools.map((tool) => tool.name));

await openSettingsGateway(page);
const { address, configText } = await copyFor(page, 'local-network');
log('copied address:', address);
log('copied JSON (as the page puts it):', JSON.stringify(JSON.parse(configText)));
const { token, serverId, configJson } = await fillToken(page, configText);
const port = new URL(address).port;

await inVm(`sudo sh -c 'nohup tcpdump -U -i enp0s1 -w /home/admin/ab916/e2e02.pcap host ${macIp} and tcp port ${port} >/dev/null 2>&1 & echo $! > /home/admin/ab916/tcpdump.pid'; sleep 2`);
log('\n--- on the Linux node: import the copied JSON, discover, agent calls the tool');
log((await vmJourney('import', { configJson })).trim());
log((await vmJourney('call', { toolName: 'ab916_mac_echo' })).trim());
await inVm('sleep 1; sudo kill "$(cat ~/ab916/tcpdump.pid)"; sleep 1');

log('\n--- the VM\'s capture of everything it exchanged with the desktop node');
log((await inVm(`sudo chmod 644 ~/ab916/e2e02.pcap; tcpdump -r ~/ab916/e2e02.pcap -n 2>/dev/null | wc -l | sed 's/^/packets: /'; cd ~/ab916/probes; ~/ab916/node/bin/node secret-scan.mjs ~/ab916/e2e02.pcap -- Authorization 'Bearer ' ab916_mac_echo 'hello from the agent' tools/call`, { input: token })).trim());

log('\n--- logs and data of both nodes (the gateway token must not be in any log)');
log((await inVm('cd ~/ab916/probes; ~/ab916/node/bin/node secret-scan.mjs ~/ab916/logs ~/ab916/data', { input: token })).trim());
log(execFileSync(process.execPath, [path.join(probes, 'secret-scan.mjs'), info.logPath, info.dataRoot], { input: token, encoding: 'utf8' }).trim());
log('server id on the Linux node:', serverId);
await browser.close();
