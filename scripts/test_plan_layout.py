from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=browser.new_page(viewport=dict(width=1440,height=940),reduced_motion="reduce")
    p.set_default_timeout(30000)
    p.on('console',lambda msg:print(msg.text[-1500:]) if msg.type=='error' else None)
    for slug in ['prenovi-130','master-120','prenovi-113','prenovi-160','prenovi-87','prenovi-102','prenovi-156','prenovi-166','prenovi-180','master-160k']:
        p.goto(f'http://127.0.0.1:3100/{slug}/#rzuty',wait_until='domcontentloaded',timeout=65000)
        s=p.locator('#rzuty')
        s.wait_for(timeout=40000)
        p.wait_for_function('document.querySelector("form button[type=submit]:enabled")')
        p.evaluate("document.fonts.ready")
        plan=s.locator('.plan img').last
        def check():
            plan.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            plan.evaluate("el=>el.decode()")
            assert plan.evaluate("el=>el.naturalWidth>1000")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for width in [1440,390,320]:
            p.set_viewport_size(dict(width=width,height=940 if width==1440 else 844))
            check()
            if width>320:
                s.screenshot(path=f'audyt/rzut-{slug}-{width}.png')
        print(slug,'OK')
        rooms=p.locator('#informacje details').filter(has_text='Pomieszczenia i metraże')
        assert rooms.locator("dl").first.is_visible()
        assert rooms.locator("dl").count()==s.locator('.plan').count()
        rooms.locator("summary").click()
        assert not rooms.locator("dl").first.is_visible()
        rooms.locator("summary").click()
        assert rooms.locator("dl").first.is_visible()
        if slug in ['master-120','prenovi-130']:
            assert not s.get_by_text("Parter",exact=True).count()
            assert rooms.locator("dt").count()==12
        if slug in ['prenovi-160','prenovi-113']:
            assert s.get_by_role('button',name='Piętro').is_visible()
            check()
            s.get_by_role('button',name='3D').click()
            check()
            if slug=='prenovi-160':
                s.get_by_role('group',name='Układ pomieszczeń').get_by_role('button').nth(2).click()
                check()
                assert plan.get_attribute('src')=='/prenovi-160-14.webp'
        s.locator('.plan').last.click()
        dialog=s.get_by_role('dialog')
        dialog.wait_for()
        assert dialog.locator('img').get_attribute('src')==plan.get_attribute('src')
        dialog.get_by_role("button",name="Przybliż rzut").click()
        p.wait_for_timeout(250)
        assert dialog.locator("img").bounding_box()['width']>500
        p.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
    browser.close()
