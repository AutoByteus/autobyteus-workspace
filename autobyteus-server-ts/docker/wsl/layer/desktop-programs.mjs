// Build and verify the WSL desktop against the same exact list. This script
// runs from a read-only build/check mount, not the installed distribution.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const names = ['dbus', 'tigervnc', 'xfce', 'fcitx', 'disable_screensaver', 'copyq']
const vnc = '/usr/local/bin/start-vnc-wsl.sh'
// The X programs start only once the X server listens; wait-for-x-wsl.sh says why.
const waitForX = '/usr/local/bin/wait-for-x-wsl.sh'
const xPrograms = ['xfce', 'fcitx', 'disable_screensaver', 'copyq']
const mode = process.argv[2]
assert.ok(mode === 'generate' || mode === 'check')

const sections = readFileSync(0, 'utf8').split(/(?=^[ \t]*\[)/m)
const output = []
const programs = []
for (const section of sections) {
  const name = section.match(/^[ \t]*\[program:([^\]]+)\][ \t]*$/m)?.[1]
  if (mode === 'generate' && !names.includes(name)) continue
  if (!name && !/^[ \t]*\[/m.test(section)) continue // leading comments
  assert.ok(name && names.includes(name), 'Unexpected WSL supervisor section: ' + section.split('\n')[0])
  programs.push(name)

  // Change only the command, never comments, environment or other programs.
  let rewritten = section
  if (mode === 'generate' && name === 'tigervnc') {
    rewritten = section.replace(/^([ \t]*command[ \t]*=[ \t]*)(?:\/[^ \t\n]*\/)?start-vnc\.sh(?=\s|$)/m, '$1' + vnc)
  } else if (mode === 'generate' && xPrograms.includes(name)) {
    rewritten = section.replace(/^([ \t]*command[ \t]*=[ \t]*)/m, '$1' + waitForX + ' ')
  }
  const commands = [...rewritten.matchAll(/^[ \t]*command[ \t]*=[ \t]*(\S+)/gm)].map(match => match[1])
  if (name === 'tigervnc') assert.deepEqual(commands, [vnc], 'Unexpected TigerVNC command')
  else if (xPrograms.includes(name)) assert.deepEqual(commands, [waitForX], name + ' must wait for the X server')
  else assert.ok(!commands.includes(waitForX), name + ' must not wait for the X server')
  output.push(rewritten)
}

assert.deepEqual(programs.sort(), names.sort(), 'Incorrect WSL desktop programs')
if (mode === 'generate') process.stdout.write(output.join(''))
else console.error('WSL desktop programs: ' + programs.join(', '))
