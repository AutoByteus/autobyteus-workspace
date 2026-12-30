import { defineNuxtConfig, type NuxtConfig } from 'nuxt/config'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { applyElectronConfig } from './nuxt.electron.config'
import {
  PRODUCTION_EMBEDDED_SERVER_BASE_URL,
  PRODUCTION_EMBEDDED_SERVER_WS_BASE_URL,
} from './shared/embeddedServerClientEndpoint'
const isDevelopment = process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test'
const isElectronBuild = process.env.BUILD_TARGET === 'electron'
const isTest = process.env.NODE_ENV === 'test' || process.env.NUXT_TEST === 'true' || process.env.VITEST === 'true'
const isMobileWebBuild = process.env.AUTOBYTEUS_MOBILE_WEB_BUILD === 'true'
// The iOS app's built-in demo (autobyteus-279): the phone build with the demo node (`demo/`), built only by
// `build:mobile-web --demo`. Nuxt registers every top-level file in plugins/, so the demo's plugin lives in demo/plugins/
// and is named here only for this build; no other build contains demo/.
const isDemoBuild = process.env.AUTOBYTEUS_DEMO_BUILD === '1'

const ensureClientPrecomputedFile = (serverDir: string): void => {
  const precomputedPath = join(serverDir, 'client.precomputed.mjs')
  if (!existsSync(precomputedPath)) {
    mkdirSync(serverDir, { recursive: true })
    writeFileSync(precomputedPath, 'export default { \"dependencies\": {}, \"entrypoints\": [] }\n')
  }
}

// --- Server URL Configuration ---

function toWsBaseUrl(httpBaseUrl: string): string {
  if (httpBaseUrl.startsWith('https://')) {
    return `wss://${httpBaseUrl.slice('https://'.length)}`
  }
  if (httpBaseUrl.startsWith('http://')) {
    return `ws://${httpBaseUrl.slice('http://'.length)}`
  }
  return httpBaseUrl
}

const defaultBackendNodeBaseUrl = 'http://localhost:8000'
const backendNodeBaseUrlFromEnv =
  process.env.BACKEND_NODE_BASE_URL ||
  process.env.BACKEND_REST_BASE_URL?.replace(/\/rest\/?$/, '') ||
  defaultBackendNodeBaseUrl
// For local and Docker development, the Nuxt dev server's proxy forwards API requests to the backend server.
const backendProxyUrl = backendNodeBaseUrlFromEnv
const backendWsBaseUrl = toWsBaseUrl(backendNodeBaseUrlFromEnv)
/**
 * Development (`pnpm dev`): the node needs a credential on every request (node access model NA-1). The development
 * runtime gives this server process the node's launch owner credential; the dev server's proxy (Nitro `devProxy`,
 * which Nuxt also hands WebSocket upgrades to; Vite's proxy never sees them) adds it to every request it forwards,
 * HTTP and WebSocket, and the window uses the frontend's own origin as its node so every request goes through the
 * proxy. The credential stays in this process: it is never in `runtimeConfig.public`.
 */
const developmentOwnerCredential = process.env.AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL?.trim() || null
const developmentFrontendUrl = process.env.AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL?.trim() || null
const developmentProxyHeaders = developmentOwnerCredential ? { authorization: `Bearer ${developmentOwnerCredential}` } : undefined
/** A dev proxy rule for one backend route prefix; Nitro strips the prefix it matched, so the target keeps it. */
const developmentProxyRule = (prefix: string, ws: boolean) => ({
  target: `${backendProxyUrl.replace(/\/+$/, '')}${prefix}`,
  changeOrigin: true,
  ws,
  headers: developmentProxyHeaders,
})

let serverUrls = {
  graphqlBaseUrl: '',
  restBaseUrl: '',
  agentWsEndpoint: '',
  teamWsEndpoint: '',
  graphqlWsEndpoint: '',
  terminalWsEndpoint: '',
  fileExplorerWsEndpoint: ''
};

let defaultNodeBaseUrl = '';

if (isElectronBuild) {
  defaultNodeBaseUrl = PRODUCTION_EMBEDDED_SERVER_BASE_URL;
  serverUrls = {
    graphqlBaseUrl: `${PRODUCTION_EMBEDDED_SERVER_BASE_URL}/graphql`,
    restBaseUrl: `${PRODUCTION_EMBEDDED_SERVER_BASE_URL}/rest`,
    agentWsEndpoint: `${PRODUCTION_EMBEDDED_SERVER_WS_BASE_URL}/ws/agent`,
    teamWsEndpoint: `${PRODUCTION_EMBEDDED_SERVER_WS_BASE_URL}/ws/agent-team`,
    graphqlWsEndpoint: `${PRODUCTION_EMBEDDED_SERVER_WS_BASE_URL}/graphql`,
    terminalWsEndpoint: `${PRODUCTION_EMBEDDED_SERVER_WS_BASE_URL}/ws/terminal`,
    fileExplorerWsEndpoint: `${PRODUCTION_EMBEDDED_SERVER_WS_BASE_URL}/ws/file-explorer`
  };
} else if (isDevelopment) {
  defaultNodeBaseUrl = developmentFrontendUrl ?? backendProxyUrl;
  serverUrls = {
    graphqlBaseUrl: '/graphql',
    restBaseUrl: '/rest',
    agentWsEndpoint: process.env.BACKEND_AGENT_WS_ENDPOINT || `${backendWsBaseUrl}/ws/agent`,
    teamWsEndpoint: process.env.BACKEND_TEAM_WS_ENDPOINT || `${backendWsBaseUrl}/ws/agent-team`,
    graphqlWsEndpoint: process.env.BACKEND_GRAPHQL_WS_ENDPOINT || `${backendWsBaseUrl}/graphql`,
    terminalWsEndpoint: process.env.BACKEND_TERMINAL_WS_ENDPOINT || `${backendWsBaseUrl}/ws/terminal`,
    fileExplorerWsEndpoint: process.env.BACKEND_FILE_EXPLORER_WS_ENDPOINT || `${backendWsBaseUrl}/ws/file-explorer`
  };
} else {
  defaultNodeBaseUrl = backendNodeBaseUrlFromEnv;
  // Read from our custom-named environment variables to prevent automatic overrides.
  serverUrls = {
    graphqlBaseUrl: process.env.BACKEND_GRAPHQL_BASE_URL || 'http://localhost:8000/graphql',
    restBaseUrl: process.env.BACKEND_REST_BASE_URL || 'http://localhost:8000/rest',
    agentWsEndpoint: process.env.BACKEND_AGENT_WS_ENDPOINT || 'ws://localhost:8000/ws/agent',
    teamWsEndpoint: process.env.BACKEND_TEAM_WS_ENDPOINT || 'ws://localhost:8000/ws/agent-team',
    graphqlWsEndpoint: process.env.BACKEND_GRAPHQL_WS_ENDPOINT || 'ws://localhost:8000/graphql',
    terminalWsEndpoint: process.env.BACKEND_TERMINAL_WS_ENDPOINT || 'ws://localhost:8000/ws/terminal',
    fileExplorerWsEndpoint: process.env.BACKEND_FILE_EXPLORER_WS_ENDPOINT || 'ws://localhost:8000/ws/file-explorer'
  };
}

const baseConfig: NuxtConfig = {
  // Nuxt otherwise picks the outermost pnpm-workspace.yaml. In a nested checkout that
  // leaves this repository's node_modules in the typecheck instead of excluding it.
  workspaceDir: '..',
  ssr: false,

  // Disable Nuxt DevTools floating icon
  devtools: {
    enabled: false
  },

  css: [
    '@fortawesome/fontawesome-svg-core/styles.css'
  ],

  plugins: [
    ...(isDemoBuild ? ['~/demo/plugins/00.demoBoot.client.ts'] : []),
    '~/plugins/fontawesome.ts'
  ],
  
  modules: [
    '@pinia/nuxt',
    ...(isTest ? ['@nuxt/test-utils/module'] : [])
  ],

  // Nuxt app-manifest can schedule delayed fetches that outlive Vitest teardown.
  // Keep it disabled in tests to avoid cross-test unhandled timer noise.
  experimental: {
    appManifest: !isTest
  },

  // In development, API requests and WebSocket upgrades are proxied by the Nuxt dev server (Nitro devProxy).
  // Static output is only needed for production/electron builds.
  ...(isDevelopment ? {
    nitro: {
      devProxy: {
        '/graphql': developmentProxyRule('/graphql', true),
        '/rest': developmentProxyRule('/rest', false),
        '/ws': developmentProxyRule('/ws', true),
      },
    },
  } : {
    nitro: {
      preset: 'static',
      output: {
        dir: 'dist',
        publicDir: 'dist/public'
      }
    }
  }),

  vite: {
    server: {
      watch: {
        // Avoid watching packaged outputs with huge embedded node_modules trees.
        ignored: [
          '**/.git/**',
          '**/.nuxt/**',
          '**/.output/**',
          '**/dist/**',
          '**/electron-dist/**',
          '**/resources/**',
          '**/node_modules/**'
        ]
      },
    },
    assetsInclude: ['**/*.jpeg', '**/*.jpg', '**/*.png', '**/*.svg'],
    worker: {
      format: 'es',
      plugins: () => [],
      rollupOptions: {
        output: {
          format: 'es',
          entryFileNames: 'workers/[name].js'
        }
      }
    },
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV)
    },
    build: {
      target: 'es2022',
    },
  },

  runtimeConfig: {
    // backendUrl is no longer needed: development goes through the dev server's proxy
    public: {
      graphqlBaseUrl: serverUrls.graphqlBaseUrl,
      restBaseUrl: serverUrls.restBaseUrl,
      defaultNodeBaseUrl,
      agentWsEndpoint: serverUrls.agentWsEndpoint,
      teamWsEndpoint: serverUrls.teamWsEndpoint,
      graphqlWsEndpoint: serverUrls.graphqlWsEndpoint,
      terminalWsEndpoint: serverUrls.terminalWsEndpoint,
      fileExplorerWsEndpoint: serverUrls.fileExplorerWsEndpoint,
      mobileRemoteAccessBuild: isMobileWebBuild,
      showDebugErrorPanel: process.env.SHOW_DEBUG_ERROR_PANEL === 'true',
    }
  },

  ...(!isTest ? {
    hooks: {
      'build:before': () => {
        ensureClientPrecomputedFile(join(process.cwd(), '.nuxt', 'dist', 'server'))
      },
      'nitro:init': (nitro: any) => {
        const outputDir = resolve(nitro.options.output.dir)
        ensureClientPrecomputedFile(join(outputDir, 'server'))
      },
      // Nitro resolves #build/* from Nuxt's .nuxt build output.
      'nitro:build:before': () => {
        ensureClientPrecomputedFile(join(process.cwd(), '.nuxt', 'dist', 'server'))
      }
    }
  } : {}),

  postcss: {
    plugins: {
      'postcss-import': {},
      'tailwindcss/nesting': {},
      tailwindcss: {},
      autoprefixer: {},
    },
  },

  compatibilityDate: '2024-07-22',

  build: {
    transpile: [
      '@xenova/transformers',
    ],
  },

  // The app's type project (.nuxt/tsconfig.json, checked by `pnpm typecheck`). Electron main and the build
  // scripts have their own projects. The six tests that import server code are checked in their own project,
  // `tsconfig.cross-package-tests.json`, which uses the server build's options where the packages differ.
  // Paths are relative to .nuxt/; Nuxt appends them to its generated excludes.
  typescript: {
    tsConfig: {
      exclude: [
        '../electron/**',
        '../build/**',
        '../components/conversation/__tests__/conversation-view/UserMessageStoredUploadNames.spec.ts',
        '../services/runHydration/__tests__/acceptedInputIdentity.spec.ts',
        '../tests/integration/codex-runtime/codex-turn-lifecycle-native-to-live-projection.integration.test.ts',
        '../tests/integration/computers/novnc-desktop-stream-filter-contract.integration.test.ts',
        '../tests/integration/extensions/voice-input-extension.integration.test.ts',
        '../tests/integration/nodes/private-network-one-click-pair.integration.test.ts',
        '../tests/integration/settings/server-setting-descriptions-catalog.integration.test.ts',
        // Build outputs inside the package, not app source; they stay after a desktop, mobile or demo build (and the
        // release job reruns the chain), and would otherwise enter the project (allowJs): prepare-server's bundled
        // server and, on Windows, its staging folder (prepare-server.mjs leaves it), electron-builder's packages, the
        // phone web build, the iOS demo build (autobyteus-586: its 13 MB bundle ran the compiler out of heap) and
        // `nuxt generate`'s output. Nuxt itself excludes ../dist (Electron main's tsc output) and ../.data.
        '../resources/**',
        '../.server-packaging-stage/**',
        '../electron-dist/**',
        '../dist-mobile/**',
        '../dist-mobile-demo/**',
        '../.output/**',
      ],
    },
  },

  // Keep Nuxt's source scanning focused on app source folders, and the dev watcher out of the bundled server
  // dependencies (large trees that can exhaust Linux inotify limits).
  // Tests are not app source. Nuxt would otherwise scan them: the web type gate counted the layouts' tests' errors twice
  // (autobyteus-500 FU-023), and under @nuxt/test-utils, which lifts Nuxt's own ignore of spec files, every spec in a
  // components `__tests__` folder became a component, and one named after its group folder
  // (`components/progress/__tests__/compaction/CompactionActivityItem.spec.ts`, autobyteus-823) broke the component
  // name scan.
  ignore: [
    '**/electron-dist/**',
    '**/resources/**',
    '**/__tests__/**'
  ]
}

export default defineNuxtConfig(applyElectronConfig(baseConfig))
