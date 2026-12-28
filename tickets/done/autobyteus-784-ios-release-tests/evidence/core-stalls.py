import re,glob,datetime as d
def ts(s): return d.datetime.fromisoformat(s[:26])
rows=[]
for f in sorted(glob.glob('job-*.log')):
    txt=open(f,errors='replace').read().splitlines()
    cur=None; big=[]; res={}
    first=None
    for l in txt:
        m=re.search(r"Test Case '-\[(\S+) (\S+)\]' (passed|failed) \(([\d.]+)",l)
        if m:
            res[m[1].split('.')[-1]+'.'+m[2]]=(m[3],float(m[4]))
    t=lambda n: res.get(n,('-',-1))
    a='AddedNodeFinderTests.'
    print(f[4:-4],'core:',[round(t(a+x)[1],1) for x in ('testANodeThatNoLongerOffersThePhoneGivesNoLink','testAnythingButANamedNodeIsNotFound','testOnlyAnAddressInTheVPNsNetworkCountsAsOnTheVPN','testTheLinkIsAskedForWithAJSONPost','testTheNameComesFromTheNodesAddedPhoneRoute')],
      'fail:',[k for k,v in res.items() if v[0]=='failed'], 'UI total', round(sum(v[1] for k,v in res.items() if 'UITests' in k)), 'firstUI', round(t('AddedNodeUITests.testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes')[1]))
