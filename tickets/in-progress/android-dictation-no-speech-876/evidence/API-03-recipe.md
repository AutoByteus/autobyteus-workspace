# API-03, 03b and 04 · 17 Dec 2026 · W 921dc0da87, R 3750c05654, X 2ab2024bcd
Real C-3 auto, actual extracted launchers, private fresh model and environment per backend. No live microphone. Only synthetic source strings in this recipe; no recognized text or audio in evidence.

In a **new disposable** root D, check out R at that commit as r. Make r/check/audio. Use the designer’s original synthetic files in W-probe/audio (see investigation-notes): speech.wav, zh.wav, yes.wav, no.wav, zhhao.wav, zhshi.wav and zhdui.wav. Inputs: macOS say, mono PCM16 LE, 16 kHz. Short English: default voice ending in a period, Chinese voice Tingting ending in a full stop (zh sentence with Chinese comma; 对，可以 also with comma), with --data-format=LEI16@16000. Verified byte-identical PCM reproduction of all short answers and the Chinese sentence. Use original speech.wav for exact English sentence (the default resynthesis didn't match it byte-for-byte). For body and end, write expected["body"] and expected["end"] from the script below to matching plain files incl final newline. Run say -v Samantha -r 145 -f <input> -o <name>.aiff then ffmpeg -i <name>.aiff -ar 16000 -ac 1 r/check/audio/<name>.wav. Keep these private, not in application or evidence logs.

Same rate, amplitudes, seeds and Gaussian pad recipe as sweep.py, with out-of-scope data excluded by skipping the 55 dB rows only after fixture generation so original RNG order is preserved. No below-scope case judged. 30 seconds quiet means room floor σ3. Zero-pause means no added quiet, not trimming synthesized output. Auto: no language parameter. NFKC, case, punctuation, common traditional forms and the known sentence-ending homophone from investigation-notes normalized for comparison. No fuzzy threshold. Each tested request checks the same C-3 shape; never print payloads.

## Mac shell
Temporary HOME, TMPDIR, PATH with python3.11, HF_HUB_DISABLE_XET=1, HF_HUB_DOWNLOAD_TIMEOUT=180, OMP_NUM_THREADS=2, isolated pip cache, no inherited credentials. Write the driver and observer below as r/check/sweep.py and r/check/why.py. Write the value of X's VERSION to r/check/pin. With cwd D, after checking load run bash mac "$PWD" with this script:
~~~bash
set -eu
d=$1; cd "$d/r"
AUTOBYTEUS_VOICE_RUNTIME_VERSION=$(cat check/pin) AUTOBYTEUS_VOICE_RUNTIME_DIST_DIR="$d/dist" bash scripts/build-runtime.sh darwin arm64
cd "$d"
mkdir runtime
tar xzf dist/voice-input-runtime-darwin-arm64.tar.gz -C runtime
runtime/bin/voice-input-worker prepare --backend mlx --model-path "$PWD/model" --model-source-repo mlx-community/whisper-small-mlx
HF_HUB_OFFLINE=1 python3.11 -B r/check/sweep.py mlx runtime
~~~
API-03b: from D run HF_HUB_OFFLINE=1 runtime/.venv/bin/python -B r/check/why.py mlx runtime. The observer calls the original function with unchanged segments. Timing is filtering only, excluding generating the segments.
## Driver
~~~python
from pathlib import Path
import sys, wave, array, math, random
probe = str(Path(__file__).parent)
def load(n):
    w = wave.open(f"{probe}/audio/{n}"); return array.array("h", w.readframes(w.getnframes()))
def rms(f): return math.sqrt(sum(x*x for x in f)/len(f)) if len(f) else 0
random.seed(9)
def at(a, spl, pause):
    e=[rms(a[i:i+320]) for i in range(0,len(a)-319,320)]; m=max(e); act=[v for v in e if v>0.1*m]; base=math.sqrt(sum(v*v for v in act)/len(act))
    k=(2500/10**((90-spl)/20))/base; n=int(16000*pause)
    pad=lambda: array.array("h",(int(random.gauss(0,3)) for _ in range(n)))
    return pad()+array.array("h",(int(x*k)+int(random.gauss(0,3)) for x in a))+pad()
def white(s, sec): return array.array("h",(int(random.gauss(0,s)) for _ in range(int(16000*sec))))
def brown(s, sec):
    v=0; out=array.array("h")
    for _ in range(int(16000*sec)):
        v = 0.98*v + random.gauss(0, s*0.2); out.append(max(-32768,min(32767,int(v))))
    return out
def hum(s, sec): return array.array("h",(int(s*math.sin(2*math.pi*50*i/16000)+random.gauss(0,3)) for i in range(int(16000*sec))))
def bumps(sec):
    a=white(5,sec)
    for c in range(1, int(sec)):
        for i in range(c*16000, c*16000+2400): a[i]=max(-32768,min(32767,int(random.gauss(0,600))))
    return a
rows=[]
for n in ("yes.wav","no.wav","zhhao.wav","zhshi.wav","zhdui.wav"):
    for spl in (55,60): rows.append((f"speech {n} {spl}dB p2s", at(load(n),spl,2.0)))
for s in (5,20,60,150):
    for sec in (2,7,12): rows.append((f"white σ{s} {sec}s", white(s,sec)))
for s in (20,100): rows.append((f"brown σ{s} 7s", brown(s,7)))
rows += [("hum 50Hz 300 7s", hum(300,7)), ("bumps 7s", bumps(7))]
import os, json,subprocess as sp,io,urllib.request as req,unicodedata as ud,re,time
rows=rows[1:10:2]+rows[10:] # same speech and noise RNG as designer minus below-scope 55 dB
rows += [('zeros 5s',array.array('h',[0])*80000)]
random.seed(5)
bump = array.array("h", (int(random.gauss(0,10)) for _ in range(80000)))
for i in range(40000, 44800): bump[i] = int(random.gauss(0, 400))   # 300 ms handling bump
breath = array.array("h", (int(random.gauss(0,10) * (1 + 6*math.sin(math.pi*((i%32000)/32000))**8)) for i in range(80000)))
rows += [('bump',bump),('breath',breath)]
for n in ('speech','zh','yes','no','zhhao','zhshi','zhdui'):
    for spl in (60,65,70):
        for p in (0,2):
            if spl==60 and p==2 and n not in ('speech','zh'):continue
            rows.append((f'speech {n}.wav {spl}dB p{p}s',at(load(n+'.wav'),spl,p)))
rows += [('speech body.wav 65dB', at(load('body.wav'),65,0)),('speech end.wav 65dB',white(3,30)+at(load('end.wav'),65,0))]
expected=dict(yes='yes',no='no',zhhao='好',zhshi='是的',zhdui='对可以',speech='Please send the final text to the operator and check the demo this evening',zh='请把最终文本发给操作员今天晚上检查演示')
expected["body"]='The sun is shining over the river this morning. The children are riding their bicycles to school while the farmers are working in the fields. A small boat is waiting at the bridge for the first group of visitors. After lunch we will walk through the park and look for the birds that live near the lake. Please bring a bottle of water and a warm coat because it can get cold in the evening. We will meet the rest of the group by the old station before the last train leaves for the city. Everyone should be back home before dinner.\nPlease send the final report to the team before the meeting tomorrow morning and remember to include the new list of questions from the people who visited the office last week.\nIf you need to leave early just let me know so we can arrange a ride back to the hotel for you.\n'
expected["end"]='Please send the final report to the team before the meeting tomorrow morning and remember to include the new list of questions from the people who visited the office last week.\nIf you need to leave early just let me know so we can arrange a ride back to the hotel for you.\n'
def norm(s):
    return ''.join(k for k in ud.normalize('NFKC',s).lower() if k.isalnum()).translate(str.maketrans('對請終發給員檢查飾','对请终发给员检查饰')).replace('掩饰','演示')
def wav(a):
    b=io.BytesIO()
    with wave.open(b,'wb') as w:
        w.setparams((1,2,16000,0,'NONE','NONE'))
        w.writeframes(a.tobytes())
    return b.getvalue()
def run():
    backend=sys.argv[1];d=Path(sys.argv[2]).resolve()
    entry=d/'bin/voice-input-worker'
    args=[str(entry),'serve-http','--backend',backend,'--model-path',str(d.parent/'model'),'--host','127.0.0.1','--port','0']
    child=sp.Popen(args,stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL)
    failed=0
    try:
        msg=json.loads(child.stdout.readline());assert msg['type']=='listening'
        url='http://127.0.0.1:'+str(msg['port'])+'/v1/'
        assert req.urlopen(url+'models').status==200
        print('READY',backend,flush=True)
        for label,a in rows:
            body=b'--r876\r\nContent-Disposition: form-data; name="file"; filename="clip.wav"\r\nContent-Type: audio/wav\r\n\r\n'+wav(a)+b'\r\n--r876--\r\n'
            reply=json.load(req.urlopen(req.Request(url+'audio/transcriptions',data=body,headers={'Content-Type':'multipart/form-data; boundary=r876'}), timeout=180))
            assert set(reply) in ({'text'},{'text','language'}) and (reply['text'] or 'language' not in reply)
            got=reply['text']
            if label.startswith('speech'):
                name=label.split()[1].split('.')[0]
                target=norm(expected[name])
                clean=norm(got)
                ok=clean==target
                detail='match' if ok else ('empty' if not got else f'wrong (expectedLen={len(target)} gotLen={len(clean)})')
            else:
                ok=not got;detail='empty' if ok else 'invented'
            failed+=not ok
            print('CASE',label,'sec',round(len(a)/16000,2),detail,flush=True)
        print('TOTAL',len(rows),'failed',failed,flush=True)
    finally:
        child.stdin.close()
        print('EXIT',child.wait(timeout=20))
    sys.exit(1 if failed else 0)
if __name__=='__main__':run()
~~~
## Observer
~~~python
from sweep import *
import sys
d=Path(sys.argv[2]).resolve()
sys.path.insert(0,str(d))
import speech_backends as sb
orig=sb.spoken_text
def watched(parts):
    parts=list(parts)
    begin=time.perf_counter_ns()
    text=orig(parts)
    us=(time.perf_counter_ns()-begin)//1000
    measurements.append(us)
    raw=''.join(v[0] for v in parts)
    def verdict(t):
        if not t:return 'empty'
        return 'match' if norm(t)==target else 'different'
    print('OBS',label,'raw',verdict(raw),'filtered',verdict(text),'segments',len(parts),'(no-speech,compression)',[(round(p,4),round(c,3)) for t,p,c in parts][:8],flush=True)
    return text
model=sb.build_backend(sys.argv[1],str(d.parent/'model'))
model.load()
model.transcribe_pcm16(sb.warm_up_pcm(),None)
sb.spoken_text=watched
measurements=[]
for label,a in rows:
    if sys.argv[1]=='mlx' and not ('zh' in label and 'p0s' in label or 'end.wav' in label or label=='white σ5 2s'):continue
    target=norm(expected[label.split()[1].split('.')[0]]) if label.startswith('speech') else ''
    result=model.transcribe_pcm16(a.tobytes(),None)
    assert result.detected_language is None if not result.text else True
print('GATE max us',max(measurements))
~~~
## Linux (DEC-003)
Throwaway workflow in R with same script, pin and synthetic files. Not the release workflow.
~~~yaml
name: Temporary speech sweep 876
on:
  push:
    branches: [e2e/876-sweep]
permissions:
  contents: read
jobs:
  speech:
    runs-on: ubuntu-latest
    timeout-minutes: 18
    env:
      OMP_NUM_THREADS: '2'
      HF_HUB_DISABLE_XET: '1'
      HF_HUB_DOWNLOAD_TIMEOUT: '180'
      HF_HUB_ETAG_TIMEOUT: '30'
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: |
          set -euo pipefail
          uname -srm; python --version
          AUTOBYTEUS_VOICE_RUNTIME_VERSION=$(cat check/pin) bash scripts/build-runtime.sh linux x64
          cd check
          mkdir runtime
          tar -xzf ../dist/voice-input-runtime-linux-x64.tar.gz -C runtime
          runtime/bin/voice-input-worker prepare --backend faster-whisper --model-path "$PWD/model" --model-source-repo Systran/faster-whisper-small
          HF_HUB_OFFLINE=1 python -B sweep.py faster-whisper runtime
~~~
## PCM SHA-256, excluding WAV headers
~~~
audio/body.wav eceebeaef9f25b260ce376489a34fb97396774f006ed622018f7d23d9e954465
audio/end.wav ab51403edf7d0e2fe893096e0cc70fee4e9b785e2916088e4154ee8d2acdfa7c
audio/no.wav 7e7515b9f9e35e3dfa2b1ee833149d619035cce7402020164440e94d6b9a79e5
audio/speech.wav 42c50f5e8ee8bf7f125c1c6176a2dbd48674828f2ae2ed77c73f0b772d0116d6
audio/yes.wav a029c4309faabd9b025f3ec815b72595914d82454ecf215b56f9722b614ec17f
audio/zh.wav 828dd4b41e08f0091af7114682eece9fae3eda9071e4fa7e2f19b4d9128d4025
audio/zhdui.wav fa914f1ea5cbbc190f56f0595db6ca84e656a5fe93da583c22558f00f5b04782
audio/zhhao.wav edc5af6e2c1dc516df6d193093ff0f2c1cf368886dae192d68e51d32181fb079
audio/zhshi.wav 302bbe29f442527e64b316aafdb65a4a6dd98608d61622ec78e59da798faa553
~~~

## API-REV-002 re-entry · 2026-12-17 · API-03/04 W 97c7e1f7f7 R 8a9fe08437 X f3ae3460da
Same shell and workflow (timeout-minutes: 25). First nine input PCM digests rechecked identical. Add synthesized b1…b6 from the SR-008 long.py set (W-probe/audio); 15 WAVs total. Exact changes to the earlier sweep.py below. Compare in order after normalization, never logging text. No raw-segment diagnostic in the normal run.
~~~diff
--- sweep.py
+++ sweep.py
@@ -46,7 +46,26 @@
 expected=dict(yes='yes',no='no',zhhao='好',zhshi='是的',zhdui='对可以',speech='Please send the final text to the operator and check the demo this evening',zh='请把最终文本发给操作员今天晚上检查演示')
 expected["body"]='The sun is shining over the river this morning. The children are riding their bicycles to school while the farmers are working in the fields. A small boat is waiting at the bridge for the first group of visitors. After lunch we will walk through the park and look for the birds that live near the lake. Please bring a bottle of water and a warm coat because it can get cold in the evening. We will meet the rest of the group by the old station before the last train leaves for the city. Everyone should be back home before dinner.\nPlease send the final report to the team before the meeting tomorrow morning and remember to include the new list of questions from the people who visited the office last week.\nIf you need to leave early just let me know so we can arrange a ride back to the hotel for you.\n'
 expected["end"]='Please send the final report to the team before the meeting tomorrow morning and remember to include the new list of questions from the people who visited the office last week.\nIf you need to leave early just let me know so we can arrange a ride back to the hotel for you.\n'
+SENT = ["The weather report says it will rain tomorrow afternoon.", "Please book a table for four people at seven o'clock.",
+        "Our team finished the quarterly report ahead of schedule.", "Remember to water the plants before you leave on Friday.",
+        "The train to the airport leaves every fifteen minutes.", "Could you send me the slides from yesterday's meeting?"]
+random.seed(11);rng=random
+b = [at(load(f"b{i}.wav"), 65, 0.0) for i in range(1, 7)]
+fl = lambda sec: array.array("h", (int(rng.gauss(0, 3)) for _ in range(int(16000 * sec))))
+body = array.array("h")
+for k in range(12): body += b[k % 6] + fl(1.5)
+cases = [("body 12 sentences", fl(0.5) + body, [SENT[k % 6] for k in range(12)]),
+         ("gap 12s mid", fl(0.5) + b[0] + fl(12) + b[1] + fl(0.5), SENT[:2]),
+         ("lead 30s", fl(30) + b[2] + fl(1), SENT[2:3]),
+         ("body 60dB", fl(0.5) + array.array("h").join([]) if False else fl(0.5) + sum((at(load(f"b{i}.wav"), 60, 0.0) + fl(1.5) for i in range(1, 7)), array.array("h")), SENT)]
+
+for tag,(_,audio,sentences) in zip(('varied','gap'),cases):
+    rows.append((f'speech {tag}.wav 65dB',audio))
+    expected[tag]=' '.join(sentences)
+assert len(rows)==65
+
 def norm(s):
+    s=s.replace("15","fifteen").replace("7","seven").replace("4","four")
     return ''.join(k for k in ud.normalize('NFKC',s).lower() if k.isalnum()).translate(str.maketrans('對請終發給員檢查飾','对请终发给员检查饰')).replace('掩饰','演示')
 def wav(a):
     b=io.BytesIO()
@@ -65,7 +84,17 @@
         url='http://127.0.0.1:'+str(msg['port'])+'/v1/'
         assert req.urlopen(url+'models').status==200
         print('READY',backend,flush=True)
-        for label,a in rows:
+        def previous(item):
+            lab=item[0]
+            mlx=backend=='mlx'
+            if 'end.wav' in lab:return mlx
+            if 'p0s' not in lab:return False
+            return ('zhshi' in lab or ('zhhao' in lab and mlx and '60dB' in lab)
+                    or ('zhdui' in lab and (not mlx or '60dB' not in lab)))
+        n=sum(map(previous,rows))
+        assert n==(7 if backend=='mlx' else 6)
+        for i,(label,a) in enumerate(sorted(rows,key=previous,reverse=True)):
+            if i==n:print('REGRESSION',n,'failed',failed,flush=True)
             body=b'--r876\r\nContent-Disposition: form-data; name="file"; filename="clip.wav"\r\nContent-Type: audio/wav\r\n\r\n'+wav(a)+b'\r\n--r876--\r\n'
             reply=json.load(req.urlopen(req.Request(url+'audio/transcriptions',data=body,headers={'Content-Type':'multipart/form-data; boundary=r876'}), timeout=180))
             assert set(reply) in ({'text'},{'text','language'}) and (reply['text'] or 'language' not in reply)
~~~
~~~
b1.wav dcdac4736891ae59c17989930b569a7d50cb29c7e057d9d154b443a5100ba44b
b2.wav 114e938fad43a62cfcdbe4dc507932f1892c22357347b7150324c1e1956d85b6
b3.wav ae8a234761bcaf0f142e5beaac64dc2125aff5d39e1e626edb63c60c467ea9e9
b4.wav ad1d1563b45d8b1b813c0260f9a59a216fef8e43b067be6336d971ef8825fef8
b5.wav 99648d53aa2210cd3af4994885d1c7dc4135f1e5a214fc2a99a686e998b75f1f
b6.wav 1b2dfa8b9aa1ec54d9ebdc137d63d19fc7ac06930850d06e95ee2db22bb852c5
~~~
Observer for API-03b and 04b: HF_HUB_OFFLINE=1 runtime/.venv/bin/python -B <path-to-check>/varied.py <backend> runtime. For API-04b this replaces only the final command in DEC-003.
~~~python
from sweep import *
import difflib
d=Path(sys.argv[2]).resolve()
sys.path.insert(0,str(d))
import speech_backends as sb
backend=sb.build_backend(sys.argv[1],str(d.parent/'model'))
backend.load()
backend.warm_up()
a=next(v for k,v in rows if 'varied' in k)
want=norm(expected['varied'])
def observe(parts):
    parts=list(parts)
    got=norm(orig(parts))
    print("SOURCE",len(want),"REPLY",len(got),"all occurrences",all(got.count(norm(x))>=2 for x in SENT))
    print("counts per sentence in SR-008 order",[got.count(norm(x)) for x in SENT])
    print("segments (length, compression, source index)",[(len(norm(t)),round(c,3),want.find(norm(t))) for t,c in parts])
    for tag,i,j,k,l in difflib.SequenceMatcher(None,want,got,autojunk=False).get_opcodes():
        if tag=='equal':continue
        print("edit",tag,"target",i,j,"response",k,l,"source of extra",want.find(got[k:l]),"immediate duplicate",got[k:l]==got[k-(l-k):k])
    return orig(parts)
orig=sb.spoken_text
sb.spoken_text=observe
backend.transcribe_pcm16(a.tobytes(),None)
backend.unload()
~~~

## API-REV-003 · 17 Dec 2026 W e0304dedfc X f3ae3460da R d58bb5e560
Same setup, earlier 15 PCM fingerprints verified unchanged. Apply this additional delta to API-REV-002 sweep.py. The added 12-sentence clip preserves SR-010 long2.py RNG (36.415 s); 15 sentences give 45.695 s. Spacing checks compare token sequences from splitting raw output on whitespace **before** normalization. No text emitted.
~~~diff
--- sweep.py
+++ sweep.py
@@ -66,0 +67,16 @@
+random.seed(11)
+b65=[at(load(f'b{i}.wav'),65,0) for i in range(1,7)]
+b60=[at(load(f'b{i}.wav'),60,0) for i in range(1,7)]
+english,mandarin=[at(load(n+'.wav'),65,0) for n in ('speech','zh')]
+for clip,limit in [(english,43),(mandarin,40)]:
+    size=0
+    while size<limit*16000:size+=len(clip)+len(fl(1))
+def varied(gap,n):
+    out=fl(.5)
+    for k in range(n):out+=b65[k%6]+fl(gap)
+    return out
+varied(1.5,12) # preserve long2.py order, keep original API-03 F-876-03 take unchanged
+for tag,n in [('fast12',12),('fast15',15)]:
+    rows.append((f'speech {tag}.wav 65dB',varied(.3,n)))
+    expected[tag]=' '.join(SENT[k%6] for k in range(n))
+assert len(rows)==67
@@ -87,9 +103,2 @@
-        def previous(item):
-            lab=item[0]
-            mlx=backend=='mlx'
-            if 'end.wav' in lab:return mlx
-            if 'p0s' not in lab:return False
-            return ('zhshi' in lab or ('zhhao' in lab and mlx and '60dB' in lab)
-                    or ('zhdui' in lab and (not mlx or '60dB' not in lab)))
-        n=sum(map(previous,rows))
-        assert n==(7 if backend=='mlx' else 6)
+        def previous(item):return 'varied.wav' in item[0]
+        n=1
@@ -107,0 +117,5 @@
+                if name in ('varied','fast12','fast15','body','end','gap'):
+                    tokens=lambda text:[norm(t) for t in text.split() if norm(t)]
+                    words=tokens(expected[name]);raw=tokens(got)
+                    print('ORDER',name,'expected',len(target),'got',len(clean),'ordered',ok,'raw_spaces',raw==words,'word_counts',len(words),len(raw),'language_en',reply.get('language')=='en',flush=True)
+                    if raw!=words:ok=False;detail+=' check word boundaries'
~~~
