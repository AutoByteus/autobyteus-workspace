import { act, must, say, nodeId } from './vm.mjs'
const row = () => act('laptop', 'state').others.find((o) => o.name === 'projects')
say('linux row with the storage computer off', row()?.state)
const officeId = row()?.nodeId
const t = Date.now()
act('laptop', 'disconnect', { nodeId: officeId, name: 'projects' })
say('disconnect answered in', Date.now() - t, 'ms (ssh included)')
say('mounts left:', must('laptop', 'grep -c autobyteus-files /proc/mounts || true'), 'entries:', must('laptop', 'ls -a /Volumes/autobyteus-files | tr "\\n" " "'))
say('rows:', JSON.stringify(act('laptop', 'state').others.map((o) => [o.name, o.state])))
