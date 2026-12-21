from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=browser.new_page(viewport=dict(width=1340,height=900),reduced_motion="reduce")
    p.set_default_timeout(12000)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.on("console",lambda e:print(e.text[-2300:]) if e.type=="error" else None)
    base='http://127.0.0.1:3100/'
    p.goto(base+'prenovi-113/#informacje',wait_until='domcontentloaded',timeout=65000)
    info=p.locator('#informacje')
    info.wait_for(timeout=40000)
    p.evaluate("document.fonts.ready")
    for w in [1340,980,390,320]:
        p.set_viewport_size(dict(width=w,height=920))
        info.evaluate('el=>el.scrollIntoView({block:"start",behavior:"instant"})')
        p.wait_for_timeout(450)
        assert info.evaluate('e=>e.scrollWidth<=e.clientWidth')
        info.screenshot(path=f'audyt/dane-{w}.png')
        print(w,info.bounding_box())
    info.locator("summary").first.click()
    assert not info.locator("details").first.evaluate('el=>el.open')
    info.locator("summary").filter(has_text="Dokumenty do pobrania").click()
    assert info.locator('a[download]:visible').count()==2
    info.locator("summary").filter(has_text="Co zawiera cena?").click()
    p.wait_for_timeout(600)
    print("price",p.locator('#zakres').is_visible(),p.locator('#zakres').bounding_box())
    assert p.locator('#zakres').is_visible()
    p.set_viewport_size(dict(width=1340,height=920))
    p.goto(base+'konfigurator/prenovi-113/',wait_until='load',timeout=65000)
    p.wait_for_timeout(800)
    def btn(name):
        return p.get_by_role('button',name=name,exact=True)
    for step,group in [('Stolarka','frames'),('Dach','roof'),('Dodatki','deck')]:
        btn(step).click()
        box=p.locator(f'fieldset[data-group="{group}"]')
        box.wait_for()
        p.wait_for_timeout(380)
        assert box.locator('svg[data-product]').count()>=2
        box.locator('button').nth(1).click()
        p.wait_for_timeout(320)
        p.screenshot(path='audyt/produkt-'+group+'.png')
        print(step,'OK')
    p.set_viewport_size(dict(width=390,height=844))
    btn("Stolarka").click()
    p.wait_for_timeout(550)
    p.screenshot(path='audyt/okna-mobile.png')
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    browser.close()
