import { createRoot } from 'react-dom/client';
import { startApplication } from '@autobyteus/application-frontend-sdk';
import type backend from '../backend/index.js';
import { App } from './App';
import './styles.css';

const startup = startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: ({ applicationClient, runtimeBootstrap, rootElement }) => {
    createRoot(rootElement).render(<App client={applicationClient} name={runtimeBootstrap.application.name} />);
  },
});

window.addEventListener('pagehide', () => startup.dispose(), { once: true });
