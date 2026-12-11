/** The names of several applications as one phrase in the shown language ("A, B and C"; "A、B和C"). */
export const joinApplicationNames = (names: readonly string[], locale: string): string =>
  new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(names)
