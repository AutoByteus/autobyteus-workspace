// Narrow implementation proof on Mac. Real page, browser request and listener
// policy. Linux launcher, ss, /proc and (when requested) desktop Chrome UA are fixtures.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, existsSync, copyFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const require = createRequire(resolve('autobyteus-web/package.json'))
const desktop = process.argv[2] === 'desktop'
const layer = resolve('autobyteus-server-ts/docker/wsl')
const scratch = mkdtempSync(join(tmpdir(), 'sign-in-'))
const write = (p, value) => writeFileSync(join(scratch,p), value, {mode:0o700})
try {
  const script = readFileSync(join(layer,'check-sign-in.mjs'), 'utf8')
  copyFileSync(join(layer,'check-listeners.mjs'),join(scratch,'check-listeners.mjs'))
  write('check-sign-in.mjs', script
    .replace('/usr/local/bin/open-vnc-browser-url.sh', scratch + '/open')
    .replace("'/proc/'", JSON.stringify(scratch + '/proc/')))
  write('open', '#!/usr/bin/env node\n' + [
    'const {chromium} = require(' + JSON.stringify(require.resolve('playwright-core')) + ');',
    'const {writeFileSync} = require("node:fs");',
    '(async () => {',
    'const url = new URL(process.argv[2]);',
    'if (url.hostname !== "127.0.0.1" || url.pathname !== "/sign-in") throw new Error("not fixture");',
    'const browser = await chromium.launch({executablePath:"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",',
    '  headless:true, chromiumSandbox:true, args:["--disable-background-networking"]});',
    'try {',
    desktop ? '  const page = await browser.newPage({userAgent:"Chrome/"+browser.version()});'
            : '  const page = await browser.newPage();',
    '  console.log("Local fixture user agent: " + await page.evaluate(() => navigator.userAgent));',
    '  await page.route("**/*",route=>new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());',
    '  await page.goto(url.href);',
    '  if (await page.title() !== "Sign in") throw new Error("wrong title");',
    '  console.log("Sandboxed Chrome: " + await page.title());',
    '} finally {await browser.close()}',
    'writeFileSync("closed", "yes");',
    '})()',
  ].join('\n'))
  mkdirSync(join(scratch,'proc','41'),{recursive:true})
  write('proc/41/status','Name:\tnode\nPPid:\t6\n')
  write('proc/41/cmdline','/usr/bin/node\0/opt/autobyteus/server-package/dist/app.js\0')
  write('ss', '#!/bin/sh\n[ "$1" = -ltnHp ] || exit 1\ncat <<\'END\'\n' +
    'LISTEN 0 511 127.0.0.1:29700 0.0.0.0:* users:(("node",pid=41,fd=39))\n' +
    'LISTEN 0 511 127.0.0.1:35743 0.0.0.0:* users:(("node",pid=41,fd=41))\nEND\n')
  console.log('Mac: simulated opener, ss and proc; real Chromium and page')
  const result = spawnSync(process.execPath, ['check-sign-in.mjs','6','29700'], {
    cwd:scratch, env:{...process.env,PATH:scratch+':'+process.env.PATH},encoding:'utf8',timeout:60_000,
  })
  console.log(result.stdout, result.stderr)
  assert.equal(result.status, 0)
  assert.match(result.stderr, /fixture listener closed/)
  assert.match(result.stderr, /127\.0\.0\.1:35743 node pid=41 \(server\)/)
  assert.ok(existsSync(join(scratch,'closed')))
  console.log('PASS: browser closed and both ownership decisions reported')
} finally {
  rmSync(scratch,{recursive:true,force:true})
}
