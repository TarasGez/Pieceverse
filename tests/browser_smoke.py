"""Optional real-browser regression: run after build, with preview server running.
Requires Python playwright and Chromium. Tests interactions, not visual approval.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
URL=os.environ.get('PIECEVERSE_URL','http://127.0.0.1:4173/')
OUT=Path(os.environ.get('PIECEVERSE_EVIDENCE','/mnt/data/pieceverse-evidence'));OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    for name,w,h,touch in [('desktop',1440,900,False),('mobile-portrait',390,844,True),('mobile-landscape',844,390,True)]:
        ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1)
        page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(URL)
        expect(page.locator('[data-world]')).to_have_count(20)
        page.locator('[data-world="0"]').click()
        def board():
            return [int(x) for x in page.locator('[data-slot]').evaluate_all("els=>els.map(el=>el.dataset.piece)")]
        def tile(slot): return page.locator(f'[data-slot="{slot}"]')
        before=board();assert len(before)==12 and sorted(before)==list(range(12))
        (tile(0).tap if touch else tile(0).click)();(tile(1).tap if touch else tile(1).click)()
        after=before[:];after[0],after[1]=after[1],after[0];assert board()==after
        if not touch and after!=list(range(12)):
            a=tile(2).bounding_box();z=tile(3).bounding_box();page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2);page.mouse.down();page.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=8);page.mouse.up();after[2],after[3]=after[3],after[2];assert board()==after
        page.reload();assert board()==after
        page.locator('.top [data-action="collection"]').click()
        if after!=list(range(12)):
            page.locator('[data-action="hint"]').click();expect(page.locator('.reference')).to_be_visible();page.locator('[data-action="hint"]').click()
        page.locator('#level').select_option('3');assert sorted(board())==list(range(192))
        page.locator('[data-action="shuffle"]').click();assert sorted(board())==list(range(192))
        page.locator('#level').select_option('0');assert board()==after
        for slot in range(12):
            ids=board();other=ids.index(slot)
            if other!=slot: tile(slot).click();tile(other).click()
        expect(page.locator('.success')).to_be_visible();expect(page.locator('.top b')).to_have_text('1/20')
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        assert page.evaluate("async()=>{const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('pieceverse-')));return (await cache.keys()).length===28}")
        ctx.set_offline(True);page.reload();expect(page.locator('.success')).to_be_visible();expect(page.locator('[data-world]')).to_have_count(20)
        assert page.evaluate("async()=>{const img=new Image();img.src='./worlds/20.webp';await img.decode();return img.naturalWidth===960}")
        page.locator('.top [data-action="collection"]').click();page.locator('[data-action="next"]').click();expect(page.locator('[data-slot]')).to_have_count(12)
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
        page.screenshot(path=str(OUT/f'{name}.png'),full_page=True)
        assert not errors,errors
        print(f'{name}: PASS swaps, persistence, levels, completion, offline navigation and image cache')
        ctx.close()
    browser.close()
