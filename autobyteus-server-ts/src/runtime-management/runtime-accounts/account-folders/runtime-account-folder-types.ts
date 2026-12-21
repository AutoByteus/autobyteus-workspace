export interface RuntimeAccountFolder {
  name: string;
  credentials: readonly string[];
  supported(platform: NodeJS.Platform): boolean;
  prepare(folder: string, home: string): void;
  environment(folder: string): NodeJS.ProcessEnv;
}
