/**
 * A minimal RFB 3.8 client over one of the node's screen WebSocket routes (security type None, as the computer's VNC
 * offers), and the keystrokes that open an address in the computer's Chromium. Used by `computer-desktop-live` and
 * `computer-engine-live` (moved here unchanged from the former).
 */
import WebSocket from "ws";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type Rfb = {
  ws: WebSocket; closed: Promise<{ code: number; reason: string }>; width: number; height: number;
  framebufferBytes: () => number; key: (keysym: number) => void; type: (text: string) => void; click: () => void; close: () => void;
};
export const KEY = { control: 0xffe3, enter: 0xff0d } as const;
export const openRfb = async (url: string): Promise<Rfb> => {
  const ws = new WebSocket(url);
  let buffer = Buffer.alloc(0);
  let waiter: (() => void) | null = null;
  let afterInit = 0;
  let initDone = false;
  let closedWith: { code: number; reason: string } | null = null;
  const closed = new Promise<{ code: number; reason: string }>((resolve) => ws.once("close", (code, reason) => {
    closedWith = { code, reason: String(reason) };
    waiter?.();
    resolve(closedWith);
  }));
  ws.on("message", (data: Buffer) => {
    if (initDone) { afterInit += data.length; return; }
    buffer = Buffer.concat([buffer, data]);
    waiter?.();
  });
  const need = async (n: number) => {
    while (buffer.length < n) {
      if (closedWith) throw Object.assign(new Error(`RFB: closed ${closedWith.code} ${closedWith.reason}`), { closeCode: closedWith.code });
      await new Promise<void>((resolve, reject) => {
        waiter = resolve;
        setTimeout(() => reject(new Error(`RFB: waited for ${n} bytes, have ${buffer.length}`)), 30_000);
      });
    }
    const out = buffer.subarray(0, n);
    buffer = buffer.subarray(n);
    return out;
  };
  await new Promise<void>((resolve, reject) => {
    ws.once("open", () => resolve());
    ws.once("unexpected-response", (_req, res) => reject(Object.assign(new Error(`HTTP ${res.statusCode}`), { status: res.statusCode })));
    ws.once("error", reject);
    ws.once("close", (code) => reject(Object.assign(new Error(`closed ${code}`), { closeCode: code })));
  });
  const version = (await need(12)).toString("latin1");
  if (!version.startsWith("RFB ")) throw new Error(`RFB: not a server version (${JSON.stringify(version)})`);
  ws.send(Buffer.from("RFB 003.008\n", "latin1"));
  const count = (await need(1))[0]!;
  const types = [...(await need(count))];
  if (!types.includes(1)) throw new Error(`RFB: no None security (${types})`);
  ws.send(Buffer.from([1]));
  const result = (await need(4)).readUInt32BE(0);
  if (result !== 0) throw new Error(`RFB: security result ${result}`);
  ws.send(Buffer.from([1]));
  const init = await need(24);
  const width = init.readUInt16BE(0);
  const height = init.readUInt16BE(2);
  await need(init.readUInt32BE(20));
  initDone = true;
  afterInit += buffer.length;
  // SetEncodings: Raw only; then a full FramebufferUpdateRequest.
  const enc = Buffer.alloc(8); enc[0] = 2; enc.writeUInt16BE(1, 2); enc.writeInt32BE(0, 4); ws.send(enc);
  const req = Buffer.alloc(10); req[0] = 3; req[1] = 0; req.writeUInt16BE(width, 6); req.writeUInt16BE(height, 8); ws.send(req);
  const keyEvent = (keysym: number, down: boolean) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = down ? 1 : 0; b.writeUInt32BE(keysym, 4); ws.send(b); };
  return {
    ws, closed, width, height, framebufferBytes: () => afterInit,
    key: (keysym) => { keyEvent(keysym, true); keyEvent(keysym, false); },
    type: (text) => { for (const ch of text) { keyEvent(ch.codePointAt(0)!, true); keyEvent(ch.codePointAt(0)!, false); } },
    // A left click inside Chromium's window (its window covers the left half of the screen: x 15..960 at 1920x1080),
    // as a user focusing the browser before typing (PointerEvent: button 1 down, then up).
    click: () => {
      for (const mask of [1, 0]) { const b = Buffer.alloc(6); b[0] = 5; b[1] = mask; b.writeUInt16BE(Math.floor(width / 4), 2); b.writeUInt16BE(Math.floor(height / 2), 4); ws.send(b); }
    },
    close: () => ws.close(),
  };
};
/** Ctrl+L, the address, Enter: the keystrokes the panel probe's user types into the computer's Chromium. */
export const typeAddress = async (rfb: Rfb, address: string) => {
  const down = (k: number) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = 1; b.writeUInt32BE(k, 4); rfb.ws.send(b); };
  const up = (k: number) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = 0; b.writeUInt32BE(k, 4); rfb.ws.send(b); };
  rfb.click();
  await wait(300);
  down(KEY.control); down(0x6c); up(0x6c); up(KEY.control);
  await wait(500);
  rfb.type(address);
  rfb.key(KEY.enter);
  await wait(2_500);
};
