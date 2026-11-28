import json, os
os.makedirs('fl', exist_ok=True)
N = {'push': 20, 'pull': 20, 'legs': 20, 'tie': 14, 'rest': 10}
J = []
for p, n in N.items():
    for i in range(n):
        t = i / (n - 1) if p in ('push', 'pull', 'legs') else i / n
        J.append(dict(pose=p, t=t, out=f'fl/id-{p}-{i:02d}.png', ids=True, w=1560, h=1328, hide=['plate'], quiet=True))
        J.append(dict(pose=p, t=t, out=f'fl/sh-{p}-{i:02d}.png', white=True, w=780, h=664, n=48, hide=['plate'], quiet=True))
for vw, yaw in (('front', 90), ('back', -90)):
    J.append(dict(pose='stand', yaw=yaw, out=f'fl/id-body-{vw}.png', ids=True, w=1520, h=2800, quiet=True))
    J.append(dict(pose='stand', yaw=yaw, sun=[-5, 12, 10] if vw == 'front' else [5, 12, -10], out=f'fl/sh-body-{vw}.png', white=True, w=760, h=1400, n=48, quiet=True))
json.dump(J, open('jf.json', 'w')); json.dump(N, open('flat-n.json', 'w')); print(len(J))
