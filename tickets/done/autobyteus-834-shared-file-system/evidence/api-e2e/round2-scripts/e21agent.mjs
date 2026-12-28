// E21, agent part (AC-021 on macOS): an agent started on the Mac node in the connected folder, from the Mac's page.
import { open, shot, errors } from './page.mjs'
import { newChat, pickModel, sharedGroup, autoApprove, sendNew, turnDone, surface } from './chat.mjs'
import { say, sh, must } from './vm.mjs'
const F = '/Volumes/autobyteus-files/projects'
must('office', 'mkdir -p ~/j/real-projects/e21 && echo "the word is heliotrope" > ~/j/real-projects/e21/word.txt')
const { browser, page } = await open({ node: 'mac' })
await newChat(page)
say('model:', await pickModel(page, 'claude_agent_sdk', 'haiku'))
say('menu group:', (await sharedGroup(page, 'projects')).slice(0, 220))
say('approval:', await autoApprove(page))
const t = Date.now()
await sendNew(page, 'Read the file e21/word.txt in this folder, then write the same word, and nothing else, into e21/answer.txt. Reply with the word.')
say('turn done after', await turnDone(page), 's; from the send', ((Date.now() - t) / 1000).toFixed(1), 's')
await page.waitForTimeout(2000)
say('chat:', (await surface(page)).replace(/\n+/g, ' | ').slice(-500))
await shot(page, 'E21-mac-agent')
say('on the storage computer:', must('office', 'cat ~/j/real-projects/e21/answer.txt 2>&1; true'))
say('page errors:', errors.slice(0, 4))
await browser.close()
