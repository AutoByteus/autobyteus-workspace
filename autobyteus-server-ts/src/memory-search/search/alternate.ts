/** Two ranked lists into one: alternated (the first list first), each key once, at most `limit`. */
export const alternate = <T>(
  first: readonly T[],
  second: readonly T[],
  limit: number,
  keyOf: (item: T) => unknown = (item) => item,
): T[] => {
  const order: T[] = [];
  const seen = new Set<unknown>();
  for (let i = 0; order.length < limit && (i < first.length || i < second.length); i++) {
    for (const item of [first[i], second[i]]) {
      if (item === undefined || order.length >= limit || seen.has(keyOf(item))) continue;
      seen.add(keyOf(item));
      order.push(item);
    }
  }
  return order;
};
