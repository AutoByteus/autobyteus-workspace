import { EventEmitter } from 'events';
import { describe, expect, it, vi } from 'vitest';
import {
  attachRendererConsoleDiagnostics,
  attachRendererLoadFailureDiagnostics,
  redactApplicationPageToken,
} from '../rendererConsoleDiagnostics';

describe('attachRendererConsoleDiagnostics', () => {
  it('persists authoritative ApplicationSurface diagnostics from renderer console output', () => {
    const webContents = new EventEmitter();
    const childLogger = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };
    const logger = {
      child: vi.fn().mockReturnValue(childLogger),
    };

    attachRendererConsoleDiagnostics(webContents as never, {
      logger: logger as never,
      entryId: 'embedded',
    });

    webContents.emit(
      'console-message',
      {},
      1,
      '[ApplicationSurface] committed launch descriptor sessionId=session-1 iframeLaunchId=session-1::iframe-launch-1',
      21,
      'file:///Applications/AutoByteus.app/Contents/Resources/app/index.html',
    );

    expect(logger.child).toHaveBeenCalledWith('renderer.console');
    expect(childLogger.info).toHaveBeenCalledWith(
      '[ApplicationSurface] committed launch descriptor sessionId=session-1 iframeLaunchId=session-1::iframe-launch-1 (entryId=embedded, source=file:///Applications/AutoByteus.app/Contents/Resources/app/index.html, line=21)',
    );
  });

  it('persists targeted iframe bridge diagnostics from renderer console output', () => {
    const webContents = new EventEmitter();
    const childLogger = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };
    const logger = {
      child: vi.fn().mockReturnValue(childLogger),
    };

    attachRendererConsoleDiagnostics(webContents as never, {
      logger: logger as never,
      entryId: 'embedded',
    });

    webContents.emit(
      'console-message',
      {},
      1,
      '[ApplicationIframeHost] posted bootstrap payload sessionId=session-1',
      42,
      'http://127.0.0.1:29695/application-bundles/app/assets/ui/index.html',
    );

    expect(logger.child).toHaveBeenCalledWith('renderer.console');
    expect(childLogger.info).toHaveBeenCalledWith(
      '[ApplicationIframeHost] posted bootstrap payload sessionId=session-1 (entryId=embedded, source=http://127.0.0.1:29695/application-bundles/app/assets/ui/index.html, line=42)',
    );
  });

  it('ignores unrelated renderer console chatter', () => {
    const webContents = new EventEmitter();
    const childLogger = {
      debug: vi.fn(),
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };
    const logger = {
      child: vi.fn().mockReturnValue(childLogger),
    };

    attachRendererConsoleDiagnostics(webContents as never, {
      logger: logger as never,
      entryId: 'embedded',
    });

    webContents.emit('console-message', {}, 1, '[Vue warn]: component missing key', 12, 'renderer.js');

    expect(childLogger.debug).not.toHaveBeenCalled();
    expect(childLogger.info).not.toHaveBeenCalled();
    expect(childLogger.warn).not.toHaveBeenCalled();
    expect(childLogger.error).not.toHaveBeenCalled();
  });

  const PAGE_TOKEN = 'Xc1dummyPageToken0123456789abcdefghijklmnop';
  const PAGE_PATH = `/rest/application-pages/pkg%3Abrief-studio%3Abrief-studio/${PAGE_TOKEN}`;

  it('keeps the page token of an application page source out of the desktop log (autobyteus-39)', () => {
    const webContents = new EventEmitter();
    const childLogger = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    attachRendererConsoleDiagnostics(webContents as never, {
      logger: { child: vi.fn().mockReturnValue(childLogger) } as never,
      entryId: 'embedded',
    });

    // Brief Studio logs from its page, a sandboxed subframe; the app also prints one of its own URLs.
    webContents.emit(
      'console-message',
      {},
      1,
      `[BriefStudio] notification received from http://127.0.0.1:29695${PAGE_PATH}/backend/graphql`,
      8,
      `http://127.0.0.1:29695${PAGE_PATH}/assets/ui/brief-studio-runtime.js`,
    );

    const logged = childLogger.info.mock.calls.flat().join(' ');
    expect(logged).toBe(
      '[BriefStudio] notification received from http://127.0.0.1:29695/rest/application-pages/pkg%3Abrief-studio%3Abrief-studio/[REDACTED]/backend/graphql'
      + ' (entryId=embedded, source=http://127.0.0.1:29695/rest/application-pages/pkg%3Abrief-studio%3Abrief-studio/[REDACTED]/assets/ui/brief-studio-runtime.js, line=8)',
    );
    expect(logged).not.toContain(PAGE_TOKEN);
  });

  it('logs a failed load of an application page frame without its page token', () => {
    const webContents = new EventEmitter();
    const logger = { error: vi.fn() };
    attachRendererLoadFailureDiagnostics(webContents as never, {
      logger,
      entryId: 'embedded',
      startUrl: 'http://127.0.0.1:3000/',
    });

    webContents.emit('did-fail-load', {}, -102, 'ERR_CONNECTION_REFUSED',
      `http://127.0.0.1:29695${PAGE_PATH}/assets/ui/index.html?autobyteusContractVersion=4`);

    expect(logger.error).toHaveBeenCalledWith('Page failed to load:', {
      entryId: 'embedded',
      errorCode: -102,
      errorDescription: 'ERR_CONNECTION_REFUSED',
      validatedURL: 'http://127.0.0.1:29695/rest/application-pages/pkg%3Abrief-studio%3Abrief-studio/[REDACTED]/assets/ui/index.html?autobyteusContractVersion=4',
      startUrl: 'http://127.0.0.1:3000/',
    });
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain(PAGE_TOKEN);
  });

  it('leaves text without an application page path unchanged', () => {
    expect(redactApplicationPageToken('http://127.0.0.1:29695/rest/application-bundles/app/assets/ui/icon.svg'))
      .toBe('http://127.0.0.1:29695/rest/application-bundles/app/assets/ui/icon.svg');
  });
});
