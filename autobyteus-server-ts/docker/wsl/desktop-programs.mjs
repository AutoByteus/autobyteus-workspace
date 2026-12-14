// Build and verify the WSL desktop against the same exact list. This script
// runs from a read-only build/check mount, not the installed distribution.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const names = ['dbus', 'tigervnc', 'xfce', 'fcitx', 'disable_screensaver', 'copyq']
const vnc = '/usr/local/bin/start-vnc-wsl.sh'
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
  if (name !== 'tigervnc') {
    output.push(section)
    continue
  }

  // Change only the command, never comments, environment or other programs.
  const rewritten = mode === 'generate'
    ? section.replace(/^([ \t]*command[ \t]*=[ \t]*)(?:\/[^ \t\n]*\/)?start-vnc\.sh(?=\s|$)/m, '$1' + vnc)
    : section
  const commands = [...rewritten.matchAll(/^[ \t]*command[ \t]*=[ \t]*(\S+)/gm)]
  assert.deepEqual(commands.map(match => match[1]), [vnc], 'Unexpected TigerVNC command')
  output.push(rewritten)
}

assert.deepEqual(programs.sort(), names.sort(), 'Incorrect WSL desktop programs')
if (mode === 'generate') process.stdout.write(output.join(''))
else console.error('WSL desktop programs: ' + programs.join(', '))
