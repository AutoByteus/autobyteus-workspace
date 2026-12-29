// A computer's screen for the phone probes (autobyteus-986; shared since autobyteus-996): an RFB server of 1920×1080 that
// draws a field and a button and records every key, pointer and clipboard message it gets (the node's input filter passes
// them in Control only), and what a probe reads of those records.
import net from 'node:net';

export const SCREEN = { width: 1920, height: 1080 };
/** The field on the fake screen, and its middle. */
export const FIELD = { x: 660, y: 500, width: 600, height: 80 };
export const FIELD_MIDDLE = { x: FIELD.x + FIELD.width / 2, y: FIELD.y + FIELD.height / 2 };

const u16 = value => [(value >> 8) & 0xff, value & 0xff];
const u32 = value => [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
/** One framebuffer update: a background and rectangles (RRE encoding), in the pixel format noVNC asks for. */
const picture = () => {
  const pixel = ([r, g, b]) => [r, g, b, 0];
  const rects = [
    { color: [255, 255, 255], ...FIELD },
    { color: [91, 72, 232], x: 860, y: 660, width: 200, height: 90 },
    { color: [30, 40, 70], x: 0, y: 0, width: SCREEN.width, height: 60 },
  ];
  return Buffer.from([0, 0, ...u16(1), ...u16(0), ...u16(0), ...u16(SCREEN.width), ...u16(SCREEN.height), ...u32(2),
    ...u32(rects.length), ...pixel([150, 165, 190]),
    ...rects.flatMap(rect => [...pixel(rect.color), ...u16(rect.x), ...u16(rect.y), ...u16(rect.width), ...u16(rect.height)])]);
};
/** How long the viewer's message at the buffer's start is; null: not all there yet. */
const messageLength = (buffer) => {
  if (!buffer.length) return null;
  const need = length => (buffer.length >= length ? length : null);
  switch (buffer[0]) {
    case 0: return need(20); // SetPixelFormat
    case 2: return buffer.length >= 4 ? need(4 + 4 * buffer.readUInt16BE(2)) : null; // SetEncodings
    case 3: return need(10); // FramebufferUpdateRequest
    case 4: return need(8); // KeyEvent
    case 5: return need(6); // PointerEvent
    case 6: return buffer.length >= 8 ? need(8 + Math.abs(buffer.readInt32BE(4))) : null; // ClientCutText
    default: throw new Error(`the screen got an unknown message type ${buffer[0]}`);
  }
};

export const startScreen = async (socketPath = null) => {
  /** Every viewer connection, and every key and pointer message of all of them, in order. */
  const connections = [];
  const inputs = [];
  const problems = [];
  const server = net.createServer((socket) => {
    const connection = { id: connections.length + 1, openedAt: Date.now(), closedAt: null, socket };
    connections.push(connection);
    let step = 'version';
    let drawn = false;
    let buffer = Buffer.alloc(0);
    const take = (length) => { const out = buffer.subarray(0, length); buffer = buffer.subarray(length); return out; };
    socket.on('error', () => undefined);
    socket.on('close', () => { connection.closedAt = Date.now(); });
    socket.on('data', (data) => {
      buffer = Buffer.concat([buffer, data]);
      try {
        if (step === 'version' && buffer.length >= 12) { take(12); socket.write(Buffer.from([1, 1])); step = 'security'; }
        if (step === 'security' && buffer.length >= 1) { take(1); socket.write(Buffer.from(u32(0))); step = 'init'; }
        if (step === 'init' && buffer.length >= 1) {
          take(1);
          const name = Buffer.from('Probe computer');
          socket.write(Buffer.from([...u16(SCREEN.width), ...u16(SCREEN.height), 32, 24, 0, 1, ...u16(255), ...u16(255), ...u16(255), 0, 8, 16, 0, 0, 0, ...u32(name.length), ...name]));
          step = 'ready';
        }
        while (step === 'ready') {
          const length = messageLength(buffer);
          if (length === null) return;
          const message = take(length);
          if (message[0] === 3 && !drawn) { drawn = true; socket.write(picture()); }
          if (message[0] === 4) inputs.push({ at: Date.now(), connection: connection.id, type: 'key', down: message[1] === 1, keysym: message.readUInt32BE(4) });
          if (message[0] === 6) inputs.push({ at: Date.now(), connection: connection.id, type: 'cut', text: message.subarray(8).toString('latin1') });
          if (message[0] === 5) inputs.push({ at: Date.now(), connection: connection.id, type: 'pointer', mask: message[1], x: message.readUInt16BE(2), y: message.readUInt16BE(4) });
        }
      } catch (error) {
        problems.push(String(error.message));
        socket.destroy();
      }
    });
    socket.write('RFB 003.008\n');
  });
  await new Promise(resolve => (socketPath ? server.listen(socketPath, resolve) : server.listen(0, '127.0.0.1', resolve)));
  return {
    port: socketPath ? null : server.address().port,
    connections,
    inputs,
    problems,
    open: () => connections.filter(connection => connection.closedAt === null),
    close: () => new Promise((resolve) => { connections.forEach(connection => connection.socket.destroy()); server.close(() => resolve()); }),
  };
};

/** The presses (a button going down) and the wheel steps among pointer messages. */
export const pressesOf = (events) => {
  const masks = new Map();
  return events.filter((event) => {
    if (event.type !== 'pointer') return false;
    const before = masks.get(event.connection) ?? 0;
    masks.set(event.connection, event.mask);
    return (event.mask & ~before & 0x07) !== 0;
  });
};
export const wheelsOf = events => events.filter(event => event.type === 'pointer' && (event.mask & 0x78) !== 0);
export const typedText = events => events.filter(event => event.type === 'key' && event.down && event.keysym >= 32 && event.keysym < 127).map(event => String.fromCharCode(event.keysym)).join('');
