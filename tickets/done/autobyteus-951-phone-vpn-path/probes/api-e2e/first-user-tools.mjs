// The first-time user's two tools: `computer …` drives the test page through the running harness, `phone …` drives my
// own emulator. Each call is logged outside the agent's folder; the agent never learns which code its camera sees.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const S = '/private/tmp/951-api.4DpvA9';
const runFolder = fs.readFileSync(path.join(S, 'agent-tools/run-folder'), 'utf8').trim();
const screens = path.join(S, 'agent/screens');
const codes = path.join(S, 'run/codes');
const events = path.join(S, 'agent-tools/events.log');
const ADB = path.join(process.env.REAL_HOME ?? '/Users/normy', 'Library/Android/sdk/platform-tools/adb');
const [who, verb, ...rest] = process.argv.slice(2);
const arg = rest.join(' ');
const log = (text) => fs.appendFileSync(events, `${new Date().toISOString()} ${text}\n`);
const next = (kind) => { let n = 1; while (fs.existsSync(path.join(screens, `${kind}-${n}.png`))) n++; return path.join(screens, `${kind}-${n}.png`); };
const adb = (...args) => execFileSync(ADB, ['-s', 'emulator-5580', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
// A real camera sees what is in front of it now: before anything else happens on the phone, the last picture is taken away,
// so a scanner opened later never reads a code that was pointed at earlier.
const flag = path.join(S, 'agent-tools/camera-set');
const showToCamera = (png) => execFileSync(path.join(S, 'venv/bin/python'), [path.join(S, 'scripts/cam.py'), 'show', png], { env: { ...process.env, HOME: process.env.REAL_HOME ?? '/Users/normy', GRPC_GEN: path.join(S, 'grpc-gen') }, stdio: 'pipe' });
const dropCamera = () => { if (fs.existsSync(flag)) { showToCamera(path.join(S, 'agent-tools/blank.png')); fs.rmSync(flag); } };
const fail = (text) => { console.log(text); process.exit(1); };

function step(body) {
  const name = `agent-${Date.now()}`;
  const file = path.join(runFolder, 'steps', `${name}.js`);
  fs.writeFileSync(`${file}.tmp`, body); fs.renameSync(`${file}.tmp`, file);
  const out = path.join(runFolder, 'steps', `${name}.out`);
  for (let i = 0; i < 300 && !fs.existsSync(out); i++) sleep(300);
  sleep(100);
  const result = JSON.parse(fs.readFileSync(out, 'utf8'));
  if (!result.ok) fail(`The computer did not respond: ${result.error.split('\n')[0]}`);
  return result.value;
}
// Everything a person can see and press, in the window and inside an embedded settings page.
const CLICKABLE = 'button, a[href], [role="tab"], [role="switch"], [role="button"], summary, input, select';
const collect = `
const frames = h.page.frames();
const found = [];
for (let i = 0; i < frames.length; i++) {
  let box = {x: 0, y: 0};
  if (i > 0) { const el = await frames[i].frameElement().catch(() => null); box = el && await el.boundingBox(); if (!box) continue; }
  const list = await frames[i].evaluate(([sel, ox, oy, vw, vh, n]) => [...document.querySelectorAll(sel)].map((e, j) => {
    const r = e.getBoundingClientRect(); const x = r.left + r.width / 2 + ox, y = r.top + r.height / 2 + oy;
    if (!r.width || !r.height || x < 0 || y < 0 || x > vw || y > vh || getComputedStyle(e).visibility === 'hidden') return null;
    const label = (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || e.placeholder || '').replace(/\\s+/g, ' ').trim();
    if (!label) return null;
    e.setAttribute('data-agent', n + '-' + j);
    return {label, id: n + '-' + j, frame: n, x, y};
  }).filter(Boolean), [${JSON.stringify(CLICKABLE)}, box.x, box.y, await h.page.evaluate(() => innerWidth), await h.page.evaluate(() => innerHeight), i]).catch(() => []);
  found.push(...list);
}`;

if (who === 'computer') {
  if (verb === 'look') {
    const shot = next('computer');
    const found = step(`${collect}\nawait h.page.screenshot({path: ${JSON.stringify(shot)}});\nreturn found;`);
    log(`computer look -> ${path.basename(shot)}`);
    console.log(`Screenshot of your computer: ${shot}\nThings you can click there:\n${found.map((f) => `- ${f.label}`).join('\n')}`);
  } else if (verb === 'click') {
    dropCamera();
    const result = step(`${collect}
const want = ${JSON.stringify(arg.toLowerCase())};
const hit = found.find((f) => f.label.toLowerCase() === want) ?? found.find((f) => f.label.toLowerCase().includes(want));
if (!hit) return null;
await h.page.frames()[hit.frame].locator('[data-agent="' + hit.id + '"]').click({timeout: 8000});
await h.sleep(2500);
return hit.label;`);
    log(`computer click ${JSON.stringify(arg)} -> ${JSON.stringify(result)}`);
    console.log(result === null ? `Nothing on the computer's screen is called "${arg}".` : `Clicked "${result}".`);
  } else if (verb === 'scroll') {
    dropCamera();
    step(`await h.page.mouse.move(800, 450); await h.page.mouse.wheel(0, ${arg === 'up' ? -500 : 500}); await h.sleep(800); return 1;`);
    log(`computer scroll ${arg}`); console.log('Scrolled.');
  } else fail('computer look | computer click "<text>" | computer scroll down|up');
} else if (who === 'phone') {
  const APPS = { autobyteus: 'org.autobyteus.mobile/.MainActivity', wireguard: 'com.wireguard.android/.activity.MainActivity' };
  const front = () => (adb('shell', 'dumpsys', 'activity', 'activities').match(/topResumedActivity=ActivityRecord\{\S+ \S+ ([\w./]+)/)?.[1] ?? '?');
  if (verb === 'look') {
    const shot = next('phone');
    fs.writeFileSync(shot, execFileSync(ADB, ['-s', 'emulator-5580', 'exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 }));
    const list = execFileSync('python3', [path.join(S, 'scripts/ui.py'), 'list'], { encoding: 'utf8' });
    const items = list.split('\n').filter(Boolean).map((line) => { const m = line.match(/^\s*(\d+),\s*(\d+)\s+(\S+).*?'(.*)'\s*$/); return m && (m[4] || m[3] === 'Switch' || m[3] === 'FloatingActionButton') ? `- ${m[4] || (m[3] === 'Switch' ? '(switch)' : '(round + button)')}  at ${m[1]},${m[2]}` : null; }).filter(Boolean).filter((v, i, a) => a.findIndex((w) => w.split('  at ')[0] === v.split('  at ')[0]) === i);
    log(`phone look (${front()}) -> ${path.basename(shot)}`);
    console.log(`Screenshot of your phone (1080x2400): ${shot}\nOn the screen:\n${items.join('\n') || '(nothing with text)'}`);
  } else if (verb === 'tap' || verb === 'tap-at') {
    dropCamera();
    if (verb === 'tap-at') adb('shell', 'input', 'tap', String(Number(rest[0])), String(Number(rest[1])));
    else { try { execFileSync('python3', [path.join(S, 'scripts/ui.py'), 'tap', arg, '3'], { stdio: 'pipe' }); } catch { fail(`Nothing on the phone's screen is called "${arg}".`); } }
    sleep(3000); log(`phone ${verb} ${JSON.stringify(arg)} (now ${front()})`); console.log('Tapped.');
  } else if (verb === 'type') {
    adb('shell', 'input', 'text', arg.replace(/ /g, '%s').replace(/[^A-Za-z0-9%_.:/-]/g, '')); sleep(800); log(`phone type ${JSON.stringify(arg)}`); console.log('Typed.');
  } else if (verb === 'back' || verb === 'home') {
    dropCamera();
    adb('shell', 'input', 'keyevent', verb === 'back' ? 'KEYCODE_BACK' : 'KEYCODE_HOME'); sleep(1500); log(`phone ${verb}`); console.log('Done.');
  } else if (verb === 'apps') {
    log('phone apps'); console.log('Apps on your phone: AutoByteus, WireGuard, Camera, Chrome, Settings');
  } else if (verb === 'open') {
    const target = APPS[arg.toLowerCase()];
    if (!target) fail(`You can open AutoByteus or WireGuard this way.`);
    dropCamera();
    adb('shell', 'am', 'start', '-n', target); sleep(5000); log(`phone open ${arg}`); console.log(`Opened ${arg}.`);
  } else if (verb === 'point-camera-at-computer') {
    const raw = path.join(codes, 'agent-code.png'), pad = path.join(codes, 'agent-code-pad.png');
    fs.rmSync(raw, { force: true });
    const kind = step(`
const main = h.page.locator('[data-testid="phone-qr-image"]');
const inPage = h.page.frameLocator('[data-testid^="extension-page-private-network-autobyteus"] iframe').getByRole('img', {name: /QR code for the WireGuard app/i});
for (const [kind, loc] of [['autobyteus-code', main], ['wireguard-code', inPage]]) {
  if (await loc.count().catch(() => 0)) {
    const b = await loc.first().boundingBox(); const vh = await h.page.evaluate(() => innerHeight);
    if (b && b.y + b.height > 0 && b.y < vh) { await loc.first().screenshot({path: ${JSON.stringify(raw)}}); return kind; }
  }
}
return 'no-code';`);
    if (kind === 'no-code') fs.copyFileSync(path.join(S, 'agent-tools/blank.png'), pad);
    else {
      execFileSync('sips', ['-z', '744', '744', raw, '--out', raw], { stdio: 'pipe' });
      execFileSync('sips', ['--padToHeightWidth', '1100', '1100', '--padColor', 'FFFFFF', raw, '--out', pad], { stdio: 'pipe' });
    }
    showToCamera(pad); fs.writeFileSync(flag, kind);
    sleep(1500); log(`phone camera pointed at computer: ${kind} (phone front: ${front()})`);
    console.log("The phone's camera now sees your computer screen.");
  } else fail('phone look|tap "<text>"|tap-at X Y|type <text>|back|home|apps|open <app>|point-camera-at-computer');
}
