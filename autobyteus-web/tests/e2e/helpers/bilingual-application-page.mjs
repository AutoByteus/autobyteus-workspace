// Garden Planner's own page, bundled into the desktop and phone language probes.
// Record every application render, not the SDK's own startup screen.
import { startApplication } from '@autobyteus/application-frontend-sdk';
import { mountAgentChat } from '@autobyteus/application-frontend-sdk/agent-chat';

startApplication({
  rootElement: document.getElementById('app'),
  onBootstrapped: ({ rootElement, runtimeBootstrap, applicationClient, language }) => {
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
    const chat = mountAgentChat({
      client: applicationClient, agentName: 'Fern',
      conversation: {
        address: { bindingId: 'garden', memberAddress: null },
        describeStep: ({ arguments: args }) => language.current() === 'zh-CN'
          ? '读取花圃 ' + args.bed + ' 的土壤湿度'
          : 'Read the latest soil moisture measurements from the irrigation controller for every sensor in garden bed ' + args.bed
            + ' and compare the readings with the watering schedule for the last seven days before recommending changes',
      },
    });
    language.onChange(() => chat.setTexts({}));
    document.body.dataset.ready = '1';
  },
});
