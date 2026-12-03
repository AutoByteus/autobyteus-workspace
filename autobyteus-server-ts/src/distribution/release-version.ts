/** A released version: `x.y.z`, digits only. */
export const RELEASE_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;

/** Semantic versions `x.y.z`: negative when `a` is older than `b`. */
export const compareReleaseVersions = (a: string, b: string): number => {
  const parts = (version: string) => (RELEASE_VERSION.exec(version) ?? []).slice(1).map(Number);
  const [left, right] = [parts(a), parts(b)];
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
};
