import { startApplication } from '@autobyteus/application-frontend-sdk';
import { createRoot } from 'react-dom/client';

function App({ name }: { name: string }) {
  return <h1>Hello {name}</h1>;
}

startApplication({
  rootElement: document.getElementById('app-root'),
  onBootstrapped: ({ runtimeBootstrap, rootElement }) => {
    createRoot(rootElement).render(<App name={runtimeBootstrap.application.name} />);
  },
});
