import { stopNode, startNode, sh, sessions } from './env.mjs'
import { openApp } from './card.mjs'
await stopNode()
await startNode({ CODEX_HOME: '/home/tester/codex-home', PATH: '/opt/node/bin:/opt/codex/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' })
console.log(sh('grep "start:" /home/tester/node-data/extensions/desktop-control/extension.log | tail -2'))
for (const locale of ['en', 'zh-CN']) {
  const app = await openApp({ locale }); await app.openCardPage()
  console.log(locale, 'CARD:', (await app.cardText()).slice(0, 80), '…')
  console.log(locale, 'PAGE:', await app.pageText())
  if (locale === 'en') console.log('command field:', await app.frame.getByRole('textbox', { name: 'Install command' }).inputValue())
  await app.shot(`API-E09-card-missing-${locale}`); await app.browser.close()
}
console.log('sessions', sessions())
