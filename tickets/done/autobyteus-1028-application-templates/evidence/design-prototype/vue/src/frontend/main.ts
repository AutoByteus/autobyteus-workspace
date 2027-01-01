import { createApp } from 'vue';
import { startApplication } from '@autobyteus/application-frontend-sdk';
import type backend from '../backend/index.js';
import App from './App.vue';
import './styles.css';

const startup = startApplication<typeof backend>({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: ({ applicationClient, runtimeBootstrap, rootElement }) => {
    createApp(App, { client: applicationClient, name: runtimeBootstrap.application.name }).mount(rootElement);
  },
});

window.addEventListener('pagehide', () => startup.dispose(), { once: true });
