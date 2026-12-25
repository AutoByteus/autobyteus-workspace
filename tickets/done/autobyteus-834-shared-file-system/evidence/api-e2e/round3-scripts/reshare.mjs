import { act, say } from './vm.mjs'
const out = act('office', 'share', { folder: '/home/admin/j/real-projects', name: 'projects' })
await new Promise((r) => setTimeout(r, 3000))
say(JSON.stringify(out), act('office', 'state').share?.state ?? 'no share')
