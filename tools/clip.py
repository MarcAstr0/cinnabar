"""Films the real game for sharing. clip.py find            : best 8.5 s routes in the world, flown by the title-screen pilot
   clip.py sheet OUT.jpg ROUTE  : 12 stills of a route   |  clip.py film OUTDIR ROUTE : every frame, 60 a second. ROUTE is the JSON that find prints"""
import sys, json, base64
sys.dont_write_bytecode = True
from shots import *
COMMON = """()=>{const g=window.game;window.g=g;window.I=g.I;document.querySelectorAll('.hud').forEach(e=>e.style.display='none');
window.begin=r=>{Object.assign(I,{x:0,y:0,flap:0,tuck:0,roll:0});g.F.reset(...r.start);g.near();g.region(100);g.tr.clear();g.tr.arches=0;g.tr.prev.clear();g.tr.used.clear();for(let i=0;i<3;i++)g.chase.snap(g.F);g.chase.dist=14;g.chase.fov=66;window.fr=0;};
window.step=r=>{if(fr%10==0)g.near();g.pilot(1/60);I.flap=1;I.roll=(r.rolls||[]).some(t=>fr>=t*60&&fr<t*60+4)?1:0;g.tick(1/60);fr++;};}"""
FIND = """()=>{const G=new Map(),F=g.F;for(let x=-5000;x<=5000;x+=500)for(let z=-5000;z<=5000;z+=500){F.p.set(x,200,z);g.near();g.world.gates((k,a,b,c,ax,az,r,n)=>{if(b>70)G.set(k,[a,b,c,ax,az,n])});}
const out=[];let ev=[];const on=g.tr.on;g.tr.on=(e,d)=>{if(e==='trick')ev.push([+(fr/60).toFixed(1),d.name]);if(e==='hit')ev.hit=1};const t0=performance.now();
for(const [x,y,z,ax,az] of G.values())for(const s of [1,-1]){if(performance.now()-t0>45000)break;const X=x-ax*s*125,Z=z-az*s*125;F.p.set(X,y,Z);g.near();if(g.world.sdf(X,y+8,Z)<25)continue;const r={start:[X,y+8,Z,Math.atan2(-ax*s,-az*s),60].map(v=>+v.toFixed(3))};ev=[];begin(r);let close=0;for(let i=0;i<510&&!ev.hit;i++){step(r);if(F.d<14)close++;}if(ev.hit)continue;const A=ev.filter(e=>!/Skim|skim|Roll/.test(e[1]));out.push({score:A.length*3+new Set(A.map(e=>e[1])).size*2+close/60,ev,r});}
g.tr.on=on;out.sort((a,b)=>b.score-a.score);return {gates:G.size,ok:out.length,top:out.slice(0,8)};}"""
JPG = "async r=>{step(r);if(r.skip)return null;g.draw();const b=await new Promise(o=>document.getElementById('c').toBlob(o,'image/jpeg',.96));return await new Promise(o=>{const f=new FileReader();f.onload=()=>o(f.result.split(',')[1]);f.readAsDataURL(b)});}"
if __name__ == '__main__':
    mode = sys.argv[1]; port = serve()
    with sync_playwright() as p:
        b = browser(p); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('PAGE ERROR', e)); pg.goto(f'http://127.0.0.1:{port}/index.html?test'); pg.evaluate('()=>window.game.ready'); pg.evaluate(COMMON)
        if mode == 'find':
            r = pg.evaluate(FIND); print(r['gates'], 'arches,', r['ok'], 'clean flights')
            for t in r['top']: print(round(t['score'], 1), t['ev'], json.dumps(t['r']))
        else:
            r = json.loads(sys.argv[3]); out = Path(sys.argv[2]); d = out if mode == 'film' else out.with_suffix(''); d.mkdir(parents=True, exist_ok=True); pg.evaluate('r=>begin(r)', r); every = 1 if mode == 'film' else 42
            for i in range(int(r.get('len', 8.5) * 60)):
                s = pg.evaluate(JPG, {**r, 'skip': i % every != 0})
                if s: (d / f'{i:04d}.jpg').write_bytes(base64.b64decode(s))
        b.close()
