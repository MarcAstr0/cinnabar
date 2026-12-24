"""Stills of set situations. shots.py OUT [name ...] [--size WxH]. Each situation is a line of JS run in the page."""
import sys, time, functools, threading, http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
S = {
 'open': "at(20,205,90,.02,34);run(1.2)",
 'arch': "at(38,150,-60,0,42);run(1.6)",
 'window': "at(-152,266,-150,0,40);run(2.2)",
 'skim': "at(-60,120,-420,0,45);I.x=.4;run(2.0)",
 'mist': "at(150,30,-250,.3,60);run(1.5)",
 'high': "at(0,560,200,.1,50);I.y=-.5;run(1.6)",
 'bank': "at(60,240,-500,.5,55);I.x=1;run(1.1)",
 'dive': "at(-20,520,-300,0,50);I.tuck=1;run(2.4)",
 'violet': "at(900,260,-2100,1.2,40);g.palette(1);run(1)",
 'jade': "at(-2300,200,900,2.2,40);g.palette(2);run(1)",
 'night': "at(3000,240,2400,-.6,40);g.palette(3);run(1)",
 'ember': "at(-1500,260,-3200,.4,40);g.palette(4);run(1)",
 'bird': "at(20,300,90,.02,34);run(.8);near(7,.5,.25)",
 'birdfront': "at(20,300,90,.02,34);I.flap=1;run(1.05);near(9,2.5,.1)",
 'birdtop': "at(20,300,90,.02,34);run(.6);near(11,.2,1.1)",
}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_port
def browser(p): return p.chromium.launch(channel='chrome', args=['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
SETUP = """()=>{const g=window.game,T=g.cam.position.clone();window.g=g;window.I=g.I;document.querySelectorAll('.hud').forEach(e=>e.style.display='none');
window.at=(x,y,z,a,v)=>{Object.assign(I,{x:0,y:0,flap:0,tuck:0,roll:0});g.F.reset(x,y,z,a,v);g.near();g.chase.snap(g.F);g.chase.dist=14;g.palette(0);g.tr.clear();};
window.run=s=>{for(let i=0;i<s*60;i++){if(i%20==0)g.near();const r=g.region;g.tick(1/60);}};
window.near=(d,a,b)=>{const c=g.cam,F=g.F,f=F.f.clone();const o=F.u.clone().multiplyScalar(Math.sin(b)).addScaledVector(f,-Math.cos(b)*Math.cos(a)).addScaledVector(F.r,Math.cos(b)*Math.sin(a));c.position.copy(F.p).addScaledVector(o,d);c.up.set(0,1,0);c.lookAt(F.p);};}"""
if __name__ == '__main__':
    a = sys.argv[1:]; w, h = 1920, 1080
    if '--size' in a: i = a.index('--size'); w, h = map(int, a[i + 1].split('x')); del a[i:i + 2]
    out = Path(a[0]); out.mkdir(parents=True, exist_ok=True); names = a[1:] or list(S); port = serve()
    with sync_playwright() as p:
        b = browser(p); pg = b.new_page(viewport={'width': w, 'height': h}); pg.on('console', lambda m: print('console', m.type, m.text[:900]) if m.type in ('error', 'warning') else None); pg.on('pageerror', lambda e: print('PAGE ERROR', e))
        t = time.time(); pg.goto(f'http://127.0.0.1:{port}/index.html?test'); pg.evaluate('()=>window.game.ready'); print('ready in %.1f s' % (time.time() - t)); pg.evaluate(SETUP)
        for n in names:
            pg.evaluate('s=>{(0,eval)(s);g.draw();}', S[n]); pg.wait_for_timeout(60); pg.evaluate('()=>g.draw()'); pg.screenshot(path=str(out / f'{n}.png')); st = pg.evaluate('()=>({...g.world.stats,calls:g.gl.info.render.calls,v:+g.F.v.toFixed(1),y:+g.F.p.y.toFixed(0),d:+g.F.d.toFixed(1)})'); print(n, st)
        b.close()
