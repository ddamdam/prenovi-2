from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    page = browser.new_page(viewport={"width":1078,"height":897}, reduced_motion='reduce')
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:3100/konfigurator/prenovi-87/',timeout=60000)
    page.locator('[data-group="cladding"]').wait_for()
    page.wait_for_load_state('networkidle', timeout=30000)
    page.evaluate("document.fonts.ready")
    header = page.locator('header')
    nav = header.locator("nav")
    mega = nav.locator('.mega')
    preview = mega.locator('.menuPreview')
    for w in [1078, 931, 952, 1024, 1101, 1280, 1440, 1920, 930, 768, 612, 390, 320]:
        page.set_viewport_size(dict(width=w, height=897 if w>=931 else 780))
        expect(header).not_to_have_class('navOpen')
        if w<=930:
            header.locator('.hamb').click()
        for menu in ['Jak budujemy','Domy','O Prenovi']:
            trigger=nav.get_by_role('button',name=menu,exact=True)
            trigger.click()
            expect(mega).to_be_visible()
            links=mega.locator('.megaLinks a')
            for i in range(links.count()):
                link=links.nth(i)
                if w>930:
                    link.hover()
                    expect(preview).to_have_attribute('href',link.get_attribute('href'))
                    if menu!='O Prenovi':
                        a=preview.locator('.photo').bounding_box()
                        b=preview.locator('.previewInfo').bounding_box()
                        gap=b['x']-a['x']-a['width']
                        assert gap>=19, (w,menu,i,gap)
                        assert b['x']+b['width']<=w,(w,menu,i,b)
                        assert preview.evaluate('el=>el.scrollWidth<=el.clientWidth'),(w,menu,i)
                else:
                    expect(preview).not_to_be_visible()
                    expect(link.locator('img')).to_have_count(0)
                    assert link.bounding_box()['height'] >= 44, (w,menu,i)
                    if link.get_attribute('href').startswith('/prenovi-'):
                        expect(link.locator('small')).to_be_visible()
                assert mega.evaluate('el=>el.scrollWidth<=el.clientWidth'),(w,menu,i)
                if (w,menu,i) in [(1440,'Domy',5),(612,'Domy',4),(390,'Domy',4),(390,'O Prenovi',1),(1078,'Jak budujemy',0),(931,'Domy',3),(390,'Jak budujemy',0),(931,'Jak budujemy',2),(1101,'Jak budujemy',0)]:
                    if w>930:
                        preview.locator('img').evaluate('el=>el.decode()')
                    page.screenshot(path='audyt/nav-'+str(w)+'-'+str(i)+'.jpg',type='jpeg',quality=94,clip=dict(x=0,y=0,width=w,height=460 if w>930 else 780))
            trigger.click()
        if w<=930:
            header.locator('.hamb').click()
        print('OK',w,flush=True)
    for w in [1078,930,931]:
        page.set_viewport_size(dict(width=w,height=760))
        expect(header).not_to_have_class('navOpen')
        if w<=930:
            header.locator('.hamb').click()
        nav.get_by_role('button',name='Jak budujemy').click()
        expect(mega).to_be_visible()
    page.keyboard.press('Escape')
    expect(header).not_to_have_class('navOpen')
    assert not errors,errors
    browser.close()
