// Connects to a computer's published screen port and walks the RFB handshake to ServerInit:
// version, security type None, shared ClientInit. Prints the desktop size and name.
import net from "node:net";
const port = Number(process.argv[2]);
const socket = net.connect({ host: "127.0.0.1", port });
let buffer = Buffer.alloc(0);
let step = "version";
const done = (line, code = 0) => { console.log(line); socket.destroy(); process.exit(code); };
setTimeout(() => done(`TIMEOUT at step ${step}`, 1), 15000);
socket.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  if (step === "version" && buffer.length >= 12) {
    console.log(`server version: ${JSON.stringify(buffer.subarray(0, 12).toString())}`);
    buffer = buffer.subarray(12); step = "types"; socket.write("RFB 003.008\n");
  }
  if (step === "types" && buffer.length >= 1) {
    const n = buffer[0];
    if (buffer.length < 1 + n) return;
    const types = [...buffer.subarray(1, 1 + n)];
    console.log(`security types: ${types.join(",")}`);
    if (!types.includes(1)) done("no None security type", 1);
    buffer = buffer.subarray(1 + n); step = "result"; socket.write(Buffer.from([1]));
  }
  if (step === "result" && buffer.length >= 4) {
    console.log(`security result: ${buffer.readUInt32BE(0)}`);
    buffer = buffer.subarray(4); step = "init"; socket.write(Buffer.from([1]));
  }
  if (step === "init" && buffer.length >= 24) {
    const nameLength = buffer.readUInt32BE(20);
    if (buffer.length < 24 + nameLength) return;
    done(`ServerInit: ${buffer.readUInt16BE(0)}x${buffer.readUInt16BE(2)} name=${JSON.stringify(buffer.subarray(24, 24 + nameLength).toString())}`);
  }
});
socket.on("error", (error) => done(`ERROR ${error.message}`, 1));
