from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=b.new_page(viewport=dict(width=1440,height=900),reduced_motion="reduce")
    p.set_default_timeout(16000)
    p.on("pageerror", lambda e:print('ERROR',e))
    for slug in ['prenovi-166','prenovi-87','master-160k','prenovi-102','prenovi-113','master-120','prenovi-130','prenovi-156','prenovi-160','prenovi-180']:
        p.goto(f'http://127.0.0.1:3100/{slug}/',wait_until='domcontentloaded',timeout=65000)
        p.wait_for_function('document.querySelector("form button[type=submit]:enabled")')
        p.evaluate("document.fonts.ready")
        hero=p.locator('section[data-model]')
        for w in [1440,390,320,900]:
            p.set_viewport_size(dict(width=w,height=900 if w>=900 else 844))
            p.evaluate('window.scrollTo(0,0)')
            hero.locator('img').evaluate("e=>e.decode()")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),(slug,w)
            if w==1440 or (w==390 or w==900) and slug in ('prenovi-166','prenovi-102','master-160k'):
                p.screenshot(path=f'audyt/house-{slug}-{w}.png')
        print(slug,'OK')
        if slug=='prenovi-166':
            for w in [1440,390]:
                p.set_viewport_size(dict(width=w,height=900 if w==1440 else 844))
                hero.locator('a[href="#galeria"]').click()
                p.wait_for_timeout(650)
                grid=p.locator('#galeria .projectGrid')
                assert grid.locator('button').count()==8
                grid.locator('img').evaluate_all("imgs=>Promise.all(imgs.map(el=>el.decode()))")
                p.screenshot(path=f'audyt/house-gallery-{w}.png')
                grid.locator('button').first.click()
                dlg=p.locator('#galeria dialog')
                dlg.wait_for()
                dlg.locator('img').evaluate("e=>e.decode()")
                assert 'prenovi-166-1' in dlg.locator('img').get_attribute('src')
                p.keyboard.press('ArrowLeft')
                assert 'prenovi-166-0' in dlg.locator('img').get_attribute('src')
                p.keyboard.press('Escape')
                dlg.wait_for(state='hidden')
            assert not hero.locator('a[href="#zakres"]').count()
            p.locator('#informacje summary').filter(has_text='Co zawiera cena?').click()
            p.wait_for_timeout(650)
            assert p.locator('#zakres').is_visible()
    b.close()
