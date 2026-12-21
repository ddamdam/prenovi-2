from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe',args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=1280,height=800))
    page.goto('http://127.0.0.1:3100/konfigurator/prenovi-113/', timeout=90000)
    page.wait_for_load_state('networkidle', timeout=45000)
    for width in [1280,375]:
        page.set_viewport_size(dict(width=width,height=800))
        page.get_by_role('button', name='Rzuty domu', exact=True).click()
        d = page.locator('dialog[open]')
        for label in ['Parter','Piętro','Parter']:
            d.get_by_role('button',name=label,exact=True).click()
            img = d.get_by_role('img')
            expect(img).to_have_attribute("alt",f"MASTER 113 · {label} · Widok 3D")
            img.evaluate("img=>img.decode()")
            print(width, label, img.get_attribute("src"))
            if label == 'Piętro':
                page.screenshot(path=f'audyt/tour-floors-{width}.jpg',type='jpeg',quality=90)
            assert d.evaluate('el=>el.scrollWidth<=el.clientWidth')
        d.get_by_role('button',name='Zamknij rzut').click()
    for slug, variant, numbers in [
        ("prenovi-160", "4 sypialnie i gabinet", (11,12)),
        ("master-160k", "4 sypialnie", (6,12)),
        ("prenovi-166", None, (6,12)),
        ("prenovi-180", None, (6,7)),
    ]:
        page.goto(f'http://127.0.0.1:3100/konfigurator/{slug}/',timeout=90000)
        if variant:
            page.get_by_role('button',name=variant,exact=True).click()
            page.get_by_role('button',name="Wybierz układ",exact=True).click()
        else:
            page.wait_for_load_state('networkidle', timeout=45000)
        page.wait_for_timeout(900)
        page.get_by_role('button',name='Rzuty domu',exact=True).click()
        page.wait_for_timeout(500)
        if not d.count():
            page.screenshot(path=f'audyt/tour-failed-{slug}.jpg',type='jpeg')
            print(slug, page.url, page.locator("body").inner_text()[:345])
        for label, number in zip(['Parter','Piętro'], numbers):
            d.get_by_role('button',name=label,exact=True).click()
            img = d.get_by_role('img')
            expect(img).to_have_attribute("src",f"/{slug}-{number}.webp")
            img.evaluate("img=>img.decode()")
            print(slug,label,img.get_attribute('src'))
        d.get_by_role('button',name='Zamknij rzut').click()
    browser.close()
