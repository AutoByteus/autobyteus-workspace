import { describe, expect, it } from 'vitest'
import type { ApplicationLaunchSlotView } from '@autobyteus/application-sdk-contracts'
import {
  adoptCheckedLaunchView,
  buildDraftFromView,
  hasUnsavedDraftChanges,
  type ApplicationSlotDraft,
} from '../applicationLaunchProfile'
import { signedOutIssue, slotViewFixture } from '~/test-support/applicationSetupFixtures'

/**
 * "Check again" (autobyteus-55 AC-029, design § Adopting A Checked View): an entry the user has not changed takes the new
 * view; an entry with unsaved changes keeps its view and draft; new entries are added, missing ones dropped; the
 * response's order wins.
 */

const unsignedView = (slotKey: string) => slotViewFixture(slotKey, slotKey, { issues: [signedOutIssue(slotKey)] })
const signedInView = (slotKey: string, model = 'gpt-5') => slotViewFixture(slotKey, slotKey, { model })
const editedDraft = (view: ApplicationLaunchSlotView): ApplicationSlotDraft => {
  const draft = buildDraftFromView(view)
  if (draft.kind !== 'AGENT') throw new Error('an agent entry')
  return { ...draft, llmModelIdentifier: 'claude-sonnet' }
}

describe('adoptCheckedLaunchView', () => {
  it('takes the new view and a rebuilt draft for every entry the user has not changed', () => {
    const views = [unsignedView('a'), unsignedView('b')]
    const drafts = { a: buildDraftFromView(views[0]!), b: buildDraftFromView(views[1]!) }
    const next = [signedInView('a'), signedInView('b')]

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.views).toEqual(next)
    expect(result.views[0]).toBe(next[0])
    expect(result.drafts).toEqual({ a: buildDraftFromView(next[0]!), b: buildDraftFromView(next[1]!) })
  })

  it('keeps the view and the draft of an entry with unsaved changes, and takes the rest', () => {
    const views = [unsignedView('a'), unsignedView('b')]
    const kept = editedDraft(views[0]!)
    expect(hasUnsavedDraftChanges(views[0]!, kept)).toBe(true)
    const drafts = { a: kept, b: buildDraftFromView(views[1]!) }
    const next = [signedInView('a'), signedInView('b')]

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.views[0]).toBe(views[0])
    expect(result.drafts.a).toBe(kept)
    expect(result.views[1]).toBe(next[1])
    expect(result.drafts.b).toEqual(buildDraftFromView(next[1]!))
  })

  it('adds an entry new in the response with a built draft, drops one gone from it, and follows the response order', () => {
    const views = [unsignedView('old'), unsignedView('stays')]
    const drafts = { old: buildDraftFromView(views[0]!), stays: buildDraftFromView(views[1]!) }
    const next = [signedInView('added'), signedInView('stays')]

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.views.map((view) => view.slot.slotKey)).toEqual(['added', 'stays'])
    expect(Object.keys(result.drafts)).toEqual(['added', 'stays'])
    expect(result.drafts.added).toEqual(buildDraftFromView(next[0]!))
  })

  it('treats an entry with no draft yet as unchanged, and does not mutate its inputs', () => {
    const views = [unsignedView('a')]
    const drafts = {}
    const next = [signedInView('a')]
    const snapshot = JSON.stringify({ views, drafts, next })

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.drafts.a).toEqual(buildDraftFromView(next[0]!))
    expect(JSON.stringify({ views, drafts, next })).toBe(snapshot)
  })
})
