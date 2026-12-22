import { describe, expect, it } from 'vitest'
import { teamScopeEditable } from '../teamScopeEditable'

describe('Settings locks only the scope that needs to stop', () => {
  it.each([true, false])('distinguishes a restart from an unedited lock (edited=%s)', edited => {
    const access = (scope: 'team' | { live: boolean }, teamLive = true, teamEditable = true) =>
      teamScopeEditable({ scope, teamLive, edited, teamEditable })
    expect(access('team')).toEqual({ editable: false, lock: edited ? 'team_started' : 'team_running' })
    expect(access({ live: true })).toEqual({ editable: false, lock: edited ? 'member_started' : 'member_running' })
    expect(access({ live: false }).editable).toBe(true)
    expect(access('team', false).editable).toBe(true)
    expect(access({ live: true }, false).editable).toBe(true)
    expect(access({ live: false }, false, false).editable).toBe(false)
  })
})
