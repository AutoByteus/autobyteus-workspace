// Storage computer: install the new build, share a folder with known files, run the one administrator step.
import { gql, act, must, say, until } from './vm.mjs'
gql('office', 'mutation { installExtension(id: "shared-file-system") { id state } }')
await until('installed', () => gql('office', 'query{ extensions { extensions { id state } } }').extensions.extensions.find((e) => e.id === 'shared-file-system' && !/ing$/.test(e.state)), 120_000, 2000).then((e) => say(e))
must('office', 'mkdir -p ~/j/real-projects && echo from-office-before > ~/j/real-projects/before.txt && head -c 3000000 /dev/urandom > ~/j/real-projects/blob.bin')
act('office', 'share', { folder: '/home/admin/j/real-projects', name: 'projects' })
await new Promise((r) => setTimeout(r, 2000))
const state = act('office', 'state')
if (state.step?.command) must('office', state.step.command)
await until('shared', () => act('office', 'state').share?.state === 'ok', 90_000, 1000)
say('shared', JSON.stringify(act('office', 'state').share).replace(/[0-9a-f]{64}/g, '<sha256>'))
