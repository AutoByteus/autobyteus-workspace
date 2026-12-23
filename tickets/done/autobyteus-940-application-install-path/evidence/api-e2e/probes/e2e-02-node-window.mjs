// E2E-02: a connected node's window on a throwaway Linux container node. The owner adds the node in Nodes with its access
// code, opens its window, first types the path of the file on his own computer (refused: nothing there on that node), then
// the path in the node: warning, install, "From a file", opens. AB940_INSTANCE, AB940_WORK, AB940_DOCKER, AB940_PORT.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { attach, cardOf, check, dialogShape, log, openDialog, refusalFor, shot, submitPath, t, textOf, until, windowOf, enterAndRead } from './desktop.mjs';

const NODE_NAME = 'Linux box';
const macFile = path.join(process.env.AB940_WORK, 'My Downloads', 'rolecheck-0.1.0.tar.gz');
const nodeFile = '/home/autobyteus/Downloads/rolecheck-0.1.0.tar.gz';
const { browser, context } = await attach();
const own = await windowOf(context, (entry) => entry.entryId === 'embedded-local');

const existing = await own.evaluate(() => window.electronAPI.getNodeRegistrySnapshot?.()).catch(() => null);
if (!existing?.nodes?.some((node) => node.name === NODE_NAME)) {
  const client = 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\\n"));let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>{const r=JSON.parse(d);console.log("abps_"+Buffer.from(JSON.stringify({nodeId:r.nodeId,address:process.argv[2],setupCode:r.setupCode,expiresAt:r.expiresAt})).toString("base64url"))});';
  const code = execFileSync(process.env.AB940_DOCKER, ['exec', 'ab940-node', 'node', '-e', client, '/home/autobyteus/data/node-access/local-control.sock', `127.0.0.1:${process.env.AB940_PORT}`], { encoding: 'utf8' }).trim();
  check(code.startsWith('abps_'), 'the node gave an access code (value not recorded)');
  await own.getByRole('link', { name: /^Nodes$/ }).or(own.getByRole('button', { name: /^Nodes$/ })).first().click();
  if (!(await own.locator(t('add-node-panel')).isVisible().catch(() => false))) {
    await own.getByRole('button', { name: /Add node/i }).first().click();
  }
  await own.locator(t('add-node-code')).fill(code);
  await own.locator(t('add-node-name')).fill(NODE_NAME);
  await own.locator(t('add-node-panel')).evaluate((form) => form.requestSubmit());
  await own.getByText(NODE_NAME, { exact: true }).first().waitFor();
  await shot(own, 'E2E-02-node-added');
}
let nodeWindow = null;
try { nodeWindow = await windowOfNow(); } catch { nodeWindow = null; }
async function windowOfNow() {
  for (const page of context.pages()) {
    const entry = await page.evaluate(() => window.electronAPI?.getWindowContext?.()).catch(() => null);
    if (entry && entry.entryId !== 'embedded-local') return page;
  }
  return null;
}
if (!nodeWindow) {
  const registry = await own.evaluate(() => window.electronAPI.getNodeRegistrySnapshot());
  const entry = registry.nodes.find((node) => node.name === NODE_NAME);
  check(Boolean(entry), 'the node is in the app\'s node list', registry.nodes.map((node) => node.name));
  await own.evaluate((id) => window.electronAPI.openNodeWindow(id), entry.id);
  nodeWindow = await windowOf(context, (item) => item.entryId === entry.id);
}
nodeWindow.setDefaultTimeout(60_000);

await openDialog(nodeWindow);
const shape = await dialogShape(nodeWindow);
log('dialog:', shape);
check(shape.label === `Absolute path on ${NODE_NAME}`, 'the label names the connected node', shape.label);
check(shape.inputs.length === 1 && shape.inputs[0] === 'text', 'one text field, no file input', shape.inputs);
check(shape.buttons.join('|') === '[Close]|Install', 'only Close and Install: no file button, no Browse…', shape.buttons);
await shot(nodeWindow, 'E2E-02-node-window-field');

const macReason = await refusalFor(nodeWindow, macFile);
log('reason for a path on this Mac:', macReason);
check(macReason === `There is no file or folder at ${macFile} on this node.`, 'a path on the other computer: nothing there on this node');
await shot(nodeWindow, 'E2E-02-node-window-mac-path');

await submitPath(nodeWindow, nodeFile);
await nodeWindow.locator(t('application-file-warning')).waitFor();
const warning = await textOf(nodeWindow, 'application-file-warning');
log('warning:', warning);
check(warning.includes('rolecheck-0.1.0.tar.gz is not from the list'), 'the warning names the file');
check(await cardOf(nodeWindow, 'Role Check').count() === 0, 'nothing is installed at the warning');
await nodeWindow.locator(t('application-file-install')).click();
await nodeWindow.locator(t('application-install-dialog')).waitFor({ state: 'detached' });
const card = cardOf(nodeWindow, 'Role Check');
await card.waitFor();
await until('the Installed mark', async () => (await card.locator(t('application-card-mark')).innerText()).includes('Installed'));
check((await card.locator(t('application-card-source')).innerText()).trim() === 'From a file', 'the card says From a file');
await shot(nodeWindow, 'E2E-02-node-window-installed');
await card.locator(t('application-card-open-button')).click();
await nodeWindow.locator(t('application-page-header')).waitFor();
const marker = await enterAndRead(nodeWindow);
check(marker === 'Build one', 'the application on the Linux node opens', marker);
await shot(nodeWindow, 'E2E-02-node-window-application-open');
log('E2E-02 | Pass');
await browser.close();
