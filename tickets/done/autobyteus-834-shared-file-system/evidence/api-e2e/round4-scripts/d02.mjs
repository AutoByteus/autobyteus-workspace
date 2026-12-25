import { attach, delay } from './desk.mjs'
const d = await attach()
const card = d.page.locator('article, li, div').filter({ has: d.page.getByText('Shared File System', { exact: true }) }).filter({ has: d.page.getByRole('button', { name: 'Install' }) }).last()
await card.getByRole('button', { name: 'Install' }).click()
for (let i = 0; i < 40; i++) { await delay(1500); const t = await d.text(); if (/Turn off|Installed|Turn on/.test(t)) break }
await d.shot('n-ext-2'); console.log((await d.text()).slice(0, 2600))
await d.browser.close()
