import type { teamChangeConfirmation } from './existingTeamModelConfigDraft'

export type SavePosition = { index: number; total: number }
export type SaveOutcome = 'saved' | 'cancelled' | 'refused'
export type TeamChange = SavePosition & {
  teamRunId: string
  team: string
  confirmation: NonNullable<ReturnType<typeof teamChangeConfirmation>>
  saving: boolean
  decide(confirmed: boolean): void
}
type Owner = { teamChange: TeamChange | null }

/** One pending decision per store. The Save resumes only on explicit consent. */
export const askTeamChange = (owner: Owner, change: Omit<TeamChange, 'saving' | 'decide'>) =>
  new Promise<boolean>(decide => { owner.teamChange = { ...change, saving: false, decide } })

export const teamChangeActions = {
  confirmTeamChange(this: Owner) {
    if (!this.teamChange || this.teamChange.saving) return
    this.teamChange.saving = true
    this.teamChange.decide(true)
  },
  cancelTeamChange(this: Owner) {
    if (!this.teamChange || this.teamChange.saving) return
    this.teamChange.decide(false)
    this.teamChange = null
  },
}
