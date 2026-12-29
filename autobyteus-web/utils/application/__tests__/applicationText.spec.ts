import { describe, expect, it } from 'vitest'
import { applicationTextOf } from '../applicationText'

/** An application, listed or installed, shows its translation for AutoByteus's language, and each missing field in its own words. */
describe('applicationTextOf', () => {
  const item = {
    name: 'Todo', description: 'Keep your tasks.',
    translations: { 'zh-CN': { name: '待办', description: '管理任务。' }, fr: { name: 'Tâches' } },
  }

  it('uses the translation of AutoByteus\'s language', () => {
    expect(applicationTextOf(item, 'zh-CN')).toEqual({ name: '待办', description: '管理任务。', lang: 'zh-CN' })
  })

  it('fills a field a translation does not give from the application\'s own text', () => {
    expect(applicationTextOf(item, 'fr')).toEqual({ name: 'Tâches', description: 'Keep your tasks.', lang: 'fr' })
  })

  it('uses the application\'s own text, marked English, without a translation for the language', () => {
    expect(applicationTextOf(item, 'de')).toEqual({ name: 'Todo', description: 'Keep your tasks.', lang: 'en' })
    expect(applicationTextOf({ ...item, translations: null }, 'zh-CN')).toEqual({ name: 'Todo', description: 'Keep your tasks.', lang: 'en' })
  })

  it('keeps an absent description absent, and shows one that only the translation gives', () => {
    const bare = { name: 'Todo', description: null, translations: { 'zh-CN': { name: '待办' }, fr: { description: 'Vos tâches.' } } }
    expect(applicationTextOf(bare, 'zh-CN')).toEqual({ name: '待办', description: null, lang: 'zh-CN' })
    expect(applicationTextOf(bare, 'fr')).toEqual({ name: 'Todo', description: 'Vos tâches.', lang: 'fr' })
  })

  it('matches the language exactly: zh and zh-Hans are not zh-CN', () => {
    expect(applicationTextOf({ ...item, translations: { zh: { name: '一' }, 'zh-Hans': { name: '二' } } }, 'zh-CN').name).toBe('Todo')
  })
})
