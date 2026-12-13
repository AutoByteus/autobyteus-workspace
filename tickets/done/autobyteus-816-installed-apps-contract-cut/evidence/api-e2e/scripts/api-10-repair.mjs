// API-10. Real listing, folder or file. Each case starts on a new private copy, never on a personal registry.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { web } from './api-06-web.mjs';
import { older, damaged } from './api-06-cards.mjs';

const { R } = process.env;
const lead = 'autobyteus/lead-radar';
const archive = version => R + '/files/lead-radar-' + version + '.tar.gz';

export async function repair(ctx) {
  const {mode,restore,offer,boot,node,show,dataDir,read,gql,apps,populate,compare,readHistory,equalOld,vault,settings,before} = ctx;
  const registry = () => read(dataDir + '/application-packages/registry.json');
  const folder = mode === 'folder', listing = mode === 'repair';
  let source, previous, identity;
  const snapshot = async () => {
    const id = (await apps())['lead-radar'];
    assert(id);
    const {details, totals, prefs} = await readHistory(id);
    const config = await settings(id), encrypted = vault();
    assert.equal(encrypted.count, 1);
    assert.equal(prefs.tavilyKey, 'set');
    assert.equal(config.disclosureName.value, 'Ryan');
    assert.equal(config.maxLeads.value, 8);
    assert.equal(registry().length, 1);
    assert.deepEqual(totals, {searches:1, leads:3, drafts:3});
    console.log('Read', mode, JSON.stringify(totals), 'non-default settings, one key, one record');
    return {id, packageId:registry()[0].packageId, details, totals, prefs, config, encrypted};
  };
  if (listing) {
    restore();
    offer('1.2.0','0.3.0');
    await boot('ticket');
    for (const id of [lead,'autobyteus/proofline']) {
      await gql('mutation($id:String!){ updateListedApplication(listingId:$id){status} }',{id});
    }
    await compare(true);
    await node().stop();
    const record = registry().find(r=>r.listingId===lead);
    identity = record.packageId;
    const manifest = fs.realpathSync(record.rootPath + '/applications/lead-radar/application.json');
    assert(manifest.startsWith(dataDir + '/application-packages/'));
    fs.writeFileSync(manifest, '{');
  } else {
    if (fs.existsSync(dataDir)) fs.renameSync(dataDir, R+'/retired-'+Date.now());
    await boot(6);
    if (folder) {
      source = fs.mkdtempSync(R + '/folder-');
      execFileSync('tar',['-xzf',archive('1.1.0'),'-C',source]);
      await gql('mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}',
        {input:{sourceKind:'LOCAL_PATH',source}});
    } else {
      const result = await fetch(node().baseUrl + '/rest/application-package-files?fileName=lead-radar-1.1.0.tar.gz&replace=false', {
        method:'POST', headers:{authorization:'Bearer ' + node().credential,'content-type':'application/octet-stream'},
        body:fs.readFileSync(archive('1.1.0')),
      });
      assert.equal(result.status, 200);
    }
    await populate((await apps())['lead-radar'], null, 1);
    previous = await snapshot();
    await node().stop();
    offer('1.2.0','0.3.0');
  }
  const {page, to, screen, refused, check, enter} = await show(web);
  const rows = (await gql('{listUnavailableApplications{name packageId sourceKind refusal detail}}')).listUnavailableApplications;
  assert.equal(rows.length, 1);
  const row = rows[0];
  assert.equal(row.refusal, listing ? 'INVALID' : 'MADE_FOR_OLDER_AUTOBYTEUS');
  assert.equal(row.packageId, listing ? identity : previous.packageId);
  assert.equal(row.sourceKind, listing ? 'LISTING' : folder ? 'LOCAL_PATH' : 'FILE');
  assert(row.detail);
  await to();
  await check(row.name, listing ? '1.2.0' : folder ? 'From a folder' : 'From a file', 'Reinstall',
    [listing ? damaged : older], 'API-10-'+mode+'-before');
  if (folder) {
    // Replace the folder contents only after the refusal appeared; no node restart or change of ID.
    assert(source.startsWith(R + '/folder-'));
    fs.renameSync(source,source + '-old');
    fs.mkdirSync(source);
    execFileSync('tar',['-xzf',archive('1.2.0'),'-C',source]);
  }
  await refused(row.name).getByTestId('application-unavailable-reinstall').click();
  if (mode === 'replace') {
    const dialog = page.getByTestId('application-install-dialog');
    const choose = dialog.getByTestId('application-file-choose');
    await choose.waitFor();
    await page.waitForFunction(el=>document.activeElement===el, await choose.elementHandle());
    await dialog.getByTestId('application-file-input').setInputFiles(archive('1.2.0'));
    await dialog.getByTestId('application-file-install').click();
    const confirm = dialog.getByTestId('application-file-replace-confirm');
    await confirm.waitFor();
    await screen('API-10-replace-confirm');
    await confirm.click();
    await dialog.waitFor({state:'hidden'});
  }
  await page.getByTestId('application-card').filter({hasText:'Lead Radar'}).waitFor();
  await refused(row.name).waitFor({state:'detached'});
  if (listing) {
    await compare(true);
    assert.equal(registry().find(r=>r.listingId===lead).packageId, identity);
  } else {
    const current = await snapshot();
    for(const key of ['id','packageId','prefs','config','encrypted','totals']) {
      assert(isDeepStrictEqual(previous[key], current[key]), key+' changed');
    }
    equalOld(previous.details,current.details,'searches');
  }
  const frame = await enter(listing ? before.ids['lead-radar'] : previous.id);
  await frame.locator('.history-item').first().waitFor();
  assert.equal(await frame.locator('.history-item').count(), listing ? 3 : 1);
  await screen('API-10-'+mode+'-history');
  console.log(mode, 'reopened, package and app IDs, old search/lead/draft fields, settings and vault ciphertext matched');
}
