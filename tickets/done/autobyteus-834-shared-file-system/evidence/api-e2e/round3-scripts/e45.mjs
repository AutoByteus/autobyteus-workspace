import { act, must, say, until } from './vm.mjs'
const folders = ['/mnt/e834-cifs/project', '/mnt/e834-nfs/project', '/home/admin/j/sshfsmnt/project', '/home/admin/j/link-to-nfs', '/mnt/e834-nfs', '/mnt/e834-cifs']
for (const folder of folders) {
  const checked = act('laptop', 'checkFolder', { folder })
  const shared = act('laptop', 'share', { folder, name: 'netcase' })
  say(folder, 'check', checked, '| share', shared, '| state.share', act('laptop', 'state').share)
}
say('name fault and network folder at once', act('laptop', 'share', { folder: '/mnt/e834-nfs/project', name: 'projects' }))
say('control: second local disk', act('laptop', 'checkFolder', { folder: '/mnt/e834-disk/project' }), act('laptop', 'share', { folder: '/mnt/e834-disk/project', name: 'localdisk' }))
let state = act('laptop', 'state')
if (state.step?.command) { say('setup step shown; running it'); must('laptop', state.step.command) }
await until('shared', () => act('laptop', 'state').share?.state === 'ok', 90_000, 1000)
say('shared', act('laptop', 'state').share)
act('laptop', 'stopSharing')
say('after stop', act('laptop', 'state').share)
say('log', must('laptop', 'grep -c -i "diskutil did not describe\\|share failed" ~/j/data/extensions/shared-file-system/extension.log || true'))
