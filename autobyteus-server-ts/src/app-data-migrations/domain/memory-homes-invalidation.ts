/** Told after a migration moved run folders into other memory homes, so the running process lists the homes again. */
export type MemoryHomesInvalidation = Readonly<{
  memoryHomesChanged(memoryDir: string): void;
}>;
