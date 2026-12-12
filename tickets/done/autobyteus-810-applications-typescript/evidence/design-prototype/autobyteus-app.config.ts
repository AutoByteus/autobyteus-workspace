import type { ApplicationDevkitConfig } from '@autobyteus/application-devkit';
export default {
  source: { frontendDir: 'src/frontend', backendDir: 'src/backend' },
  frontend: { entryPoint: 'app.ts', entryHtml: 'index.html' },
} satisfies ApplicationDevkitConfig;
