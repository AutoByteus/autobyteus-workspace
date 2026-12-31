// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { windowsDistribution } from '../windowsDistribution'

// The installer puts the program into `App` inside the folder the person chose; the data goes beside it (1049).
const production = { name: 'production' } as any

describe('where the Windows app puts its data', () => {
  it('goes into the install folder, beside the program, on that drive', () => {
    const target = windowsDistribution(production, 'D:\\Apps\\AutoByteus\\App')
    expect(target.installDrive).toBe('D')
    expect(target.directory('D')).toBe('D:\\Apps\\AutoByteus')
  })

  it('goes to X:\\AutoByteus on any other drive', () => {
    expect(windowsDistribution(production, 'D:\\Apps\\AutoByteus\\App').directory('E')).toBe('E:\\AutoByteus')
  })

  it('reads the program folder without regard to case', () => {
    const target = windowsDistribution(production, 'd:\\Apps\\autobyteus\\APP')
    expect(target.installDrive).toBe('D')
    expect(target.directory('D')).toBe('d:\\Apps\\autobyteus')
  })

  it.each([
    'D:\\AutoByteus',
    'C:\\Users\\me\\AppData\\Local\\Programs\\autobyteus',
    'D:\\App',
    'D:\\AutoByteus\\Application',
    'D:\\Apps\\AutoByteusApp',
    '\\\\server\\share\\AutoByteus\\App',
    '/Applications/AutoByteus/App',
  ])('takes no install folder from a program in %s', programFolder => {
    const target = windowsDistribution(production, programFolder)
    expect(target.installDrive).toBeNull()
    expect(target.directory('D')).toBe('D:\\AutoByteus')
  })

  it('keeps the test profile under its own root, wherever the program is', () => {
    const root = 'D:\\autobyteus-test\\run'
    const target = windowsDistribution({ name: 'e2e', paths: { root }, clientEndpoint: { port: 34567 } } as any,
      'D:\\Apps\\AutoByteus\\App')
    expect(target.installDrive).toBeNull()
    expect(target.directory('D')).toBe(root + '\\' + target.name)
    expect(() => target.directory('C')).toThrow('Invalid WSL setup drive')
  })
})
