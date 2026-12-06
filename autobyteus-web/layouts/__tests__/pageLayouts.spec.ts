import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'fs'
import { join, relative, resolve } from 'path'

// autobyteus-732 (SR-009, CR-001): the entered application and the kept application pages live in the default layout.
// A page in another layout unmounts it, and every kept page with it. So every page renders in the default layout,
// except the first-load redirect (`/`) and the phone shell (`/mobile`), which no entered application can reach.
const PAGES_ROOT = resolve(process.cwd(), 'pages')
const OUTSIDE_THE_DEFAULT_LAYOUT = ['pages/index.vue', 'pages/mobile.vue']

const listPages = (folder: string): string[] => readdirSync(folder).flatMap((name) => {
  const path = join(folder, name)
  if (statSync(path).isDirectory()) return listPages(path)
  return name.endsWith('.vue') ? [path] : []
})

/** The `layout` a page's `definePageMeta` declares: `undefined` (the default layout), `false` or a layout name. */
const layoutOf = (source: string): string | false | undefined => {
  const meta = source.match(/definePageMeta\(\{([\s\S]*?)\}\)/)?.[1]
  const layout = meta?.match(/\blayout\s*:\s*(false|['"]([^'"]+)['"])/)
  if (!layout) return undefined
  return layout[1] === 'false' ? false : layout[2]
}

describe('page layouts', () => {
  const pages = listPages(PAGES_ROOT)
    .map((path) => ({ page: relative(process.cwd(), path), layout: layoutOf(readFileSync(path, 'utf-8')) }))
    .sort((left, right) => left.page.localeCompare(right.page))

  it('lists every page with its layout: only the first-load redirect and /mobile are outside the default layout', () => {
    expect(pages.length).toBeGreaterThan(20)
    const outside = pages.filter(({ layout }) => layout !== undefined)
    expect(outside).toEqual(OUTSIDE_THE_DEFAULT_LAYOUT.map((page) => ({ page, layout: false })))
  })

  it('has no layout but the default one', () => {
    expect(readdirSync(resolve(process.cwd(), 'layouts')).filter((name) => name.endsWith('.vue'))).toEqual(['default.vue'])
  })

  it('Settings shows without the navigation, in the default layout', () => {
    const settings = readFileSync(resolve(PAGES_ROOT, 'settings.vue'), 'utf-8')
    expect(layoutOf(settings)).toBeUndefined()
    expect(settings).toMatch(/definePageMeta\(\{\s*hostNavigation: false,\s*\}\)/)
  })
})
