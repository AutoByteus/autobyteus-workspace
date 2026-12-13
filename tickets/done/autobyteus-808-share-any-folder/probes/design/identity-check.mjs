// Read-only: does (dev, ino) identify a folder under its second macOS name? Prints only identities and yes/no.
import { stat, realpath } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
const home = os.homedir()
const pairs = [
  [home, path.join('/System/Volumes/Data', home)],
  [path.join(home, '.ssh'), path.join('/System/Volumes/Data', home, '.ssh')],
  ['/private/tmp', '/tmp'],
]
for (const [a, b] of pairs) {
  try {
    const [sa, sb] = await Promise.all([stat(a), stat(b)])
    const ra = await realpath(b)
    console.log(JSON.stringify({ a: a.replace(home, '~'), b: b.replace(home, '~'), realpathOfB: ra.replace(home, '~'), sameIdentity: sa.dev === sb.dev && sa.ino === sb.ino, realpathEqual: ra === (await realpath(a)) }))
  } catch (error) { console.log(JSON.stringify({ a: a.replace(home, '~'), error: error.code })) }
}
