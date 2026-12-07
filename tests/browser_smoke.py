"""Optional owner-run browser regression. Requires Python Playwright, Chromium,
a production build and a running preview server. No visual acceptance is implied."""
from playwright.sync_api import sync_playwright, expect
import os

URL = os.environ.get('PIECEVERSE_URL', 'http://127.0.0.1:4173/')
START = [2,3,0,1,6,7,4,5,10,11,8,9]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'), headless=True, args=['--no-sandbox'])
    for name,w,h,touch in [('desktop',1440,900,False),('mobile-portrait',390,844,True),('mobile-landscape',844,390,True)]:
        ctx = browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,device_scale_factor=1)
        ctx.add_init_script("""if (!localStorage.getItem('pieceverse-mystery-v2')) {
          localStorage.setItem('pieceverse-mystery-v2', JSON.stringify({
            world:0,level:0,games:{'0:0':{order:[2,3,0,1,6,7,4,5,10,11,8,9]}},unlocked:[]
          }));
        }""")
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e:errors.append(str(e)))
        page.goto(URL)
        expect(page.locator('[data-folder]')).to_have_count(5)
        expect(page.locator('img')).to_have_count(0)
        page.locator('[data-folder="0"]').click()
        expect(page.locator('[data-scene]')).to_have_count(0)
        expect(page.locator('[data-slot]')).to_have_count(12)
        expect(page.locator('[data-action="next"]')).to_have_count(0)
        def board():
            return [int(x) for x in page.locator('[data-slot]').evaluate_all("els=>els.map(el=>el.dataset.piece)")]
        def tile(slot):
            return page.locator(f'[data-slot="{slot}"]')
        assert board() == START
        page.locator('[data-action="hint"]').click()
        expect(page.locator('.hint-source')).to_have_count(1)
        expect(page.locator('.hint-target')).to_have_count(1)
        expect(page.locator('img')).to_have_count(0)
        page.locator('[data-action="hint"]').click()
        if touch:
            tile(0).tap()
            expect(page.locator('.tile.selected')).to_have_count(6)
            tile(2).tap()
        else:
            tile(0).scroll_into_view_if_needed()
            a,z = tile(0).bounding_box(),tile(2).bounding_box()
            page.mouse.move(a['x']+a['width']/2,a['y']+a['height']/2)
            page.mouse.down()
            page.mouse.move(z['x']+z['width']/2,z['y']+z['height']/2,steps=8)
            page.mouse.up()
        expect(page.locator('.success')).to_be_visible()
        assert board() == list(range(12))
        expect(page.locator('.top b')).to_have_text('1/20')
        page.locator('.success [data-action="next"]').click()
        expect(page.locator('.play .eyebrow').first).to_have_text('РІВЕНЬ 2 / 4')
        expect(page.locator('[data-action="next"]')).to_have_count(0)
        page.locator('.top [data-action="collection"]').click()
        expect(page.locator('.scene-card img')).to_have_count(1)
        expect(page.locator('button.scene-card')).to_have_count(0)
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        assert page.evaluate("async()=>{const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('pieceverse-')));return (await cache.keys()).length===28}")
        ctx.set_offline(True)
        page.reload()
        expect(page.locator('[data-folder]')).to_have_count(5)
        page.locator('[data-folder="0"]').click()
        expect(page.locator('.play .eyebrow').first).to_have_text('РІВЕНЬ 2 / 4')
        expect(page.locator('[data-scene]')).to_have_count(0)
        assert page.evaluate("async()=>{const img=new Image();img.src='./scenes/02.webp';await img.decode();return img.naturalWidth===1200 && img.naturalHeight===900}")
        assert page.evaluate("async()=>{const img=new Image();img.src='./scenes/20.webp';await img.decode();return img.naturalWidth===1200 && img.naturalHeight===900}")
        expect(page.locator('[data-slot]')).to_have_count(12)
        page.locator('#level').select_option('3')
        assert sorted(board()) == list(range(192))
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+1')
        assert not errors,errors
        print(f'{name}: PASS atlas, sequential levels, group movement, reveal and offline navigation')
        ctx.close()
    browser.close()
