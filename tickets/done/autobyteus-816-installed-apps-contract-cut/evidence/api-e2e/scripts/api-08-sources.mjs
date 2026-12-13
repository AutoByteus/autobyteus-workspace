// Fabricated evidence for the UI, not biological findings. No request goes to a public database.
if (/application-worker-entry/.test(process.argv[1]??'')) {
  const request = globalThis.fetch;
  globalThis.fetch = async (input,init) => {
    const url=new URL(typeof input==='string'? input : input.url??input.href);
    if(url.hostname==='api.tokenfactory.nebius.com'||url.hostname==='127.0.0.1')return request(input,init);
    if(url.hostname==='rest.uniprot.org') return Response.json({results:[{
      primaryAccession:'TEST816',genes:[{geneName:{value:'TEST816'}}],
      proteinDescription:{recommendedName:{fullName:{value:'Example entry'}}},
      comments:[{commentType:'FUNCTION',texts:[{value:'This entirely imaginary record exists for a software display check with nine rows of blue and white tiles. It has no scientific meaning.'}]}]
    }]});
    if(url.hostname==='api.platform.opentargets.org')return Response.json({data:{search:{hits:[]}}});
    if(url.hostname==='clinicaltrials.gov')return Response.json({studies:[]});
    if(url.pathname.endsWith('esearch.fcgi'))return Response.json({esearchresult:{idlist:[]}});
    throw Error('Outside fixture routes: '+url.hostname);
  };
}
