// A peer node's run shows the person's default icon on its "You" rows (autobyteus-674 REQ-004, DEC-003, AC-003), rendered.
// A case of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` (`--cases=MSP-124` runs only it),
// with the probe's own peer: alpha's Project Task Manager delegated to beta's Publisher (`stack.remoteAgentRun`). The phone's
// run screen renders the same `AgentEventMonitor` as the desktop, where the peer decision is made.
//
//   MSP-124 REQ-003, REQ-004, AC-003  alpha and beta each get their own person picture (synthetic: a plain square of one
//                  colour, alpha amber, beta teal). On alpha's paired phone (390×844):
//                  - the Project Task Manager's own run (alpha) shows alpha's picture on its "You" rows (the control);
//                  - the phone sends a message into the peer run (beta's Publisher) and that run's "You" rows, the new one
//                    included, show the default icon, never alpha's or beta's picture;
//                  - beta's picture is never requested.
//                  Both pictures are cleared at the end.
import zlib from 'node:zlib';
import { ownerHeaders } from './fixtures/probe-node-access.mjs';

/** A synthetic `size`×`size` PNG of one colour (never a person). */
const png = ([r, g, b], size = 48) => {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(body) >>> 0);
    return Buffer.concat([length, body, crc]);
  };
  const header = Buffer.alloc(13); header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 2;
  const row = Buffer.alloc(1 + size * 3); for (let x = 0; x < size; x += 1) { row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b; }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(Array.from({ length: size }, () => row)))), chunk('IEND', Buffer.alloc(0))]);
};

/** The person's avatars on the shown conversation's "You" rows (as the person-avatar probe reads them). */
const personAvatars = (page) => page.evaluate(() => [...document.querySelectorAll('[data-speaker="user"] [data-test="person-avatar"]')]
  .filter((node) => node.getBoundingClientRect().width > 0)
  .map((node) => { const img = node.querySelector('img');
    return { state: node.getAttribute('data-avatar-state'), label: node.getAttribute('aria-label'), src: img?.getAttribute('src') ?? null,
      drawn: Boolean(img && img.complete && img.naturalWidth > 0), icon: Boolean(node.querySelector('[data-test="person-avatar-icon"]')) }; }));

/**
 * @param probe `runCase`, `page` (the paired phone), `stack`, `alpha`, `beta`, `toList`, `openRow`, `rowsOf`, `runScreen`,
 *   `composerSend`, `storedHas`, `sel`, `shot`, `waitFor`, `sleep`, `assert`, `selected`.
 */
export const runPersonAvatarPeerCases = async (probe) => {
  const { runCase, page, stack, alpha, beta, toList, openRow, rowsOf, runScreen, composerSend, storedHas, sel, shot, waitFor, sleep, assert, selected } = probe;
  if (selected && !selected.has('MSP-124')) return;
  await runCase('MSP-124', async () => {
    const setPicture = async (node, rgb) => {
      const form = new FormData();
      form.append('file', new Blob([png(rgb)], { type: 'image/png' }), 'me.png');
      const response = await fetch(`${node.baseUrl}/rest/upload-file`, { method: 'POST', headers: ownerHeaders(), body: form });
      assert(response.status === 200, `upload on ${node.name}`, response.status);
      const { fileUrl } = await response.json();
      return (await node.gql('mutation($a:String){ setPersonAvatar(avatarUrl:$a){ avatarUrl } }', { a: fileUrl })).setPersonAvatar.avatarUrl;
    };
    const requests = [];
    const onRequest = (request) => { const url = new URL(request.url()); if (url.pathname.startsWith('/rest/files/')) requests.push(url.pathname); };
    page.on('request', onRequest);
    try {
      const alphaPicture = await setPicture(alpha, [217, 119, 6]);
      const betaPicture = await setPicture(beta, [13, 148, 136]);
      assert(alphaPicture && betaPicture && alphaPicture !== betaPicture, 'each node keeps its own picture', { alphaPicture, betaPicture });
      // A fresh load reads alpha's profile (one read per page).
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(sel('mobile-run-tree')).waitFor({ timeout: 60_000 });
      await toList(page);
      // The control: alpha's own run (the Project Task Manager, messaged by the person through the probe) shows alpha's picture.
      const ptmKey = `agent:${stack.ptm}`;
      await openRow(page, ptmKey);
      let own = [];
      await waitFor('alpha\'s own run shows the picture', async () => (own = await personAvatars(page)).length > 0 && own.every((a) => a.state === 'picture' && a.drawn), 30_000).catch(() => undefined);
      await shot(page, 'MSP-124-own-run-picture');
      await page.locator(sel('mobile-run-back')).first().click();
      // The peer run (beta's Publisher): the phone sends the person's message into it.
      let peer = null;
      await waitFor('the peer row', async () => Boolean(peer = (await rowsOf(page)).find((row) => row.key.endsWith(stack.remoteAgentRun))), 30_000);
      await openRow(page, peer.key);
      await waitFor('the peer conversation', async () => ((await runScreen(page)).conversation ?? '').includes('REMOTE-AGENT'), 30_000);
      const marker = 'Marker PERSON-AVATAR-PEER';
      await composerSend(page, `status? ${marker}`);
      let onBeta = false; // this probe's `waitFor` returns nothing: the predicate records what it saw
      await waitFor('the message on beta', async () => (onBeta = await storedHas(beta, { runId: stack.remoteAgentRun }, 'PERSON-AVATAR-PEER')), 30_000).catch(() => undefined);
      await page.locator('[data-speaker="user"]', { hasText: marker }).first().waitFor({ timeout: 30_000 });
      await sleep(2_000); // time for a picture to load, were one going to
      const peerRows = await personAvatars(page);
      await shot(page, 'MSP-124-peer-run-icon');
      await page.locator(sel('mobile-run-back')).first().click().catch(() => undefined);
      const details = { alphaPicture, betaPicture, ownRun: own, peerRun: { key: peer.key, rows: peerRows, messageOnBeta: onBeta },
        pictureRequests: requests, betaPictureRequested: requests.includes(betaPicture) };
      assert(own.length > 0 && own.every((a) => a.state === 'picture' && a.drawn && (a.src ?? '').startsWith('blob:') && a.label === 'You'), 'the control: alpha\'s own run shows alpha\'s picture', details);
      assert(details.peerRun.messageOnBeta, 'the phone\'s message reached the peer run on beta', details);
      assert(peerRows.length >= 1 && peerRows.every((a) => a.state === 'fallback' && a.icon && !a.src && a.label === 'You'), 'the peer run\'s "You" rows show the default icon', details);
      assert(!details.betaPictureRequested, 'beta\'s picture is never requested', details);
      return details;
    } finally {
      page.off('request', onRequest);
      for (const node of [alpha, beta]) await node.gql('mutation{ setPersonAvatar(avatarUrl:null){ avatarUrl } }').catch(() => undefined);
    }
  });
};
