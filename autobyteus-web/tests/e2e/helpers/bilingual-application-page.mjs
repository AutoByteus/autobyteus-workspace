// Garden Planner's own page, bundled into the desktop and phone language probes.
// Record every application render, not the SDK's own startup screen.
import { startApplication } from '@autobyteus/application-frontend-sdk';

startApplication({
  rootElement: document.getElementById('app'),
  onBootstrapped: ({ rootElement, runtimeBootstrap, language }) => {
    rootElement.innerHTML = '<div style="font:16px system-ui;padding:32px"><span id="own-name"></span><h1 id="beds"></h1><input id="note"></div>';
    rootElement.querySelector('#own-name').textContent = runtimeBootstrap.application.name;
    const heading = rootElement.querySelector('#beds');
    window.__loadId = Math.random().toString(36).slice(2);
    window.__renders = [];
    const show = tag => {
      document.documentElement.lang = tag;
      heading.textContent = tag === 'zh-CN' ? '你的花圃' : 'Your beds';
      window.__renders.push({ tag, heading: heading.textContent });
    };
    show(language.current());
    language.onChange(show);
    document.body.dataset.ready = '1';
  },
});
