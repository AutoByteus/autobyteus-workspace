// The end of a `look` that was cut off (killed) is reported LATE_LOOK ms late, after the failed Disconnect has taken the
// connection up again. Use: LATE_LOOK=<ms> NODE_OPTIONS="--import <this file>" node --test --test-name-pattern="neither way takes away" tests/shared-file-system.test.mjs
import { ChildProcess } from 'node:child_process'
if (process.env.LATE_LOOK) {
  const { emit } = ChildProcess.prototype
  ChildProcess.prototype.emit = function (event, ...rest) {
    if (event === 'close' && this.spawnargs?.includes('look') && rest[1] === 'SIGKILL') { setTimeout(() => emit.call(this, event, ...rest), Number(process.env.LATE_LOOK)); return true }
    return emit.call(this, event, ...rest)
  }
}
