import json,sys,numpy as np,os
D=sys.argv[1]; out=sys.argv[2]
V=[];groups={};g=None;F=[]
for ln in open(os.path.join(D,'base.obj')):
    if ln.startswith('v '): V.append([float(x) for x in ln.split()[1:4]])
    elif ln.startswith('g '): g=ln.split()[1]
    elif ln.startswith('f '):
        F.append((g,[int(t.split('/')[0])-1 for t in ln.split()[1:]]))
V=np.array(V)
def tgt(name,k):
    for ln in open(os.path.join(D,name+'.target')):
        if ln.startswith('#') or not ln.strip(): continue
        i,x,y,z=ln.split(); V[int(i)]+=k*np.array([float(x),float(y),float(z)])
for n in('caucasian','asian','african'): tgt(n+'-male-young',1/3)
mus=float(sys.argv[3]) if len(sys.argv)>3 else 0.6
tgt('universal-male-young-averagemuscle-averageweight',1-mus)
tgt('universal-male-young-maxmuscle-averageweight',mus)
tgt('male-young-maxmuscle-averageweight-idealproportions',0.7)
sk=json.load(open(os.path.join(D,'default.mhskel'))); W=json.load(open(os.path.join(D,'default_weights.mhw')))['weights']
J={k:V[v].mean(0) for k,v in sk['joints'].items()}
bones=[];names=list(sk['bones'])
order=[]
def add(n):
    if n in order: return
    p=sk['bones'][n]['parent']
    if p: add(p)
    order.append(n)
for n in names: add(n)
idx={n:i for i,n in enumerate(order)}
for n in order:
    b=sk['bones'][n]; pl=b['rotation_plane']
    if isinstance(pl,list): pl=pl[0]
    nrm=None
    if pl in sk['planes']:
        a,bb,c=[J[x] if x in J else V[sk['joints'][x]].mean(0) for x in sk['planes'][pl]]
        q=np.cross(bb-a,c-bb); l=np.linalg.norm(q); nrm=(q/l).tolist() if l>1e-9 else None
    bones.append(dict(n=n,p=idx[b['parent']] if b['parent'] else -1,h=J[b['head']].round(4).tolist(),t=J[b['tail']].round(4).tolist(),pn=nrm))
wt=[[] for _ in V]
for n,l in W.items():
    for i,w in l: wt[i].append((w,idx[n]))
keep=[g for g in {f[0] for f in F} if g=='body' or g in('helper-l-eye','helper-r-eye','helper-tights','helper-skirt')]
print(keep, 'weighted verts',sum(1 for w in wt if w), 'of',len(V))
used=sorted({i for g,f in F if g in keep for i in f}); rem={o:i for i,o in enumerate(used)}
fs={k:[] for k in keep}
for g,f in F:
    if g in keep: fs[g].append([rem[i] for i in f])
ww=[]
for o in used:
    l=sorted(wt[o],reverse=True)[:6]; s=sum(w for w,_ in l) or 1
    ww.append([[b,round(w/s,4)] for w,b in l])
print('noweight used',sum(1 for w in ww if not w), {k:len(v) for k,v in fs.items()})
print('bbox',V[used].min(0),V[used].max(0))
for n in('upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','head','spine05','spine01','clavicle.L','shoulder01.L','toe1-1.L'):
    if n in idx: print(n,bones[idx[n]])
json.dump(dict(v=V[used].round(4).tolist(),f=fs,w=ww,b=bones),open(out,'w'))
