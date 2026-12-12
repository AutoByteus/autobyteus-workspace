/** A single request, before the runtime and settings are checked. */
export type ChosenLaunchRequest = Readonly<{
  runtime: string;
  model: string;
  settings?: Readonly<Record<string, unknown>>;
}>;

export type RuntimeChoice = Readonly<{
  whole: ChosenLaunchRequest | null;
  members: readonly Readonly<{ name: string; request: ChosenLaunchRequest }>[];
  chooser: string;
}>;

export class RuntimeChoiceError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(["Not started: runtime_model can't be used. Correct it and delegate again:",
      ...problems.map(problem => "- " + problem), "Nothing was started, assigned or sent."].join("\n"));
  }
}
