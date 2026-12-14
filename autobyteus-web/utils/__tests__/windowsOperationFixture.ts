import { vi } from 'vitest'

// happy-dom has no LockManager. One owner shared between simulated windows, like Chromium.
export function stubWindowsLock() {
  let held: string | null = null
  return vi.spyOn(navigator, 'locks', 'get').mockReturnValue({
    async request(name: string, options: LockOptions, run: LockGrantedCallback<unknown>) {
      if (!options.ifAvailable) throw new Error('Expected non-blocking request')
      if (held === name) return run(null)
      held = name
      try { return await run({ name, mode: 'exclusive' }) }
      finally { held = null }
    },
  } as unknown as LockManager)
}
