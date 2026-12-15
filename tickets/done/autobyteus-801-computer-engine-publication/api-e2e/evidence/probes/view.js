import RFB from "/private/tmp/a801w/autobyteus-web/node_modules/@novnc/novnc/core/rfb.js";
const r=new RFB(document.querySelector('main'),'ws://'+location.host+location.pathname+'/control');
r.scaleViewport=true;r.viewOnly=false;
r.addEventListener("connect",()=>document.title="801 guest connected");
r.addEventListener("disconnect",()=>document.title="801 guest disconnected");
