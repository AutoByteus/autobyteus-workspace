// API-11: same signed bytes for the old and new list readers. No real upgrade or write to an installed product.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { web } from './api-06-web.mjs';
const definitions = [
  ['minimum','8','9.9.9','Needs AutoByteus 9.9.9+'],
  ['missing','8',undefined,'Needs a newer AutoByteus'],
  ['malformed','8','bad','Needs a newer AutoByteus'],
  ['older','6','1.5.16-beta.6','Made for an older AutoByteus'],
];
export async function direction({mode,restore,offer,boot,node,show,dataDir,read,gql,view}) {
  restore();
  const lr = 'autobyteus/lead-radar';
  const record = read(dataDir + '/application-packages/registry.json').find(r => r.listingId === lr);
  const manifest = fs.realpathSync(record.rootPath + '/applications/lead-radar/application.json');
  assert(manifest.startsWith(dataDir + '/application-packages/'));
  const app = read(manifest);
  app.ui.frontendSdkContractVersion = '8';
  fs.writeFileSync(manifest, JSON.stringify(app));
  offer('1.2.0','0.2.2', ([entry]) => [
    {...entry, requires:{frontendSdkContractVersion:'8'}, minimumAutoByteus:'9.9.9'},
    ...definitions.map(([id,contract,minimumAutoByteus])=>({
      ...entry,id:'acme/'+id,name:'Sample '+id,requires:{frontendSdkContractVersion:contract},minimumAutoByteus,
    })),
  ]);
  if(mode==='older'){
    await boot(9);
    const listing = await view();
    assert.equal(listing.status, 'VERIFIED');
    assert.equal(listing.items.length, 6); // Five list entries plus the retained, delisted Proofline installation.
    console.log('beta.9 unchanged reader accepted valid, absent and malformed optional minimum', JSON.stringify(listing));
    return;
  }
  const {to, page, screen, refused, check, remote} = await show(web);
  const listing = (await gql('{ applicationListing(refresh:true){status items{listingId madeForOlderAutoByteus needsNewerAutoByteus minimumAutoByteus}}}')).applicationListing;
  console.log('Direction',JSON.stringify(listing));
  assert.equal(listing.status, 'VERIFIED');
  assert.equal(listing.items.length, 6); // Five list entries plus the retained, delisted Proofline installation.
  await to();
  for (const [id,contract,,words] of definitions) {
    const listingId = 'acme/'+id;
    const item = listing.items.find(i=>i.listingId===listingId);
    const older = contract === '6';
    assert.deepEqual(item, {listingId, madeForOlderAutoByteus:older, needsNewerAutoByteus:!older, minimumAutoByteus:id==='minimum'?'9.9.9':null});
    const card = page.locator('[data-testid="application-available-card"][data-listing-id="'+listingId+'"]');
    const status = card.getByTestId('application-available-' + (older ? 'made-for-older' : 'needs-newer'));
    await status.waitFor();
    assert.equal(await status.innerText(),words);
    assert.equal(await card.getByRole('button').count(),0);
    if(older)assert(!(await card.innerText()).includes('1.5.16'));
    console.log(listingId,words,'no button');
  }
  const rejected = await node().graphql('mutation{ installListedApplication(listingId:"acme/older"){status}}');
  assert.match(rejected.errors?.[0].message,/was made for an older AutoByteus\./);
  console.log('Old install rejected',rejected.errors[0].message);
  await screen('API-11-available');
  for(const embedded of [true,false]){
    if(!embedded){ await remote(); await to(); }
    const label = embedded ? 'embedded' : 'remote';
    await check('Lead Radar','1.1.0','Update AutoByteus 9.9.9+',['Needs AutoByteus 9.9.9+.'],'API-11-'+label);
    await refused('Lead Radar').getByTestId('application-unavailable-updateAutoByteus').click();
    const path = embedded ? '/settings?section=updates' : '/nodes';
    await page.waitForURL(url=>url.pathname+url.search===path);
    await page.getByTestId(embedded ? 'settings-updates-panel' : 'node-manager-panel-manage').waitFor();
    const panel=page.getByTestId(embedded ? 'settings-updates-panel' : 'node-manager-panel-manage');
    await page.waitForFunction(el=>el.innerText.trim().length>0,await panel.elementHandle());
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    });
    console.log('Renderer',label,'destination confirmed:',path,'panel text length:',(await panel.innerText()).length);
    await screen('API-11-destination-'+label);
  }
}
