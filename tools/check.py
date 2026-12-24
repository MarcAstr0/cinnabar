"""check.py fly   : loops, rolls, dive, head-on hits, then 6 simulated minutes of self-flying: nothing may break
   check.py speed : milliseconds per frame at 1920x1080 in the heaviest views"""
import sys, json
sys.dont_write_bytecode = True
from shots import *
FLY = """()=>{const g=window.g,F=g.F,out={},ev=[];const on=g.tr.on;g.tr.on=(e,d)=>{ev.push(d.name||e);on(e,d)};const flip=()=>{const l=ev.splice(0);return l.join(', ')};
at(0,560,3000,0,60);I.y=1;let lt=0;while(!ev.includes('Loop')&&lt<8){run(.05);lt+=.05;}I.y=0;run(3);out.loop={ev:flip(),seconds:+lt.toFixed(1),up:+F.u.y.toFixed(2),v:+F.v.toFixed(0)};
at(0,560,3000,0,40);I.roll=1;run(.1);I.roll=0;run(2.5);out.roll={ev:flip(),up:+F.u.y.toFixed(2)};
at(0,560,3000,0,40);I.x=1;run(3);const h=Math.atan2(F.f.x,-F.f.z);I.x=0;run(1.5);out.turnRight={deg:Math.round(h*57.3),levelAfter:+F.u.y.toFixed(2)};
at(0,700,3000,0,40);I.tuck=1;let vm=0;for(let i=0;i<40;i++){run(.1);vm=Math.max(vm,F.v);}I.tuck=0;I.y=1;run(1.2);I.y=0;run(3);out.dive={ev:flip(),top:Math.round(vm),y:Math.round(F.p.y),up:+F.u.y.toFixed(2)};
at(0,300,3000,0,40);run(25);out.handsOff={v:+F.v.toFixed(1),y:Math.round(F.p.y),climb:+F.f.y.toFixed(2)};
at(-152,266,-150,0,55);run(5);out.arch={ev:flip(),arches:g.tr.arches};
let struck=0,worst=99,stuck=0,n=0;for(let k=0;k<48;k++){const a=k*.7,c=[[-30,150,-640],[330,120,-420],[-420,150,-700],[250,215,-760]][k%4];at(c[0]-Math.sin(a)*200,c[1]+(k%5)*20,c[2]+Math.cos(a)*200,-a,40+k*1.3);I.tuck=k%2;let hit=0;for(let i=0;i<240;i++){if(i%20==0)g.near();g.tick(1/60);worst=Math.min(worst,F.d);hit=Math.max(hit,F.hit);}if(hit>.3)struck++;if(F.v<9)stuck++;n++;if(!isFinite(F.p.x+F.v+F.q.w))out.nan=1;}out.headOn={runs:n,struckRock:struck,deepest:+worst.toFixed(2),stuck};flip();
g.tr.arches=0;at(20,205,90,.02,34);let inverted=0,slow=0,min=99,maxd=0,t0=performance.now(),hits=0;for(let i=0;i<360*60;i++){if(i%20==0)g.near();g.pilot(1/60);g.tick(1/60);if(F.v<12)slow++;if(F.u.y<0)inverted++;min=Math.min(min,F.d);if(F.hit>.22)hits++;if(!isFinite(F.p.x))out.nan=1;}out.pilot={invertedSeconds:+(inverted/60).toFixed(1),km:+(Math.hypot(F.p.x,F.p.z)/1000).toFixed(1),arches:g.tr.arches,slowSeconds:+(slow/60).toFixed(1),closest:+min.toFixed(2),hitTicks:hits,msPerTick:+((performance.now()-t0)/21600).toFixed(3),events:[...new Set(ev)].join(', ')};
return out;}"""
SPEED = """async()=>{const gl=g.gl.getContext(),px=new Uint8Array(4),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);const L=__L__,out={gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)};
for(const [n,s] of Object.entries(L)){(0,eval)(s);for(let i=0;i<6;i++){g.draw();fin();}const a=[];for(let i=0;i<40;i++){const t=performance.now();g.tick(1/60);g.draw();fin();a.push(performance.now()-t);await new Promise(r=>setTimeout(r,2));}a.sort((x,y)=>x-y);out[n]={median:+a[20].toFixed(1),p90:+a[36].toFixed(1),tris:g.world.stats.tris};}return out;}"""
if __name__ == '__main__':
    port = serve(); mode = sys.argv[1]; q = sys.argv[2] if len(sys.argv) > 2 else ''
    with sync_playwright() as p:
        b = browser(p); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('PAGE ERROR', e)); pg.goto(f'http://127.0.0.1:{port}/index.html?test{q}'); pg.evaluate('()=>window.game.ready'); pg.evaluate(SETUP)
        r = pg.evaluate(FLY) if mode == 'fly' else pg.evaluate(SPEED.replace('__L__', json.dumps({k: S[k] for k in ('open', 'arch', 'bank', 'dive', 'mist')})))
        for k, v in r.items(): print(q, k, v)
        b.close()
