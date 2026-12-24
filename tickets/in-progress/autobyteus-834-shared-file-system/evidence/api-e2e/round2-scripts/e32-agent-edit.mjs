// E32: a real agent on the Mac edits and commits in the shared folder a file the laptop has just changed and committed.
// The agent reads the file, waits for a local flag, then edits; the laptop saves and commits while it waits.
import { open, shot, errors } from './page.mjs'
import { newChat, pickModel, sharedGroup, autoApprove, sendNew, turnDone, surface } from './chat.mjs'
import { say, sh, must, until, shares } from './vm.mjs'
const F = '/Volumes/autobyteus-files/projects/e32'
const onDisk = 'cd ~/j/real-projects/e32'
must('office', 'rm -rf ~/j/real-projects/e32 && mkdir -p ~/j/real-projects/e32 && cd ~/j/real-projects/e32 && printf "title: shared notes\\nowner: nobody\\nstatus: draft\\n" > notes.txt && git init -q && git config user.name e834 && git config user.email e834@invalid && git add notes.txt && git commit -qm init')
must('mac', 'rm -f /tmp/e32-ready /tmp/e32-go')
say('mac shares:', shares('mac').map((s) => `${s.name} ${s.state}`).join(', '))
const { browser, page } = await open({ node: 'mac' })
await newChat(page)
say('model:', await pickModel(page, 'claude_agent_sdk', 'haiku'))
await sharedGroup(page, 'projects')
say('approval:', await autoApprove(page))
await sendNew(page, `Do these steps in order, in the folder ${F}.
1. Read notes.txt with your file read tool.
2. Run this exact shell command and wait until it finishes: touch /tmp/e32-ready; while [ ! -e /tmp/e32-go ]; do sleep 0.1; done
3. With your file edit tool (not the shell), change the line "owner: nobody" to "owner: mac-agent" in notes.txt.
4. Commit notes.txt with git, message: mac agent
5. Reply with the final content of notes.txt and nothing else.`)
await until('the agent has read the file and waits', () => sh('mac', 'test -e /tmp/e32-ready').code === 0, 180_000, 300)
say('the laptop saves and commits:', must('laptop', `cd ${F} && sed -i 's/^status: draft/status: checked/' notes.txt && echo 'reviewed-by: laptop' >> notes.txt && git commit -qam laptop && git log -1 --format=%s`))
const saved = Number(must('office', `${onDisk} && stat -c %.Y notes.txt`))
sh('mac', 'touch /tmp/e32-go')
say('turn done after', await turnDone(page), 's')
await page.waitForTimeout(2000)
const chat = (await surface(page)).replace(/\n+/g, ' | ')
say('chat (end):', chat.slice(-900))
await shot(page, 'E32-mac-agent-edit')
const after = Number(must('office', `${onDisk} && stat -c %.Y notes.txt`))
say('the agent saved', (after - saved).toFixed(1), 's after the laptop\'s save (times of the file on the storage computer)')
say('on the storage computer:', must('office', `${onDisk} && cat notes.txt | tr '\\n' '|' && echo && git log --format=%s | tr '\\n' ',' && echo && git status --porcelain | wc -l && git fsck --full 2>&1 | wc -l && LC_ALL=C grep -c -P '\\x00' notes.txt || true`).replaceAll('\n', ' ; '))
say('page errors:', errors.slice(0, 4))
must('mac', 'rm -f /tmp/e32-ready /tmp/e32-go')
await browser.close()
