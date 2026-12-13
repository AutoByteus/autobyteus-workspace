#!/bin/bash
# Real ExtensionsManager with the GraphQL results of the two consecutive Updates, one element of the list.
set -eu
test "$PWD" = /private/tmp/ab808w
test "$(git rev-parse --short=10 HEAD)" = 97c70c5a71
base=autobyteus-web/components/settings/__tests__
f=$base/SKL-11-recovery-card.spec.ts
test ! -e "$f"
trap 'unlink "$f"' EXIT
node --input-type=module - "$base/ExtensionsManager.spec.ts" "$1" "$f" <<'JS'
import fs from 'node:fs'
const [source,input,out]=process.argv.slice(2)
const text=fs.readFileSync(source,'utf8')
const pos=text.indexOf("  it('this computer")
if (pos<0) throw Error('fixture changed')
const data=name=>JSON.parse(fs.readFileSync(input+'/SKL-11-'+name+'.json','utf8'))
fs.writeFileSync(out,text.slice(0,pos)+'const failed = '+JSON.stringify(data('failed'))+' as any\nconst retried = '+JSON.stringify(data('retried'))+' as any\n',{flag:'wx'})
JS
cat >> "$f" <<'TS'
  it('SKL-11-card: a real failed GraphQL update shows recovery steps, cleared on retry', async () => {
    const store = useExtensionsStore()
    store.list = failed.listing
    const wrapper = mount(ExtensionsManager, { global:{ stubs:{
      ExtensionDialogs:true, ExtensionPageFrame:true, ComputerEnginePanels:true, NuxtLink:{ template:'<a><slot/></a>' }
    }}})
    try {
      await flushPromises()
      const message = wrapper.get('[data-testid="extension-message-computer-engine"]')
      const alert = wrapper.get('[data-testid="engine-update-steps"]')
      console.log('Failure message:',message.text())
      console.log('Steps:',alert.text())
      expect(alert.attributes('role')).toBe('alert')
      expect(message.text()).toContain('Update to 1.0.1 failed')
      expect(alert.text()).toContain('The update to 1.0.1 did not finish. Nothing was deleted: your computers and their files are kept.')
      expect(alert.findAll('li').map(li=>li.text())).toEqual([
        'Press Update again.',
        'If it fails again, restart this computer, then press Update again.',
        'If it still fails, copy the line above when you ask for help.',
      ])
      store.list = retried.listing
      await flushPromises()
      expect(wrapper.find('[data-testid="engine-update-steps"]').exists()).toBe(false)
      console.log('Retry: notice gone.')
    } finally { wrapper.unmount() }
  })
})
TS
pnpm -C autobyteus-web test:nuxt components/settings/__tests__/SKL-11-recovery-card.spec.ts --run --maxWorkers=2 --reporter=verbose
