"""Plays the real game through real key presses: frame rate with the automatic quality on, menus, score, photo mode. play.py OUTDIR [URL]"""
import sys
sys.dont_write_bytecode = True
from shots import *
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); URL = sys.argv[2] if len(sys.argv) > 2 else f'http://127.0.0.1:{serve()}/index.html'
with sync_playwright() as p:
    b = browser(p); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('PAGE ERROR', e)); pg.on('console', lambda m: print('console', m.type, m.text[:300]) if m.type in ('error', 'warning') else None)
    pg.goto(URL); pg.evaluate('()=>window.game.ready'); pg.evaluate("()=>{window.N=0;const f=()=>{N++;requestAnimationFrame(f)};f();window.fps=async s=>{const a=N,t=performance.now();await new Promise(r=>setTimeout(r,s*1000));return +((N-a)/(performance.now()-t)*1000).toFixed(1)}}")
    st = lambda n: print(n, pg.evaluate('async()=>({fps:await fps(3),scale:+game.scale.toFixed(2),state:game.state,v:+game.F.v.toFixed(0),y:+game.F.p.y.toFixed(0),total:game.tr.total})'))
    st('menu'); pg.screenshot(path=str(out / '1menu.png')); pg.keyboard.press('Space'); pg.wait_for_timeout(400); k = pg.keyboard
    k.down('KeyD'); pg.wait_for_timeout(700); k.up('KeyD'); st('flying'); pg.screenshot(path=str(out / '2fly.png')); k.press('KeyE'); pg.wait_for_timeout(1500); k.down('Shift'); pg.wait_for_timeout(1500); k.up('Shift'); k.down('KeyW'); pg.wait_for_function('()=>game.tr.n>0', timeout=9000); pg.wait_for_timeout(500); pg.screenshot(path=str(out / '3chain.png')); k.up('KeyW'); st('after loop'); st('later'); pg.mouse.move(1300, 500); pg.mouse.move(1400, 420); pg.wait_for_timeout(600); print('mouse steer', pg.evaluate('()=>[game.I.x,game.I.y]')); pg.mouse.move(960, 540); st('mouse centred'); k.press('KeyP'); pg.wait_for_timeout(300); pg.mouse.down(); pg.mouse.move(1500, 460, steps=6); pg.mouse.up(); pg.wait_for_timeout(300); pg.screenshot(path=str(out / '4photo.png')); k.press('KeyP'); st('back'); k.press('KeyP'); pg.wait_for_timeout(200)
    with pg.expect_download() as d: k.press('Enter')
    d.value.save_as(str(out / 'saved.png')); print('saved photo', (out / 'saved.png').stat().st_size); k.press('KeyP')
    print('sound', pg.evaluate("async()=>{const a=game.snd.c.createAnalyser();a.fftSize=8192;game.snd.m.connect(a);const b=new Float32Array(8192);let pk=0,s=0,n=0;for(let i=0;i<50;i++){await new Promise(r=>setTimeout(r,170));a.getFloatTimeDomainData(b);for(const v of b){pk=Math.max(pk,Math.abs(v));s+=v*v;n++}}return {peak:+pk.toFixed(2),rmsDb:+(10*Math.log10(s/n)).toFixed(1)}}")); k.press('Escape'); st('menu again')
    b.close()
