import { localizationRuntime } from '~/localization/runtime/localizationRuntime'
import { useAgentTeamRunStore } from './agentTeamRunStore'
import { useRunStatusStore } from './runStatusStore'
import { liveTeam, teamScopeEditable, teamScopeHasOwnEdit } from '~/utils/runSettings/teamScopeEditable'
import { askTeamChange, teamChangeActions, type SaveOutcome, type SavePosition, type TeamChange } from '~/services/runConfigEditing/teamChange'
import { teamDraftFromLaunches, updateExistingTeamScopeModelConfig, resetMemberToTeam, teamChangeConfirmation,
  type ExistingTeamModelConfigDraft } from '~/services/runConfigEditing/existingTeamModelConfigDraft'
import { useWindowNodeContextStore } from '~/stores/windowNodeContextStore'
import { defineStore } from 'pinia'
import {
  delegatedTargetKey,
  loadDelegatedRunOptions,
  saveDelegatedRuns,
  terminateDelegatedRun,
  type DelegatedReference,
  type DelegatedRoot,
  type DelegatedTargetKey,
} from '~/services/runConfigEditing/delegatedLaunchSelectionClient'
import type { RunMemberDelegatedFacts } from '~/utils/runSettings/runMemberTree'
import type { DelegatedSaveTarget } from '~/types/runSettings/RunSettings'
import { cloneExistingAgentRunSelection, existingAgentRunSelectionsEqual, selectionAllowed } from '~/services/runConfigEditing/existingAgentModelConfigDraft'
import { mergeReloadedOptions } from '~/services/runConfigEditing/existingRunModelOptionsState'
import type {
  ExistingRunModelConfigFieldError,
  ExistingRunModelOptionsState,
  ExistingAgentRunSelection,
} from '~/types/agent/ExistingRunModelConfigDraft'

const sameRoot = (left: DelegatedRoot | null, right: DelegatedRoot | null): boolean =>
  left?.rootKind === right?.rootKind && left?.rootRunId === right?.rootRunId
const rootKey = (root: DelegatedRoot): string => `${root.rootKind}:${root.rootRunId}`
const stopKey = (root: DelegatedRoot, reference: DelegatedReference): string => `${rootKey(root)}|${delegatedTargetKey(reference)}`

type Key = DelegatedTargetKey
type Choices = Record<Key, ExistingAgentRunSelection>
type CopyTeam = Exclude<DelegatedSaveTarget, { kind: 'agent' }>
const addressOf = (target: CopyTeam) => target.kind === 'team' ? '/' : target.memberAddress
const ownerKey = (key: Key, target?: DelegatedSaveTarget): Key => target && target.kind !== 'agent' ? `team:${target.teamRunId}` : key

/** Project a Team draft back onto the row keys used by options, previews and the Save client. */
function selections(targets: ReadonlyMap<Key, DelegatedSaveTarget>, teams: Record<string, ExistingTeamModelConfigDraft>,
  agents: Choices, field: 'originalSelection' | 'draftSelection'): Choices {
  const values = { ...agents }
  for (const [key, target] of targets) {
    if (target.kind === 'agent') continue
    const scope = teams[target.teamRunId]?.scopesByAddress[addressOf(target)]
    if (scope && !existingAgentRunSelectionsEqual(scope.originalSelection, scope.draftSelection)) values[key] = scope[field]
  }
  return values
}

/**
 * The user's model choices for a run's delegated runs, edited in Settings next to the run's own settings and saved
 * through the same Save bar, and the per-run Stop shared by Settings and the sidebar rows (autobyteus-461 rule 2,
 * SR-064 … SR-066): each delegated run is reached as itself, its options by its own query, its choice by its own
 * Save. A Team copy owns a single Team draft, including edits to stopped members of a live Team.
 */
export const useDelegatedLaunchDraftStore = defineStore('delegatedLaunchDraft', {
  state: () => ({
    root: null as DelegatedRoot | null,
    /** Where each shown row's change is saved (the editor's rows; SR-064). */
    targets: new Map() as ReadonlyMap<DelegatedTargetKey, DelegatedSaveTarget>,
    bindingRevision: -1,
    saveRequestId: 0,
    /** This edit's choices and the model each target had when it was first edited. */
    switchedUnderEdit: {} as Record<DelegatedTargetKey, ExistingAgentRunSelection>,
    agentEdits: {} as Choices,
    agentOriginals: {} as Choices,
    teamDrafts: {} as Record<string, ExistingTeamModelConfigDraft>,
    teamChange: null as TeamChange | null,
    optionsByKey: {} as Record<DelegatedTargetKey, ExistingRunModelOptionsState>,
    optionsStatus: 'idle' as 'idle' | 'loading' | 'ready' | 'unavailable',
    optionsRequestId: 0,
    saving: false,
    feedback: null as { kind: 'success' | 'error'; message: string } | null,
    fieldErrors: [] as ExistingRunModelConfigFieldError[],
    /** Stops in flight, by root and target (Settings and the sidebar share them). */
    stopping: {} as Record<string, boolean>,
    stopFeedback: null as { kind: 'info' | 'error'; message: string } | null,
  }),
  getters: {
    edits: state => selections(state.targets, state.teamDrafts, state.agentEdits, 'draftSelection'),
    originals: state => selections(state.targets, state.teamDrafts, state.agentOriginals, 'originalSelection'),
    copySaves(): Key[] {
      const changed = new Set(this.changes.map(({ key }) => ownerKey(key, this.targets.get(key))))
      const ordered = [...this.targets.keys()].filter(key => changed.has(key))
      return [...new Set([...ordered, ...changed])]
    },
    changes(): readonly Readonly<{ key: DelegatedTargetKey; selection: ExistingAgentRunSelection }>[] {
      return (Object.entries(this.edits) as [DelegatedTargetKey, ExistingAgentRunSelection][])
        .filter(([key, selection]) => !this.originals[key] || !existingAgentRunSelectionsEqual(this.originals[key]!, selection))
        .map(([key, selection]) => ({ key, selection: cloneExistingAgentRunSelection(selection) }))
    },
    dirty(): boolean { return this.changes.length > 0 },
    /**
     * Every changed model is one the server offers for that copy (its current one, or a listed replacement); another
     * agent runtime is a fresh selection of it, which the server validates when it is saved.
     */
    changesAllowed(state): boolean {
      return !Object.keys(state.switchedUnderEdit).length && this.changes.every(({ key, selection }) => {
        const target = state.targets.get(key)
        if (!target || !selectionAllowed(this.originals[key]!, selection, state.optionsByKey[key])) return false
        const feed = useRunStatusStore()
        if (target.kind === 'agent') return !feed.isLive(target.agentRunId)
        const live = target.kind === 'team_member' && feed.isLive(key.slice(6))
        return teamScopeEditable({ teamEditable: true, edited: true, teamLive: liveTeam(target.teamRunId, live),
          scope: target.kind === 'team' ? 'team' : { live } }).editable
      })
    },
  },
  actions: {
    ...teamChangeActions,
    confirmation(key: Key) {
      const draft = key.startsWith('team:') && this.teamDrafts[key.slice(5)]
      return draft ? teamChangeConfirmation(draft) : null
    },
    hasOwnEdit(key: Key): boolean {
      const target = this.targets.get(key)
      if (!target || target.kind === 'agent') return !!this.agentEdits[key]
      const planner = this.teamDrafts[target.teamRunId]
      return !!planner && teamScopeHasOwnEdit(planner, addressOf(target))
    },
    teamDraft(teamRunId: string, rows: readonly RunMemberDelegatedFacts[]): ExistingTeamModelConfigDraft {
      const held = this.teamDrafts[teamRunId]
      if (held) return held
      const team = rows.find(row => row.target === `team:${teamRunId}`)
      if (!team) throw new Error('The team is no longer available.')
      return teamDraftFromLaunches(team.original, rows.flatMap(row => {
        const target = this.targets.get(row.target)
        return target?.kind === 'team_member' && target.teamRunId === teamRunId
          ? [{ address: target.memberAddress, selection: row.original }] : []
      }))
    },
    resetMember(key: Key, rows: readonly RunMemberDelegatedFacts[], reset: Parameters<typeof resetMemberToTeam>[2],
      deps: Parameters<typeof resetMemberToTeam>[3]) {
      const target = this.targets.get(key)
      if (this.saving || target?.kind !== 'team_member') return
      this.teamDrafts[target.teamRunId] = resetMemberToTeam(this.teamDraft(target.teamRunId, rows), target.memberAddress, reset, deps)
      this.feedback = null
      this.fieldErrors = []
    },
    /**
     * Settings opened another run (or closed): this edit and the options start over. Saved choices
     * are the server's: rows read them from the run (its view's row records, and after a Save its own save answer, `saved`).
     */
    bind(root: DelegatedRoot | null): void {
      const binding = useWindowNodeContextStore().bindingRevision
      if (sameRoot(this.root, root) && this.bindingRevision === binding) return
      this.bindingRevision = binding
      this.saveRequestId += 1
      this.saving = false
      this.root = root ? { ...root } : null
      this.targets = new Map()
      this.discard()
      this.optionsByKey = {}
      this.optionsStatus = 'idle'
      this.optionsRequestId += 1
      this.stopFeedback = null
    },
    /** The rows shown changed: their options are read when a row is new (its own run's reads, SR-065). */
    setTargets(targets: ReadonlyMap<DelegatedTargetKey, DelegatedSaveTarget>): void {
      const known = this.targets
      this.targets = targets
      if (this.root && [...targets.keys()].some((key) => !known.has(key))) void this.loadOptions()
    },
    async loadOptions(): Promise<void> {
      if (!this.root) return
      const requestId = ++this.optionsRequestId, binding = useWindowNodeContextStore().bindingRevision
      this.optionsStatus = 'loading'
      const { options, complete } = await loadDelegatedRunOptions(this.targets)
      if (requestId !== this.optionsRequestId || binding !== useWindowNodeContextStore().bindingRevision) return
      this.optionsByKey = { ...this.optionsByKey, ...options }
      this.optionsStatus = complete || Object.keys(options).length ? 'ready' : 'unavailable'
    },
    /**
     * Re-reads the copies' options (a picker opened, or Refresh models): the options shown stay until the answer arrives, a
     * copy the server could not read never replaces options already shown (`mergeReloadedOptions`), and the answer is false
     * when any copy could not be read. An answer made stale by a newer read is not a failure.
     */
    async reloadOptions(): Promise<boolean> {
      if (!this.root) return true
      const requestId = ++this.optionsRequestId, binding = useWindowNodeContextStore().bindingRevision
      const stale = () => requestId !== this.optionsRequestId || binding !== useWindowNodeContextStore().bindingRevision
      const { options, complete } = await loadDelegatedRunOptions(this.targets)
      if (stale()) return true
      const merged = mergeReloadedOptions(this.optionsByKey, options)
      this.optionsByKey = { ...this.optionsByKey, ...merged.options }
      this.optionsStatus = 'ready'
      return complete && merged.complete
    },
    /** A model, its settings or its agent runtime changed on a copy row; `original` is what the target ran with before this edit. */
    edit(key: Key, original: ExistingAgentRunSelection, selection: ExistingAgentRunSelection, rows: readonly RunMemberDelegatedFacts[] = []): void {
      if (this.saving) return
      const target = this.targets.get(key)
      if (target && target.kind !== 'agent') {
        this.teamDrafts[target.teamRunId] = updateExistingTeamScopeModelConfig(this.teamDraft(target.teamRunId, rows), addressOf(target), selection)
      } else {
        this.agentOriginals[key] ??= cloneExistingAgentRunSelection(original)
        if (existingAgentRunSelectionsEqual(this.agentOriginals[key]!, selection)) {
          delete this.agentEdits[key]
          delete this.agentOriginals[key]
          delete this.switchedUnderEdit[key]
        } else this.agentEdits[key] = cloneExistingAgentRunSelection(selection)
      }
      this.feedback = null
      this.fieldErrors = []
    },
    /** Compare the held tree's newly published launches, not the rows from before its read. */
    followRowChanges(rows: readonly RunMemberDelegatedFacts[]): void {
      for (const { target, original } of rows) {
        const before = this.originals[target]
        if (!before) {
          this.followTeamScope(target, original)
          continue
        }
        if (existingAgentRunSelectionsEqual(before, original)) delete this.switchedUnderEdit[target]
        else this.switchedUnderEdit[target] = cloneExistingAgentRunSelection(original)
      }
    },
    /** Follow a newly saved clean scope, or refresh just the conflicting scope, without losing sibling edits. */
    followTeamScope(key: Key, launch: ExistingAgentRunSelection) {
      const target = this.targets.get(key)
      if (!target || target.kind === 'agent') return
      const draft = this.teamDrafts[target.teamRunId]
      const scope = draft?.scopesByAddress[addressOf(target)]
      if (!draft || !scope || existingAgentRunSelectionsEqual(scope.originalSelection, launch)) return
      this.teamDrafts[target.teamRunId] = { ...draft, scopesByAddress: { ...draft.scopesByAddress,
        [scope.address]: { ...scope, directlyEdited: false, originalSelection: cloneExistingAgentRunSelection(launch),
          draftSelection: cloneExistingAgentRunSelection(launch) } } }
    },
    refreshSwitched(): void {
      for (const key of Object.keys(this.switchedUnderEdit) as DelegatedTargetKey[]) {
        this.followTeamScope(key, this.switchedUnderEdit[key]!)
        delete this.agentEdits[key]
        delete this.agentOriginals[key]
      }
      this.switchedUnderEdit = {}
    },
    discard(): void {
      this.switchedUnderEdit = {}
      this.cancelTeamChange()
      this.teamChange = null
      this.teamDrafts = {}
      this.agentEdits = {}
      this.agentOriginals = {}
      this.feedback = null
      this.fieldErrors = []
    },
    /** One copy per turn of the editor's Save sequence. A cancellation keeps this and every later edit. */
    async save(rows: Readonly<{ running(key: Key): boolean; nameOf(key: Key): string }>,
      reconcile: () => Promise<boolean>, key: Key, position: SavePosition): Promise<SaveOutcome> {
      const root = this.root
      const changes = this.changes.filter(change => ownerKey(change.key, this.targets.get(change.key)) === key)
      if (!root || this.saving || !changes.length || Object.keys(this.switchedUnderEdit).length) return 'refused'
      const request = ++this.saveRequestId, binding = useWindowNodeContextStore().bindingRevision
      const current = () => request === this.saveRequestId && binding === useWindowNodeContextStore().bindingRevision && sameRoot(this.root, root)
      this.saving = true
      this.feedback = null
      this.fieldErrors = []
      try {
        const confirmation = this.confirmation(key)
        if (confirmation) {
          if (rows.running(key)) return 'refused'
          const accepted = await askTeamChange(this, { teamRunId: key.slice(5), team: rows.nameOf(key), confirmation, ...position })
          if (!accepted) return 'cancelled'
          if (!current()) return 'refused'
        }
        const running = changes.filter(({ key }) => rows.running(key)).map(({ key }) => rows.nameOf(key))
        if (running.length) {
          // FU-030 (DCP-004): what happened, why, and what to do.
          const many = running.length > 1
          this.feedback = { kind: 'error', message: `${running.join(', ')} ${many ? 'are' : 'is'} running, so ${many ? 'their' : 'its'} settings can't be saved now. Stop ${many ? 'them' : 'it'}, then save again.` }
          return 'refused'
        }
        const result = await saveDelegatedRuns({ changes, targets: this.targets, nameOf: rows.nameOf })
        if (!current()) return 'refused'
        // Each saved run's row shows what its run now has from the tree's next answer: a save tells the trees that hold its
        // row (SR-086 G-B1), with no overlay here (also when a later run refused: the runs before it keep their save).
        if (!result.success) {
          this.feedback = { kind: 'error', message: result.message }
          this.fieldErrors = [...result.fieldErrors]
          void reconcile()
          void this.loadOptions()
          return 'refused'
        }
        void this.loadOptions()
        // Keep the save lock through canonical publication. A committed edit is not unsaved work,
        // even if the read fails; the Settings owner exposes read-only Refresh in that case.
        for (const change of changes) delete this.switchedUnderEdit[change.key]
        if (key.startsWith('team:')) delete this.teamDrafts[key.slice(5)]
        else { delete this.agentEdits[key]; delete this.agentOriginals[key] }
        const reconciled = await reconcile()
        if (!current() || !reconciled) return 'refused'
        this.feedback = { kind: 'success', message: result.message }
        return 'saved'
      } catch (error) {
        if (current()) this.feedback = { kind: 'error', message: error instanceof Error ? error.message : String(error) }
        return 'refused'
      } finally {
        if (current()) { this.saving = false; this.teamChange = null }
      }
    },
    isStopping(root: DelegatedRoot, reference: DelegatedReference): boolean {
      return Boolean(this.stopping[stopKey(root, reference)])
    },
    /** Stops one delegated run as itself (rule 2): on this node or on a peer node; it stays restorable. */
    async stop(root: DelegatedRoot, reference: DelegatedReference, teamSubject?: string): Promise<boolean> {
      const key = stopKey(root, reference)
      if (this.stopping[key]) return false
      this.stopping = { ...this.stopping, [key]: true }
      this.stopFeedback = null
      const failed = (message: string) => {
        if (!this.root || sameRoot(this.root, root)) this.stopFeedback = { kind: 'error', message: teamSubject
          ? localizationRuntime.translate('runSettings.team.stopFailed', { name: teamSubject, reason: message.replace(/[.。]$/, '') }) : message }
      }
      try {
        if ('memberRunId' in reference) {
          await useAgentTeamRunStore().stopTeamRunMember(reference.teamRunId, reference.memberRunId)
          if (sameRoot(this.root, root)) void this.loadOptions()
          return true
        }
        const result = await terminateDelegatedRun(reference)
        if (!result.success) failed(result.message)
        if (sameRoot(this.root, root)) void this.loadOptions()
        return result.success
      } catch (error) {
        failed(error instanceof Error ? error.message : String(error))
        return false
      } finally {
        const { [key]: _done, ...rest } = this.stopping
        this.stopping = rest
      }
    },
  },
})
