# Synthetic semantic folders of N documents, about 4 sections of ~900 characters each (python3 -I scale-build.py <dir> <N>)
import sys,os,random
R,N=sys.argv[1],int(sys.argv[2]); random.seed(5)
W=[''.join(random.choice('bcdfglmnprstv')+random.choice('aeiou') for _ in range(random.randint(2,4))) for _ in range(6000)]+['review','release','article','design','test','founder']*20
s=lambda n:' '.join(random.choice(W) for _ in range(n))
os.makedirs(R+'/semantic-global'); open(R+'/semantic-global/product.md','w').write('# Product\n\nA product.\n')
for i in range(N):
    p=f'{R}/semantic/big/{i%20}'; os.makedirs(p,exist_ok=True)
    open(f'{p}/doc-{i}.md','w').write(f'# {s(4)}\n\n{s(120)}\n'+''.join(f'\n## {s(4)}\n\n{s(120)}\n' for _ in range(3)))
