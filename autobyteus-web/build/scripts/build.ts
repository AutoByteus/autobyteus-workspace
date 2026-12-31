import { build, Configuration, Platform, Arch } from 'electron-builder'
import { generateIcons } from './generateIcons'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { execSync } from 'child_process'
import { existsSync } from 'fs'
import {
  NO_VNC_ELECTRON_REQUIRED_NOTICE_FILES,
  NO_VNC_THIRD_PARTY_NOTICE_EXTRA_RESOURCE,
} from './noVncThirdPartyNotice'
import { ISOLATED_LAUNCH_MARKER_EXTRA_RESOURCE } from './isolatedLaunchMarker'
import {
  PRODUCT_COPYRIGHT,
  PRODUCT_LICENSE_EXTRA_RESOURCES,
  PRODUCT_LICENSE_REQUIRED_FILES,
} from './productLicensePackaging'
import { buildLinuxAppImage, type LinuxTargetArch } from './linuxAppImageBuild'
import { packWslLayer, WSL_LAYER_EXTRA_RESOURCE } from './wslLayerBundle'

// Load environment variables from .env.local (for Apple credentials)
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

// Ensure we're in production mode
process.env.NODE_ENV = 'production'
if (process.env.NO_TIMESTAMP) {
  process.env.CSC_DISABLE_TIMESTAMP = 'true'
}

type PlatformType = 'LINUX' | 'WINDOWS' | 'MAC' | 'ALL'
type BuildFlavor = 'personal' | 'enterprise'
type RequestedArch = 'AUTO' | 'ARM64' | 'X64'

interface BuildConfig {
  config: Configuration,
  targets?: Map<Platform, Map<Arch, string[]>>,
  publish?: 'always' | 'never' | 'onTag' | 'onTagOrDraft'
}

const cliArgs: string[] = process.argv.slice(2)

function getPlatform(args: string[] = cliArgs): PlatformType {
  const normalizedArgs = args.map((arg) => arg.toLowerCase())

  if (normalizedArgs.includes('--linux')) return 'LINUX'
  if (normalizedArgs.includes('--windows')) return 'WINDOWS'
  if (normalizedArgs.includes('--mac')) return 'MAC'

  const directPlatform = normalizedArgs[0]?.toUpperCase() as PlatformType
  if (['LINUX', 'WINDOWS', 'MAC'].includes(directPlatform)) {
    return directPlatform
  }

  return 'ALL'
}

function getRequestedArch(args: string[] = cliArgs): RequestedArch {
  const normalizedArgs = args.map((arg) => arg.toLowerCase())

  if (normalizedArgs.includes('--arm64')) return 'ARM64'
  if (normalizedArgs.includes('--x64')) return 'X64'

  return 'AUTO'
}

const platform: PlatformType = getPlatform()
const requestedArch: RequestedArch = getRequestedArch()

function parseGitHubRepo(rawValue: string): { owner: string, repo: string } | null {
  const normalized = rawValue.trim().replace(/\.git$/, '')
  if (!normalized) return null

  if (normalized.includes('@') && normalized.includes(':')) {
    const scpPath = normalized.slice(normalized.lastIndexOf(':') + 1)
    const scpMatch = scpPath.match(/^([^/]+)\/([^/]+)$/)
    if (scpMatch) {
      const owner = scpMatch[1]?.trim()
      const repo = scpMatch[2]?.trim()
      if (owner && repo) {
        return { owner, repo }
      }
    }
  }

  const simpleMatch = normalized.match(/^([^/]+)\/([^/]+)$/)
  if (simpleMatch) {
    const owner = simpleMatch[1]?.trim()
    const repo = simpleMatch[2]?.trim()
    if (owner && repo) {
      return { owner, repo }
    }
  }

  const match = normalized.match(/github\.com[/:]([^/]+)\/([^/]+)$/i)
  if (!match) return null

  const owner = match[1]?.trim()
  const repo = match[2]?.trim()
  if (!owner || !repo) return null

  return { owner, repo }
}

function resolveRepositoryFromGitRemote(): string | null {
  try {
    const remoteUrl = execSync('git config --get remote.origin.url', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
    return remoteUrl || null
  } catch {
    return null
  }
}

function resolveUpdaterPublishConfig(): Configuration['publish'] {
  const repositoryHint =
    process.env.AUTOBYTEUS_UPDATER_REPOSITORY?.trim()
    || process.env.GITHUB_REPOSITORY?.trim()
    || resolveRepositoryFromGitRemote()

  const resolvedRepo = repositoryHint ? parseGitHubRepo(repositoryHint) : null
  if (!resolvedRepo) {
    throw new Error(
      'Unable to resolve GitHub updater repository. Set AUTOBYTEUS_UPDATER_REPOSITORY=owner/repo.'
    )
  }

  return [
    {
      provider: 'github',
      owner: resolvedRepo.owner,
      repo: resolvedRepo.repo,
    },
  ]
}

function normalizeBuildFlavor(value?: string): BuildFlavor | null {
  if (!value) return null

  const normalized = value.trim().toLowerCase().replace(/[\s_-]+/g, '')
  if (normalized === 'personal' || normalized === 'autobyteuspersonal') return 'personal'
  if (normalized === 'enterprise' || normalized === 'autobyteusenterprise') return 'enterprise'

  return null
}

function resolveFlavorFromBranchName(branchName?: string): BuildFlavor | null {
  const normalized = branchName?.trim().toLowerCase()
  if (!normalized) return null
  if (normalized === 'personal') return 'personal'
  if (normalized === 'enterprise' || normalized === 'main' || normalized === 'master') return 'enterprise'
  return null
}

function resolveFlavorFromGitContext(): BuildFlavor | null {
  try {
    const currentRef = execSync('git rev-parse --abbrev-ref HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()

    const currentRefFlavor = resolveFlavorFromBranchName(currentRef)
    if (currentRefFlavor) return currentRefFlavor

    // Detached-head fallback: inspect local/remote branches that contain HEAD.
    const branches = execSync('git branch --contains HEAD --format="%(refname:short)"', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    })
      .split('\n')
      .map((entry) => entry.trim())
      .filter(Boolean)

    for (const candidate of branches) {
      const terminalName = candidate.split('/').pop()
      const inferred = resolveFlavorFromBranchName(terminalName)
      if (inferred === 'personal') return inferred
    }

    for (const candidate of branches) {
      const terminalName = candidate.split('/').pop()
      const inferred = resolveFlavorFromBranchName(terminalName)
      if (inferred === 'enterprise') return inferred
    }
  } catch {
    // Intentionally ignore git lookup errors and use deterministic fallback.
  }

  return null
}

function resolveBuildFlavor(): BuildFlavor {
  const explicit = process.env.AUTOBYTEUS_BUILD_FLAVOR
  if (explicit != null && explicit.trim() !== '') {
    const normalized = normalizeBuildFlavor(explicit)
    if (!normalized) {
      throw new Error(
        `Unsupported AUTOBYTEUS_BUILD_FLAVOR: "${explicit}". Use "personal" or "enterprise".`
      )
    }
    return normalized
  }

  return resolveFlavorFromGitContext() ?? 'enterprise'
}

function resolveArtifactBaseName(flavor: BuildFlavor): string {
  return flavor === 'personal' ? 'AutoByteus_personal' : 'AutoByteus_enterprise'
}

const buildFlavor: BuildFlavor = resolveBuildFlavor()
const artifactBaseName = resolveArtifactBaseName(buildFlavor)
const updaterPublishConfig = resolveUpdaterPublishConfig()

// Log environment information
console.log('Building with environment:', process.env.NODE_ENV)
console.log('Using environment file:', process.env.NODE_ENV === 'production' ? '.env.production' : '.env')
console.log('Resolved build flavor:', buildFlavor)
console.log('Artifact base name:', artifactBaseName)
console.log('Requested architecture:', requestedArch)
console.log('Updater publish config:', JSON.stringify(updaterPublishConfig))

const options: Configuration = {
  appId: 'com.autobyteus.app',
  productName: 'AutoByteus',
  // macOS About panel (NSHumanReadableCopyright) and Windows LegalCopyright.
  copyright: PRODUCT_COPYRIGHT,
  directories: {
    output: 'electron-dist'
  },
  // Hook to normalize packaged native resources before signing on macOS.
  afterPack: './build/dist/afterPack.js',
  files: [
    "dist/**/*",
    "package.json"
  ],
  extraMetadata: {
    main: "dist/electron/main.js"
  },
  asar: true,
  asarUnpack: [
    "**/server/node_modules/**",
    "**/server/prisma/**"
  ],
  // Default icon for all platforms
  icon: 'build/icons/512x512.png',
  extraResources: [
    {
      from: "build/icons",
      to: "icons"
    },
    NO_VNC_THIRD_PARTY_NOTICE_EXTRA_RESOURCE,
    // AutoByteus product licence files: <resources>/LICENSE, LICENSING.md, NOTICE.
    ...PRODUCT_LICENSE_EXTRA_RESOURCES,
    // Capability marker read by `pnpm isolated-app` before launching this build isolated.
    ISOLATED_LAUNCH_MARKER_EXTRA_RESOURCE
  ],
  publish: updaterPublishConfig,
  // Default artifact name pattern
  artifactName: `${artifactBaseName}_\${platform}-\${version}.\${ext}`,
  win: {
    extraResources: [WSL_LAYER_EXTRA_RESOURCE],
    target: ['nsis'],
    icon: 'build/icons/icon.ico',
    artifactName: `${artifactBaseName}_windows-\${version}.\${ext}`
  },
  nsis: {
    // The installer's hooks: silent updates (840), the current user only, the folder check, the all-users refusal (843),
    // and the program in its own App folder, apart from the data (1049).
    include: 'build/windows/installer.nsh',
    oneClick: false,                    // Allow user to customize installation
    allowToChangeInstallationDirectory: true, // Allow user to change installation directory
    // Always the current user: `customInstallMode` in the include forces it and skips the install-mode page. An
    // existing all-users copy only updates; it is not replaced by hand (843).
    perMachine: false,
    installerIcon: 'build/icons/icon.ico',
    uninstallerIcon: 'build/icons/icon.ico',
    installerHeaderIcon: 'build/icons/icon.ico',
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'AutoByteus',
    differentialPackage: false         // Disable differential updates
  },
  mac: {
    extraResources: [{ from: "resources/server", to: "server" }],
    target: ['dmg', 'zip'],
    icon: 'build/icons/icon.icns',
    // Custom naming for macOS builds based on architecture
    artifactName: `${artifactBaseName}_macos-\${arch}-\${version}.\${ext}`,
    // Code signing configuration (reads from .env.local)
    identity: process.env.APPLE_SIGNING_IDENTITY || null,
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build/entitlements.mac.plist',
    // AutoByteus owns macOS entitlement selection in the custom signing adapter.
    // Do not use electron-builder's broad inherited entitlement path for children.
    sign: './build/dist/macSign.js',
    signIgnore: [
      'node-pty/prebuilds/win32-.*'
    ],
    // Notarize only when full Apple credentials are present.
    notarize: !!(
      process.env.APPLE_ID &&
      process.env.APPLE_APP_SPECIFIC_PASSWORD &&
      process.env.APPLE_TEAM_ID
    ),
    // Debugging: Allow disabling timestamp to isolate network issues
    timestamp: process.env.NO_TIMESTAMP ? null : undefined
  },
  dmg: {
    // Sign DMG whenever app signing identity is configured.
    sign: !!process.env.APPLE_SIGNING_IDENTITY
  },
  linux: {
    extraResources: [{ from: "resources/server", to: "server" }],
    target: ['AppImage'],
    ...(buildFlavor === 'personal' ? { executableArgs: ['--autobyteus-appimage-desktop-entry'] } : {}),
    icon: 'build/icons', // Linux will use the icons directory containing multiple sizes
  }
}

const sanitizeFileEntries = <T>(value?: T[] | null): T[] | undefined => {
  if (!value) return value === null ? undefined : value
  return value.filter((item) => item != null)
}

const sanitizeConfig = (config: Configuration): Configuration => ({
  ...config,
  files: sanitizeFileEntries(config.files as string[]),
  extraFiles: sanitizeFileEntries(config.extraFiles as any[]),
  extraResources: sanitizeFileEntries(config.extraResources as any[])
})

const buildConfig: BuildConfig = {
  config: sanitizeConfig(options),
  // Publishing is handled by the GitHub Actions release-upload step.
  publish: 'never'
}

function normalizeLinuxArch(value: string): LinuxTargetArch | null {
  const normalized = value.trim().toLowerCase()
  if (normalized === 'x64' || normalized === 'amd64' || normalized === 'x86_64') {
    return 'x64'
  }
  if (normalized === 'arm64' || normalized === 'aarch64') {
    return 'arm64'
  }
  return null
}

function linuxTargetArchToBuilderArch(arch: LinuxTargetArch): Arch {
  return arch === 'arm64' ? Arch.arm64 : Arch.x64
}

function linuxArtifactNameForTargetArch(arch: LinuxTargetArch): string {
  return `${artifactBaseName}_linux-${arch}-\${version}.\${ext}`
}

function configWithLinuxArtifactName(arch: LinuxTargetArch): Configuration {
  return {
    ...options,
    linux: {
      ...options.linux,
      artifactName: linuxArtifactNameForTargetArch(arch),
    },
  }
}

function resolveLinuxTargetArch(archPreference: RequestedArch): LinuxTargetArch {
  if (process.platform !== 'linux') {
    throw new Error(
      `Linux Electron packaging requires a native Linux host so bundled native server resources match the package target. Current host: ${process.platform}/${process.arch}.`
    )
  }

  const hostArch = normalizeLinuxArch(process.arch)
  if (!hostArch) {
    throw new Error(`Unsupported Linux host architecture for Electron packaging: ${process.arch}`)
  }

  const requested = archPreference === 'ARM64'
    ? 'arm64'
    : archPreference === 'X64'
      ? 'x64'
      : hostArch

  if (requested !== hostArch) {
    throw new Error(
      `Unsupported Linux cross-architecture Electron packaging request: host is ${hostArch}, requested ${requested}. Use a native ${requested} Linux runner/host.`
    )
  }

  return requested
}

function resolvePlatformTargets(
  buildPlatform: PlatformType,
  archPreference: RequestedArch
): Map<Platform, Map<Arch, string[]>> {
  if (buildPlatform === 'ALL') {
    const linuxArch = linuxTargetArchToBuilderArch(resolveLinuxTargetArch(archPreference))
    return new Map([
      [Platform.LINUX, new Map([[linuxArch, ['AppImage']]])],
      [Platform.WINDOWS, new Map([[Arch.x64, ['nsis']]])],
      [Platform.MAC, new Map([[Arch.x64, ['dmg', 'zip']], [Arch.arm64, ['dmg', 'zip']]])]
    ])
  }

  if (buildPlatform === 'LINUX') {
    const linuxArch = linuxTargetArchToBuilderArch(resolveLinuxTargetArch(archPreference))
    return new Map([[Platform.LINUX, new Map([[linuxArch, ['AppImage']]])]])
  }

  if (buildPlatform === 'WINDOWS') {
    return new Map([[Platform.WINDOWS, new Map([[Arch.x64, ['nsis']]])]])
  }

  if (buildPlatform === 'MAC') {
    let macArch: Arch = process.arch === 'x64' ? Arch.x64 : Arch.arm64
    if (archPreference === 'ARM64') macArch = Arch.arm64
    if (archPreference === 'X64') macArch = Arch.x64
    return new Map([[Platform.MAC, new Map([[macArch, ['dmg', 'zip']]])]])
  }

  throw new Error(`Unsupported build platform: ${buildPlatform}`)
}

// Function to convert electron-builder arch to our naming convention
function getArchName(arch: Arch): string {
  if (arch === Arch.arm64) return 'arm64';
  if (arch === Arch.x64) return 'intel';
  return arch.toString();
}

async function main(): Promise<void> {
  try {
    buildConfig.targets = resolvePlatformTargets(platform, requestedArch)

    // Generate icons first
    await generateIcons()

    for (const filePath of NO_VNC_ELECTRON_REQUIRED_NOTICE_FILES) {
      if (!existsSync(filePath)) {
        throw new Error(`Missing required noVNC third-party notice for packaging: ${filePath}`)
      }
    }

    for (const filePath of PRODUCT_LICENSE_REQUIRED_FILES) {
      if (!existsSync(filePath)) {
        throw new Error(`Missing required product license file for packaging: ${filePath}`)
      }
    }

    if (platform === 'WINDOWS' || platform === 'ALL') {
      // Every release build sets CI: it packs only the committed bytes.
      await packWslLayer(path.resolve(process.cwd(), '../autobyteus-server-ts/docker/wsl/layer'),
        WSL_LAYER_EXTRA_RESOURCE.from, Boolean(process.env.CI))
    }

    if (platform !== 'WINDOWS') {
      for (const item of ['package.json', 'dist/app.js', 'prisma/schema.prisma', 'dist', 'prisma', 'node_modules']) {
        const file = `resources/server/${item}`
        if (!existsSync(file)) throw new Error(`Missing required server resource for packaging: ${file}`)
      }
    }

    // Then proceed with electron-builder
    console.log('Starting electron-builder...')

    // Handle different platforms separately to customize naming
    if (platform === 'ALL') {
      // Custom handling for builds with specific architecture naming
      console.log('Building for all platforms with custom naming...')

      // Build for Linux
      const linuxTargetArch = resolveLinuxTargetArch(requestedArch)
      console.log(`Building for Linux (${linuxTargetArch})...`)
      await buildLinuxAppImage(linuxTargetArch, sanitizeConfig(configWithLinuxArtifactName(linuxTargetArch)))

      // Build for Windows
      console.log('Building for Windows...')
      await build({
        config: sanitizeConfig(options),
        publish: 'never',
        targets: new Map([[Platform.WINDOWS, new Map([[Arch.x64, ['nsis']]])]])
      })

      // Build for macOS with both architectures
      console.log('Building for macOS...')
      for (const arch of [Arch.arm64, Arch.x64]) {
        const archName = getArchName(arch);
        console.log(`Building for macOS (${archName})...`);

        const macConfig = sanitizeConfig({
          ...options,
          mac: {
            ...options.mac,
            artifactName: `${artifactBaseName}_macos-${archName}-\${version}.\${ext}`
          }
        });

        await build({
          config: macConfig,
          publish: 'never',
          targets: new Map([[Platform.MAC, new Map([[arch, ['dmg', 'zip']]])]])
        });
      }

      console.log('All platform builds completed successfully')
    } else if (platform === 'LINUX') {
      const linuxTargetArch = resolveLinuxTargetArch(requestedArch)
      const result = await buildLinuxAppImage(linuxTargetArch, sanitizeConfig(configWithLinuxArtifactName(linuxTargetArch)))
      console.log('Build completed:', result)
    } else {
      // For single platform builds, use the standard configuration
      const result = await build(buildConfig)
      console.log('Build completed:', result)
    }
  } catch (error) {
    console.error('Build process failed:', error)
    process.exit(1)
  }
}

// Run the build process
main()
