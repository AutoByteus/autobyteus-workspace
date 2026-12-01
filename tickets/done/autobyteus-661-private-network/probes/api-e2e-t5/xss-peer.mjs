// A bare program on the test network whose machine name holds HTML (the page must show it as text). Guarded. Runs until killed.
import fs from "node:fs";
import { Program, startStandinNode } from "/tmp/661-api/t5/lib.mjs";
const net = process.argv[2]; const name = process.argv[3];
const controlUrl = fs.readFileSync(`${net}/control-url`, "utf8").trim(); const admin = fs.readFileSync(`${net}/admin-url`, "utf8").trim();
const root = fs.mkdtempSync("/tmp/661-api/t5/x-");
await startStandinNode(`${root}/x.sock`);
const X = new Program("X", { stateDir: `${root}/x`, hostname: name, callerSocket: `${root}/x.sock`, controlUrl });
await X.start();
const s = await X.call("signIn"); if (!s.result?.loginUrl?.startsWith(`${controlUrl}/auth/`)) throw new Error("guard: not testcontrol's link");
await fetch(`${admin}/complete?url=${encodeURIComponent(s.result.loginUrl)}`);
const st = await X.waitState("joined");
console.log(JSON.stringify({ joinedAs: st.machine }));
setInterval(() => {}, 1 << 30);
