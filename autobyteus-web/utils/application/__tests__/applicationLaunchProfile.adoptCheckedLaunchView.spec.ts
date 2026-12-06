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
 * "Check again" (autobyteus-55 AC-029, design § Adopting A Checked View): a slot the user has not changed takes the new view;
 * a slot with unsaved changes keeps its view, draft and preview; new slots are added, missing ones dropped; the response's
 * order wins.
 */

const unsignedView = (slotKey: string) => slotViewFixture(slotKey, slotKey, { issues: [signedOutIssue(slotKey)] })
const signedInView = (slotKey: string, model = 'gpt-5') => slotViewFixture(slotKey, slotKey, { model })
const editedDraft = (view: ApplicationLaunchSlotView): ApplicationSlotDraft => {
  const draft = buildDraftFromView(view)
  return { ...draft, launchProfile: { ...(draft.launchProfile as object), llmModelIdentifier: 'claude-sonnet' } as never }
}

describe('adoptCheckedLaunchView', () => {
  it('takes the new view and a rebuilt draft for every slot the user has not changed, and names them for a preview reset', () => {
    const views = [unsignedView('a'), unsignedView('b')]
    const drafts = { a: buildDraftFromView(views[0]!), b: buildDraftFromView(views[1]!) }
    const next = [signedInView('a'), signedInView('b')]

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.views).toEqual(next)
    expect(result.views[0]).toBe(next[0])
    expect(result.drafts).toEqual({ a: buildDraftFromView(next[0]!), b: buildDraftFromView(next[1]!) })
    expect(result.refreshedSlotKeys).toEqual(['a', 'b'])
  })

  it('keeps the view and the draft of a slot with unsaved changes, and takes the rest', () => {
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
    expect(result.refreshedSlotKeys).toEqual(['b'])
  })

  it('adds a slot new in the response with a built draft, drops one gone from it, and follows the response order', () => {
    const views = [unsignedView('old'), unsignedView('stays')]
    const drafts = { old: buildDraftFromView(views[0]!), stays: buildDraftFromView(views[1]!) }
    const next = [signedInView('added'), signedInView('stays')]

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.views.map((view) => view.slot.slotKey)).toEqual(['added', 'stays'])
    expect(Object.keys(result.drafts)).toEqual(['added', 'stays'])
    expect(result.drafts.added).toEqual(buildDraftFromView(next[0]!))
    expect(result.refreshedSlotKeys).toEqual(['added', 'stays'])
  })

  it('treats a slot with no draft yet as unchanged, and does not mutate its inputs', () => {
    const views = [unsignedView('a')]
    const drafts = {}
    const next = [signedInView('a')]
    const snapshot = JSON.stringify({ views, drafts, next })

    const result = adoptCheckedLaunchView({ views, drafts, next })

    expect(result.drafts.a).toEqual(buildDraftFromView(next[0]!))
    expect(JSON.stringify({ views, drafts, next })).toBe(snapshot)
  })
})
