from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=r'C:\Users\damia\AppData\Local\ms-playwright\chromium-1155\chrome-win\chrome.exe')
    p=browser.new_page(viewport=dict(width=1440,height=900), reduced_motion='reduce')
    p.set_default_timeout(15000)
    base='http://127.0.0.1:3100/'
    p.goto(base,wait_until='domcontentloaded',timeout=65000)
    heading=p.locator('h1').first.inner_text()
    print(heading)
    assert '4 miesiące' in heading
    for slug,width,height in [('prenovi-166',1440,900),('prenovi-160',1024,768),('prenovi-130',1280,720),('prenovi-166',390,844)]:
        p.set_viewport_size(dict(width=width,height=height))
        p.goto(base+slug+'/#informacje',wait_until='domcontentloaded',timeout=65000)
        p.wait_for_function('document.querySelector("form button[type=submit]:enabled")')
        p.evaluate('document.fonts.ready')
        info=p.locator('#informacje')
        s=p.locator('#rzuty')
        plan=s.locator('.plan img').last
        info.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
        if width<961:
            p.locator('section[data-model] a[href="#rzuty"]').click()
            p.wait_for_timeout(550)
        plan.evaluate("e=>e.decode()")
        p.wait_for_timeout(250)
        p.screenshot(path=f'audyt/plan-sticky-{width}.png')
        print(slug,width,s.bounding_box())
        assert info.evaluate('e=>e.scrollWidth<=e.clientWidth')
        if width<961:
            assert s.evaluate('e=>getComputedStyle(e).position!="sticky"')
            continue
        info.locator('details').evaluate_all("ds=>ds.forEach(e=>e.open=true)")
        def scroll(distance):
            p.evaluate("d=>window.scrollBy({top:d,behavior:'instant'})",distance)
            p.wait_for_timeout(170)
            return s.bounding_box()['y']
        top=scroll(180)
        assert abs(top-scroll(150))<1
        assert top>=70 and top+s.bounding_box()['height']<=height
        if s.get_by_role('button',name='3D').count():
            s.get_by_role('button',name='3D').click()
            assert s.locator('.plan').count()==2
            plan.evaluate("e=>e.decode()")
            assert 'Widok 3D' in plan.get_attribute('alt')
            p.screenshot(path=f'audyt/plan-sticky-3d-{width}.png')
        assert scroll(1800)<top-10
    browser.close()
