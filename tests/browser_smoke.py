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
        expect(page.locator('.slot')).to_have_count(12)
        first=page.locator('[data-piece]').first;id=int(first.get_attribute('data-piece'));first.click()
        wrong=(id+1)%12;page.locator(f'[data-slot="{wrong}"]').click();expect(page.locator('.slot')).to_have_count(12)
        page.locator(f'[data-slot="{id}"]').click();expect(page.locator('.placed')).to_have_count(1)
        if not touch:
            piece=page.locator('[data-piece]').first;id2=piece.get_attribute('data-piece');target=page.locator(f'[data-slot="{id2}"]');piece.drag_to(target);expect(page.locator('.placed')).to_have_count(2)
        else:
            # Tap input is delivered through real touch events.
            piece=page.locator('[data-piece]').first;id2=piece.get_attribute('data-piece');piece.tap();page.locator(f'[data-slot="{id2}"]').tap();expect(page.locator('.placed')).to_have_count(2)
        page.reload();expect(page.locator('.placed')).to_have_count(2)
        # Collapse collection after reload.
        page.locator('.top [data-action="collection"]').click()
        page.locator('[data-action="hint"]').click();expect(page.locator('[data-action="hint"]')).to_have_attribute('aria-pressed','true')
        page.locator('[data-action="hint"]').click()
        page.locator('#level').select_option('3');expect(page.locator('.slot')).to_have_count(192);expect(page.locator('.piece')).to_have_count(24)
        page.locator('[data-action="more"]').click();expect(page.locator('.pager span')).to_have_text('2 / 8')
        page.locator('[data-action="shuffle"]').click();expect(page.locator('.pager span')).to_have_text('1 / 8')
        page.locator('#level').select_option('0');expect(page.locator('.placed')).to_have_count(2)
        # Complete the actual UI game and check persistent collection.
        while page.locator('[data-piece]').count():
            piece=page.locator('[data-piece]').first;pid=piece.get_attribute('data-piece');piece.click();page.locator(f'[data-slot="{pid}"]').click()
        expect(page.locator('.success')).to_be_visible();expect(page.locator('.top b')).to_have_text('1/20')
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        assert page.evaluate("async()=>{const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('pieceverse-')));return (await cache.keys()).length===28}")
        ctx.set_offline(True);page.reload();expect(page.locator('.success')).to_be_visible();expect(page.locator('[data-world]')).to_have_count(20)
        assert page.evaluate("async()=>{const img=new Image();img.src='./worlds/20.webp';await img.decode();return img.naturalWidth===960}")
        page.locator('.top [data-action="collection"]').click();page.locator('[data-action="next"]').click();expect(page.locator('.slot')).to_have_count(12)
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
        page.screenshot(path=str(OUT/f'{name}.png'),full_page=True)
        assert not errors,errors
        print(f'{name}: PASS placement, invalid move, persistence, levels, completion, offline navigation and image cache')
        ctx.close()
    browser.close()
