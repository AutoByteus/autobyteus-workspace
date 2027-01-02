import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const vaultHarness = vi.hoisted(() => {
  const configured = new Map<string, string>();
  return {
    configured,
    getHealth: vi.fn(async () => ({ state: 'READY' as const })),
    getStatusForConsumer: vi.fn(async (consumer) =>
      configured.has(consumer.credentialSlot) ? 'CONFIGURED' : 'MISSING'),
  };
});

vi.mock('../../../src/secret-management/secret-vault-runtime.js', () => ({
  getSecretVaultRuntime: () => ({
    getHealth: vaultHarness.getHealth,
    requireService: () => ({
      getStatusForConsumer: vaultHarness.getStatusForConsumer,
    }),
  }),
}));

import { appConfigProvider } from '../../../src/config/app-config-provider.js';
import { GeminiConfigurationService } from '../../../src/llm-management/services/gemini-configuration-service.js';

describe('GeminiConfigurationService explicit mode commands', () => {
  let directory: string;
  let service: GeminiConfigurationService;

  beforeEach(async () => {
    directory = await fs.mkdtemp(path.join(os.tmpdir(), 'gemini-configuration-'));
    await fs.writeFile(path.join(directory, '.env'), [
      'AUTOBYTEUS_SERVER_HOST=http://localhost:8000',
      'APP_ENV=test',
      'DB_TYPE=sqlite',
      'DATABASE_URL=file:application.db',
      '',
    ].join('\n'));
    appConfigProvider.initialize({ appDataDir: directory }).initialize();
    vaultHarness.configured.clear();
    vi.clearAllMocks();
    service = new GeminiConfigurationService();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    appConfigProvider.resetForTests();
    delete process.env.GEMINI_SETUP_MODE;
    delete process.env.VERTEX_AI_PROJECT;
    delete process.env.VERTEX_AI_LOCATION;
    await fs.rm(directory, { recursive: true, force: true });
  });

  it('starts with no selected mode and no implicit priority', async () => {
    expect(await service.getSetupStatus()).toEqual({
      activeMode: null,
      selection: { kind: 'unconfigured' },
      aiStudioStatus: 'MISSING',
      vertexExpressStatus: 'MISSING',
      vertexProjectStatus: 'MISSING',
      project: null,
      location: null,
    });
  });

  it('saves a project independently of the two keyrings and activates through an explicit command', async () => {
    vaultHarness.configured.set('geminiAiStudioApiKey', 'synthetic');
    vaultHarness.configured.set('geminiVertexExpressApiKey', 'synthetic');
    await service.saveVertexProject({
      project: 'synthetic-project',
      location: 'global',
    }, false);

    expect(await service.getSetupStatus()).toMatchObject({
      activeMode: null,
      selection: { kind: 'unconfigured' },
      aiStudioStatus: 'CONFIGURED',
      vertexExpressStatus: 'CONFIGURED',
      vertexProjectStatus: 'CONFIGURED',
    });
    await expect(service.activateOption('AI_STUDIO')).resolves.toMatchObject({
      activeMode: 'AI_STUDIO',
      aiStudioStatus: 'CONFIGURED',
    });
    expect(await service.resolveActiveRuntime()).toEqual({ kind: 'aiStudio' });
    await service.activateOption('VERTEX_EXPRESS');
    expect(await service.resolveActiveRuntime()).toEqual({ kind: 'vertexExpress' });
    await service.activateOption('VERTEX_PROJECT');
    expect(await service.resolveActiveRuntime()).toEqual({
      kind: 'vertexProject',
      project: 'synthetic-project',
      location: 'global',
    });
  });

  it('uses the first key mode without overriding a later explicit choice', async () => {
    vaultHarness.configured.set('geminiAiStudioApiKey', 'synthetic');
    await service.activateWhenNoneChosen('AI_STUDIO');
    expect((await service.getSetupStatus()).activeMode).toBe('AI_STUDIO');
    vaultHarness.configured.set('geminiVertexExpressApiKey', 'synthetic');
    await service.activateOption('VERTEX_EXPRESS');
    await service.activateWhenNoneChosen('AI_STUDIO');
    expect((await service.getSetupStatus()).activeMode).toBe('VERTEX_EXPRESS');
  });

  it.each([['AI_STUDIO', 'aiStudio'], ['VERTEX_EXPRESS', 'vertexExpress']])(
    'keeps %s selected without a key, leaving the refusal to the key owner', async (mode, kind) => {
      appConfigProvider.config.set('GEMINI_SETUP_MODE', mode);
      expect(await service.resolveActiveRuntime()).toEqual({ kind });
      expect(vaultHarness.getStatusForConsumer).not.toHaveBeenCalled();
      expect(await service.getSetupStatus()).toMatchObject({
        selection: { kind }, aiStudioStatus: 'MISSING', vertexExpressStatus: 'MISSING',
      });
    });

  it('still requires both project fields', async () => {
    appConfigProvider.config.set('GEMINI_SETUP_MODE', 'VERTEX_PROJECT');
    appConfigProvider.config.set('VERTEX_AI_PROJECT', 'sample');
    expect(await service.resolveActiveRuntime()).toEqual({ kind: 'unconfigured' });
  });

  it('rejects activating an incomplete option without persisting a selector', async () => {
    await expect(service.activateOption('VERTEX_PROJECT'))
      .rejects.toThrow('GEMINI_SELECTED_OPTION_NOT_CONFIGURED');
    expect(appConfigProvider.config.get('GEMINI_SETUP_MODE')).toBeUndefined();
  });

  it('reports an activation failure without hiding the saved project', async () => {
    const originalSet = appConfigProvider.config.set.bind(appConfigProvider.config);
    vi.spyOn(appConfigProvider.config, 'set').mockImplementation((key, value) => {
      if (key === 'GEMINI_SETUP_MODE') throw new Error('SYNTHETIC_MODE_WRITE_FAILURE');
      originalSet(key, value);
    });
    await expect(service.saveVertexProject({ project: 'synthetic', location: 'global' }, true))
      .rejects.toThrow('SYNTHETIC_MODE_WRITE_FAILURE');
    expect(await service.getSetupStatus()).toMatchObject({ vertexProjectStatus: 'CONFIGURED', activeMode: null });
  });
});
