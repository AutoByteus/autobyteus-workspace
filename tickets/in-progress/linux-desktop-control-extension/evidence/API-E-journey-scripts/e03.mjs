import fs from 'node:fs'
import { openApp } from './card.mjs'
import { createTeam, tell } from './team.mjs'
import { background, testWindow, events, deskShot, sessions, sleep, OUT, sh } from './env.mjs'
background('exec /opt/node/bin/node /journey/in/model.mjs >/journey/out/model.log 2>&1')
await testWindow()
const info = await createTeam()
console.log('team', info)
const before = events().length
const results = await tell(info, 'E03', [{ look: true }, { open: true }, { click: 'entry' }, { type: 'Grüße: äöü ß € 你好' }, { click: 'button' }, { look: true }, { open: true }])
for (const r of results) console.log('step', r.step, r.result.replace(/\s+/g, ' ').slice(0, 200))
await sleep(1000)
const got = events().slice(before)
console.log('presses', JSON.stringify(got.filter((e) => e.event === 'press')))
console.log('last text', JSON.stringify(got.filter((e) => e.event === 'text').at(-1)))
console.log('image given to the model:', fs.existsSync(`${OUT}/model-image-E03.png`) ? fs.statSync(`${OUT}/model-image-E03.png`).size : 'none')
console.log('sessions', sessions())
deskShot('API-E03-desktop-in-use')
const app = await openApp(); await app.openCardPage()
console.log('CARD:', await app.cardText())
console.log('PAGE:', await app.pageText())
await app.shot('API-E03-card-in-use')
console.log('pictures:', sh('stat -c "%a %s %n" /home/tester/node-data/extensions/desktop-control/data/pictures/*'))
await app.browser.close()
