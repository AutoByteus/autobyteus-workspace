from pathlib import Path
import sys
# API-09 and API-10 | 2027-01-01 | Darwin arm64, Node 22 + Chrome | 67c9123755
# Regenerate the ticket-only harness from the original node/Chrome setup; no original assertions.
# python3 <this file> <private scratch directory> 09  (or 10). From repo root run
# node <scratch>/probe.mjs --output-dir=<fresh output> in the recorded clean environment.
e=Path(__file__).resolve().parent
d=Path(sys.argv[1])
s=(e/'prototype-probe.mjs').read_text()
s="""import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
const webDir = path.resolve('autobyteus-web')
const require = createRequire(path.join(webDir,'package.json'))
const { chromium } = require('playwright-core')
const { attachToBrowserContext, attachToProbeProcess, ownerHeaders, probeNodeEnvironment, redactCredentials, withNodeCredential } = await import(path.join(webDir,'tests/e2e/fixtures/probe-node-access.mjs'))
const { prepareOutputDir, probeOutputDir } = await import(path.join(webDir,'tests/e2e/fixtures/probe-output-dir.mjs'))
attachToProbeProcess()
const executable = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
"""+"""import {createWriteStream,existsSync} from 'node:fs'
import {createServer} from 'node:http'
import net from 'node:net'
import os from 'node:os'
import {spawn} from 'node:child_process'
"""+s[s.index('const root = path.dirname(webDir)'):s.index("  const hint = page.locator")]
s=s.replace("process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH || undefined","executable").replace("args: ['--no-sandbox', '--disable-dev-shm-usage']","ignoreDefaultArgs:['--hide-scrollbars']")
s=s[:s.index('  /** Every run')] + s[s.index('  frontend = start'):]
s=s[:s.index('// ---- the two builder')] + s[s.index('try {\n  assert(existsSync'):]
s=s.replace('  await writePackages(teamPackage, agentPackage);','')
s+="""  const by = id => page.locator('[data-test="' + id + '"]')
  const hint = by('chat-package-hint')
  const field = by('chat-message-input')
  const fill = page.getByTestId('agent-package-source-input')
  const route = () => page.goto(frontendUrl+'/chat')
  const record = (key,value) => {evidence.cases[key]=value; console.log(key,JSON.stringify(value))}
  const version = browser.version()
  record('browser',version)
"""
s+=(e/('API-'+sys.argv[2]+'-steps.js')).read_text()
s+="""\n  assert(!evidence.browserErrors.length,'unexpected browser errors')
  evidence.result='Pass'
} catch(error){evidence.error=error.message; console.error(error.message.slice(0,200))}
finally{await cleanup();await writeResult();process.exitCode=evidence.result==='Pass'?0:1}
"""
with (d/'probe.mjs').open('x') as out:
    out.write(s)
