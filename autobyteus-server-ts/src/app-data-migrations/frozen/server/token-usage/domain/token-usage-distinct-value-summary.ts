export type DistinctValueSummary<T extends string | number = string> =
  | Readonly<{ status: "unknown" }>
  | Readonly<{ status: "single"; value: T }>
  | Readonly<{ status: "mixed" }>;

export const unknownDistinctValue = <T extends string | number>(): DistinctValueSummary<T> => ({
  status: "unknown",
});

export const distinctValueFrom = <T extends string | number>(
  value: T | null | undefined,
): DistinctValueSummary<T> => value === null || value === undefined || value === ""
  ? unknownDistinctValue<T>()
  : { status: "single", value };

export const distinctValueOrNull = <T extends string | number>(
  summary: DistinctValueSummary<T>,
): T | null => summary.status === "single" ? summary.value : null;

