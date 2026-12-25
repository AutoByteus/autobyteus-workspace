import { gql, act, say, until } from './vm.mjs'
await until('installed', () => gql('office', 'query{ extensions { extensions { id state } } }').extensions.extensions.find((e) => e.id === 'shared-file-system' && !/ing$/.test(e.state)), 120_000, 2000).then((e) => say(e))
const first = act('office', 'share', { folder: '/home/admin/j/real-projects', name: 'projects' })
say(JSON.stringify(first).replace(/[0-9a-f]{64}/g, '<sha256>').slice(0, 1200))
