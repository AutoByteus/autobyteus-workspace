import { startApplication } from '@autobyteus/application-frontend-sdk';
// The backend's type only (`import type`): the page's calls are checked against its handlers, nothing is bundled.
import type backend from '../backend/index.js';

const startupHandle = startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: async ({ runtimeBootstrap, applicationClient, rootElement }) => {
    const appInfo = applicationClient.getApplicationInfo();
    const status = await applicationClient.backend.query('status');
    const echo = await applicationClient.backend.command('echo', { message: `Hello from ${appInfo.applicationId}` });

    rootElement.innerHTML = `
      <section class="app-shell">
        <article class="app-card">
          <h1>${escapeHtml(runtimeBootstrap.application.name)}</h1>
          <p>
            This custom application started through the host-neutral AutoByteus runtime contract.
            Business UI begins only after <code>startApplication(...)</code> receives bootstrap data.
          </p>
          <p>Backend checked at ${escapeHtml(status.checkedAt)}; echo: ${escapeHtml(echo.message)}</p>
          <pre>${escapeHtml(JSON.stringify({ appInfo, status }, null, 2))}</pre>
        </article>
      </section>
    `;
  },
});

window.addEventListener('pagehide', () => startupHandle.dispose(), { once: true });

function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      default:
        return '&quot;';
    }
  });
}
