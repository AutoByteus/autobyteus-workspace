export interface RuntimeAccountFolder {
  name: string;
  credentials: readonly string[];
  supported(platform: NodeJS.Platform): boolean;
  prepare(folder: string, home: string, checkOnly: boolean): void;
  environment(folder: string): NodeJS.ProcessEnv;
  command?(folder: string | null): string;
}
