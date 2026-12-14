import { describe, expect, it } from 'vitest'
import { applicationListingTextOf } from '../../applicationListing'

/** The card shows the listing's translation for the app's language, and each missing field in the listing's own words (REQ-003). */
describe('applicationListingTextOf', () => {
  const item = {
    name: 'Todo', description: 'Keep your tasks.',
    translations: { 'zh-CN': { name: '待办', description: '管理任务。' }, fr: { name: 'Tâches' } },
  }

  it('uses the translation of the app\'s language', () => {
    expect(applicationListingTextOf(item, 'zh-CN')).toEqual({ name: '待办', description: '管理任务。', lang: 'zh-CN' })
  })

  it('fills a field a translation does not give from the listing\'s own text', () => {
    expect(applicationListingTextOf(item, 'fr')).toEqual({ name: 'Tâches', description: 'Keep your tasks.', lang: 'fr' })
  })

  it('uses the listing\'s own text, marked English, without a translation for the language', () => {
    expect(applicationListingTextOf(item, 'de')).toEqual({ name: 'Todo', description: 'Keep your tasks.', lang: 'en' })
    expect(applicationListingTextOf({ ...item, translations: null }, 'zh-CN')).toEqual({ name: 'Todo', description: 'Keep your tasks.', lang: 'en' })
  })
})
