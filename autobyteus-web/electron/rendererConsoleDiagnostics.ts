import type { WebContents } from 'electron';
import type { ElectronAppLogger } from './logger';

const DIAGNOSTIC_CONSOLE_PREFIXES = [
  '[ApplicationSurface]',
  '[ApplicationIframeHost]',
  '[BriefStudio]',
] as const;

/**
 * The page token segment of an application page path (`/application-pages/<applicationId>/<pageToken>`, node access
 * model, application pages): it is the application page's access to its node, so it never reaches the desktop log.
 * The same rule as the server's `redact-sensitive-url.ts`.
 */
const APPLICATION_PAGE_TOKEN_SEGMENT = /(\/application-pages\/[^/?#\s]+\/)[^/?#\s]+/g;

export const redactApplicationPageToken = (text: string): string =>
  text.replace(APPLICATION_PAGE_TOKEN_SEGMENT, '$1[REDACTED]');

const toLoggerMethod = (
  level: number,
): keyof Pick<ElectronAppLogger, 'debug' | 'info' | 'warn' | 'error'> => {
  switch (level) {
    case 3:
      return 'error';
    case 2:
      return 'warn';
    case 0:
      return 'debug';
    case 1:
    default:
      return 'info';
  }
};

const shouldPersistRendererMessage = (message: string): boolean =>
  DIAGNOSTIC_CONSOLE_PREFIXES.some((prefix) => message.startsWith(prefix));

export function attachRendererConsoleDiagnostics(
  webContents: Pick<WebContents, 'on'>,
  options: {
    logger: ElectronAppLogger;
    entryId: string;
  },
): void {
  const rendererLogger = options.logger.child('renderer.console');
  webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (!shouldPersistRendererMessage(message)) {
      return;
    }

    const loggerMethod = toLoggerMethod(level);
    // An application page's scripts log from its page path (`sourceId`), and the app may print its own URLs.
    rendererLogger[loggerMethod](redactApplicationPageToken(
      `${message} (entryId=${options.entryId}, source=${sourceId || 'unknown'}, line=${line})`,
    ));
  });
}

/** Logs a failed load of the window or of one of its frames (an application page included), without a page token. */
export function attachRendererLoadFailureDiagnostics(
  webContents: Pick<WebContents, 'on'>,
  options: {
    logger: Pick<ElectronAppLogger, 'error'>;
    entryId: string;
    startUrl: string;
  },
): void {
  webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    options.logger.error('Page failed to load:', {
      entryId: options.entryId,
      errorCode,
      errorDescription,
      validatedURL: redactApplicationPageToken(String(validatedURL ?? '')),
      startUrl: redactApplicationPageToken(options.startUrl),
    });
  });
}
