#!/bin/bash
# Called from the fresh clone with X and EV/round2 as arguments. Render the live case's actual error text.
set -eu
f=autobyteus-web/components/settings/extensions/__tests__/SKL-11-card.spec.ts
test ! -e "$f"
trap 'unlink "$f"' EXIT
node --input-type=module - "$1/computer-engine/extension.json" "$2/SKL/SKL-11.json" "$f" <<'JS'
import fs from 'node:fs'
const [description,observed,out] = process.argv.slice(2)
const {id,name,description: desc,platforms,provides} = JSON.parse(fs.readFileSync(description,'utf8'))
const {offered,item} = JSON.parse(fs.readFileSync(observed,'utf8'))
const data = {id,name,description:desc,platforms,provides,enabled:true,starting:false,
  networkKind:null,progress:null,failureMessage:null,notAvailableReason:null,...offered,...item}
fs.writeFileSync(out,`
import { it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ExtensionCard from '../ExtensionCard.vue'
it('SKL-11: record what the update failure actually displays on the card', () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const item = ${JSON.stringify(data)}
  const view = mount(ExtensionCard, {
    props: {item, platform:'darwin-arm64',canInstall:true},
    global: { plugins:[pinia], stubs:{ ExtensionPageFrame:true } }
  })
  console.log('Card:', view.text())
  console.log('Buttons:', view.findAll('button').map(button => button.text()))
  const message = view.get('[data-testid="extension-message-computer-engine"]').text()
  console.log('Message:',message)
  expect(message).toContain('Update to 1.0.1 failed')
  view.unmount()
})
`,{flag:'wx'})
JS
pnpm -C autobyteus-web test:nuxt components/settings/extensions/__tests__/SKL-11-card.spec.ts --run --maxWorkers=2
